import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { MangaDetailResponse } from '#/services/api/mangaApi'
import { MangaDetailHeader } from './MangaDetailHeader'

vi.mock('#/hooks/useManga', () => ({
  useUpdateMangaFlag: () => ({ mutate: vi.fn(), isPending: false }),
}))

function createManga(
  overrides: Partial<MangaDetailResponse> = {},
): MangaDetailResponse {
  return {
    id: 1,
    title: 'Solo Leveling',
    alternativeTitles: [],
    description: '',
    coverPath: '',
    status: 'ongoing',
    readingFlag: null,
    authors: [],
    genres: [],
    createdAt: '',
    updatedAt: '',
    chapters: [],
    ...overrides,
  }
}

describe('MangaDetailHeader', () => {
  it.each([
    ['missing', undefined],
    ['null', null],
    ['empty', []],
  ])(
    'shows author and genre placeholders when collections are %s',
    (_case, collection) => {
      render(
        <MangaDetailHeader
          manga={createManga({ authors: collection, genres: collection })}
        />,
      )

      expect(screen.getAllByText('Not specified')).toHaveLength(2)
    },
  )

  it('shows provided author and genre names', () => {
    render(
      <MangaDetailHeader
        manga={createManga({
          authors: [
            { id: 1, name: 'Chugong', createdAt: '', updatedAt: '' },
          ],
          genres: [
            { id: 1, name: 'Fantasy', createdAt: '', updatedAt: '' },
          ],
        })}
      />,
    )

    expect(screen.getByText('Chugong')).toBeInTheDocument()
    expect(screen.getByText('Fantasy')).toBeInTheDocument()
  })
})
