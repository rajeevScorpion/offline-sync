'use client'

import { Replicache } from 'replicache'
import { useEffect, useState, useRef } from 'react'
import { mutators } from './mutators'

export type ReplicacheClient = Replicache<typeof mutators>

export const useReplicache = (userId: string | undefined) => {
  const [rep, setRep] = useState<ReplicacheClient | null>(null)
  const repRef = useRef(rep)

  useEffect(() => {
    repRef.current = rep
  }, [rep])

  useEffect(() => {
    if (!userId) {
      if (repRef.current) {
        repRef.current.close()
        setRep(null)
      }
      return
    }

    const r = new Replicache({
      name: `replicache-${userId}`,
      licenseKey: 'lro_placeholder', // Placeholder for open source version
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

    // Set up polling to refetch data periodically
    const interval = setInterval(() => {
      fetchData()
    }, 1000) // Refetch every second

    return () => {
      clearInterval(interval)
    }
  }, [rep, query, defaultVal])

  return data
}