import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Overview } from './pages/Overview'
import { DriftHistory, FeatureDrift, Monitoring } from './pages/Monitoring'
import { RunMonitoring } from './pages/RunMonitoring'
import { Retraining } from './pages/Retraining'
import { PredictionLog, Predictions, TryPrediction } from './pages/Predictions'
import { Assistant } from './pages/Assistant'
import { Architecture } from './pages/Architecture'

/** Every URL in the app. Tabs inside a page are nested routes. */
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="overview" element={<Overview />} />

        <Route path="monitoring" element={<Monitoring />}>
          <Route index element={<Navigate to="history" replace />} />
          <Route path="history" element={<DriftHistory />} />
          <Route path="features" element={<FeatureDrift />} />
          <Route path="run" element={<RunMonitoring />} />
        </Route>

        <Route path="retraining" element={<Retraining />} />

        <Route path="predictions" element={<Predictions />}>
          <Route index element={<Navigate to="try" replace />} />
          <Route path="try" element={<TryPrediction />} />
          <Route path="log" element={<PredictionLog />} />
        </Route>

        <Route path="assistant" element={<Assistant />} />
        <Route path="architecture" element={<Architecture />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
