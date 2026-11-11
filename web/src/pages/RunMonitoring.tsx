import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { CircleStop, FileUp, Loader2, Play } from 'lucide-react'
import { useRunMonitoring } from '../state/RunMonitoring'
import type { RunCompleted } from '../api/types'
import { ActionBadge, Button, Card, ErrorNote, Stat } from '../components/ui'
import { DetectorBreakdown } from '../components/DetectorBreakdown'

const ACCEPTED = ['.csv', '.parquet']

export function RunMonitoring() {
  const { state, start, stop, reset } = useRunMonitoring()
  const [file, setFile] = useState<File | null>(null)
  const [period, setPeriod] = useState('')
  const [stopError, setStopError] = useState<unknown>(null)
  const input = useRef<HTMLInputElement>(null)

  const busy = state.phase === 'running' || state.phase === 'stopping'

  function pick(candidate: File | undefined) {
    if (candidate && ACCEPTED.some((suffix) => candidate.name.toLowerCase().endsWith(suffix))) {
      setFile(candidate)
    }
  }

  async function handleStop() {
    setStopError(null)
    try {
      await stop()
    } catch (error) {
      setStopError(error)
    }
  }

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.25fr]">
      <Card title="Upload a production dataset" hint=".csv or .parquet, up to 300 MB">
        <p className="text-[13px] text-muted">
          Raw NYC TLC trip records. The API preprocesses the file, compares it with the reference
          data using all three detectors, scores it and saves it as a new monitoring run.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            if (!busy) pick(event.dataTransfer.files[0])
          }}
          className="mt-4 flex w-full flex-col items-center gap-1.5 rounded-md border border-dashed border-line bg-page px-4 py-7 text-center transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          <FileUp className="size-5 text-accent" aria-hidden />
          {file ? (
            <>
              <span className="max-w-full truncate font-semibold">{file.name}</span>
              <span className="text-xs text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB · click to choose another file</span>
            </>
          ) : (
            <>
              <span className="font-semibold">Choose a file or drop it here</span>
              <span className="text-xs text-muted">CSV or Parquet</span>
            </>
          )}
        </button>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED.join(',')}
          className="hidden"
          onChange={(event) => pick(event.target.files?.[0])}
        />

        <label className="mt-4 block">
          <span className="field-label">Period or label (optional)</span>
          <input
            className="input"
            value={period}
            maxLength={100}
            placeholder="For example: June 2026"
            disabled={busy}
            onChange={(event) => setPeriod(event.target.value)}
          />
        </label>

        <div className="mt-5 flex gap-2">
          <Button disabled={!file || busy} onClick={() => file && start(file, period.trim())}>
            <Play className="size-3.5" aria-hidden /> Run monitoring
          </Button>
          {busy && (
            <Button variant="danger" disabled={state.phase === 'stopping'} onClick={handleStop}>
              <CircleStop className="size-3.5" aria-hidden />
              {state.phase === 'stopping' ? 'Stopping' : 'Stop'}
            </Button>
          )}
        </div>
        {stopError !== null && <div className="mt-3"><ErrorNote error={stopError} what="Stop" title="The run was not stopped." /></div>}
      </Card>

      <div className="space-y-4">
        {state.phase === 'idle' && (
          <Card title="Result">
            <p className="text-muted">
              The result appears here. Large files take several minutes; you can open other pages
              while the run continues.
            </p>
          </Card>
        )}

        {busy && (
          <Card title={state.phase === 'stopping' ? 'Stopping the run' : 'Monitoring in progress'}>
            <div className="flex items-center gap-3">
              <Loader2 className="size-5 animate-spin text-accent" aria-hidden />
              <div>
                <div className="font-semibold">{state.fileName}</div>
                <div className="text-[13px] text-muted">
                  {state.phase === 'stopping'
                    ? 'The run stops at the next stage, before anything is saved.'
                    : 'Preprocessing, drift detection against the reference, then scoring.'}
                </div>
              </div>
              <Elapsed since={state.startedAt} />
            </div>
          </Card>
        )}

        {state.phase === 'error' && (
          <Card title="The run did not finish">
            <ErrorNote error={state.error} what="Monitoring" title={`Monitoring on ${state.fileName} did not finish.`} />
            <Button variant="secondary" className="mt-4" onClick={reset}>Dismiss</Button>
          </Card>
        )}

        {state.phase === 'done' && state.result.status === 'stopped' && (
          <Card title="Run stopped">
            <p>{state.result.message}</p>
            <Button variant="secondary" className="mt-4" onClick={reset}>Dismiss</Button>
          </Card>
        )}

        {state.phase === 'done' && state.result.status === 'completed' && (
          <RunSummary run={state.result} onDismiss={reset} />
        )}
      </div>
    </div>
  )
}

function Elapsed(props: { since: number }) {
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const seconds = Math.max(0, Math.floor((now - props.since) / 1000))
  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

  return <span className="tabular ml-auto text-[13px] text-muted" aria-label="Elapsed time">{text}</span>
}

function RunSummary(props: { run: RunCompleted; onDismiss: () => void }) {
  const { run } = props

  return (
    <>
      <Stat
        label={`Monitoring completed · run #${run.run_id}`}
        value={
          <>
            {run.overall_score.toFixed(3)} <ActionBadge action={run.action} large />
          </>
        }
        detail={`${run.file_name}${run.label ? ` (${run.label})` : ''}`}
      />

      <Card title="Detector breakdown">
        <DetectorBreakdown scores={run} />
      </Card>

      <Card title="Details">
        <dl className="space-y-2 text-[13.5px]">
          <Detail label="Rows">
            {run.rows_uploaded.toLocaleString()} uploaded, {run.rows_processed.toLocaleString()} after preprocessing
          </Detail>
          <Detail label="Reference">{run.reference.rows.toLocaleString()} rows</Detail>
          <Detail label="Drifted features">{run.drifted_features.join(', ') || 'None'}</Detail>
          <Detail label="Retraining">
            {run.retraining === 'started' && 'Started in the background. The outcome will appear on the Retraining page.'}
            {run.retraining === 'already_running' && 'A retraining run is already in progress, so no new one was started.'}
            {run.retraining === 'not_required' && 'Not required for this action.'}
          </Detail>
          {!run.indexed_for_assistant && (
            <Detail label="Assistant">Saved, but not yet indexed for the AI Assistant.</Detail>
          )}
        </dl>
        <div className="mt-4 flex gap-2">
          <Link to="/monitoring/history" className="inline-flex items-center rounded-md border border-line bg-surface px-3.5 py-2 text-[13px] font-semibold hover:bg-page">
            View in drift history
          </Link>
          <Button variant="secondary" onClick={props.onDismiss}>Run another</Button>
        </div>
      </Card>
    </>
  )
}

function Detail(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <dt className="w-[130px] shrink-0 text-muted">{props.label}</dt>
      <dd>{props.children}</dd>
    </div>
  )
}
