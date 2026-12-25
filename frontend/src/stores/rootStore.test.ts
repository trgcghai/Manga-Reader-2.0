import { afterEach, describe, expect, it, vi } from 'vitest'

describe('reader store migration', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('converts a persisted language relation to its display-name string', async () => {
    const storedValues = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storedValues.get(key) ?? null,
      setItem: (key: string, value: string) => storedValues.set(key, value),
      removeItem: (key: string) => storedValues.delete(key),
    })
    storedValues.set(
      'manga-reader-store',
      JSON.stringify({
        state: {
          currentTranslation: {
            id: 5,
            folderPath: '/chapter-1/',
            createdAt: '',
            language: { id: 2, code: 'en', name: 'English' },
            translator: { id: 1, name: 'Scan Group' },
            chapter: {
              id: 3,
              number: 1,
              manga: { id: 1, title: 'Solo Leveling' },
            },
            prevTranslationId: null,
            nextTranslationId: null,
          },
          currentChapter: {
            id: 3,
            number: 1,
            mangaId: 1,
            mangaTitle: 'Solo Leveling',
          },
          currentPage: 4,
          totalPages: 20,
          readingMode: 'page',
          displayMode: 'single',
          scrollPosition: 600,
        },
        version: 1,
      }),
    )

    const { useReaderStore } = await import('./rootStore')

    expect(useReaderStore.getState().currentTranslation?.language).toBe(
      'English',
    )
    expect(useReaderStore.getState().currentPage).toBe(4)
    expect(useReaderStore.getState().readingDirection).toBe('ltr')
    useReaderStore.getState().setReadingDirection('rtl')
    await useReaderStore.persist.rehydrate()
    expect(useReaderStore.getState().readingDirection).toBe('rtl')
    expect(useReaderStore.getState().currentPage).toBe(4)
  })
})
