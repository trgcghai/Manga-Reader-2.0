import type { TranslationDetailResponse } from '#/services/api/mangaApi'
import { create } from 'zustand'
import type { StateCreator } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

export interface TranslationSlice {
  currentTranslation: Omit<TranslationDetailResponse, 'pages'> | null
  currentChapter: {
    id: number
    number: number
    title?: string
    mangaId: number
    mangaTitle: string
  } | null
  currentPage: number
  totalPages: number
  readingDirection: 'ltr' | 'rtl'
  readingMode: 'page' | 'scroll'
  displayMode: 'single' | 'double'
  scrollPosition: number

  setCurrentTranslation: (t: TranslationDetailResponse) => void
  setScrollPosition: (n: number) => void
  setCurrentPage: (n: number) => void
  setTotalPages: (n: number) => void
  setReadingDirection: (direction: 'ltr' | 'rtl') => void
  setReadingMode: (mode: 'page' | 'scroll') => void
  setDisplayMode: (mode: 'single' | 'double') => void
  nextPage: () => void
  prevPage: () => void
  reset: () => void
}

const createStorage = () => ({
  getItem: (name: string): string | null => {
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  },
  setItem: (name: string, value: string): void => {
    try {
      localStorage.setItem(name, value)
    } catch {}
  },
  removeItem: (name: string): void => {
    try {
      localStorage.removeItem(name)
    } catch {}
  },
})

const initialState = {
  currentTranslation: null,
  currentChapter: null,
  currentPage: 0,
  totalPages: 0,
  readingDirection: 'ltr' as const,
  readingMode: 'page' as const,
  displayMode: 'single' as const,
  scrollPosition: 0,
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function migratePersistedState(persistedState: unknown) {
  if (!isRecord(persistedState)) return persistedState

  const translation = persistedState.currentTranslation
  if (!isRecord(translation) || typeof translation.language === 'string') {
    return persistedState
  }

  const language = translation.language
  if (!isRecord(language) || typeof language.name !== 'string') {
    return { ...persistedState, currentTranslation: null }
  }

  return {
    ...persistedState,
    currentTranslation: { ...translation, language: language.name },
  }
}

export const translationSlice: StateCreator<
  TranslationSlice,
  [],
  [],
  TranslationSlice
> = (set) => ({
  ...initialState,

  setCurrentTranslation: ({ pages, ...t }) =>
    set({
      currentTranslation: t,
      totalPages: pages.length,
      currentChapter: {
        id: t.chapter.id,
        number: t.chapter.number,
        title: t.chapter.title,
        mangaId: t.chapter.manga.id,
        mangaTitle: t.chapter.manga.title,
      },
    }),

  setCurrentPage: (n) => set({ currentPage: n }),

  setTotalPages: (n) => set({ totalPages: n }),

  setReadingDirection: (readingDirection) => set({ readingDirection }),

  setReadingMode: (mode) => set({ readingMode: mode }),

  setDisplayMode: (mode) => set({ displayMode: mode }),

  setScrollPosition: (n) => set({ scrollPosition: n }),

  nextPage: () =>
    set((state) => ({
      currentPage:
        state.totalPages === 0
          ? state.currentPage
          : Math.min(
              state.currentPage + (state.displayMode === 'double' ? 2 : 1),
              state.totalPages - 1,
            ),
    })),

  prevPage: () =>
    set((state) => ({
      currentPage: Math.max(
        state.currentPage - (state.displayMode === 'double' ? 2 : 1),
        0,
      ),
    })),

  reset: () => set({ ...initialState }),
})

export const useReaderStore = create<TranslationSlice>()(
  persist<TranslationSlice, [], [], unknown>(translationSlice, {
    name: 'manga-reader-store',
    version: 2,
    storage: createJSONStorage(() => createStorage()),
    migrate: migratePersistedState,
    partialize: (state) => ({
      currentTranslation: state.currentTranslation,
      currentChapter: state.currentChapter,
      currentPage: state.currentPage,
      totalPages: state.totalPages,
      readingDirection: state.readingDirection,
      readingMode: state.readingMode,
      displayMode: state.displayMode,
      scrollPosition: state.scrollPosition,
    }),
  }),
)

interface MetadataPreferences {
  hideSourceNotice: boolean
  setHideSourceNotice: (hidden: boolean) => void
}

export const useMetadataPreferences = create<MetadataPreferences>()(
  persist(
    (set) => ({
      hideSourceNotice: false,
      setHideSourceNotice: (hideSourceNotice) => set({ hideSourceNotice }),
    }),
    {
      name: 'manga-metadata-preferences',
      storage: createJSONStorage(() => createStorage()),
    },
  ),
)
