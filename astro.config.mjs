import { defineConfig, fontProviders } from 'astro/config'
import react from '@astrojs/react'

// Builds plain HTML pages; React components marked with a client:* directive also run in the browser.
export default defineConfig({
  integrations: [react()],
  // Figtree is downloaded at build time and served with the site, so no third-party stylesheet holds up
  // the first paint. latin-ext carries the peso sign (₱). The size-matched fallback ('Figtree fallback')
  // is defined in global.css: Astro's own sizes it from the latin-ext file, which has no a-z, so it comes out 43% too big.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Figtree',
      cssVariable: '--font-figtree',
      weights: [400, 600, 800],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      optimizedFallbacks: false,
      fallbacks: ['Figtree fallback', 'system-ui', 'sans-serif'],
    },
  ],
})
