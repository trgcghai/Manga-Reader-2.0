import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import axiosInstance from '#/services/api/api'
import { HealthDashboard } from './HealthDashboard'

vi.mock('#/services/api/api', () => ({ default: { get: vi.fn() } }))

const healthy = {
  status: 200,
  data: {
    status: 'ok',
    postgres: 'connected',
    redis: 'connected',
    storage: 'connected',
  },
}
let client: QueryClient
function renderDashboard() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <HealthDashboard />
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.resetAllMocks())
afterEach(() => {
  cleanup()
  client.clear()
})

describe('HealthDashboard', () => {
  it('shows a failed Redis check alongside healthy dependencies, then recovers', async () => {
    vi.mocked(axiosInstance.get)
      .mockResolvedValueOnce({
        status: 200,
        data: { ...healthy.data, status: 'degraded', redis: 'failed' },
      })
      .mockResolvedValueOnce(healthy)
    renderDashboard()
    expect(await screen.findByText('Service degraded')).toBeInTheDocument()
    expect(screen.getAllByText('Connected')).toHaveLength(2)
    expect(screen.getByText('Failed')).toBeInTheDocument()
    expect(
      screen.queryByText('Health check unavailable'),
    ).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(
      await screen.findByText('All systems operational'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Connected')).toHaveLength(3)
  })

  it('shows all failed dependencies in a completed report', async () => {
    vi.mocked(axiosInstance.get).mockResolvedValue({
      status: 200,
      data: {
        status: 'degraded',
        postgres: 'failed',
        redis: 'failed',
        storage: 'failed',
      },
    })
    renderDashboard()
    expect(await screen.findByText('Service degraded')).toBeInTheDocument()
    expect(screen.getAllByText('Failed')).toHaveLength(3)
  })

  it('shows a timeout message without claiming that dependencies are connected', async () => {
    vi.mocked(axiosInstance.get).mockRejectedValue({
      isAxiosError: true,
      code: 'ECONNABORTED',
      message: 'timeout',
    })
    renderDashboard()
    expect(
      await screen.findByText('The health check timed out after 10 seconds.'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Unknown')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeEnabled()
  })

  it('loads dependency status through the shared API and refreshes on demand', async () => {
    vi.mocked(axiosInstance.get).mockResolvedValue(healthy)
    renderDashboard()
    expect(
      await screen.findByText('All systems operational'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Connected')).toHaveLength(3)
    expect(axiosInstance.get).toHaveBeenCalledWith(
      '/health',
      expect.objectContaining({
        timeout: 10000,
        signal: expect.any(AbortSignal),
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    await waitFor(() => expect(axiosInstance.get).toHaveBeenCalledTimes(2))
  })

  it('replaces previous healthy results with unknown statuses after a failed refresh', async () => {
    vi.mocked(axiosInstance.get)
      .mockResolvedValueOnce(healthy)
      .mockRejectedValueOnce({
        isAxiosError: true,
        response: {
          status: 503,
          data: { success: false, error: { message: 'Redis not connected' } },
        },
      })
    renderDashboard()
    await screen.findByText('All systems operational')
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(await screen.findByText('Redis not connected')).toBeInTheDocument()
    expect(screen.queryByText('Connected')).not.toBeInTheDocument()
    expect(screen.getAllByText('Unknown')).toHaveLength(3)
  })

  it('shows a network failure and allows recovery', async () => {
    vi.mocked(axiosInstance.get)
      .mockRejectedValueOnce({ code: 0, message: 'Network error', details: [] })
      .mockResolvedValueOnce(healthy)
    renderDashboard()
    expect(await screen.findByText('Network error')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(
      await screen.findByText('All systems operational'),
    ).toBeInTheDocument()
  })

  it('does not mark an incomplete API response as healthy', async () => {
    vi.mocked(axiosInstance.get).mockResolvedValue({
      status: 200,
      data: { status: 'ok' },
    })
    renderDashboard()
    expect(
      await screen.findByText('Health check unavailable'),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Unknown')).toHaveLength(3)
  })
})
