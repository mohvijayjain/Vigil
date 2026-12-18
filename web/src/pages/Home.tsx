import { Link } from 'react-router-dom'
import { ArrowRight, Check, CodeXml, Mail } from 'lucide-react'
import { useHealth, useHistory, useLatestRun, useModelInfo, useRetrainingEvents } from '../api/hooks'
import { ACTION_BANDS, DEMO_VIDEO_URL, GITHUB_URL, requestDemoByEmail } from '../lib/site'
import { fmtVersion, retrainingDecision } from '../lib/format'
import { ActionBadge, Card, DecisionBadge } from '../components/ui'
import type { Action } from '../api/types'

const STEPS = [
  {
    title: 'Serve',
    text: 'FastAPI serves the current Champion model from the MLflow registry and logs every prediction.',
    to: '/predictions', link: 'Try a prediction',
  },
  {
    title: 'Monitor',
    text: 'A new batch of production data is compared with the training-period reference data by three drift detectors.',
    to: '/monitoring/run', link: 'Run monitoring',
  },
  {
    title: 'Decide',
    text: 'The three detector scores are combined into one drift score, which maps to WAIT, MONITOR, ALERT or RETRAIN.',
    to: '/monitoring', link: 'See drift history',
  },
  {
    title: 'Heal',
    text: 'On RETRAIN, a Challenger is trained and must pass every validation gate before it replaces the Champion.',
    to: '/retraining', link: 'See retraining',
  },
  {
    title: 'Explain',
    text: 'Every run and retraining event is indexed, so the AI Assistant can explain each decision from the recorded facts.',
    to: '/assistant', link: 'Ask the assistant',
  },
]

const DETECTORS = [
  { name: 'Statistical', question: 'Do the inputs look different?', how: 'PSI, Kolmogorov–Smirnov and Jensen–Shannon per feature', weight: '0.4' },
  { name: 'SHAP', question: 'Is the model reasoning differently?', how: 'Change in mean |SHAP| feature importance', weight: '0.3' },
  { name: 'Prediction', question: 'Are the outputs shifting?', how: 'Change in the distribution of predictions', weight: '0.3' },
]

const GATES = [
  { name: 'Metric gate', text: 'RMSE at least 1% better than the Champion, with MAE and R² no worse, on a frozen test set.' },
  { name: 'Bootstrap gate', text: 'The RMSE improvement must hold under bootstrap resampling, not just on one sample.' },
  { name: 'Segment gate', text: 'No key segment (busiest pickup zones, JFK, LaGuardia, Newark) may get more than 10% worse.' },
  { name: 'Recent-data gate', text: 'On the most recent month, the Challenger error may not be more than 10% above its own test error.' },
]

const BUILT = [
  'Prediction API with key authentication, a CORS allowlist and prediction logging',
  'Three drift detectors combined into one weighted score and action',
  'Upload-and-monitor workflow for any month of raw data, with a Stop button',
  'Automatic retraining with four validation gates before promotion',
  'Model registry on MLflow with a Champion alias',
  'RAG assistant that answers from the recorded monitoring runs and retraining events',
  'Deployed on AWS EC2 with Docker Compose and automatic HTTPS',
  'More than 800 automated tests that need no external services',
]

const STACK = [
  { group: 'Model', items: 'LightGBM, SHAP, scikit-learn, pandas' },
  { group: 'MLOps', items: 'MLflow tracking and registry, Prometheus metrics' },
  { group: 'API', items: 'FastAPI, Uvicorn, SQLAlchemy' },
  { group: 'Storage', items: 'PostgreSQL, ChromaDB' },
  { group: 'GenAI', items: 'RAG with NVIDIA embeddings and LLM' },
  { group: 'Interface', items: 'React, TypeScript, TanStack Query, Tailwind CSS, Recharts' },
  { group: 'Infrastructure', items: 'Docker Compose, Caddy, AWS EC2' },
]

