import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { withNuqsTestingAdapter } from 'nuqs/adapters/testing'
import { NuqsAdapter } from 'nuqs/adapters/tanstack-router'
import {
  createBrowserHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { useLibraryFilters } from './useLibraryFilters'
import { LibraryFilters } from '#/components/library/LibraryFilters'

vi.mock('./useManga', () => ({ useMangaList: vi.fn() }))

describe('library URL filters', () => {
  it('restores all filters and pagination from a URL', () => {
    const { result } = renderHook(useLibraryFilters, {
      wrapper: withNuqsTestingAdapter({
        searchParams:
          '?search=One&authors=Oda&genres=Action&readingFlag=reading&status=ongoing&sort=title-asc&page=3&limit=50',
      }),
    })
    expect(result.current.filters).toEqual({
      search: 'One',
      authors: 'Oda',
      genres: 'Action',
      readingFlag: 'reading',
      status: 'ongoing',
      sort: 'title-asc',
      page: 3,
      limit: 50,
    })
  })
  it('uses safe defaults for invalid URL values', () => {
    const { result } = renderHook(useLibraryFilters, {
      wrapper: withNuqsTestingAdapter({
        searchParams: '?page=-1&limit=999&sort=bad&status=bad&readingFlag=bad',
      }),
    })
    expect(result.current.filters).toMatchObject({
      page: 1,
      limit: 20,
      sort: 'newest',
      status: 'all',
      readingFlag: 'all',
    })
  })
  it('resets pagination on filter changes and clears filters', async () => {
    const onUrlUpdate = vi.fn()
    const { result } = renderHook(useLibraryFilters, {
      wrapper: withNuqsTestingAdapter({
        searchParams: '?page=3&authors=Oda',
        onUrlUpdate,
        hasMemory: true,
      }),
    })
    await act(async () => {
      await result.current.updateFilters({ genres: 'Action' })
    })
    expect(result.current.filters).toMatchObject({
      page: 1,
      authors: 'Oda',
      genres: 'Action',
    })
    expect(onUrlUpdate.mock.lastCall?.[0].searchParams.get('page')).toBeNull()
    await act(async () => {
      await result.current.clear()
    })
    expect(result.current.filters).toMatchObject({
      authors: '',
      genres: '',
      page: 1,
    })
  })
  it('keeps the TanStack URL and controls in sync through back and forward', async ({
    onTestFinished,
  }) => {
    function Controls() {
      const state = useLibraryFilters()
      return <NuqsControls state={state} />
    }
    function NuqsControls({
      state,
    }: {
      state: ReturnType<typeof useLibraryFilters>
    }) {
      return <LibraryFilters {...state} />
    }
    const root = createRootRoute({
      component: () => (
        <NuqsAdapter>
          <Controls />
        </NuqsAdapter>
      ),
    })
    const index = createRoute({ getParentRoute: () => root, path: '/' })
    const originalUrl = window.location.href
    const originalState = window.history.state
    window.history.replaceState(null, '', '/?authors=Kubo&page=2')
    const history = createBrowserHistory()
    history.push('/?authors=Oda&page=3')
    history.flush()
    onTestFinished(() => {
      history.destroy()
      window.history.replaceState(originalState, '', originalUrl)
    })
    const router = createRouter({
      routeTree: root.addChildren([index]),
      history,
    })
    await router.load()
    render(<RouterProvider router={router} />)
    const user = userEvent.setup()
    expect(await screen.findByLabelText('Authors')).toHaveValue('Oda')
    await user.click(screen.getByRole('combobox', { name: 'Sort by' }))
    await user.click(screen.getByRole('option', { name: 'Title A-Z' }))
    await waitFor(() =>
      expect(history.location.search).toContain('sort=title-asc'),
    )
    expect(history.location.search).not.toContain('page=3')
    act(() => history.back())
    await waitFor(() =>
      expect(screen.getByLabelText('Sort by')).toHaveTextContent(
        'Newest added',
      ),
    )
    expect(history.location.search).toContain('page=2')
    expect(screen.getByLabelText('Authors')).toHaveValue('Kubo')
    act(() => history.forward())
    await waitFor(() =>
      expect(screen.getByLabelText('Sort by')).toHaveTextContent('Title A-Z'),
    )
    expect(screen.getByLabelText('Authors')).toHaveValue('Oda')
  })
})
