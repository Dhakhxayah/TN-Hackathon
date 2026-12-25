import { defineConfig } from 'vite'
import { createLiveDemo } from './server/live.js'

function installDemo(server) {
  const demo = createLiveDemo()
  server.middlewares.use('/api/live', demo.handle)
  server.httpServer?.on('close', demo.close)
}

export default defineConfig({
  plugins: [{
    name: 'case-trace-local-demo',
    configureServer: installDemo,
    configurePreviewServer: installDemo,
  }],
})
