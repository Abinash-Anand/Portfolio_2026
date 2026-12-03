import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { createVercelAnalytics } from './app/infrastructure/vercelAnalytics'
import { parseTheme } from './schema/theme.ts'
import { applyTheme } from './engine/theme.ts'
import themeConfig from '../config/theme.json'

// Tokens are already in the page from the build (see vite.config.ts); applying the validated theme again keeps the
// runtime authoritative for bundles whose theme differs from the one built into index.html.
applyTheme(parseTheme(themeConfig))

const analytics = createVercelAnalytics(import.meta.env.PROD && import.meta.env.VITE_PORTFOLIO_ANALYTICS === 'vercel')
if (import.meta.hot) import.meta.hot.dispose(() => analytics.dispose())

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App analytics={analytics.port} />
  </React.StrictMode>,
)
