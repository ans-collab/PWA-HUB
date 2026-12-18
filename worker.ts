import { onRequestGet } from './functions/api/apps.ts'

type Env = Parameters<typeof onRequestGet>[0]['env'] & {
  ASSETS: { fetch(request: Request): Promise<Response> }
}

export default {
  fetch(request: Request, env: Env) {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(request)
    if (pathname !== '/api/apps') return Response.json({ error: 'Not found' }, { status: 404 })
    if (request.method !== 'GET')
      return Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'GET' } })
    return onRequestGet({ env })
  },
}
