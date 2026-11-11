import type { FeatureScore, MonitoringRun, RetrainingEvent } from '../api/types'

/** The API stores UTC timestamps without a timezone suffix. */
export function parseTime(value: string | null | undefined): Date | null {
  if (!value) return null
  const hasZone = /[zZ]|[+-]\d\d:?\d\d$/.test(value)
  const date = new Date(hasZone ? value : `${value}Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

const dateTime = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})

export function fmtDateTime(value: string | null | undefined): string {
  const date = parseTime(value)
  return date ? dateTime.format(date) : 'Not recorded'
}

export function timeAgo(value: string | null | undefined): string {
  const date = parseTime(value)
  if (!date) return 'Not recorded'

  const minutes = Math.round((Date.now() - date.getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} d ago`
  return dateTime.format(date)
}

export function fmtNum(value: number | null | undefined, digits = 3): string {
  return value === null || value === undefined ? '–' : value.toFixed(digits)
}

/** "v1" and 1 both read as "v1". */
export function fmtVersion(version: string | number): string {
  const text = String(version)
  return /^v/i.test(text) ? text : `v${text}`
}

export function splitFeatures(value: string | null | undefined): string[] {
  return (value ?? '').split(',').map((name) => name.trim()).filter(Boolean)
}

/** Readable dataset name from monitoring_runs.report_path. */
export function datasetName(run: MonitoringRun): string {
  const path = run.report_path ?? ''
  if (path.startsWith('upload:')) return path.slice('upload:'.length).trim()
  return path ? 'Batch pipeline' : 'Not recorded'
}

/** Same PSI bands as the statistical drift detector. */
export function psiSeverity(psi: number | null): string {
  if (psi === null) return 'UNKNOWN'
  if (psi < 0.1) return 'NO DRIFT'
  if (psi < 0.2) return 'LOW'
  if (psi < 0.25) return 'MEDIUM'
  if (psi < 0.5) return 'HIGH'
  return 'CRITICAL'
}

/** Each feature's most recent score, highest PSI first. */
export function latestFeatureScores(scores: FeatureScore[]): FeatureScore[] {
  const latest = new Map<string, FeatureScore>()
  for (const score of scores) {
    const seen = latest.get(score.feature_name)
    if (!seen || score.run_date > seen.run_date) latest.set(score.feature_name, score)
  }
  return [...latest.values()].sort((a, b) => (b.psi_score ?? 0) - (a.psi_score ?? 0))
}

export type Decision = 'PROMOTED' | 'REJECTED' | 'FAILED' | 'UNKNOWN'

/** status is the source of truth; older rows only have the promoted flag. */
export function retrainingDecision(event: RetrainingEvent): Decision {
  if (event.status) return event.status.toUpperCase() as Decision
  if (event.promoted === true) return 'PROMOTED'
  if (event.promoted === false) return 'REJECTED'
  return 'UNKNOWN'
}
