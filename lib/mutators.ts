import { Replicache } from 'replicache'

export type M = typeof mutators

export const mutators = {
  async createTodo(tx: any, todo: {
    id: string
    title: string
    completed: boolean
  }) {
    await tx.put(`todo/${todo.id}`, {
      ...todo,
      updated_at: new Date().toISOString(),
      deleted: false,
    })
  },

  async updateTodo(tx: any, todo: {
    id: string
    title?: string
    completed?: boolean
  }) {
    const existing = await tx.get(`todo/${todo.id}`)
    if (!existing) return

    await tx.put(`todo/${todo.id}`, {
      ...existing,
      ...todo,
      updated_at: new Date().toISOString(),
    })
  },

  async deleteTodo(tx: any, id: string) {
    const existing = await tx.get(`todo/${id}`)
    if (!existing) return

    await tx.put(`todo/${id}`, {
      ...existing,
      deleted: true,
      updated_at: new Date().toISOString(),
    })
  },
}