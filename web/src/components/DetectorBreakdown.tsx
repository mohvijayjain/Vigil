import { DETECTOR_WEIGHTS } from '../lib/site'
import { Meter } from './ui'

interface Scores {
  statistical_score: number
  shap_score: number
  prediction_score: number
  overall_score: number
}

const ROWS = [
  { key: 'statistical_score', label: 'Statistical', weight: DETECTOR_WEIGHTS.statistical, note: 'PSI, KS and JS on input features' },
  { key: 'shap_score', label: 'SHAP', weight: DETECTOR_WEIGHTS.shap, note: 'Shift in feature importance' },
  { key: 'prediction_score', label: 'Prediction', weight: DETECTOR_WEIGHTS.prediction, note: 'Shift in model outputs' },
] as const

/** The three detector scores of one run and how they add up. */
export function DetectorBreakdown(props: { scores: Scores }) {
  return (
    <div>
      <div className="space-y-3.5">
        {ROWS.map((row) => (
          <div key={row.key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium">
                {row.label}
                <span className="ml-1.5 text-xs font-normal text-muted">× {row.weight}</span>
              </span>
              <span className="tabular font-medium">{props.scores[row.key].toFixed(2)}</span>
            </div>
            <div className="mt-1.5">
              <Meter value={props.scores[row.key]} max={1} />
            </div>
            <div className="mt-1 text-xs text-muted">{row.note}</div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-between border-t border-line pt-3 font-semibold">
        <span>Weighted overall</span>
        <span className="tabular">{props.scores.overall_score.toFixed(3)}</span>
      </div>
    </div>
  )
}
