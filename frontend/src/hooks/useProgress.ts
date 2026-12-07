import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getContinueReading,
  getProgressSummary,
  markChapter,
} from '#/services/api/progressApi'
import type { MarkChapterPayload } from '#/services/api/progressApi'

export const progressKeys = {
  all: ['progress'] as const,
  continueReading: () => [...progressKeys.all, 'continue'] as const,
  manga: (mangaId: number) => [...progressKeys.all, 'manga', mangaId] as const,
}

export function useContinueReading() {
  return useQuery({
    queryKey: progressKeys.continueReading(),
    queryFn: getContinueReading,
    refetchOnMount: 'always',
  })
}

export function useProgressSummary(mangaId: number) {
  return useQuery({
    queryKey: progressKeys.manga(mangaId),
    queryFn: () => getProgressSummary(mangaId),
    refetchOnMount: 'always',
  })
}

export function useMarkChapter() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ chapterId, read, through }: MarkChapterPayload) =>
      markChapter(chapterId, read, through),
    onSuccess: () => client.invalidateQueries({ queryKey: progressKeys.all }),
  })
}
