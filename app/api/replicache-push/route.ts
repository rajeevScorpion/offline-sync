import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

interface Mutation {
  id: number
  clientID: string
  name: string
  args: any
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { clientID, mutations } = body

    // Get auth token from request headers
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const token = authHeader.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current client state
    const { data: client, error: clientError } = await supabase
      .from('replicache_client')
      .select('*')
      .eq('id', clientID)
      .eq('user_id', user.id)
      .single()

    if (clientError || !client) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }

    let lastMutationID = client.last_mutation_id
    const currentVersion = client.version

    // Process mutations in order
    for (const mutation of mutations) {
      if (mutation.id <= lastMutationID) {
        continue // Already processed
      }

      switch (mutation.name) {
        case 'createTodo':
          await supabase
            .from('todo')
            .insert({
              id: mutation.args.id,
              user_id: user.id,
              title: mutation.args.title,
              completed: mutation.args.completed,
              updated_at: mutation.args.updated_at || new Date().toISOString(),
              deleted: false,
            })
          break

        case 'updateTodo':
          await supabase
            .from('todo')
            .update({
              title: mutation.args.title,
              completed: mutation.args.completed,
              updated_at: mutation.args.updated_at || new Date().toISOString(),
            })
            .eq('id', mutation.args.id)
            .eq('user_id', user.id)
          break

        case 'deleteTodo':
          await supabase
            .from('todo')
            .update({
              deleted: true,
              updated_at: mutation.args.updated_at || new Date().toISOString(),
            })
            .eq('id', mutation.args.id)
            .eq('user_id', user.id)
          break

        default:
          console.warn('Unknown mutation:', mutation.name)
      }

      lastMutationID = mutation.id
    }

    // Update client state
    const { error: updateError } = await supabase
      .from('replicache_client')
      .update({
        last_mutation_id: lastMutationID,
        version: currentVersion + 1,
      })
      .eq('id', clientID)
      .eq('user_id', user.id)

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update client' }, { status: 500 })
    }

    return NextResponse.json({
      lastMutationID,
      cookie: (currentVersion + 1).toString(),
    })
  } catch (error) {
    console.error('Push error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}