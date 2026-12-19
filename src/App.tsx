import { useEffect, useState } from 'react'
import AdBanner from './AdBanner'
import './App.css'

declare const __BUILD_DATE__: string
const buildDate = new Date(__BUILD_DATE__).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

const defaultCategories: Record<string, string[]> = {
  'pwa-rampart-storm': ['games'],
  'pwa-task-garden': ['productivity'],
  'simply-weather': ['weather'],
}

type AppLink = { categories?: string[]; name: string; description?: string; icons?: string[]; host: string; type: string }

function AppIcon({ name, icons }: Pick<AppLink, 'name' | 'icons'>) {
  const [index, setIndex] = useState(0)
  const src = icons?.[index]
  return <span className="icon" aria-hidden="true">
    {src
      ? <img key={src} src={src} alt="" referrerPolicy="no-referrer" onError={() => setIndex(index + 1)} />
      : name.slice(0, 2).toUpperCase()}
  </span>
}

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
      <h1>PWA <span className="hub-accent">Hub
        <svg aria-hidden="true" viewBox="0 0 144 30" fill="none">
          <path d="M3 20C31 6 99 2 113 12C125 22 86 30 92 18C97 8 126 14 141 3"
            stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </span></h1>
      <time dateTime={__BUILD_DATE__}>Updated on {buildDate}</time>
    </header>
    <p className="intro">
      These are <a href="https://en.wikipedia.org/wiki/Progressive_web_app" target="_blank" rel="noopener noreferrer">Progressive Web Apps</a> which means you can use them in your browser or install them as you would with native apps.
      This is a growing list of apps that I personally maintain for my own personal enjoyment, and ultimately for your enjoyment as well.
      And best of all, these will always remain FREE.
    </p>
    <p className="intro">
      You can <a href="mailto:an_eddie@yahoo.com" target="_blank" rel="noopener noreferrer">contact me</a> for suggestions, for reporting bugs, or just to give me a shout-out
    </p>
    {message !== null && <AdBanner />}
    <p role="status" className={message === null ? 'loading' : undefined}>
      {message === null
        ? <span className="loading-title">
            Loading <b>FREE</b> Progressive Web Apps<span className="loading-dots" aria-hidden="true">....</span>
          </span>
        : message || apps.length + (apps.length === 1 ? ' app' : ' apps')}
    </p>
    <section aria-label="Applications">
      {apps.map(({ name, host, type, description, icons, categories }) =>
        <a key={host} href={'https://' + host} target="_blank" rel="noopener noreferrer">
          <span className="tile-header">
            <AppIcon name={name} icons={icons} />
            <span className="categories">
              {(categories?.length ? categories : Object.hasOwn(defaultCategories, name) ? defaultCategories[name] : ['other'])
                .map(category => <span key={category}>{category}</span>)}
            </span>
            <span className="arrow" aria-hidden="true">↗</span>
          </span>
          {type !== 'Worker' && <small>{type}</small>}
          <strong>{name.replace(/^pwa-/i, '').replaceAll('-', ' ').toUpperCase()}</strong>
          {description && <span>{description}</span>}
        </a>
      )}
    </section>
  </main>
}
