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

async function readChapterPages(file: Blob, url: string, signal: AbortSignal) {
  const buffer = await file.arrayBuffer()
  signal.throwIfAborted()
  const pathname = new URL(url, window.location.href).pathname
  if (
    file.type === 'application/pdf' ||
    pathname.toLowerCase().endsWith('.pdf')
  ) {
    const { renderPdfPages } = await import('#/utils/pdfPages')
    return renderPdfPages(buffer, signal)
  }
  return parsePages(buffer)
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
        const file = await download(chapterUrl)
        signal.throwIfAborted()
        const images = await readChapterPages(file, chapterUrl, signal)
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
