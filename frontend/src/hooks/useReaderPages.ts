import { useCallback, useEffect, useState } from 'react'
import { useFileDownload } from '#/hooks/useFile'
import { useReaderStore } from '#/stores/rootStore'
import {
  loadPagesAsObjectUrls,
  parsePages,
  revokeObjectUrls,
} from '#/utils/fileParser'

interface ReaderPagesState {
  pages: string[]
  isLoading: boolean
  error: Error | null
}

export function useReaderPages(url: string | undefined) {
  const [state, setState] = useState<ReaderPagesState>(() => ({
    pages: [],
    isLoading: Boolean(url),
    error: null,
  }))
  const [attempt, setAttempt] = useState(0)
  const retry = useCallback(() => setAttempt((previous) => previous + 1), [])
  const { mutateAsync: download } = useFileDownload({
    showErrorToast: false,
    showSuccessToast: false,
  })

  useEffect(() => {
    setState({ pages: [], isLoading: Boolean(url), error: null })
    if (!url) return

    const controller = new AbortController()
    const { signal } = controller
    let pageUrls: string[] = []

    async function load(chapterUrl: string) {
      try {
        if (
          new URL(chapterUrl, window.location.href).pathname
            .toLowerCase()
            .endsWith('.pdf')
        ) {
          throw new Error(
            'This chapter format is unsupported. Upload a ZIP or CBZ archive to read it.',
          )
        }
        const file = await download(chapterUrl)
        signal.throwIfAborted()
        const buffer = await file.arrayBuffer()
        signal.throwIfAborted()
        const images = await parsePages(buffer)
        signal.throwIfAborted()
        pageUrls = loadPagesAsObjectUrls(images)
        useReaderStore.getState().setTotalPages(pageUrls.length)
        setState({ pages: pageUrls, isLoading: false, error: null })
      } catch (cause) {
        if (signal.aborted) return
        const error =
          cause instanceof Error
            ? cause
            : new Error('Unable to read the chapter file.')
        setState({ pages: [], isLoading: false, error })
      }
    }

    void load(url)
    return () => {
      controller.abort()
      revokeObjectUrls(pageUrls)
    }
  }, [url, attempt, download])

  return { ...state, retry }
}
