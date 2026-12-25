import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MetadataSyncDialog } from './MetadataSyncDialog'
import ActionsCell from './ActionCell'
import { searchSource, applyMetadata } from '#/services/api/metadataApi'
import type { MetadataSource } from '#/services/api/metadataApi'
import type { MangaResponse } from '#/services/api/mangaApi'

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => vi.fn() }))
vi.mock('#/hooks/useManga', () => ({ useDeleteManga: () => ({}) }))

vi.mock(import('#/services/api/metadataApi'), async (importOriginal) => ({
  ...(await importOriginal()),
  searchSource: vi.fn(),
  applyMetadata: vi.fn(),
}))
const manga = {
  id: 7,
  title: 'Local title',
  description: '',
  alternativeTitles: [],
  status: 'ongoing',
  createdAt: '',
  updatedAt: '2026-01-01T00:00:00.000Z',
  readingFlag: null,
  coverPath: '/old-cover.jpg',
} satisfies MangaResponse
const source: MetadataSource = {
  id: 1,
  name: 'Catalog',
  url: 'https://example.org/',
  enabled: true,
  type: 'json',
  mapping: { title: 'title' },
}
function setup(current: MangaResponse = manga) {
  const close = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MetadataSyncDialog manga={current} sources={[source]} onClose={close} />
    </QueryClientProvider>,
  )
  return { user: userEvent.setup(), close }
}
describe('metadata sync', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())
  it('shows the table action according to configured and enabled sources', async () => {
    const onSync = vi.fn()
    const row = (sources: MetadataSource[]) => (
      <ActionsCell manga={manga} sources={sources} onSync={onSync} />
    )
    const { rerender } = render(row([]))
    expect(screen.queryByRole('button', { name: 'Sync metadata' })).toBeNull()
    rerender(row([{ ...source, enabled: false }]))
    expect(screen.getByRole('button', { name: 'Sync metadata' })).toBeDisabled()
    rerender(row([source]))
    await userEvent.click(screen.getByRole('button', { name: 'Sync metadata' }))
    expect(onSync).toHaveBeenCalledWith(manga)
  })
  it('requires a choice even for one result and saves only approved fields', async () => {
    vi.mocked(searchSource).mockResolvedValue([
      {
        title: 'Different title',
        description: 'A synopsis',
        coverPath: 'https://images.example/a.jpg',
      },
    ])
    const { user, close } = setup()
    expect(searchSource).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    const choice = await screen.findByRole('radio', { name: /Different title/ })
    expect((choice as HTMLInputElement).checked).toBe(false)
    const review = screen.getByRole('button', { name: 'Review changes' })
    expect((review as HTMLButtonElement).disabled).toBe(true)
    await user.click(choice)
    await user.click(review)
    expect(applyMetadata).not.toHaveBeenCalled()
    const title = screen.getByRole('checkbox', { name: 'Title' })
    const description = screen.getByRole('checkbox', { name: 'Description' })
    expect(screen.getByRole('img', { name: 'Current cover' })).toHaveAttribute(
      'src',
      manga.coverPath,
    )
    expect(screen.queryByRole('img', { name: 'Proposed cover' })).toBeNull()
    expect(
      screen.getByDisplayValue('https://images.example/a.jpg'),
    ).toBeVisible()
    const cover = screen.getByRole('checkbox', { name: 'Cover image' })
    expect(cover).toBeChecked()
    await user.click(cover)
    expect(title).toBeChecked()
    expect(description).toBeChecked()
    await user.click(title)
    await user.click(description)
    expect(
      screen.getByRole('button', { name: 'Apply selected changes' }),
    ).toBeDisabled()
    await user.click(description)
    await user.click(
      screen.getByRole('button', { name: 'Apply selected changes' }),
    )
    await waitFor(() => expect(close).toHaveBeenCalled())
    expect(applyMetadata).toHaveBeenCalledWith(7, manga.updatedAt, {
      description: 'A synopsis',
    })
  })
  it('submits edited values and badge lists without modifying the search result', async () => {
    const result = {
      title: 'Source',
      authors: ['Original'],
      genres: ['Comedy'],
      alternativeTitles: ['Alias'],
    }
    vi.mocked(searchSource).mockResolvedValue([result])
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(await screen.findByRole('radio'))
    await user.click(screen.getByRole('button', { name: 'Review changes' }))
    await user.clear(screen.getByLabelText('Proposed title'))
    await user.type(screen.getByLabelText('Proposed title'), 'Edited')
    await user.type(
      screen.getByLabelText('Proposed description'),
      'New synopsis',
    )
    await user.click(screen.getByLabelText('Proposed cover image'))
    await user.paste('https://images.example/new.jpg')
    await user.click(
      screen.getByRole('button', { name: 'Remove Original from authors' }),
    )
    await user.type(
      screen.getByLabelText('Proposed authors'),
      'One, Two, One{Enter}',
    )
    await user.click(
      screen.getByRole('button', { name: 'Remove Comedy from genres' }),
    )
    await user.type(
      screen.getByLabelText('Proposed alternative titles'),
      'Extra',
    )
    await user.click(
      screen.getByRole('button', { name: 'Add to alternative titles' }),
    )
    await user.click(
      screen.getByRole('button', { name: 'Apply selected changes' }),
    )
    await waitFor(() =>
      expect(applyMetadata).toHaveBeenCalledWith(7, manga.updatedAt, {
        title: 'Edited',
        description: 'New synopsis',
        coverPath: 'https://images.example/new.jpg',
        authors: ['One', 'Two'],
        genres: [],
        alternativeTitles: ['Alias', 'Extra'],
      }),
    )
    expect(result.authors).toEqual(['Original'])
  })

  it.each([true, false])(
    'offers legacy covers but skips already imported URLs (stored copy: %s)',
    async (imported) => {
      const remote = 'https://images.example/a.jpg'
      vi.mocked(searchSource).mockResolvedValue([
        { title: manga.title, coverPath: remote },
      ])
      const { user } = setup({
        ...manga,
        coverPath: imported ? '/storage/cover.jpg' : remote,
        coverSourceUrl: imported ? remote : null,
      })
      await user.click(screen.getByRole('button', { name: 'Search' }))
      await user.click(await screen.findByRole('radio'))
      await user.click(screen.getByRole('button', { name: 'Review changes' }))
      if (imported)
        expect(screen.getByText('Already up to date.')).toBeVisible()
      else
        expect(
          screen.getByRole('checkbox', { name: 'Cover image' }),
        ).toBeChecked()
    },
  )
  it('clears a previous selection on a revised search and lets the user leave without saving', async () => {
    vi.mocked(searchSource)
      .mockResolvedValueOnce([{ title: 'First' }, { title: 'Second' }])
      .mockResolvedValueOnce([])
    const { user, close } = setup()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(await screen.findByRole('radio', { name: 'Second' }))
    await user.type(screen.getByLabelText('Search title'), ' revised')
    expect(screen.queryByRole('radio')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText(/No matches found/)).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(close).toHaveBeenCalled()
    expect(applyMetadata).not.toHaveBeenCalled()
  })
})
