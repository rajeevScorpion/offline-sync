'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useReplicache, useReplicacheSubscribe } from '@/lib/replicache-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import toast from 'react-hot-toast'

interface Todo {
  id: string
  title: string
  completed: boolean
  updated_at: string
  deleted: boolean
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [newTodoTitle, setNewTodoTitle] = useState('')

  const rep = useReplicache(user?.id)
  const todos = useReplicacheSubscribe(
    rep,
    async (client) => {
      if (!client) return []
      const result = await client.query(async (tx: any) => {
        try {
          const items = await tx.scan({ prefix: 'todo/' }).entries()
          if (!Array.isArray(items)) return []
          return items
            .filter(([, todo]: [string, Todo]) => todo && !todo.deleted)
            .map(([key, todo]: [string, Todo]) => todo)
            .sort((a: Todo, b: Todo) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        } catch (error) {
          console.error('Error querying todos:', error)
          return []
        }
      })
      return Array.isArray(result) ? result : []
    },
    []
  )

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUser(session.user)
      setLoading(false)
    }

    checkAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        router.push('/login')
      } else if (event === 'SIGNED_IN') {
        setUser(session?.user)
      }
    })

    return () => subscription.unsubscribe()
  }, [router])

  const handleCreateTodo = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTodoTitle.trim() || !rep) return

    try {
      await rep.mutate.createTodo({
        id: crypto.randomUUID(),
        title: newTodoTitle.trim(),
        completed: false,
      })
      setNewTodoTitle('')
      toast.success('Todo created!')
    } catch (error) {
      toast.error('Failed to create todo')
    }
  }

  const handleToggleTodo = async (todo: Todo) => {
    if (!rep) return
    try {
      await rep.mutate.updateTodo({
        id: todo.id,
        completed: !todo.completed,
      })
      toast.success('Todo updated!')
    } catch (error) {
      toast.error('Failed to update todo')
    }
  }

  const handleDeleteTodo = async (todoId: string) => {
    if (!rep) return
    try {
      await rep.mutate.deleteTodo(todoId)
      toast.success('Todo deleted!')
    } catch (error) {
      toast.error('Failed to delete todo')
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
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
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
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
              {todos?.length || 0} todo{todos?.length !== 1 ? 's' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {todos && todos.length > 0 ? (
              <div className="space-y-2">
                {todos.map((todo: Todo) => (
                  <div
                    key={todo.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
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