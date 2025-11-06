'use client'

import { Replicache } from 'replicache'
import { useEffect, useState } from 'react'
import { mutators } from './mutators'

export type ReplicacheClient = Replicache<typeof mutators>

export const useReplicache = (userId: string | undefined) => {
  const [rep, setRep] = useState<ReplicacheClient | null>(null)

  useEffect(() => {
    if (!userId) {
      if (rep) {
        rep.close()
        setRep(null)
      }
      return
    }

    const r = new Replicache({
      name: `replicache-${userId}`,
      license: undefined, // Replicache is now open source, no license needed
      mutators,
      pushURL: '/api/replicache-push',
      pullURL: '/api/replicache-pull',
    })

    setRep(r)

    return () => {
      r.close()
    }
  }, [userId])

  return rep
}

export const useReplicacheSubscribe = <T = any>(
  rep: ReplicacheClient | null,
  query: (tx: any) => Promise<T>,
  defaultVal?: T
) => {
  const [data, setData] = useState<T>(defaultVal as T)

  useEffect(() => {
    if (!rep) {
      setData(defaultVal as T)
      return
    }

    const fetchData = async () => {
      try {
        const result = await query(rep)
        setData(result)
      } catch (error) {
        console.error('Error fetching data:', error)
        setData(defaultVal as T)
      }
    }

    fetchData()

    // Listen for changes and refetch
    const unsubscribe = rep.subscribe(() => {
      fetchData()
    })

    return () => {
      unsubscribe?.()
    }
  }, [rep, query, defaultVal])

  return data
}