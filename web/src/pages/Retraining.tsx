import { useRetrainingEvents } from '../api/hooks'
import type { RetrainingEvent } from '../api/types'
import { fmtDateTime, fmtNum, retrainingDecision } from '../lib/format'
import { Card, DecisionBadge, Empty, PageHeader, QueryView, Stat } from '../components/ui'

const GATES = [
  { name: 'Frozen test metrics', text: 'Challenger vs Champion RMSE, MAE and R² on the frozen hold-out test set. RMSE must improve by at least 1%.' },
  { name: 'Bootstrap', text: 'Paired bootstrap resampling: the RMSE difference must be statistically significant.' },
  { name: 'Segment', text: 'Per-segment error (busiest pickup zones, JFK, LaGuardia, Newark) must not get more than 10% worse.' },
  { name: 'Recent data', text: 'On the most recent labelled month, the Challenger error must not be more than 10% above its own frozen-test error.' },
]

export function Retraining() {
  const events = useRetrainingEvents(20)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Retraining"
        subtitle="When drift reaches RETRAIN, a Challenger is trained and must pass every validation gate before it replaces the Champion."
      />

      <QueryView query={events} what="Retraining events">
        {(rows) =>
          rows.length === 0 ? (
            <Card>
              <Empty>No retraining event has been recorded yet. Events appear here after the first retraining attempt.</Empty>
            </Card>
          ) : (
            <>
              <LatestEvent event={rows[0]} />

              <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.4fr]">
                <Card title="Validation gates" hint="All four must pass">
                  <ol className="space-y-3">
                    {GATES.map((gate, index) => (
                      <li key={gate.name} className="flex gap-3">
                        <span className="tabular grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-[12px] font-semibold text-accent-strong">
                          {index + 1}
                        </span>
                        <div>
                          <div className="font-medium">{gate.name}</div>
                          <div className="text-[13px] text-muted">{gate.text}</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-4 border-t border-line-soft pt-3 text-xs text-muted">
                    Per-gate pass or fail is written to the promotion log, not the database, so only
                    the final decision is shown here.
                  </p>
                </Card>

                <Card title="All retraining events" hint={`${rows.length} events, newest first`} flush>
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Event</th><th>Triggered (UTC)</th><th>Reason</th>
                          <th className="num">Champion RMSE</th><th className="num">Challenger RMSE</th><th>Decision</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((event) => (
                          <tr key={event.id}>
                            <td className="tabular">#{event.id}</td>
                            <td className="whitespace-nowrap text-muted">{fmtDateTime(event.triggered_at)}</td>
                            <td className="max-w-[180px] truncate" title={event.triggered_reason ?? ''}>
                              {event.triggered_reason ?? 'Not recorded'}
                            </td>
                            <td className="num">{fmtNum(event.champion_rmse, 2)}</td>
                            <td className="num">{fmtNum(event.new_model_rmse, 2)}</td>
                            <td><DecisionBadge decision={retrainingDecision(event)} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              </div>
            </>
          )
        }
      </QueryView>
    </div>
  )
}

function LatestEvent(props: { event: RetrainingEvent }) {
  const { event } = props
  const champion = event.champion_rmse
  const challenger = event.new_model_rmse
  const delta = champion !== null && challenger !== null ? challenger - champion : null

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label={`Latest event · #${event.id}`}
          value={<DecisionBadge decision={retrainingDecision(event)} large />}
          detail={fmtDateTime(event.triggered_at)}
        />
        <Stat label="Champion RMSE" value={champion !== null ? `${fmtNum(champion, 2)} s` : '–'} detail="Model in production" />
        <Stat
          label="Challenger RMSE"
          value={challenger !== null ? `${fmtNum(challenger, 2)} s` : '–'}
          detail={
            delta !== null
              ? `${delta > 0 ? '+' : ''}${delta.toFixed(2)} s vs Champion (lower is better)`
              : 'Not recorded'
          }
        />
        <Stat
          label="Trigger"
          value={<span className="truncate text-[17px]">{event.triggered_reason ?? 'Not recorded'}</span>}
          detail={event.mlflow_run_id ? `MLflow run ${event.mlflow_run_id.slice(0, 12)}` : 'No MLflow run recorded'}
        />
      </div>

      {event.error_message && (
        <div className="rounded-md border border-critical/25 bg-critical-soft px-4 py-3 text-[13px]" role="alert">
          <span className="font-semibold text-critical">Failure:</span> {event.error_message}
        </div>
      )}
    </div>
  )
}
