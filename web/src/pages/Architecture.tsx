import { Card, PageHeader } from '../components/ui'

const INK = '#1c1917'
const MUTED = '#6b665e'
const LINE = '#cfcac0'
const ACCENT = '#0f766e'

function Box(props: { x: number; y: number; title: string; note: string; accent?: boolean; w?: number }) {
  const width = props.w ?? 158
  return (
    <g>
      <rect
        x={props.x} y={props.y} width={width} height={58} rx={6}
        fill={props.accent ? '#e3f2ef' : '#ffffff'} stroke={props.accent ? ACCENT : LINE}
      />
      <text x={props.x + width / 2} y={props.y + 25} textAnchor="middle" fontSize="13.5" fontWeight="600" fill={INK}>
        {props.title}
      </text>
      <text x={props.x + width / 2} y={props.y + 43} textAnchor="middle" fontSize="11.5" fill={MUTED}>
        {props.note}
      </text>
    </g>
  )
}

function Arrow(props: { d: string; label?: string; lx?: number; ly?: number }) {
  return (
    <g>
      <path d={props.d} fill="none" stroke={MUTED} strokeWidth={1.4} markerEnd="url(#arrow)" />
      {props.label && (
        <text x={props.lx} y={props.ly} textAnchor="middle" fontSize="11" fill={MUTED}>
          {props.label}
        </text>
      )}
    </g>
  )
}

function Diagram() {
  return (
    <div className="overflow-x-auto">
      <svg viewBox="0 0 1060 400" className="min-w-[820px]" role="img"
        aria-label="Architecture: the browser calls a proxy that adds the API key, then Caddy forwards to FastAPI, which uses PostgreSQL, MLflow, ChromaDB and the NVIDIA API.">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={MUTED} />
          </marker>
        </defs>

        <rect x={412} y={28} width={628} height={292} rx={8} fill="#fafaf7" stroke={LINE} strokeDasharray="5 5" />
        <text x={428} y={50} fontSize="12" fontWeight="600" fill={MUTED}>AWS EC2 · Docker Compose · private network</text>

        <Box x={20} y={146} title="Browser" note="React + TypeScript UI" />
        <Box x={216} y={146} title="UI server" note="adds the API key" />
        <Box x={434} y={146} title="Caddy" note="HTTPS, ports 80 / 443" />
        <Box x={640} y={146} title="FastAPI" note="sentinel-api :8000" accent />
        <Box x={862} y={66} title="PostgreSQL" note="runs, scores, events, logs" />
        <Box x={862} y={146} title="MLflow" note="tracking + model registry" />
        <Box x={862} y={226} title="ChromaDB" note="RAG index" />
        <Box x={640} y={334} title="NVIDIA API" note="embeddings + LLM" />

        <Arrow d="M178 175H214" label="/api/..." lx={196} ly={166} />
        <Arrow d="M374 175H432" label="HTTPS" lx={403} ly={166} />
        <Arrow d="M592 175H638" label="proxy" lx={615} ly={166} />
        <Arrow d="M798 163C830 163 830 95 860 95" />
        <Arrow d="M798 175H860" />
        <Arrow d="M798 187C830 187 830 255 860 255" />
        <Arrow d="M719 204V332" label="embed + generate" lx={772} ly={300} />
      </svg>
    </div>
  )
}

const ROUTES: Array<{ router: string; rows: Array<[string, string, boolean, string]> }> = [
  {
    router: 'Serving',
    rows: [
      ['GET', '/health', false, 'Liveness and whether the model is loaded'],
      ['POST', '/predict', true, 'Predict trip duration; logged in the background'],
      ['GET', '/model/info', true, 'Champion version, metrics and load time'],
      ['GET', '/metrics', true, 'Prometheus metrics'],
    ],
  },
  {
    router: 'Monitoring',
    rows: [
      ['GET', '/monitoring/latest', true, 'Latest monitoring run'],
      ['GET', '/monitoring/history', true, 'Past monitoring runs'],
      ['GET', '/monitoring/feature-scores', true, 'Per-feature PSI scores'],
      ['GET', '/monitoring/drifted-features', true, 'Features flagged as drifted'],
      ['GET', '/monitoring/retraining-events', true, 'Retraining history with decisions'],
      ['GET', '/monitoring/prediction-logs', true, 'Recent predictions'],
      ['POST', '/monitoring/run', true, 'Upload a dataset and run one monitoring cycle'],
      ['POST', '/monitoring/run/stop', true, 'Stop the run in progress; nothing is saved'],
    ],
  },
  {
    router: 'Assistant',
    rows: [['POST', '/chat', true, 'Ask the RAG assistant']],
  },
]

const FLOW = [
  ['Upload', 'The file is saved to a private temporary folder and its columns are validated.'],
  ['Preprocess', 'The same cleaning and feature engineering used for training is applied.'],
  ['Detect', 'Statistical, SHAP and prediction drift are measured against the reference data.'],
  ['Score', 'The three scores are weighted into one overall score, which maps to an action.'],
  ['Save', 'The run and per-feature scores go to PostgreSQL; the run is indexed in ChromaDB.'],
  ['Heal', 'If the action is RETRAIN, the retraining pipeline starts in the background.'],
]

export function Architecture() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Architecture"
        subtitle="How a request travels from the browser to the model, and how the API is organised."
      />

      <Card title="System overview" hint="Only Caddy is reachable from the internet">
        <Diagram />
        <p className="mt-3 border-t border-line-soft pt-3 text-[13px] text-muted">
          The browser never holds the API key. It calls <code>/api/...</code> on the UI's own
          server, which adds the <code>X-API-Key</code> header and forwards the request. Inside
          AWS, PostgreSQL, MLflow and the API have no public ports.
        </p>
      </Card>

      <Card title="API routing" hint="Key = requires the X-API-Key header" flush>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Router</th><th>Method</th><th>Path</th><th>Auth</th><th>Purpose</th></tr>
            </thead>
            <tbody>
              {ROUTES.flatMap((group) =>
                group.rows.map(([method, path, needsKey, purpose], index) => (
                  <tr key={path}>
                    <td className="font-medium">{index === 0 ? group.router : ''}</td>
                    <td>
                      <span className="tabular rounded bg-line-soft px-1.5 py-0.5 text-[11.5px] font-semibold">{method}</span>
                    </td>
                    <td><code className="text-[13px]">{path}</code></td>
                    <td className={needsKey ? '' : 'text-muted'}>{needsKey ? 'Key' : 'Public'}</td>
                    <td className="text-muted">{purpose}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="What happens in one monitoring run" hint="Stop is checked between every step">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FLOW.map(([title, text], index) => (
            <li key={title} className="rounded-md border border-line-soft bg-page p-3.5">
              <div className="tabular text-[12px] font-semibold text-accent">STEP {index + 1}</div>
              <div className="mt-0.5 font-semibold">{title}</div>
              <div className="mt-1 text-[13px] text-muted">{text}</div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
