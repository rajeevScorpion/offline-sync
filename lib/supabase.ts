import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Database = {
  public: {
    Tables: {
      replicache_client: {
        Row: {
          id: string
          user_id: string
          last_mutation_id: number
          version: number
        }
        Insert: {
          id: string
          user_id: string
          last_mutation_id?: number
          version?: number
        }
        Update: {
          id?: string
          user_id?: string
          last_mutation_id?: number
          version?: number
        }
      }
      todo: {
        Row: {
          id: string
          user_id: string
          title: string
          completed: boolean
          updated_at: string
          deleted: boolean
        }
        Insert: {
          id?: string
          user_id: string
          title: string
          completed?: boolean
          updated_at?: string
          deleted?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          completed?: boolean
          updated_at?: string
          deleted?: boolean
        }
      }
    }
  }
}