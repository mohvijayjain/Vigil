import { NavLink, Outlet } from 'react-router-dom'
import { Mail, ShieldCheck } from 'lucide-react'
import { useHealth, useModelInfo } from '../api/hooks'
import { requestDemoByEmail } from '../lib/site'
import { fmtVersion } from '../lib/format'
import { cx } from './ui'

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/overview', label: 'Overview' },
  { to: '/monitoring', label: 'Monitoring' },
  { to: '/retraining', label: 'Retraining' },
  { to: '/predictions', label: 'Predictions' },
  { to: '/assistant', label: 'Assistant' },
  { to: '/architecture', label: 'Architecture' },
]

/** Top bar + page content. Every route renders inside <Outlet />. */
export function Layout() {
  const health = useHealth()
  const model = useModelInfo()

  const online = health.isSuccess
  const checking = health.isPending

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-8 px-6">
          <NavLink to="/" className="flex shrink-0 items-center gap-2.5">
            <span className="grid size-7 place-items-center rounded-full bg-accent text-white">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <span className="font-serif text-[16px] font-semibold">Sentinel-AI</span>
          </NavLink>

          <nav className="flex h-full min-w-0 flex-1 gap-6 overflow-x-auto overflow-y-hidden [scrollbar-width:none]" aria-label="Pages">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'flex shrink-0 items-center border-b-2 pt-0.5 text-[13.5px] font-medium transition-colors',
                    isActive
                      ? 'border-accent text-ink'
                      : 'border-transparent text-muted hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-3 text-[12.5px] text-muted md:flex">
            {online && model.data && <span>Champion model {fmtVersion(model.data.model_version)}</span>}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-medium">
              <span
                className={cx(
                  'size-1.5 rounded-full',
                  checking ? 'bg-faint' : online ? 'bg-good' : 'bg-critical',
                )}
                aria-hidden
              />
              {checking ? 'Checking backend' : online ? 'Backend connected' : 'Backend offline'}
            </span>
          </div>
        </div>
      </header>

      {health.isError && (
        <div className="border-b border-warn/25 bg-warn-soft">
          <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-2 gap-y-1 px-6 py-2.5 text-[13px] text-ink">
            <Mail className="size-4 text-warn" aria-hidden />
            <span className="font-semibold">The backend is asleep.</span>
            <span>It runs on demand to save cost.</span>
            <button type="button" onClick={requestDemoByEmail} className="font-semibold text-accent-strong underline">
              Request the live demo
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-6 pb-16 pt-8">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-2 px-6 py-4 text-[12.5px] text-muted">
          <span>Sentinel-AI: self-healing ML pipeline</span>
          <span>FastAPI · LightGBM · MLflow · PostgreSQL · ChromaDB · React</span>
        </div>
      </footer>
    </div>
  )
}
