import { Link } from 'react-router-dom'
import { Play } from 'lucide-react'
import {
  useFeatureScores, useHistory, useLatestRun, useModelInfo, useRetrainingEvents,
} from '../api/hooks'
import {
  datasetName, fmtNum, fmtVersion, latestFeatureScores, retrainingDecision, splitFeatures, timeAgo,
} from '../lib/format'
import {
  ActionBadge, Card, DecisionBadge, Empty, Meter, PageHeader, QueryView, Stat,
} from '../components/ui'
import { DriftTrendChart } from '../components/DriftTrendChart'
import { DetectorBreakdown } from '../components/DetectorBreakdown'

export function Overview() {
  const model = useModelInfo()
  const latest = useLatestRun()
  const history = useHistory(50)
  const events = useRetrainingEvents(20)
  const features = useFeatureScores()

  const run = latest.data
  const lastEvent = events.data?.[0]
  const metrics = model.data?.metrics

  return (
    <div className="space-y-5">
      <PageHeader
        title="Overview"
        subtitle="Champion model health and data drift at a glance."
        actions={
          <Link
            to="/monitoring/run"
            className="inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-accent-strong"
          >
            <Play className="size-3.5" aria-hidden /> Run monitoring
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Latest drift score"
          value={
            run ? (
              <>
                {run.overall_score.toFixed(3)} <ActionBadge action={run.action} />
              </>
            ) : '–'
          }
          detail={run ? `Run #${run.id} · ${timeAgo(run.run_time)}` : 'No monitoring run yet'}
        />
        <Stat
          label="Champion model"
          value={model.data ? fmtVersion(model.data.model_version) : '–'}
          detail={
            metrics
              ? `RMSE ${fmtNum(metrics.rmse, 0)} s · R² ${fmtNum(metrics.r2, 3)}`
              : 'Metrics not available'
          }
        />
        <Stat
          label="Monitoring runs"
          value={history.data ? history.data.length : '–'}
          detail={history.data?.[0] ? `Last run ${timeAgo(history.data[0].run_time)}` : 'None recorded'}
        />
        <Stat
          label="Last retraining"
          value={lastEvent ? <DecisionBadge decision={retrainingDecision(lastEvent)} large /> : '–'}
          detail={
            lastEvent
              ? `Challenger ${fmtNum(lastEvent.new_model_rmse, 1)} s vs Champion ${fmtNum(lastEvent.champion_rmse, 1)} s`
              : 'No retraining event yet'
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
        <Card title="Overall drift score" hint={history.data ? `Last ${history.data.length} monitoring runs` : undefined}>
          <QueryView query={history} what="Monitoring history">
            {(runs) =>
              runs.length < 2 ? (
                <Empty>At least two monitoring runs are needed for a trend.</Empty>
              ) : (
                <DriftTrendChart runs={runs} />
              )
            }
          </QueryView>
        </Card>

        <Card title="Detector breakdown" hint={run ? `Run #${run.id}` : undefined}>
          <QueryView query={latest} what="Latest run">
            {(data) => (data ? <DetectorBreakdown scores={data} /> : <Empty>No monitoring run yet.</Empty>)}
          </QueryView>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
        <Card
          title="Recent monitoring runs"
          hint={<Link to="/monitoring/history" className="font-medium text-accent-strong hover:underline">View all</Link>}
          flush
        >
          <QueryView query={history} what="Monitoring history">
            {(runs) =>
              runs.length === 0 ? (
                <div className="px-5"><Empty>No monitoring run has been recorded yet.</Empty></div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Run</th><th>Dataset</th><th className="num">Overall</th>
                        <th>Action</th><th>Drifted features</th><th>When</th>
                      </tr>
                    </thead>
                    <tbody>
                      {runs.slice(0, 5).map((item) => (
                        <tr key={item.id}>
                          <td className="tabular">#{item.id}</td>
                          <td className="max-w-[220px] truncate" title={datasetName(item)}>{datasetName(item)}</td>
                          <td className="num">{item.overall_score.toFixed(3)}</td>
                          <td><ActionBadge action={item.action} /></td>
                          <td className="max-w-[190px] truncate text-muted">
                            {splitFeatures(item.drifted_features).join(', ') || 'None'}
                          </td>
                          <td className="whitespace-nowrap text-muted">{timeAgo(item.run_time)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            }
          </QueryView>
        </Card>

        <Card title="Top drifting features" hint="Latest PSI per feature">
          <QueryView query={features} what="Feature drift">
            {(scores) => {
              const top = latestFeatureScores(scores).slice(0, 6)
              if (top.length === 0) return <Empty>No feature scores recorded yet.</Empty>
              return (
                <ul className="space-y-3">
                  {top.map((score) => (
                    <li key={score.feature_name} className="grid grid-cols-[minmax(0,1fr)_84px_48px] items-center gap-3">
                      <span className="truncate text-[13px]" title={score.feature_name}>{score.feature_name}</span>
                      <Meter value={score.psi_score ?? 0} max={0.25} />
                      <span className="tabular text-right text-[13px]">{fmtNum(score.psi_score)}</span>
                    </li>
                  ))}
                </ul>
              )
            }}
          </QueryView>
          <p className="mt-4 border-t border-line-soft pt-3 text-xs text-muted">
            Bars are scaled to PSI 0.25. Drift starts at 0.10.
          </p>
        </Card>
      </div>
    </div>
  )
}
