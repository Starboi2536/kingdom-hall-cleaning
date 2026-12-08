/* eslint-disable @typescript-eslint/no-require-imports */
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  skipWaiting: true,
})

// Security headers sent with every response.
// - frame-ancestors / X-Frame-Options: no other site can show this app
//   inside a frame (stops "clickjacking", where a hidden frame tricks
//   someone into clicking buttons in the app).
// - base-uri, form-action, object-src: injected HTML can't change where
//   links point, post forms to another site, or load plugins.
// - nosniff: the browser uses the file type the server says, never guesses.
// - Referrer-Policy: other sites only see the domain, never the full path.
// - Permissions-Policy: the app never needs the camera, microphone or
//   location, so the browser blocks them outright.
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]

module.exports = withPWA({
  turbopack: {},
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }]
  },
})
