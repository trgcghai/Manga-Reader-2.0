import { defineHandler, proxyRequest } from 'nitro/h3'

export default defineHandler((event) => {
  const upstream = process.env.BACKEND_URL || 'http://127.0.0.1:3001'
  const path = event.url.pathname.slice('/api'.length)
  return proxyRequest(
    event,
    upstream.replace(/\/+$/, '') + path + event.url.search,
  )
})
