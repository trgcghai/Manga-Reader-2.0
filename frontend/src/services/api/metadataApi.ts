import api from './api'

export type Candidate = {
  title: string
  coverPath?: string
  alternativeTitles?: string[]
  description?: string
  authors?: string[]
  genres?: string[]
  status?: string
}
export type Field = keyof Candidate
export interface SourceConfig {
  name: string
  url: string
  type: 'json' | 'html'
  coverUrlPrefix?: string
  mapping: Partial<Record<Field | 'items', string>> & { title: string }
}
export interface MetadataSource extends SourceConfig {
  id: number
  enabled: boolean
}
const path = '/metadata-sources'
export async function getSources(): Promise<MetadataSource[]> {
  const { data } = await api.get<MetadataSource[]>(path)
  return data
}
export async function saveSource(
  data: SourceConfig,
  id?: number,
): Promise<void> {
  if (id === undefined) await api.post(path, data)
  else await api.put(path + '/' + id, data)
}
export async function removeSource(id: number): Promise<void> {
  await api.delete(path + '/' + id)
}
export async function toggleSources(
  enabled: boolean,
  id?: number,
): Promise<void> {
  await api.patch(
    id === undefined ? path + '/status' : path + '/' + id + '/status',
    { enabled },
  )
}
export async function searchSource(
  id: number,
  query: string,
): Promise<Candidate[]> {
  const { data } = await api.post<Candidate[]>(path + '/' + id + '/search', {
    query,
  })
  return data
}
export async function applyMetadata(
  id: number,
  expectedUpdatedAt: string,
  changes: Partial<Candidate>,
): Promise<void> {
  await api.patch(path + '/mangas/' + id + '/metadata', {
    ...changes,
    expectedUpdatedAt,
  })
}
