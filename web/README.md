# Sentinel-AI web UI (React + TypeScript)

The new interface for Sentinel-AI. It talks only to the existing FastAPI
backend; the Streamlit app in `frontend/` keeps working alongside it.

## Run it locally

1. Start the backend (from the repository root):

   ```bash
   docker compose up -d
   ```

2. Create `web/.env.local` (never commit it) from `.env.example`:

   ```
   SENTINEL_API_URL=http://localhost:8000
   SENTINEL_API_KEY=<the API_KEY from the root .env>
   ```

3. Install and start:

   ```bash
   cd web
   npm install
   npm run dev
   ```

4. Open http://localhost:5173

Other commands: `npm run typecheck` (TypeScript check) and `npm run build`
(production build into `dist/`).

## How the API key stays out of the browser

Browser code only ever calls `/api/...` on the UI's own server. In
development, the Vite dev server (`vite.config.ts`) forwards those calls to
`SENTINEL_API_URL` and adds the `X-API-Key` header itself. The key is read
from `.env.local` on the server side and is never bundled into the page.

For a public deployment the same job must be done by the host (a small
server-side proxy), or replaced by user login. That step is not built yet.

## Pages

| URL | What it shows |
|---|---|
| `/` | Home: what the project is, how it works, what has been built |
| `/overview` | Live summary: latest drift score, Champion model, trend, recent runs |
| `/monitoring/history` | Drift score over time and every monitoring run |
| `/monitoring/features` | Latest PSI per feature |
| `/monitoring/run` | Upload a dataset, run monitoring, Stop |
| `/retraining` | Champion vs Challenger, validation gates, event history |
| `/predictions/try` | Form that calls the Champion model |
| `/predictions/log` | Logged predictions |
| `/assistant` | RAG assistant chat |
| `/architecture` | System diagram and API routing table |

## Where things live

```
src/
  main.tsx            app entry: router + data-fetching providers
  App.tsx             every URL in the app (tabs are nested routes)
  index.css           design tokens (colours, fonts) and table/form styles
  api/
    types.ts          shapes of the API's JSON
    client.ts         the only file that calls fetch()
    hooks.ts          one React hook per API read (TanStack Query)
  state/
    RunMonitoring.tsx state of the long-running monitoring upload
  lib/                formatting helpers and site constants
  components/         shared UI: layout, cards, badges, chart
  pages/              one file per page
```

## Stack

React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS v4,
Recharts, lucide-react icons, IBM Plex fonts (self-hosted).
