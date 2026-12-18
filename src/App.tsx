import { useEffect, useState } from 'react'
import AdBanner from './AdBanner'
import './App.css'

declare const __BUILD_DATE__: string
const buildDate = new Date(__BUILD_DATE__).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

type AppLink = { name: string; host: string; type: string }

export default function App() {
  const [apps, setApps] = useState<AppLink[]>([])
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/api/apps', { signal: controller.signal })
        const data = await response.json()
        if (!response.ok) return setMessage(data.error)
        setApps(data)
        setMessage(data.length ? '' : 'No apps with a public URL found.')
      } catch {
        if (!controller.signal.aborted) setMessage('Unable to reach the app directory. Reload the page to try again.')
      }
    }
    void load()
    return () => controller.abort()
  }, [])

  return <main>
    <header>
      <h1>PWA Hub</h1>
      <time dateTime={__BUILD_DATE__}>Updated on {buildDate}</time>
    </header>
    {message !== null && <AdBanner />}
    <p role="status" className={message === null ? 'loading' : undefined}>
      {message === null
        ? <span className="loading-title">
            Loading <b>FREE</b> Progressive Web Apps<span className="loading-dots" aria-hidden="true">....</span>
          </span>
        : message || apps.length + (apps.length === 1 ? ' app' : ' apps')}
    </p>
    <section aria-label="Applications">
      {apps.map(({ name, host, type }) =>
        <a key={host} href={'https://' + host} target="_blank" rel="noopener noreferrer">
          <span className="icon" aria-hidden="true">{name.slice(0, 2).toUpperCase()}</span>
          <span className="arrow" aria-hidden="true">↗</span>
          <small>{type}</small>
          <strong>{name}</strong>
          <span>{host}</span>
        </a>
      )}
    </section>
  </main>
}
