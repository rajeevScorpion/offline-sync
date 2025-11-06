import { createStore, get, set, del, entries, clear } from 'idb-keyval'

export interface Todo {
  id: string
  user_id: string
  title: string
  completed: boolean
  updated_at: string
  deleted: boolean
  pending?: boolean
  lastSynced?: string
}

// Create IndexedDB stores
const todoStore = createStore('offline-todos', 'todos')
const syncStore = createStore('offline-sync', 'sync-status')

export class TodoCache {
  // Cache operations
  static async getTodos(userId: string): Promise<Todo[]> {
    try {
      const allEntries = await entries(todoStore)
      const allTodos: Todo[] = []

      for (const [key, value] of allEntries) {
        if (value.user_id === userId && !value.deleted) {
          allTodos.push(value)
        }
      }

      return allTodos.sort((a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      )
    } catch (error) {
      console.error('Error getting todos from cache:', error)
      return []
    }
  }

  static async getTodo(id: string): Promise<Todo | null> {
    try {
      return await get(id, todoStore) || null
    } catch (error) {
      console.error('Error getting todo from cache:', error)
      return null
    }
  }

  static async setTodo(todo: Todo): Promise<void> {
    try {
      await set(todo.id, todo, todoStore)
    } catch (error) {
      console.error('Error setting todo in cache:', error)
    }
  }

  static async deleteTodo(id: string): Promise<void> {
    try {
      const todo = await get(id, todoStore)
      if (todo) {
        todo.deleted = true
        todo.updated_at = new Date().toISOString()
        todo.pending = true
        await set(id, todo, todoStore)
      }
    } catch (error) {
      console.error('Error deleting todo from cache:', error)
    }
  }

  static async clearCache(): Promise<void> {
    try {
      await clear(todoStore)
      await clear(syncStore)
    } catch (error) {
      console.error('Error clearing cache:', error)
    }
  }

  // Sync status operations
  static async markPending(id: string): Promise<void> {
    try {
      const todo = await get(id, todoStore)
      if (todo) {
        todo.pending = true
        await set(id, todo, todoStore)
      }
      await set(`pending:${id}`, true, syncStore)
    } catch (error) {
      console.error('Error marking todo as pending:', error)
    }
  }

  static async markSynced(id: string): Promise<void> {
    try {
      const todo = await get(id, todoStore)
      if (todo) {
        todo.pending = false
        todo.lastSynced = new Date().toISOString()
        await set(id, todo, todoStore)
      }
      await del(`pending:${id}`, syncStore)
    } catch (error) {
      console.error('Error marking todo as synced:', error)
    }
  }

  static async getPendingTodos(): Promise<Todo[]> {
    try {
      const allEntries = await entries(todoStore)
      const pendingTodos: Todo[] = []

      for (const [key, value] of allEntries) {
        if (value.pending && !value.deleted) {
          pendingTodos.push(value)
        }
      }
      return pendingTodos
    } catch (error) {
      console.error('Error getting pending todos:', error)
      return []
    }
  }

  // Initialize cache with server data
  static async initializeCache(todos: Todo[], userId: string): Promise<void> {
    try {
      await this.clearCache()

      const userTodos = todos.filter(todo => todo.user_id === userId)
      for (const todo of userTodos) {
        todo.pending = false
        todo.lastSynced = new Date().toISOString()
        await this.setTodo(todo)
      }
    } catch (error) {
      console.error('Error initializing cache:', error)
    }
  }

  // Merge server data with local cache
  static async mergeWithServerData(serverTodos: Todo[], userId: string): Promise<void> {
    try {
      const serverMap = new Map(
        serverTodos.filter(todo => todo.user_id === userId).map(todo => [todo.id, todo])
      )

      // Update or add server todos
      for (const [id, serverTodo] of serverMap) {
        const localTodo = await this.getTodo(id)

        if (!localTodo || new Date(serverTodo.updated_at) > new Date(localTodo.updated_at)) {
          // Server version is newer or local doesn't exist
          serverTodo.pending = false
          serverTodo.lastSynced = new Date().toISOString()
          await this.setTodo(serverTodo)
        }
      }

      // Mark local-only todos as pending
      const allEntries = await entries(todoStore)
      for (const [key, localTodo] of allEntries) {
        if (localTodo.user_id === userId && !serverMap.has(localTodo.id) && !localTodo.deleted) {
          await this.markPending(localTodo.id)
        }
      }
    } catch (error) {
      console.error('Error merging server data:', error)
    }
  }
}