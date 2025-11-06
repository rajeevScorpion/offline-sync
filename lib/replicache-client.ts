'use client'

import { Replicache, ExperimentalLogLevels } from 'replicache'
import { useSubscribe } from 'replicache-react'
import { useEffect, useState } from 'react'
import { mutators } from './mutators'

export type ReplicacheClient = Replicache<typeof mutators>

let replicache: ReplicacheClient | null = null

export const useReplicache = (userId: string | undefined) => {
  const [rep, setRep] = useState<ReplicacheClient | null>(null)

  useEffect(() => {
    if (!userId) return

    if (replicache) {
      setRep(replicache)
      return
    }

    const r = new Replicache({
      name: `replicache-${userId}`,
      license: undefined, // Replicache is now open source, no license needed
      mutators,
      pushURL: '/api/replicache-push',
      pullURL: '/api/replicache-pull',
      logLevel: ExperimentalLogLevels.debug,
    })

    replicache = r
    setRep(r)

    return () => {
      r.close()
    }
  }, [userId])

  return rep
}

export const useReplicacheSubscribe = <T = any>(
  rep: ReplicacheClient | null,
  query: string,
  defaultVal?: T
) => {
  return useSubscribe(rep, query, defaultVal)
}