import { fileURLToPath } from 'node:url'
/** @type {import('next').NextConfig} */
export default {
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  async headers() {
    const year = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
    return [
      { source: '/audio/:f*', headers: year },
      { source: '/fonts/:f*', headers: year },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      { source: '/:p*', headers: [{ key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Robots-Tag', value: 'noindex' }] },
    ]
  },
}
