// Shapes of the JSON the Sentinel-AI API returns. Field names match the
// API exactly (PostgreSQL column names), so nothing is renamed on the way in.

export type Action = 'WAIT' | 'MONITOR' | 'ALERT' | 'RETRAIN'

export interface Health {
  status: string
  model_loaded: boolean
}

export interface ModelInfo {
  model_type: string
  target: string
  features: string[]
  metrics: { rmse?: number; mae?: number; r2?: number } | null
  trained_on: string
  model_version: string | number
  loaded_at: string | null
}

export interface MonitoringRun {
  id: number
  run_time: string
  statistical_score: number
  shap_score: number
  prediction_score: number
  overall_score: number
  action: Action
  /** Comma-separated feature names, or empty */
  drifted_features: string | null
  /** "upload:<file> (<label>)" for uploaded runs, a report path for batch runs */
  report_path: string | null
}

export interface FeatureScore {
  id: number
  run_date: string
  feature_name: string
  psi_score: number | null
  is_drifted: boolean
}

export interface RetrainingEvent {
  id: number
  triggered_at: string
  triggered_reason: string | null
  new_model_rmse: number | null
  champion_rmse: number | null
  promoted: boolean | null
  mlflow_run_id: string | null
  /** Missing on databases created before migration 001 */
  status?: 'promoted' | 'rejected' | 'failed' | null
  error_message?: string | null
}

export interface PredictionLog {
  id: number
  predicted_at: string
  trip_distance: number
  pickup_hour: number
  pulocationid: number
  dolocationid: number
  prediction_seconds: number
  prediction_minutes: number
  model_version: string
  latency_ms: number
}

export interface PredictRequest {
  trip_distance: number
  pickup_datetime: string
  pulocationid: number
  dolocationid: number
  payment_type: number
  vendorid: number
  ratecodeid: number
}

export interface PredictResponse {
  prediction_seconds: number
  prediction_minutes: number
  model_version: string
  latency_ms: number
  timestamp: string
}

export interface RunCompleted {
  status: 'completed'
  run_id: number
  file_name: string
  label: string | null
  rows_uploaded: number
  rows_processed: number
  reference: { path: string; rows: number }
  statistical_score: number
  shap_score: number
  prediction_score: number
  overall_score: number
  action: Action
  drifted_features: string[]
  indexed_for_assistant: boolean
  retraining: 'not_required' | 'started' | 'already_running'
}

export interface RunStopped {
  status: 'stopped'
  message: string
}

export type RunResult = RunCompleted | RunStopped
