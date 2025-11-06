'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { syncService } from '@/lib/sync-service'
import { Todo } from '@/lib/cache'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import toast from 'react-hot-toast'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [todos, setTodos] = useState<Todo[]>([])
  const [newTodoTitle, setNewTodoTitle] = useState('')
  const [syncStatus, setSyncStatus] = useState<'online' | 'offline' | 'syncing'>('online')
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (!isClient) return

    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUser(session.user)

      // Initialize sync service
      await syncService.initialize(session.user.id)

      // Load initial todos
      const initialTodos = await syncService.getTodos()
      setTodos(initialTodos)

      setLoading(false)
    }

    checkAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        router.push('/login')
        syncService.cleanup()
      } else if (event === 'SIGNED_IN') {
        setUser(session?.user)
        if (session?.user) {
          await syncService.initialize(session.user.id)
          const initialTodos = await syncService.getTodos()
          setTodos(initialTodos)
        }
      }
    })

    // Listen for online/offline changes
    const updateSyncStatus = () => {
      setSyncStatus(navigator.onLine ? 'online' : 'offline')
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('online', updateSyncStatus)
      window.addEventListener('offline', updateSyncStatus)
    }

    return () => {
      subscription.unsubscribe()
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', updateSyncStatus)
        window.removeEventListener('offline', updateSyncStatus)
      }
      syncService.cleanup()
    }
  }, [router, isClient])

  // Poll for todos update (in addition to real-time updates)
  useEffect(() => {
    if (!user || !isClient) return

    const interval = setInterval(async () => {
      const updatedTodos = await syncService.getTodos()
      setTodos(updatedTodos)
    }, 2000) // Check every 2 seconds

    return () => clearInterval(interval)
  }, [user, isClient])

  const handleCreateTodo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTodoTitle.trim()) return

    setSyncStatus('syncing')

    try {
      const newTodo = await syncService.createTodo({
        title: newTodoTitle.trim(),
        completed: false,
      })

      // Optimistic update - add to UI immediately
      setTodos(prev => [newTodo, ...prev])
      setNewTodoTitle('')

      toast.success('Todo created!')
    } catch (error) {
      toast.error('Failed to create todo')
    } finally {
      setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline')
    }
  }

  const handleToggleTodo = async (todo: Todo) => {
    setSyncStatus('syncing')

    try {
      const updatedTodo = await syncService.updateTodo(todo.id, {
        completed: !todo.completed,
      })

      // Optimistic update
      if (updatedTodo) {
        setTodos(prev =>
          prev.map(t => (t.id === todo.id ? updatedTodo : t))
        )
      }

      toast.success('Todo updated!')
    } catch (error) {
      toast.error('Failed to update todo')
    } finally {
      setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline')
    }
  }

  const handleDeleteTodo = async (todoId: string) => {
    setSyncStatus('syncing')

    try {
      await syncService.deleteTodo(todoId)

      // Optimistic update
      setTodos(prev => prev.filter(t => t.id !== todoId))

      toast.success('Todo deleted!')
    } catch (error) {
      toast.error('Failed to delete todo')
    } finally {
      setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline')
    }
  }

  const handleLogout = async () => {
    syncService.cleanup()
    await supabase.auth.signOut()
  }

  const handleRetrySync = async () => {
    setSyncStatus('syncing')
    // Force re-sync
    await syncService.initialize(user!.id)
    const updatedTodos = await syncService.getTodos()
    setTodos(updatedTodos)
    setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline')
    toast('Sync retry initiated')
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-gray-600">Manage your todos with offline-first sync</p>
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex items-center gap-2 text-sm">
              <div
                className={`w-3 h-3 rounded-full ${
                  syncStatus === 'online' ? 'bg-green-500' :
                  syncStatus === 'offline' ? 'bg-red-500' :
                  'bg-yellow-500 animate-pulse'
                }`}
              />
              <span className="capitalize">{syncStatus}</span>
            </div>
            {syncStatus === 'offline' && typeof navigator !== 'undefined' && (
              <Button onClick={handleRetrySync} variant="outline" size="sm">
                Retry Sync
              </Button>
            )}
            <Button onClick={handleLogout} variant="outline">
              Logout
            </Button>
          </div>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Add New Todo</CardTitle>
            <CardDescription>
              Create a new todo item. Changes will sync automatically when online.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTodo} className="flex gap-2">
              <Input
                placeholder="Enter todo title..."
                value={newTodoTitle}
                onChange={(e) => setNewTodoTitle(e.target.value)}
                className="flex-1"
              />
              <Button type="submit">Add Todo</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your Todos</CardTitle>
            <CardDescription>
              {todos.length} todo{todos.length !== 1 ? 's' : ''}
              {todos.some(t => t.pending) && (
                <span className="text-yellow-600 ml-2">
                  (Some changes pending sync)
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {todos.length > 0 ? (
              <div className="space-y-2">
                {todos.map((todo) => (
                  <div
                    key={todo.id}
                    className={`flex items-center justify-between p-3 border rounded-lg ${
                      todo.pending ? 'bg-yellow-50 border-yellow-200' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={todo.completed}
                        onChange={() => handleToggleTodo(todo)}
                        className="w-4 h-4"
                      />
                      <span
                        className={`${
                          todo.completed ? 'line-through text-gray-500' : ''
                        }`}
                      >
                        {todo.title}
                      </span>
                      {todo.pending && (
                        <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">
                          Pending
                        </span>
                      )}
                    </div>
                    <Button
                      onClick={() => handleDeleteTodo(todo.id)}
                      variant="destructive"
                      size="sm"
                    >
                      Delete
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No todos yet. Create your first todo above!
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}