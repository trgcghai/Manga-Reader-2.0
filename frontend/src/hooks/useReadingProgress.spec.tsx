import { act, renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useReadingProgress } from './useReadingProgress'
import { useReaderStore } from '#/stores/rootStore'
import { getProgress, saveProgress } from '#/services/api/progressApi'

vi.mock('#/services/api/progressApi', () => ({
  getProgress: vi.fn(),
  saveProgress: vi.fn(),
}))

function setup(id = 1, pages = 10) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return renderHook(
    () => {
      const page = useReaderStore((state) => state.currentPage)
      return useReadingProgress(id, pages, page)
    },
    {
      wrapper: ({ children }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  )
}

describe('backend reader progress', () => {
  it('serializes simultaneous flushes and coalesces the latest position', async () => {
    vi.mocked(getProgress).mockResolvedValue({ page: 0, totalPages: 10 })
    let releaseFirst!: () => void
    let releaseSecond!: () => void
    vi.mocked(saveProgress)
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            releaseFirst = resolve
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            releaseSecond = resolve
          }),
      )
    const view = setup()
    await act(async () => {})
    const first = view.result.current.flush()
    act(() => useReaderStore.getState().setCurrentPage(4))
    const second = view.result.current.flush()
    const third = view.result.current.flush()
    await act(async () => {
      releaseFirst()
      await first
    })
    expect(saveProgress).toHaveBeenCalledTimes(2)
    await act(async () => {
      releaseSecond()
      await Promise.all([second, third])
    })
    expect(saveProgress).toHaveBeenCalledTimes(2)
    view.unmount()
  })
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetAllMocks()
    useReaderStore.getState().reset()
    vi.mocked(saveProgress).mockResolvedValue(undefined)
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('restores the server page before saving, never the previous translation page', async () => {
    useReaderStore.getState().setCurrentPage(8)
    let resolve!: (value: { page: number; totalPages: number }) => void
    vi.mocked(getProgress).mockReturnValue(
      new Promise((done) => {
        resolve = done
      }),
    )
    const view = setup()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6000)
    })
    expect(saveProgress).not.toHaveBeenCalled()
    await act(async () => {
      resolve({ page: 3, totalPages: 10 })
    })
    expect(view.result.current.ready).toBe(true)
    expect(useReaderStore.getState().currentPage).toBe(3)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(saveProgress).toHaveBeenLastCalledWith(1, {
      page: 3,
      totalPages: 10,
      completed: false,
    })
    view.unmount()
  })

  it('shows save failure and saves the current position on the next periodic save', async () => {
    vi.mocked(getProgress).mockResolvedValue({ page: 2, totalPages: 10 })
    vi.mocked(saveProgress).mockRejectedValueOnce(new Error('Offline'))
    const view = setup()
    await act(async () => {})
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(view.result.current.saveError).toBe(true)
    act(() => useReaderStore.getState().setCurrentPage(4))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(saveProgress).toHaveBeenLastCalledWith(1, {
      page: 4,
      totalPages: 10,
      completed: false,
    })
    expect(view.result.current.saveError).toBe(false)
    view.unmount()
  })

  it('does not save when progress restoration fails', async () => {
    vi.mocked(getProgress).mockRejectedValue(new Error('Offline'))
    const view = setup()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000)
    })
    expect(view.result.current.loadError).toBe(true)
    expect(saveProgress).not.toHaveBeenCalled()
    view.unmount()
  })

  it('clamps progress for an archive with fewer pages and saves completion', async () => {
    vi.mocked(getProgress).mockResolvedValue({ page: 30, totalPages: 40 })
    const view = setup(2, 5)
    await act(async () => {})
    expect(useReaderStore.getState().currentPage).toBe(4)
    act(() => view.result.current.complete())
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1)
    })
    expect(saveProgress).toHaveBeenLastCalledWith(2, {
      page: 4,
      totalPages: 5,
      completed: true,
    })
    view.unmount()
  })
})
