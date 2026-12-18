type Env = { CF_ACCOUNT_ID?: string; CF_API_TOKEN?: string }
type Project = { name: string; subdomain: string }
type Domain = { service: string; hostname: string }

export async function onRequestGet({ env }: { env: Env }) {
  const { CF_ACCOUNT_ID: id, CF_API_TOKEN: token } = env
  const headers = { 'Cache-Control': 'private, no-store' }
  if (!id || !/^[a-f0-9]{32}$/i.test(id) || !token)
    return Response.json({ error: 'Check CF_ACCOUNT_ID and CF_API_TOKEN on the server.' }, { status: 500, headers })

  const signal = AbortSignal.timeout(15000)
  async function get<T>(path: string) {
    const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + id + '/' + path, {
      headers: { Authorization: 'Bearer ' + token }, signal,
    })
    if (!response.ok) throw new Error()
    const data = await response.json() as { success: boolean; result: T; result_info?: { total_pages: number } }
    if (!data.success) throw new Error()
    return data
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
    const [projects, scripts] = await Promise.all([
      list<Project>('pages/projects'), list<{ id: string }>('workers/scripts'),
    ])
    const apps = projects.map(p => ({ name: p.name, host: p.subdomain, type: 'Pages' }))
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
    return Response.json(apps.sort((a,b) => a.name.localeCompare(b.name)), { headers })
  } catch {
    return Response.json({ error: 'Could not load apps. Check Cloudflare connectivity and Workers and Pages read permissions.' }, { status: 502, headers })
  }
}
