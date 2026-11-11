// One React hook per API read. TanStack Query handles loading / error
// state and caching, so two components that use the same hook share one
// request.

import { useQuery } from '@tanstack/react-query'
import { api } from './client'

export function useHealth() {
  return useQuery({
    queryKey: ['health'],
    queryFn: api.health,
    refetchInterval: 30_000,
    retry: false,
  })
}

export function useModelInfo() {
  return useQuery({ queryKey: ['model-info'], queryFn: api.modelInfo })
}

export function useLatestRun() {
  return useQuery({ queryKey: ['monitoring', 'latest'], queryFn: api.latestRun })
}

export function useHistory(limit = 50) {
  return useQuery({
    queryKey: ['monitoring', 'history', limit],
    queryFn: () => api.history(limit),
  })
}

export function useFeatureScores() {
  return useQuery({ queryKey: ['monitoring', 'feature-scores'], queryFn: api.featureScores })
}

export function useRetrainingEvents(limit = 20) {
  return useQuery({
    queryKey: ['retraining-events', limit],
    queryFn: () => api.retrainingEvents(limit),
  })
}

export function usePredictionLogs(limit = 50) {
  return useQuery({
    queryKey: ['prediction-logs', limit],
    queryFn: () => api.predictionLogs(limit),
  })
}
