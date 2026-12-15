import { isAxiosError } from 'axios'
import api from './api'
import type { ApiErrorResponse } from './api'
import { useQuery } from '@tanstack/react-query'

export const fieldLabels = {
  title: 'Title',
  alternativeTitles: 'Alternative titles',
  description: 'Description',
  authors: 'Authors',
  genres: 'Genres',
  status: 'Publication status',
}
export type Field = keyof typeof fieldLabels
export const fields = Object.keys(fieldLabels) as Field[]
export type Candidate = {
  title: string
  alternativeTitles?: string[]
  description?: string
  authors?: string[]
  genres?: string[]
  status?: string
}
export interface SourceConfig {
  name: string
  url: string
  type: 'json' | 'html'
  enabled: boolean
  mapping: Partial<Record<Field | 'items', string>> & { title: string }
}
export interface MetadataSource extends SourceConfig {
  id: number
}
const path = '/metadata-sources'
export const sourcesKey = ['metadata-sources'] as const
export function useSources() {
  return useQuery({
    queryKey: sourcesKey,
    queryFn: async () => (await api.get<MetadataSource[]>(path)).data,
  })
}
export const saveSource = (data: SourceConfig, id?: number) =>
  id === undefined ? api.post(path, data) : api.put(path + '/' + id, data)
export const removeSource = (id: number) => api.delete(path + '/' + id)
export const toggleSources = (enabled: boolean, id?: number) =>
  api.patch(id === undefined ? path + '/status' : path + '/' + id + '/status', {
    enabled,
  })
export const searchSource = async (id: number, query: string) =>
  (await api.post<Candidate[]>(path + '/' + id + '/search', { query })).data
export const applyMetadata = (
  id: number,
  expectedUpdatedAt: string,
  changes: Partial<Candidate>,
) =>
  api.patch(path + '/mangas/' + id + '/metadata', {
    ...changes,
    expectedUpdatedAt,
  })
export function errorMessage(error: unknown) {
  if (isAxiosError<ApiErrorResponse>(error)) {
    const problem = error.response?.data.error
    if (problem) return problem.details.join(', ') || problem.message
  }
  return error && typeof error === 'object' && 'message' in error
    ? String(error.message)
    : 'Request failed'
}
