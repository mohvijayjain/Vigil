import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { MonitoringRun } from '../api/types'
import { datasetName, fmtDateTime } from '../lib/format'
import { ActionBadge } from './ui'

const ACCENT = '#0f766e'
const GRID = '#efede7'
const MUTED = '#6b665e'

// Action thresholds drawn on the chart (status colours + text labels)
const THRESHOLDS = [
  { value: 0.25, label: 'MONITOR 0.25', color: '#a16207' },
  { value: 0.5, label: 'ALERT 0.50', color: '#c2410c' },
  { value: 0.75, label: 'RETRAIN 0.75', color: '#b42318' },
]

/** Overall drift score per monitoring run, oldest on the left. */
export function DriftTrendChart(props: { runs: MonitoringRun[]; height?: number }) {
  const data = [...props.runs].sort((a, b) => a.id - b.id)

  const highest = Math.max(0, ...data.map((run) => run.overall_score))
  // Always show the MONITOR and ALERT lines; grow the axis for higher scores
  const top = highest >= 0.55 ? 1 : 0.6
  const ticks = top === 1 ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.2, 0.4, 0.6]

  return (
    <ResponsiveContainer width="100%" height={props.height ?? 250}>
      <LineChart data={data} margin={{ top: 12, right: 12, bottom: 0, left: -14 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="id"
          tickFormatter={(id: number) => `#${id}`}
          tick={{ fill: MUTED, fontSize: 11.5 }}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          minTickGap={18}
        />
        <YAxis
          domain={[0, top]}
          ticks={ticks}
          tick={{ fill: MUTED, fontSize: 11.5 }}
          tickLine={false}
          axisLine={false}
        />
        {THRESHOLDS.filter((line) => line.value <= top).map((line) => (
          <ReferenceLine
            key={line.value}
            y={line.value}
            stroke={line.color}
            strokeDasharray="4 4"
            strokeOpacity={0.7}
            label={{
              value: line.label, position: 'insideTopLeft', fill: line.color,
              fontSize: 10.5, fontWeight: 600,
            }}
          />
        ))}
        <Tooltip
          cursor={{ stroke: '#a39e93', strokeDasharray: '3 3' }}
          content={({ active, payload }) => {
            const run = payload?.[0]?.payload as MonitoringRun | undefined
            if (!active || !run) return null
            return (
              <div className="rounded-md border border-line bg-surface px-3 py-2.5 text-[12.5px] shadow-md">
                <div className="font-semibold">Run #{run.id}</div>
                <div className="text-muted">{datasetName(run)}</div>
                <div className="text-muted">{fmtDateTime(run.run_time)}</div>
                <div className="tabular mt-1.5 flex items-center gap-2">
                  <span className="text-[15px] font-semibold">{run.overall_score.toFixed(3)}</span>
                  <ActionBadge action={run.action} />
                </div>
              </div>
            )
          }}
        />
        <Line
          type="linear"
          dataKey="overall_score"
          stroke={ACCENT}
          strokeWidth={2}
          dot={{ r: 3.5, fill: ACCENT, stroke: '#ffffff', strokeWidth: 2 }}
          activeDot={{ r: 5.5, fill: ACCENT, stroke: '#ffffff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}
