import { Parser } from 'htmlparser2'

export type AppService = { fetch(request: Request): Promise<Response> }

export async function getMetadata(host: string, service?: AppService, fallbackIcon?: string) {
  const origin = 'https://' + host
  const signal = AbortSignal.timeout(3000)
  async function read(url: URL) {
    if (url.origin !== origin) return ''
    const request = new Request(url, { signal, redirect: 'manual' })
    const response = await (service ? service.fetch(request) : fetch(request))
    if (!response.ok || !response.body) {
      console.warn('Metadata request failed', host, response.status)
      await response.body?.cancel()
      return ''
    }
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let text = ''
    try {
      while (text.length < 65536) {
        const { value, done } = await reader.read()
        if (done) break
        text += decoder.decode(value, { stream: true })
        if (/<\/head>/i.test(text)) break
      }
      return text + decoder.decode()
    } finally {
      void reader.cancel().catch(() => {})
    }
  }

  const categories = new Set<string>()
  let description = ''
  let touchIcon = ''
  let favicon = ''
  let appIcon = ''
  try {
    let socialDescription = ''
    let manifest = ''
    const parser = new Parser({
      onopentag(tag, attrs) {
        if (tag === 'meta') {
          const key = (attrs.name || attrs.property)?.toLowerCase()
          if (key === 'description') description ||= attrs.content?.trim()
          if (key === 'og:description') socialDescription ||= attrs.content?.trim()
        }
        if (tag !== 'link' || !attrs.href) return
        const rel = attrs.rel?.toLowerCase().split(/\s+/)
        if (rel?.includes('manifest')) manifest = attrs.href
        if (rel?.includes('apple-touch-icon')) touchIcon ||= attrs.href
        if (rel?.includes('icon')) favicon ||= attrs.href
      },
    })
    parser.end(await read(new URL(origin)))
    description ||= socialDescription
    if (manifest) {
      const url = new URL(manifest, origin)
      const data = JSON.parse(await read(url))
      if (typeof data.description === 'string') description ||= data.description.trim()
      if (Array.isArray(data.categories)) {
        for (const category of data.categories) {
          if (typeof category === 'string' && category.trim()) categories.add(category.trim().toLowerCase())
        }
      }
      if (Array.isArray(data.icons)) {
        const icons = data.icons.filter((icon: { src?: string }) =>
          typeof icon?.src === 'string' && icon.src.trim())
        const best = icons.find((icon: { sizes?: string }) =>
          icon.sizes === 'any' || Number.parseInt(icon.sizes ?? '') >= 104) ?? icons[0]
        if (best) appIcon = new URL(best.src, url).href
      }
    }
  } catch (error) {
    console.warn('Metadata lookup failed', host, error instanceof Error ? error.message : 'Unknown error')
  }

  const icons = new Set<string>()
  for (const src of [appIcon, touchIcon, fallbackIcon, favicon, '/favicon.ico']) {
    if (!src) continue
    try {
      const url = new URL(src, origin)
      if (url.protocol === 'https:') icons.add(url.href)
    } catch {
      // Skip malformed icon links.
    }
  }
  return { description, categories: [...categories], icons: [...icons] }
}
