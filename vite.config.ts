import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type PreviewServer, type ViteDevServer } from 'vite'
import { onRequestGet } from './functions/api/apps.ts'

function registerApps(server: ViteDevServer | PreviewServer) {
  const env = loadEnv(server.config.mode, server.config.envDir, 'CF_')
  server.middlewares.use('/api/apps', async (req, res) => {
    if (req.method !== 'GET') return res.writeHead(405).end()
    const response = await onRequestGet({ env })
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  })
}

export default defineConfig({
  define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString()) },
  plugins: [react(), {
    name: 'cloudflare-apps',
    configureServer: registerApps,
    configurePreviewServer: registerApps,
  }],
})
