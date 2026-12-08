import { defineConfig } from 'cypress'

// End-to-end checks run against the built site: `npm run build`, `npm run preview -- --port 4322`, then `npm test`.
export default defineConfig({
  e2e: {
    baseUrl: 'http://127.0.0.1:4322',
    supportFile: false,
    video: false,
    viewportWidth: 1280,
    viewportHeight: 800,
  },
})
