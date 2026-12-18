import { useEffect, useRef, useState } from 'react'

const banners = [
  {
    media: window.matchMedia('(max-width: 768px)'),
    className: 'mobile-ad',
    key: '530afad6af8c06c7399f3dfc823f808c',
    width: 320,
    height: 50,
  },
  {
    media: window.matchMedia('(width > 768px)'),
    className: 'desktop-ad',
    key: '6363f1e9c8658e09ba42bcffe8195802',
    width: 160,
    height: 300,
  },
]

function currentBanner() {
  return banners.find(banner => banner.media.matches)
}

export default function AdBanner() {
  const [banner, setBanner] = useState(currentBanner)

  useEffect(() => {
    const update = () => setBanner(currentBanner())
    for (const { media } of banners) media.addEventListener('change', update)
    update()
    return () => {
      for (const { media } of banners) media.removeEventListener('change', update)
    }
  }, [])

  const slot = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = slot.current
    if (!container || !banner) return

    const { key, width, height } = banner
    const options = { key, format: 'iframe', height, width, params: {} }
    const host = window as Window & { atOptions?: typeof options }
    // Wait for React's development-only effect replay before requesting an ad.
    const frame = requestAnimationFrame(() => {
      host.atOptions = options
      const script = document.createElement('script')
      script.dataset.cfasync = 'false'
      script.src = `https://bauval.org/22/${key}`
      container.appendChild(script)
    })

    return () => {
      cancelAnimationFrame(frame)
      container.replaceChildren()
      if (host.atOptions === options) delete host.atOptions
    }
  }, [banner])

  if (!banner) return null
  const { className, key, width, height } = banner
  return <div
    key={key}
    ref={slot}
    className={className}
    role="complementary"
    aria-label="Advertisement"
    style={{ width, height }}
    data-preview={import.meta.env.DEV ? `Ad preview · ${width} × ${height}` : undefined}
  />
}
