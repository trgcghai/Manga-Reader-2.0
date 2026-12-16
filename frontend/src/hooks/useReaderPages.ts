import { useState, useEffect, useRef, useCallback } from 'react'
import { useFileDownload } from '#/hooks/useFile'
import { useReaderStore } from '#/stores/rootStore'
import {
  loadPagesAsObjectUrls,
  parsePages,
  revokeObjectUrls,
} from '#/utils/fileParser'

export function useReaderPages(url: string | undefined): {
  pages: string[]
  isLoading: boolean
  retry: () => void
  error: Error | null
} {
  const [pages, setPages] = useState<string[]>([])
  const [attempt, setAttempt] = useState(0)
  const [isLoading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState<Error | null>(null)
  const { mutateAsync } = useFileDownload({
    showErrorToast: false,
    showSuccessToast: false,
  })
  const urlsRef = useRef<string[]>([])

  const cleanup = useCallback(() => {
    revokeObjectUrls(urlsRef.current)
    urlsRef.current = []
  }, [])

  useEffect(() => {
    setError(null)
    setLoading(Boolean(url))
    if (!url) {
      cleanup()
      setPages([])
      return
    }

    let cancelled = false
    const controller = new AbortController()

    async function load() {
      cleanup()

      try {
        if (!url) return
        const blob = await mutateAsync(url)
        if (cancelled) return
        const buffer = await blob.arrayBuffer()
        const imageBlobs =
          new URL(url, window.location.href).pathname
            .toLowerCase()
            .endsWith('.pdf') || blob.type === 'application/pdf'
            ? await (
                await import('#/utils/pdfPages')
              ).renderPdfPages(buffer, controller.signal)
            : await parsePages(buffer)
        const urls = loadPagesAsObjectUrls(imageBlobs)

        if (cancelled) {
          revokeObjectUrls(urls)
          return
        }

        urlsRef.current = urls
        setPages(urls)
        useReaderStore.getState().setTotalPages(imageBlobs.length)
      } catch (e) {
        if (!cancelled)
          setError(
            e instanceof Error
              ? e
              : new Error('Unable to read the chapter archive.'),
          )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
      controller.abort()
      cleanup()
      setPages([])
    }
  }, [url, mutateAsync, cleanup, attempt])

  return { pages, isLoading, error, retry: () => setAttempt((n) => n + 1) }
}
