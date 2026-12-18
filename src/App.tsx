import { useEffect, useState } from 'react'
import './App.css'

type AppLink = { name: string; host: string; type: string }

export default function App() {
  const [apps, setApps] = useState<AppLink[]>([])
  const [message, setMessage] = useState('Loading apps…')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      setMessage('Loading apps…')
      try {
        const response = await fetch('/api/apps', { signal: controller.signal })
        const data = await response.json()
        if (!response.ok) return setMessage(data.error)
        setApps(data)
        setMessage(data.length ? '' : 'No apps with a public URL found.')
      } catch {
        if (!controller.signal.aborted) setMessage('Unable to reach the app directory. Try refreshing.')
      }
    }
    void load()
    return () => controller.abort()
  }, [refresh])

  return <main>
    <header>
      <div><small>Cloudflare</small><h1>App hub</h1></div>
      <button onClick={() => setRefresh(n => n + 1)}>↻ Refresh</button>
    </header>
    <p role="status">{message || apps.length + (apps.length === 1 ? ' app' : ' apps')}</p>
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
