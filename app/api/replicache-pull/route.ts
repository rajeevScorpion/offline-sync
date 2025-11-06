import { createClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { clientID, cookie, lastMutationID = 0 } = body

    // Get user from cookies
    const supabaseServer = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { cookies: cookies() }
    )
    const { data: { user }, error: authError } = await supabaseServer.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get or create client record
    let { data: client, error: clientError } = await supabase
      .from('replicache_client')
      .select('*')
      .eq('id', clientID)
      .eq('user_id', user.id)
      .single()

    if (clientError && clientError.code === 'PGRST116') {
      // Client doesn't exist, create it
      const { data: newClient, error: insertError } = await supabase
        .from('replicache_client')
        .insert({
          id: clientID,
          user_id: user.id,
          last_mutation_id: 0,
          version: 1,
        })
        .select()
        .single()

      if (insertError) {
        return NextResponse.json({ error: 'Failed to create client' }, { status: 500 })
      }

      client = newClient
    } else if (clientError) {
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    // Get todos that have changed since last sync
    const { data: todos, error: todosError } = await supabase
      .from('todo')
      .select('*')
      .eq('user_id', user.id)
      .eq('deleted', false)
      .or(`updated_at.gt.${new Date(parseInt(lastMutationID.toString())).toISOString()}`)

    if (todosError) {
      return NextResponse.json({ error: 'Failed to fetch todos' }, { status: 500 })
    }

    const patch = todos?.map(todo => ({
      key: `todo/${todo.id}`,
      value: {
        id: todo.id,
        title: todo.title,
        completed: todo.completed,
        updated_at: todo.updated_at,
        deleted: todo.deleted,
      },
    })) || []

    return NextResponse.json({
      cookie: (client?.version || 0).toString(),
      patch,
      lastMutationID: client?.last_mutation_id || 0,
    })
  } catch (error) {
    console.error('Pull error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}