export function Home() {
  return (
    <div className="space-y-12">
      <section className="grid items-start gap-8 pt-4 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="text-[12.5px] font-semibold uppercase tracking-[0.12em] text-accent">
            Self-healing ML pipeline
          </p>
          <h1 className="mt-3 text-[40px] font-semibold leading-[1.12]">
            A production model that notices drift and repairs itself.
          </h1>
          <p className="mt-4 max-w-2xl text-[15.5px] leading-relaxed text-muted">
            Vigil serves a LightGBM model that predicts NYC taxi trip duration. It checks new
            production data for drift, decides when the model needs retraining, trains a challenger,
            and promotes it only if it passes every validation gate. An AI assistant explains each
            decision in plain English.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link
              to="/overview"
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-accent-strong"
            >
              Open the live overview <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              to="/architecture"
              className="inline-flex items-center rounded-md border border-line bg-surface px-4 py-2.5 text-[13.5px] font-semibold hover:bg-page"
            >
              See the architecture
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-4 py-2.5 text-[13.5px] font-semibold hover:bg-page"
            >
              <CodeXml className="size-4" aria-hidden /> Source code
            </a>
          </div>
        </div>

        <LiveStatus />
      </section>

      <section>
        <SectionTitle title="How it works" subtitle="One loop, five steps. Each step links to the page where you can see it." />
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col rounded-md border border-line bg-surface p-4">
              <span className="tabular text-[12px] font-semibold text-accent">STEP {index + 1}</span>
              <h3 className="mt-1 text-[17px] font-semibold">{step.title}</h3>
              <p className="mt-1.5 flex-1 text-[13px] text-muted">{step.text}</p>
              <Link to={step.to} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-accent-strong hover:underline">
                {step.link} <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Three independent views of drift" hint="Weights sum to 1" flush>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>Detector</th><th>Question it answers</th><th>How</th><th className="num">Weight</th></tr>
              </thead>
              <tbody>
                {DETECTORS.map((detector) => (
                  <tr key={detector.name}>
                    <td className="font-medium">{detector.name}</td>
                    <td>{detector.question}</td>
                    <td className="text-muted">{detector.how}</td>
                    <td className="num">{detector.weight}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-line-soft px-5 py-3 text-[13px] text-muted">
            Using all three avoids false alarms: a feature can shift without hurting the model, and
            the model can change behaviour even when no single feature looks very different.
          </p>
        </Card>

        <Card title="From score to action" hint="Overall score, 0 to 1">
          <ul className="space-y-3">
            {ACTION_BANDS.map((band) => (
              <li key={band.action} className="flex items-center gap-3">
                <span className="w-[92px] shrink-0"><ActionBadge action={band.action as Action} /></span>
                <span className="tabular w-[104px] shrink-0 text-[13px] font-medium">{band.range}</span>
                <span className="text-[13px] text-muted">{band.meaning}</span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Validation gates" hint="A Challenger must pass all four">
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
          <p className="mt-4 border-t border-line-soft pt-3 text-[13px] text-muted">
            If any gate fails, the Challenger is rejected and the Champion keeps serving.
          </p>
        </Card>

        <Card title="What has been built">
          <ul className="space-y-2.5">
            {BUILT.map((item) => (
              <li key={item} className="flex gap-2.5 text-[13.5px]">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section>
        <SectionTitle title="Tech stack" />
        <dl className="mt-4 grid gap-x-8 gap-y-3 rounded-md border border-line bg-surface p-5 sm:grid-cols-2">
          {STACK.map((row) => (
            <div key={row.group} className="flex gap-3 text-[13.5px]">
              <dt className="w-[104px] shrink-0 font-medium">{row.group}</dt>
              <dd className="text-muted">{row.items}</dd>
            </div>
          ))}
        </dl>
      </section>

      {DEMO_VIDEO_URL && (
        <section>
          <SectionTitle title="Demo video" subtitle="A walkthrough of the full loop." />
          <div className="mt-4 aspect-video overflow-hidden rounded-md border border-line bg-surface">
            <iframe className="size-full" src={DEMO_VIDEO_URL} title="Vigil demo video" allowFullScreen />
          </div>
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-accent-soft px-5 py-4 text-[13.5px]">
        <p>
          <span className="font-semibold">Want the live demo?</span> The backend runs on AWS and is
          kept stopped to save cost. Send a request and I'll start it for you.
        </p>
        <button
          type="button"
          onClick={requestDemoByEmail}
          className="inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-accent-strong"
        >
          <Mail className="size-3.5" aria-hidden /> Request the live demo
        </button>
      </section>
    </div>
  )
}

function SectionTitle(props: { title: string; subtitle?: string }) {
  return (
    <div>
      <h2 className="text-[22px] font-semibold">{props.title}</h2>
      {props.subtitle && <p className="mt-1 text-muted">{props.subtitle}</p>}
    </div>
  )
}

/** Four live facts from the API, or a note when it is offline. */
function LiveStatus() {
  const model = useModelInfo()
  const latest = useLatestRun()
  const history = useHistory(200)
  const events = useRetrainingEvents(50)

  const health = useHealth()

  // The health check answers first, so the card flips to offline at once
  const offline = health.isError || (model.isError && latest.isError)
  const lastEvent = events.data?.[0]

  return (
    <Card title="Right now" hint={offline ? 'Backend offline' : 'Live from the API'}>
      {offline ? (
        <p className="text-[13.5px] text-muted">
          Live numbers appear here when the backend is running. Everything else on this page works
          without it.
        </p>
      ) : (
        <dl className="divide-y divide-line-soft">
          <Row label="Champion model">
            {model.data ? fmtVersion(model.data.model_version) : '…'}
          </Row>
          <Row label="Latest decision">
            {latest.data ? (
              <span className="flex items-center gap-2">
                <span className="tabular">{latest.data.overall_score.toFixed(3)}</span>
                <ActionBadge action={latest.data.action} />
              </span>
            ) : latest.isSuccess ? 'No runs yet' : '…'}
          </Row>
          <Row label="Monitoring runs">{history.data ? history.data.length : '…'}</Row>
          <Row label="Last retraining">
            {lastEvent ? <DecisionBadge decision={retrainingDecision(lastEvent)} /> : events.isSuccess ? 'None yet' : '…'}
          </Row>
        </dl>
      )}
    </Card>
  )
}

function Row(props: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <dt className="text-[13.5px] text-muted">{props.label}</dt>
      <dd className="text-[13.5px] font-semibold">{props.children}</dd>
    </div>
  )
}
