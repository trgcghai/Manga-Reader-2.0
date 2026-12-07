import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { MangaResponse } from '#/services/api/mangaApi'
import { MangaCard } from './MangaCard'

function createManga(overrides: Partial<MangaResponse> = {}): MangaResponse {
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
    ...overrides,
  }
}

describe('MangaCard', () => {
  it.each([
    ['missing', undefined],
    ['null', null],
    ['empty', []],
  ])('shows a genre placeholder when genres are %s', (_case, genres) => {
    render(<MangaCard manga={createManga({ genres })} />)

    expect(screen.getByText('Not specified')).toBeInTheDocument()
  })

  it('shows provided genre names', () => {
    render(
      <MangaCard
        manga={createManga({
          genres: [{ id: 1, name: 'Fantasy', createdAt: '', updatedAt: '' }],
        })}
      />,
    )

    expect(screen.getByText('Fantasy')).toBeInTheDocument()
  })
})
