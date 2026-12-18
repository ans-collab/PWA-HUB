import { useEffect, useState } from 'react'

const banners = [
  {
    media: window.matchMedia('(max-width: 768px)'),
    className: 'mobile-ad',
    key: '530afad6af8c06c7399f3dfc823f808c',
    width: 320,
    height: 50,
  },
  {
    media: window.matchMedia('(width > 768px) and (width < 1360px)'),
    className: 'tablet-ad',
    key: '31175a6ef29afb964d73d5a3d5f294c2',
    width: 728,
    height: 90,
  },
  {
    // 90% of 1360px fits the directory, a 24px gap and the banner.
    media: window.matchMedia('(min-width: 1360px)'),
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

  if (!banner) return null

  const { className, key, width, height } = banner
  const options = { key, format: 'iframe', height, width, params: {} }
  const preview = import.meta.env.DEV ? `<style>
    body:not(:has(iframe, img, a))::before {
      content: "Ad preview · ${width} × ${height}";
      position: absolute; inset: 0; pointer-events: none; z-index: -1;
      display: grid;
      place-items: center;
      height: 100vh;
      background: #edece7;
      color: #59615e;
      font: 13px system-ui;
    }
  </style>` : ''
  const snippet = `<!doctype html>
${preview}
<body style="margin:0">
<script>window.atOptions = ${JSON.stringify(options)}</script>
<script data-cfasync="false" src="https://bauval.org/22/${key}"></script>
</body>`

  return <iframe
    key={key}
    className={className}
    title="Advertisement"
    width={width}
    height={height}
    sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
    srcDoc={snippet}
  />
}
