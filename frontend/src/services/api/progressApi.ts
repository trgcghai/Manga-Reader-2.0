import api from './api'

export interface ProgressSummary {
  mangaId: number
  title: string
  coverPath: string | null
  readChapterIds: number[]
  unreadCount: number
  caughtUp: boolean
  started: boolean
  lastReadAt: string | null
  target: {
    chapterId: number
    number: number
    translationId: number | null
    page: number
    totalPages: number | null
  } | null
}

export interface ProgressUpdate {
  page: number
  totalPages: number
  completed: boolean
}

export interface TranslationProgress {
  page: number
  totalPages: number | null
}

export interface MarkChapterPayload {
  chapterId: number
  read: boolean
  through?: boolean
}

export const getProgress = async (id: number): Promise<TranslationProgress> => {
  const res = await api.get<TranslationProgress>(`/progress/translations/${id}`)
  return res.data
}

export const saveProgress = async (
  id: number,
  data: ProgressUpdate,
): Promise<void> => {
  await api.put(`/progress/translations/${id}`, data, { timeout: 10000 })
}

export const getProgressSummary = async (
  id: number,
): Promise<ProgressSummary> => {
  const res = await api.get<ProgressSummary>(`/progress/manga/${id}`)
  return res.data
}

export const getContinueReading = async (): Promise<ProgressSummary[]> => {
  const res = await api.get<ProgressSummary[]>(`/progress/continue`)
  return res.data
}

export const markChapter = async (
  id: number,
  read: boolean,
  through = false,
): Promise<void> => {
  await api.patch(`/progress/chapters/${id}`, { read, through })
}
