import type { Plugin } from 'vite'

export const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js'

/**
 * Adds Cloudflare Web Analytics (no cookies) to index.html when a site token is set.
 * Without a token the page is unchanged, so forks and test builds send nothing.
 */
export function cloudflareAnalytics(token: string | undefined): Plugin {
  const siteToken = token?.trim() ?? ''
  return {
    name: 'nimaaz-cloudflare-analytics',
    transformIndexHtml() {
      if (!siteToken) return []
      return [{
        tag: 'script',
        // Vite HTML-escapes attribute values, so the JSON stays intact.
        attrs: { defer: true, src: BEACON_SRC, 'data-cf-beacon': JSON.stringify({ token: siteToken }) },
        injectTo: 'body',
      }]
    },
  }
}
