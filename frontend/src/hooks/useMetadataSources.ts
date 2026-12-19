import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  getSources,
  saveSource,
  removeSource,
  toggleSources,
  searchSource,
  applyMetadata,
} from '#/services/api/metadataApi'
import type { Candidate, SourceConfig } from '#/services/api/metadataApi'

const sourcesKey = ['metadata-sources'] as const
export function useSources() {
  return useQuery({ queryKey: sourcesKey, queryFn: getSources })
}
function useSourceMutation<T>(mutationFn: (variables: T) => Promise<void>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => client.invalidateQueries({ queryKey: sourcesKey }),
  })
}
export function useSaveSource() {
  return useSourceMutation(
    ({ data, id }: { data: SourceConfig; id?: number }) => saveSource(data, id),
  )
}
export function useRemoveSource() {
  return useSourceMutation(removeSource)
}
export function useToggleSources() {
  return useSourceMutation(
    ({ enabled, id }: { enabled: boolean; id?: number }) =>
      toggleSources(enabled, id),
  )
}
export function useSearchSource() {
  return useMutation({
    mutationFn: ({ id, query }: { id: number; query: string }) =>
      searchSource(id, query),
  })
}
export function useApplyMetadata() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      expectedUpdatedAt,
      changes,
    }: {
      id: number
      expectedUpdatedAt: string
      changes: Partial<Candidate>
    }) => applyMetadata(id, expectedUpdatedAt, changes),
    onSuccess: () => {
      toast.success('Metadata updated')
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['mangas'] }),
  })
}
