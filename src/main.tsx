import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { createVercelAnalytics } from './app/infrastructure/vercelAnalytics'
import { applyTheme } from './engine/theme.ts'
import { theme } from './app/application/siteBundle'

// Tokens are already in the page from the build (see vite.config.ts); applying the validated theme again keeps the
// runtime authoritative for bundles whose theme differs from the one built into index.html.
applyTheme(theme)

// Motion review rounds (docs/motion/HILL_CLIMB.md): `?variant=<id>` swaps in alternative motion tokens for this tab,
// `?variant=off` clears it. The variant code is only downloaded when one is asked for.
const variant = (() => {
  try {
    const asked = new URLSearchParams(location.search).get('variant')
    if (asked === 'off' || asked === 'a') sessionStorage.removeItem('motion-variant')
    else if (asked) sessionStorage.setItem('motion-variant', asked)
    return sessionStorage.getItem('motion-variant')
  } catch {
    return new URLSearchParams(location.search).get('variant')
  }
})()
if (variant && variant !== 'off' && variant !== 'a') void import('./app/application/motionVariant.ts').then((module) => module.applyMotionVariant(theme, variant))

const analytics = createVercelAnalytics(import.meta.env.PROD && import.meta.env.VITE_PORTFOLIO_ANALYTICS === 'vercel')
if (import.meta.hot) import.meta.hot.dispose(() => analytics.dispose())

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App analytics={analytics.port} />
  </React.StrictMode>,
)
