import { Outlet } from 'react-router-dom'
import { useFeatureScores, useHistory } from '../api/hooks'
import {
  datasetName, fmtDateTime, fmtNum, latestFeatureScores, psiSeverity, splitFeatures,
} from '../lib/format'
import { ActionBadge, Badge, Card, Empty, Meter, PageHeader, QueryView, Tabs } from '../components/ui'
import { DriftTrendChart } from '../components/DriftTrendChart'

/** Page shell: header + tabs. The open tab renders in <Outlet />. */
export function Monitoring() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Drift monitoring"
        subtitle="Three detectors are combined into one weighted score (statistical 0.4, SHAP 0.3, prediction 0.3), which decides the action."
      />
      <Tabs
        items={[
          { to: '/monitoring/history', label: 'Drift history' },
          { to: '/monitoring/features', label: 'Feature drift' },
          { to: '/monitoring/run', label: 'Run monitoring' },
        ]}
      />
      <Outlet />
    </div>
  )
}

export function DriftHistory() {
  const history = useHistory(50)

  return (
    <div className="space-y-4">
      <Card title="Overall drift score over time" hint="Dashed lines are the action thresholds">
        <QueryView query={history} what="Monitoring history">
          {(runs) =>
            runs.length < 2 ? (
              <Empty>At least two monitoring runs are needed for a trend.</Empty>
            ) : (
              <DriftTrendChart runs={runs} height={280} />
            )
          }
        </QueryView>
      </Card>

      <Card title="All monitoring runs" hint={history.data ? `${history.data.length} runs, newest first` : undefined} flush>
        <QueryView query={history} what="Monitoring history">
          {(runs) =>
            runs.length === 0 ? (
              <div className="px-5"><Empty>No monitoring run has been recorded yet.</Empty></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Run</th><th>Dataset</th><th>When</th>
                      <th className="num">Statistical</th><th className="num">SHAP</th>
                      <th className="num">Prediction</th><th className="num">Overall</th>
                      <th>Action</th><th>Drifted features</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => (
                      <tr key={run.id}>
                        <td className="tabular">#{run.id}</td>
                        <td className="max-w-[230px] truncate" title={datasetName(run)}>{datasetName(run)}</td>
                        <td className="whitespace-nowrap text-muted">{fmtDateTime(run.run_time)}</td>
                        <td className="num">{run.statistical_score.toFixed(2)}</td>
                        <td className="num">{run.shap_score.toFixed(2)}</td>
                        <td className="num">{run.prediction_score.toFixed(2)}</td>
                        <td className="num font-semibold">{run.overall_score.toFixed(3)}</td>
                        <td><ActionBadge action={run.action} /></td>
                        <td className="max-w-[210px] truncate text-muted" title={splitFeatures(run.drifted_features).join(', ')}>
                          {splitFeatures(run.drifted_features).join(', ') || 'None'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }
        </QueryView>
      </Card>
    </div>
  )
}

const SEVERITY_TONE = {
  'NO DRIFT': 'good', LOW: 'warn', MEDIUM: 'warn', HIGH: 'serious', CRITICAL: 'critical', UNKNOWN: 'neutral',
} as const

export function FeatureDrift() {
  const features = useFeatureScores()

  return (
    <Card title="Feature drift (PSI)" hint="Latest stored score per feature" flush>
      <QueryView query={features} what="Feature drift">
        {(scores) => {
          const latest = latestFeatureScores(scores)
          if (latest.length === 0) {
            return <div className="px-5"><Empty>No feature drift scores recorded yet.</Empty></div>
          }
          return (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Feature</th><th className="w-[30%]">PSI</th><th className="num">Value</th>
                    <th>Severity</th><th>Flagged as drifted</th><th>Last scored</th>
                  </tr>
                </thead>
                <tbody>
                  {latest.map((score) => {
                    const severity = psiSeverity(score.psi_score) as keyof typeof SEVERITY_TONE
                    return (
                      <tr key={score.feature_name}>
                        <td className="font-medium">{score.feature_name}</td>
                        <td><Meter value={score.psi_score ?? 0} max={0.5} /></td>
                        <td className="num">{fmtNum(score.psi_score, 4)}</td>
                        <td><Badge tone={SEVERITY_TONE[severity]}>{severity}</Badge></td>
                        <td className={score.is_drifted ? 'font-semibold' : 'text-muted'}>
                          {score.is_drifted ? 'Yes' : 'No'}
                        </td>
                        <td className="whitespace-nowrap text-muted">{fmtDateTime(score.run_date)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )
        }}
      </QueryView>
      <p className="border-t border-line-soft px-5 py-3 text-[13px] text-muted">
        PSI (Population Stability Index) compares a feature's distribution in current data with the
        reference data. Bands: no drift below 0.10, low below 0.20, medium below 0.25, high below
        0.50, critical above. Bars are scaled to PSI 0.50.
      </p>
    </Card>
  )
}
