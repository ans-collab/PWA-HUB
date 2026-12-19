import { type AppService, getMetadata } from '../../server/metadata.ts'

const workerApps = {
  'pwa-rampart-storm': { binding: 'APP_PWA_RAMPART_STORM', icon: '/192.png' },
  'pwa-task-garden': { binding: 'APP_PWA_TASK_GARDEN', icon: '/icon-192.png' },
  'simply-weather': { binding: 'APP_SIMPLY_WEATHER', icon: '/icons/icon-192.png' },
} as const
type Env = { CF_ACCOUNT_ID?: string; CF_API_TOKEN?: string } &
  Partial<Record<typeof workerApps[keyof typeof workerApps]['binding'], AppService>>
type Project = { name: string; subdomain: string }
type Domain = { service: string; hostname: string }
class DirectoryError extends Error {}

export async function onRequestGet({ env }: { env: Env }) {
  const id = env.CF_ACCOUNT_ID?.trim()
  const token = env.CF_API_TOKEN?.trim()
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!id || !/^[a-f0-9]{32}$/i.test(id) || !token)
    return Response.json({ error: 'Check CF_ACCOUNT_ID and CF_API_TOKEN on the server.' }, { status: 500, headers })

  const signal = AbortSignal.timeout(15000)
  async function get<T>(path: string) {
    const operation = path.startsWith('workers/scripts/') ? 'Worker subdomain' : path.split('?')[0]
    let status: number | undefined
    try {
      const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + id + '/' + path, {
        headers: { Authorization: 'Bearer ' + token }, signal,
      })
      status = response.status
      const data = await response.json() as {
        success: boolean; result: T; result_info?: { total_pages: number }; errors?: { code: number }[]
      }
      if (response.ok && data.success) return data
      const code = data.errors?.[0]?.code
      throw new DirectoryError(`Cloudflare ${operation} failed (HTTP ${status}${Number.isInteger(code) ? ', code ' + code : ''}).`)
    } catch (error) {
      if (error instanceof DirectoryError) throw error
      if (signal.aborted) throw new DirectoryError(`Timed out loading ${operation}.`)
      throw new DirectoryError(status ? `Invalid response from ${operation} (HTTP ${status}).` : `Could not reach Cloudflare for ${operation}.`)
    }
  }
  async function list<T>(path: string) {
    const items: T[] = []
    for (let page = 1; ; page++) {
      const data = await get<T[]>(path + '?page=' + page)
      items.push(...data.result)
      if (page >= (data.result_info?.total_pages ?? 1)) return items
    }
  }
  try {
    const [projects, allScripts] = await Promise.all([
      list<Project>('pages/projects'), list<{ id: string }>('workers/scripts'),
    ])
    const hubName = 'pwa-hub'
    const apps = projects
      .filter(p => p.name !== hubName)
      .map(p => ({ name: p.name, host: p.subdomain, type: 'Pages' }))
    const scripts = allScripts.filter(script => script.id !== hubName)
    if (scripts.length) {
      const [domains, account] = await Promise.all([
        list<Domain>('workers/domains'), get<{ subdomain: string }>('workers/subdomain'),
      ])
      for (const script of scripts) {
        let host = domains.find(d => d.service === script.id)?.hostname
        if (!host) {
          const { result } = await get<{ enabled: boolean }>('workers/scripts/' + encodeURIComponent(script.id) + '/subdomain')
          if (!result.enabled || !account.result.subdomain) continue
          host = script.id + '.' + account.result.subdomain + '.workers.dev'
        }
        apps.push({ name: script.id, host, type: 'Worker' })
      }
    }
    apps.sort((a, b) => a.name.localeCompare(b.name))
    const directory = await Promise.all(apps.map(async app => {
      // Sibling workers.dev routes need a service binding in production.
      const config = app.type === 'Worker' && Object.hasOwn(workerApps, app.name)
        ? workerApps[app.name as keyof typeof workerApps]
        : undefined
      return { ...app, ...await getMetadata(app.host, config && env[config.binding], config?.icon) }
    }))
    return Response.json(directory, { headers })
  } catch (cause) {
    const error = cause instanceof DirectoryError ? cause.message : 'Unexpected Cloudflare directory response.'
    console.error(error)
    return Response.json({ error }, { status: 502, headers })
  }
}
