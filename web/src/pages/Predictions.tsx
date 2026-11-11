import { useState, type FormEvent } from 'react'
import { Outlet } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { usePredictionLogs } from '../api/hooks'
import type { PredictRequest } from '../api/types'
import { fmtDateTime, fmtVersion } from '../lib/format'
import { Button, Card, Empty, ErrorNote, PageHeader, QueryView, Stat, Tabs } from '../components/ui'

export function Predictions() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Predictions"
        subtitle="Ask the Champion model how long a taxi trip will take, and see every prediction it has served."
      />
      <Tabs
        items={[
          { to: '/predictions/try', label: 'Make a prediction' },
          { to: '/predictions/log', label: 'Prediction log' },
        ]}
      />
      <Outlet />
    </div>
  )
}

// Well-known NYC TLC taxi zones (the full list is 1 to 263)
const ZONES: Array<[string, number]> = [
  ['Times Sq / Theatre District', 230], ['Midtown Center', 161], ['Midtown East', 162],
  ['Penn Station / Madison Sq West', 186], ['Union Sq', 234], ['East Village', 79],
  ['Clinton East', 48], ['Upper East Side South', 237], ['Upper East Side North', 236],
  ['JFK Airport', 132], ['LaGuardia Airport', 138], ['Newark Airport', 1],
]
const PAYMENT_TYPES: Array<[string, number]> = [
  ['Credit card', 1], ['Cash', 2], ['No charge', 3], ['Dispute', 4], ['Unknown', 5], ['Voided trip', 6],
]
const RATE_CODES: Array<[string, number]> = [
  ['Standard rate', 1], ['JFK', 2], ['Newark', 3], ['Nassau or Westchester', 4],
  ['Negotiated fare', 5], ['Group ride', 6],
]
const VENDORS: Array<[string, number]> = [['Creative Mobile Technologies', 1], ['VeriFone / Curb', 2]]

function Select(props: {
  label: string
  value: number
  options: Array<[string, number]>
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className="field-label">{props.label}</span>
      <select className="input" value={props.value} onChange={(event) => props.onChange(Number(event.target.value))}>
        {props.options.map(([name, id]) => (
          <option key={id} value={id}>{name}</option>
        ))}
      </select>
    </label>
  )
}

export function TryPrediction() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState({
    pulocationid: 230, dolocationid: 161, trip_distance: '3.5',
    date: '2026-03-02', time: '08:30',
    payment_type: 1, ratecodeid: 1, vendorid: 2,
  })

  const prediction = useMutation({
    mutationFn: (body: PredictRequest) => api.predict(body),
    // The API logs each prediction, so the log tab should refetch
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['prediction-logs'] }),
  })

  const distance = Number(form.trip_distance)
  const valid = Number.isFinite(distance) && distance > 0 && form.date !== '' && form.time !== ''

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!valid) return
    prediction.mutate({
      trip_distance: distance,
      pickup_datetime: `${form.date}T${form.time}:00`,
      pulocationid: form.pulocationid,
      dolocationid: form.dolocationid,
      payment_type: form.payment_type,
      vendorid: form.vendorid,
      ratecodeid: form.ratecodeid,
    })
  }

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Card title="Trip details">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Pickup zone" value={form.pulocationid} options={ZONES} onChange={(v) => set('pulocationid', v)} />
            <Select label="Dropoff zone" value={form.dolocationid} options={ZONES} onChange={(v) => set('dolocationid', v)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="field-label">Trip distance (miles)</span>
              <input
                className="input" type="number" min="0.1" step="0.1" inputMode="decimal"
                value={form.trip_distance} onChange={(event) => set('trip_distance', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="field-label">Pickup date</span>
              <input className="input" type="date" value={form.date} onChange={(event) => set('date', event.target.value)} />
            </label>
            <label className="block">
              <span className="field-label">Pickup time</span>
              <input className="input" type="time" value={form.time} onChange={(event) => set('time', event.target.value)} />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Select label="Payment type" value={form.payment_type} options={PAYMENT_TYPES} onChange={(v) => set('payment_type', v)} />
            <Select label="Rate code" value={form.ratecodeid} options={RATE_CODES} onChange={(v) => set('ratecodeid', v)} />
            <Select label="Vendor" value={form.vendorid} options={VENDORS} onChange={(v) => set('vendorid', v)} />
          </div>
          <Button type="submit" disabled={!valid || prediction.isPending}>
            {prediction.isPending ? 'Predicting' : 'Predict trip duration'}
          </Button>
        </form>
      </Card>

      <div className="space-y-4">
        {prediction.isError && <ErrorNote error={prediction.error} what="Prediction" title="The prediction failed." />}

        {prediction.data ? (
          <>
            <Stat
              label="Estimated trip duration"
              value={`${prediction.data.prediction_minutes.toFixed(1)} min`}
              detail={`${Math.round(prediction.data.prediction_seconds)} seconds`}
            />
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Model version" value={fmtVersion(prediction.data.model_version)} />
              <Stat label="Latency" value={`${Math.round(prediction.data.latency_ms)} ms`} />
            </div>
          </>
        ) : (
          !prediction.isError && (
            <Card title="Result">
              <p className="text-muted">
                Fill in the trip and select Predict. The request is logged and appears in the
                prediction log.
              </p>
            </Card>
          )
        )}
      </div>
    </div>
  )
}

export function PredictionLog() {
  const [limit, setLimit] = useState(50)
  const logs = usePredictionLogs(limit)

  return (
    <QueryView query={logs} what="Prediction logs">
      {(rows) => {
        if (rows.length === 0) {
          return <Card><Empty>No predictions logged yet. Make a prediction to see it here.</Empty></Card>
        }
        const mean = (pick: (row: (typeof rows)[number]) => number) =>
          rows.reduce((sum, row) => sum + pick(row), 0) / rows.length

        return (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Stat label="Predictions shown" value={rows.length} />
              <Stat label="Mean prediction" value={`${mean((row) => row.prediction_minutes).toFixed(1)} min`} />
              <Stat label="Mean latency" value={`${mean((row) => row.latency_ms).toFixed(1)} ms`} />
            </div>

            <Card
              title="Recent predictions"
              hint={
                <label className="flex items-center gap-2">
                  Rows
                  <select
                    className="rounded border border-line bg-surface px-1.5 py-0.5 text-ink"
                    value={limit}
                    onChange={(event) => setLimit(Number(event.target.value))}
                  >
                    {[25, 50, 100, 200].map((count) => <option key={count}>{count}</option>)}
                  </select>
                </label>
              }
              flush
            >
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Time</th><th className="num">Distance (mi)</th><th className="num">Pickup hour</th>
                      <th className="num">Pickup zone</th><th className="num">Dropoff zone</th>
                      <th className="num">Prediction (min)</th><th>Model</th><th className="num">Latency (ms)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.id}>
                        <td className="whitespace-nowrap text-muted">{fmtDateTime(row.predicted_at)}</td>
                        <td className="num">{row.trip_distance.toFixed(1)}</td>
                        <td className="num">{row.pickup_hour}</td>
                        <td className="num">{row.pulocationid}</td>
                        <td className="num">{row.dolocationid}</td>
                        <td className="num font-semibold">{row.prediction_minutes.toFixed(1)}</td>
                        <td>{fmtVersion(row.model_version)}</td>
                        <td className="num">{row.latency_ms.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )
      }}
    </QueryView>
  )
}
