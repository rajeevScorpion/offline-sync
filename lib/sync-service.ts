import { supabase } from './supabase'
import { TodoCache, Todo } from './cache'
import { RealtimeChannel } from '@supabase/realtime-js'

export class SyncService {
  private channel: RealtimeChannel | null = null
  private syncQueue: Array<{ action: string; data: any; retryCount?: number }> = []
  private isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true
  private userId: string | null = null
  private initialized = false

  constructor() {
    // Only set up event listeners if we're on the client side
    if (typeof window !== 'undefined') {
      this.isOnline = navigator.onLine

      // Listen for online/offline events
      window.addEventListener('online', () => {
        this.isOnline = true
        this.processSyncQueue()
      })

      window.addEventListener('offline', () => {
        this.isOnline = false
      })
    }
  }

  // Initialize sync service for a user
  async initialize(userId: string): Promise<void> {
    if (typeof window === 'undefined') return

    this.userId = userId
    this.initialized = true

    // Fetch initial data from server
    await this.fetchInitialData()

    // Setup real-time subscription
    this.setupRealtimeSubscription()

    // Process any pending sync operations
    await this.processPendingOperations()
  }

  // Fetch initial data and populate cache
  private async fetchInitialData(): Promise<void> {
    if (!this.userId) return

    try {
      const { data: todos, error } = await supabase
        .from('todo')
        .select('*')
        .eq('user_id', this.userId)
        .eq('deleted', false)
        .order('updated_at', { ascending: false })

      if (error) throw error

      if (todos) {
        await TodoCache.initializeCache(todos, this.userId)
      }
    } catch (error) {
      console.error('Error fetching initial data:', error)
      // Fallback to cache only
    }
  }

