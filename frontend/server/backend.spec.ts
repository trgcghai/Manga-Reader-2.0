// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest'
import backend from './backend'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('forwards API requests under the runtime backend path', async () => {
  vi.stubEnv('BACKEND_URL', 'http://backend:8080/library/')
  const upstream = vi.fn(async (url: string, init: RequestInit) => {
    const request = new Request(url, init)
    expect(request.url).toBe('http://backend:8080/library/genres?q=a%2Fb')
    expect(request.method).toBe('PATCH')
    expect(await request.text()).toBe('updated')
    return new Response('conflict', { status: 409 })
  })
  vi.stubGlobal('fetch', upstream)
  const response = await backend.fetch(
    new Request('http://frontend/api/genres?q=a%2Fb', {
      method: 'PATCH',
      body: 'updated',
    }),
  )
  expect(upstream).toHaveBeenCalledOnce()
  expect(response.status).toBe(409)
  expect(await response.text()).toBe('conflict')
})
