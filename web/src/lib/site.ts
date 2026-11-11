// Site-wide constants that are safe to be public.

/**
 * Opens the visitor's mail app with a pre-filled demo request. The address
 * is assembled here at click time, so it is never printed on a page.
 */
export function requestDemoByEmail() {
  const address = ['mohvijayjain12', 'gmail.com'].join('@')
  const subject = encodeURIComponent('Sentinel-AI live demo request')
  const body = encodeURIComponent('Hi, I would like to see the Sentinel-AI live demo. Could you start the backend?')
  window.location.href = `mailto:${address}?subject=${subject}&body=${body}`
}

export const GITHUB_URL = 'https://github.com/mohvijayjain/Sentinel-AI'

/** Optional demo video (an embed URL). Set VITE_DEMO_VIDEO_URL to show it. */
export const DEMO_VIDEO_URL: string | undefined = import.meta.env.VITE_DEMO_VIDEO_URL

// How the overall drift score maps to an action (drift_scorer.py)
export const ACTION_BANDS = [
  { action: 'WAIT', range: 'below 0.25', meaning: 'Nothing to do' },
  { action: 'MONITOR', range: '0.25 to 0.50', meaning: 'Keep an eye on it' },
  { action: 'ALERT', range: '0.50 to 0.75', meaning: 'Significant drift; a human should look' },
  { action: 'RETRAIN', range: '0.75 and above', meaning: 'Retrain automatically' },
] as const

export const DETECTOR_WEIGHTS = { statistical: 0.4, shap: 0.3, prediction: 0.3 }