  // Setup Supabase Realtime subscription
  private setupRealtimeSubscription(): void {
    if (!this.userId) return

    try {
      this.channel = supabase
        .channel(`todos:${this.userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'todo',
            filter: `user_id=eq.${this.userId}`,
          },
          async (payload) => {
            await this.handleRealtimeEvent(payload)
          }
        )
        .subscribe()
    } catch (error) {
      console.error('Error setting up realtime subscription:', error)
    }
  }

  // Handle realtime events from Supabase
  private async handleRealtimeEvent(payload: any): Promise<void> {
    if (!this.userId) return

    const { eventType, new: newTodo, old: oldTodo } = payload

    switch (eventType) {
      case 'INSERT':
      case 'UPDATE':
        if (newTodo) {
          await TodoCache.setTodo({
            ...newTodo,
            pending: false,
            lastSynced: new Date().toISOString(),
          })
        }
        break

      case 'DELETE':
        if (oldTodo) {
          await TodoCache.deleteTodo(oldTodo.id)
        }
        break
    }
  }

  // Process pending operations that need to be synced
  private async processPendingOperations(): Promise<void> {
    const pendingTodos = await TodoCache.getPendingTodos()

    for (const todo of pendingTodos) {
      this.syncQueue.push({
        action: todo.deleted ? 'delete' : 'upsert',
        data: todo,
        retryCount: 0,
      })
    }

    await this.processSyncQueue()
  }

  // Process the sync queue
  private async processSyncQueue(): Promise<void> {
    if (!this.isOnline || !this.userId || this.syncQueue.length === 0) return

    console.log('Processing sync queue, items:', this.syncQueue.length)

    const operation = this.syncQueue.shift()
    if (!operation) return

    try {
      await this.syncOperation(operation)
      console.log('Sync operation successful:', operation.action, operation.data.id)

      // Continue processing next item
      setTimeout(() => this.processSyncQueue(), 100)
    } catch (error) {
      console.error('Sync operation failed:', error)

      // Retry logic
      operation.retryCount = (operation.retryCount || 0) + 1
      if (operation.retryCount < 3) {
        // Add back to queue with exponential backoff
        const delay = Math.pow(2, operation.retryCount) * 1000
        console.log(`Retrying operation in ${delay}ms, attempt ${operation.retryCount}`)
        setTimeout(() => {
          this.syncQueue.unshift(operation)
          this.processSyncQueue()
        }, delay)
      } else {
        // Mark as failed but keep in queue for manual retry
        console.log('Operation failed after 3 attempts, retrying in 30s')
        setTimeout(() => {
          this.syncQueue.push(operation)
          this.processSyncQueue()
        }, 30000)
      }
    }
  }

  // Sync a single operation to server
  private async syncOperation(operation: { action: string; data: Todo }): Promise<void> {
    if (!this.userId) throw new Error('User not authenticated')

    const { action, data } = operation
    console.log('Syncing operation:', action, data.id, data.title)

    switch (action) {
      case 'upsert':
        console.log('Upserting todo to Supabase:', data)
        const { error: upsertError, data: result } = await supabase
          .from('todo')
          .upsert({
            id: data.id,
            user_id: data.user_id,
            title: data.title,
            completed: data.completed,
            updated_at: data.updated_at,
            deleted: data.deleted,
          })
          .select()
          .single()

        if (upsertError) {
          console.error('Supabase upsert error:', upsertError)
          throw upsertError
        }

        console.log('Supabase upsert successful:', result)

        // Mark as synced in cache
        await TodoCache.markSynced(data.id)
        break

      case 'delete':
        console.log('Deleting todo from Supabase:', data.id)
        const { error: deleteError } = await supabase
          .from('todo')
          .update({ deleted: true, updated_at: new Date().toISOString() })
          .eq('id', data.id)
          .eq('user_id', data.user_id)

        if (deleteError) {
          console.error('Supabase delete error:', deleteError)
          throw deleteError
        }

        console.log('Supabase delete successful')

        // Mark as synced in cache
        await TodoCache.markSynced(data.id)
        break
    }
  }

  // Public API methods

  // Create a new todo
  async createTodo(todoData: Omit<Todo, 'id' | 'user_id' | 'updated_at' | 'deleted'>): Promise<Todo> {
    if (!this.userId || !this.initialized) throw new Error('Sync service not initialized')

    const todo: Todo = {
      ...todoData,
      id: crypto.randomUUID(),
      user_id: this.userId,
      updated_at: new Date().toISOString(),
      deleted: false,
      pending: true,
    }

    console.log('Creating new todo:', todo)

    // Save to cache immediately (optimistic update)
    await TodoCache.setTodo(todo)

    // Queue for sync
    this.syncQueue.push({
      action: 'upsert',
      data: todo,
      retryCount: 0,
    })

    console.log('Queue size after adding todo:', this.syncQueue.length)
    console.log('Is online:', this.isOnline)

    // Process sync if online
    if (this.isOnline) {
      console.log('Processing sync queue immediately')
      this.processSyncQueue()
    } else {
      console.log('Offline, todo queued for later sync')
    }

    return todo
  }

  // Update an existing todo
  async updateTodo(id: string, updates: Partial<Todo>): Promise<Todo | null> {
    if (!this.initialized) return null

    const existingTodo = await TodoCache.getTodo(id)
    if (!existingTodo) return null

    const updatedTodo: Todo = {
      ...existingTodo,
      ...updates,
      updated_at: new Date().toISOString(),
      pending: true,
    }

    // Update cache immediately
    await TodoCache.setTodo(updatedTodo)

    // Queue for sync
    this.syncQueue.push({
      action: 'upsert',
      data: updatedTodo,
      retryCount: 0,
    })

    // Process sync if online
    if (this.isOnline) {
      this.processSyncQueue()
    }

    return updatedTodo
  }

  // Delete a todo
  async deleteTodo(id: string): Promise<void> {
    if (!this.initialized) return

    await TodoCache.deleteTodo(id)

    // Queue for sync
    this.syncQueue.push({
      action: 'delete',
      data: { id, user_id: this.userId } as Todo,
      retryCount: 0,
    })

    // Process sync if online
    if (this.isOnline) {
      this.processSyncQueue()
    }
  }

  // Get all todos from cache
  async getTodos(): Promise<Todo[]> {
    if (!this.userId || !this.initialized) return []
    return TodoCache.getTodos(this.userId)
  }

  // Cleanup
  cleanup(): void {
    if (this.channel) {
      supabase.removeChannel(this.channel)
      this.channel = null
    }
    this.syncQueue = []
    this.userId = null
    this.initialized = false
  }
}

// Singleton instance
export const syncService = new SyncService()