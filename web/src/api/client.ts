// The only file that talks to the API.
//
// Where the API lives:
//   * local dev and the EC2-hosted UI: "/api" on the same site (the dev
//     server or Caddy forwards it and adds the API key);
//   * a UI hosted elsewhere (Vercel): VITE_API_BASE_URL, the full address
//     of the server's /api route, e.g. https://<server>/api. Caddy adds
//     the key there too, so the browser never has it.

import type {
  FeatureScore, Health, ModelInfo, MonitoringRun, PredictionLog,
  PredictRequest, PredictResponse, RetrainingEvent, RunResult,
} from './types'

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')

export type ApiErrorKind = 'offline' | 'unauthorized' | 'not_found' | 'rejected' | 'server'

export class ApiError extends Error {
  kind: ApiErrorKind
  status?: number

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE}${path}`, init)
  } catch {
    throw new ApiError('offline', 'The backend could not be reached.')
  }

  if (response.ok) {
    return (await response.json()) as T
  }

  // FastAPI errors look like {"detail": "..."}
  let detail = ''
  try {
    const body = await response.json()
    if (typeof body?.detail === 'string') detail = body.detail
  } catch {
    // not JSON: keep detail empty
  }

  const { status } = response

  if (status === 401) {
    throw new ApiError('unauthorized', 'The API rejected the key (401).', status)
  }
  if (status === 404) {
    // The running API is an older build that does not have this endpoint
    throw new ApiError('not_found', 'This API version does not have this feature. Rebuild the API.', status)
  }
  if (status === 502 || status === 503 || status === 504) {
    throw new ApiError('offline', 'The backend could not be reached.', status)
  }
  if (status < 500 && detail) {
    throw new ApiError('rejected', detail, status)
  }
  throw new ApiError('server', detail || `The API returned an error (HTTP ${status}).`, status)
}

function postJson<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export const api = {
  health: () => request<Health>('/health'),

  modelInfo: () => request<ModelInfo>('/model/info'),

  /** null when no monitoring run exists yet */
  latestRun: async () => {
    const data = await request<MonitoringRun | { message: string }>('/monitoring/latest')
    return 'id' in data ? data : null
  },

  history: (limit: number) => request<MonitoringRun[]>(`/monitoring/history?limit=${limit}`),

  featureScores: () => request<FeatureScore[]>('/monitoring/feature-scores'),

  retrainingEvents: (limit: number) =>
    request<RetrainingEvent[]>(`/monitoring/retraining-events?limit=${limit}`),

  predictionLogs: (limit: number) =>
    request<PredictionLog[]>(`/monitoring/prediction-logs?limit=${limit}`),

  predict: (body: PredictRequest) => postJson<PredictResponse>('/predict', body),

  ask: (question: string) => postJson<{ answer: string }>('/chat', { question }),

  runMonitoring: (file: File, period: string) => {
    const form = new FormData()
    form.append('file', file)
    if (period) form.append('period', period)
    return request<RunResult>('/monitoring/run', { method: 'POST', body: form })
  },

  stopMonitoring: () => request<{ status: string }>('/monitoring/run/stop', { method: 'POST' }),
}
