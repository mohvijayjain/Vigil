// A monitoring run takes minutes. Its state lives here, above the pages,
// so it keeps going (and stays visible) while the user visits other tabs.

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../api/client'
import type { RunResult } from '../api/types'

export type RunState =
  | { phase: 'idle' }
  | { phase: 'running' | 'stopping'; fileName: string; startedAt: number }
  | { phase: 'done'; fileName: string; result: RunResult }
  | { phase: 'error'; fileName: string; error: unknown }

interface RunMonitoringValue {
  state: RunState
  start: (file: File, period: string) => void
  stop: () => Promise<void>
  reset: () => void
}

const RunMonitoringContext = createContext<RunMonitoringValue | null>(null)

export function RunMonitoringProvider(props: { children: ReactNode }) {
  const [state, setState] = useState<RunState>({ phase: 'idle' })
  const queryClient = useQueryClient()

  const start = useCallback(
    (file: File, period: string) => {
      setState({ phase: 'running', fileName: file.name, startedAt: Date.now() })

      api
        .runMonitoring(file, period)
        .then((result) => {
          setState({ phase: 'done', fileName: file.name, result })
          // The new run should show up on every page
          queryClient.invalidateQueries({ queryKey: ['monitoring'] })
          queryClient.invalidateQueries({ queryKey: ['retraining-events'] })
        })
        .catch((error: unknown) => {
          setState({ phase: 'error', fileName: file.name, error })
        })
    },
    [queryClient],
  )

  const stop = useCallback(async () => {
    try {
      await api.stopMonitoring()
    } catch (error) {
      // 409 = nothing is running on the server (still uploading, or just
      // finished). Anything else means the stop did not happen: report it.
      if (error instanceof ApiError && error.status === 409) {
        throw new ApiError('rejected', 'Nothing is running on the server yet. If the file is still uploading, try Stop again in a few seconds.', 409)
      }
      throw error
    }
    setState((current) => (current.phase === 'running' ? { ...current, phase: 'stopping' } : current))
  }, [])

  const reset = useCallback(() => setState({ phase: 'idle' }), [])

  const value = useMemo(() => ({ state, start, stop, reset }), [state, start, stop, reset])

  return <RunMonitoringContext.Provider value={value}>{props.children}</RunMonitoringContext.Provider>
}

export function useRunMonitoring(): RunMonitoringValue {
  const value = useContext(RunMonitoringContext)
  if (!value) throw new Error('useRunMonitoring must be used inside RunMonitoringProvider')
  return value
}
