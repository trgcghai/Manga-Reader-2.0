import { useEffect, useState } from 'react'
import { useMangaList } from './useManga'
import {
  createParser,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryStates,
} from 'nuqs'
import { MANGA_SORTS, READING_FLAGS } from '#/services/api/mangaApi'

const positivePage = createParser({
  parse: (value) => {
    const n = Number(value)
    return Number.isSafeInteger(n) && n > 0 ? n : null
  },
  serialize: String,
})

export const libraryParsers = {
  search: parseAsString.withDefault(''),
  status: parseAsStringLiteral([
    'all',
    'ongoing',
    'completed',
    'paused',
  ] as const).withDefault('all'),
  authors: parseAsString.withDefault(''),
  genres: parseAsString.withDefault(''),
  readingFlag: parseAsStringLiteral([
    'all',
    'any',
    ...READING_FLAGS,
  ] as const).withDefault('all'),
  sort: parseAsStringLiteral(MANGA_SORTS).withDefault('newest'),
  page: positivePage.withDefault(1),
  limit: createParser({
    parse: (value) => {
      const n = parseAsInteger.parse(value)
      return n !== null && [10, 20, 50, 100].includes(n) ? n : null
    },
    serialize: String,
  }).withDefault(20),
}

export function useLibraryFilters() {
  const [filters, setFilters] = useQueryStates(libraryParsers, {
    history: 'push',
    scroll: false,
  })

  function updateFilters(
    values: Partial<Omit<typeof filters, 'page'>>,
    replace = false,
  ) {
    return setFilters(
      { ...values, page: 1 },
      { history: replace ? 'replace' : 'push' },
    )
  }

  return {
    filters,
    updateFilters,
    setPage: (page: number) => setFilters({ page }),
    clear: () => setFilters(null),
  }
}

export function useLibraryManga() {
  const controls = useLibraryFilters()
  const { filters } = controls
  const text = JSON.stringify([filters.search, filters.authors, filters.genres])
  const [debouncedText, setDebouncedText] = useState(text)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedText(text), 300)
    return () => clearTimeout(timer)
  }, [text])

  const [search, authors, genres] = JSON.parse(debouncedText) as string[]

  const query = useMangaList({
    page: filters.page,
    limit: filters.limit,
    sort: filters.sort,
    search: search || undefined,
    authors: authors || undefined,
    genres: genres || undefined,
    status: filters.status === 'all' ? undefined : filters.status,
    readingFlag:
      filters.readingFlag === 'all' ? undefined : filters.readingFlag,
  })

  return { controls, query }
}
