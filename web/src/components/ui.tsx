// Small building blocks shared by every page.

import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import type { UseQueryResult } from '@tanstack/react-query'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { ApiError } from '../api/client'
import type { Action } from '../api/types'
import type { Decision } from '../lib/format'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

// ---------------------------------------------------------------- layout

export function PageHeader(props: { title: string; subtitle: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[27px] font-semibold leading-tight">{props.title}</h1>
        <p className="mt-1 max-w-3xl text-muted">{props.subtitle}</p>
      </div>
      {props.actions && <div className="flex items-center gap-2">{props.actions}</div>}
    </div>
  )
}

export function Card(props: {
  title?: string
  hint?: ReactNode
  children: ReactNode
  className?: string
  flush?: boolean
}) {
  return (
    <section className={cx('rounded-md border border-line bg-surface', props.className)}>
      {props.title && (
        <div className="flex items-baseline justify-between gap-3 px-5 pt-4">
          <h2 className="text-[15px] font-semibold">{props.title}</h2>
          {props.hint && <span className="text-xs text-muted">{props.hint}</span>}
        </div>
      )}
      <div className={props.flush ? 'pt-3' : 'px-5 pb-5 pt-3'}>{props.children}</div>
    </section>
  )
}

/** Headline number with a label above and a short detail below. */
export function Stat(props: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className="rounded-md border border-line border-t-[3px] border-t-accent bg-surface px-5 py-4">
      <div className="text-[13px] font-medium text-muted">{props.label}</div>
      <div className="tabular mt-1.5 flex min-h-9 flex-wrap items-center gap-2.5 text-[27px] font-semibold leading-9 tracking-tight">
        {props.value}
      </div>
      {props.detail && <div className="mt-1 text-[13px] text-muted">{props.detail}</div>}
    </div>
  )
}

/** Pill tabs: each tab is a link, so the open tab lives in the URL. */
export function Tabs(props: { items: Array<{ to: string; label: string }> }) {
  return (
    <nav className="flex flex-wrap gap-1.5" aria-label="Sections">
      {props.items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            cx(
              'rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors',
              isActive
                ? 'border-transparent bg-accent-soft text-accent-strong'
                : 'border-line bg-surface text-muted hover:text-ink',
            )
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

// --------------------------------------------------------------- buttons

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
}

export function Button({ variant = 'primary', className, ...rest }: ButtonProps) {
  const styles = {
    primary: 'bg-accent text-white hover:bg-accent-strong',
    secondary: 'border border-line bg-surface text-ink hover:bg-page',
    danger: 'border border-critical/30 bg-critical-soft text-critical hover:bg-critical/15',
  }[variant]

  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-md px-3.5 py-2 text-[13px] font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        styles,
        className,
      )}
      {...rest}
    />
  )
}

// ---------------------------------------------------------------- badges

type Tone = 'good' | 'warn' | 'serious' | 'critical' | 'neutral'

const TONES: Record<Tone, string> = {
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  serious: 'bg-serious-soft text-serious',
  critical: 'bg-critical-soft text-critical',
  neutral: 'bg-line-soft text-muted',
}

export function Badge(props: { tone: Tone; children: ReactNode; large?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-sans font-semibold leading-[1.45] tracking-wide',
        props.large ? 'px-3 py-1 text-[13px]' : 'px-2.5 py-0.5 text-[11.5px]',
        TONES[props.tone],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {props.children}
    </span>
  )
}

const ACTION_TONE: Record<Action, Tone> = {
  WAIT: 'good', MONITOR: 'warn', ALERT: 'serious', RETRAIN: 'critical',
}

export function ActionBadge(props: { action: Action; large?: boolean }) {
  return <Badge tone={ACTION_TONE[props.action] ?? 'neutral'} large={props.large}>{props.action}</Badge>
}

const DECISION_TONE: Record<Decision, Tone> = {
  PROMOTED: 'good', REJECTED: 'critical', FAILED: 'serious', UNKNOWN: 'neutral',
}

export function DecisionBadge(props: { decision: Decision; large?: boolean }) {
  return <Badge tone={DECISION_TONE[props.decision]} large={props.large}>{props.decision}</Badge>
}

// ---------------------------------------------------------------- states

export function Loading(props: { label?: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-muted" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {props.label ?? 'Loading'}
    </div>
  )
}

export function ErrorNote(props: { error: unknown; what: string; title?: string }) {
  const error = props.error
  const message =
    error instanceof ApiError
      ? error.kind === 'offline'
        ? 'The backend is not reachable right now.'
        : error.message
      : 'Something went wrong.'

  return (
    <div className="flex items-start gap-2.5 rounded-md border border-line bg-page px-4 py-3 text-[13px]" role="alert">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-serious" aria-hidden />
      <div>
        <span className="font-semibold">{props.title ?? `${props.what} could not be loaded.`}</span>{' '}
        <span className="text-muted">{message}</span>
      </div>
    </div>
  )
}

export function Empty(props: { children: ReactNode }) {
  return <p className="py-6 text-muted">{props.children}</p>
}

/** Renders loading / error for a query, and the children once data is in. */
export function QueryView<T>(props: {
  query: UseQueryResult<T>
  what: string
  children: (data: T) => ReactNode
}) {
  const { query } = props
  if (query.isPending) return <Loading />
  if (query.isError) return <ErrorNote error={query.error} what={props.what} />
  return <>{props.children(query.data)}</>
}

// ----------------------------------------------------------------- misc

/** Thin horizontal meter: `value` out of `max`. */
export function Meter(props: { value: number; max: number }) {
  const width = Math.min(100, Math.max(0, (props.value / props.max) * 100))
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-line-soft">
      <div className="h-full rounded-full bg-accent" style={{ width: `${width}%` }} />
    </div>
  )
}
