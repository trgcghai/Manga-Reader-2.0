import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { getProgress, saveProgress } from '#/services/api/progressApi'
import type { ProgressUpdate } from '#/services/api/progressApi'
import { useReaderStore } from '#/stores/rootStore'
import { progressKeys } from './useProgress'

// Mounted once per translation. Never reuse a previous translation's page state.
export function useReadingProgress(
  translationId: number,
  totalPages: number,
  currentPage: number,
) {
  const client = useQueryClient()
  const [savedPage, setSavedPage] = useState<number | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [ready, setReady] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [completed, setCompleted] = useState(false)
  const latest = useRef<ProgressUpdate | null>(null)
  const inFlight = useRef<Promise<boolean> | null>(null)
  const lastSaved = useRef('')
  const alive = useRef(true)

  const load = useCallback(async () => {
    setLoadError(false)
    try {
      const progress = await getProgress(translationId)
      if (alive.current) setSavedPage(progress.page)
    } catch {
      if (alive.current) setLoadError(true)
    }
  }, [translationId])

  useEffect(() => {
    alive.current = true
    void load()
    return () => {
      alive.current = false
    }
  }, [load])

  useEffect(() => {
    if (savedPage === null || !totalPages || ready) return
    useReaderStore
      .getState()
      .setCurrentPage(Math.min(savedPage, totalPages - 1))
    setReady(true)
  }, [savedPage, totalPages, ready])

  useEffect(() => {
    if (ready && totalPages)
      latest.current = {
        page: Math.min(currentPage, totalPages - 1),
        totalPages,
        completed,
      }
  }, [ready, currentPage, totalPages, completed])

  const flush = useCallback(async () => {
    while (inFlight.current) await inFlight.current
    const snapshot = latest.current
    if (!snapshot || JSON.stringify(snapshot) === lastSaved.current) return true
    const request = (async () => {
      try {
        await saveProgress(translationId, snapshot)
        lastSaved.current = JSON.stringify(snapshot)
        if (alive.current) setSaveError(false)
        void client.invalidateQueries({ queryKey: progressKeys.all })
        return true
      } catch {
        if (alive.current) setSaveError(true)
        return false
      }
    })()
    inFlight.current = request
    const success = await request
    if (inFlight.current === request) inFlight.current = null
    return success
  }, [translationId, client])

  useEffect(() => {
    if (!ready) return
    const timeout = setTimeout(
      () => {
        void flush()
      },
      completed ? 0 : 1000,
    )
    return () => clearTimeout(timeout)
  }, [ready, currentPage, completed, flush])

  useEffect(() => {
    const interval = setInterval(() => {
      void flush()
    }, 5000)
    const onHidden = () => {
      if (document.visibilityState === 'hidden') void flush()
    }
    document.addEventListener('visibilitychange', onHidden)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', onHidden)
    }
  }, [flush])

  const complete = useCallback(() => setCompleted(true), [])
  return {
    ready,
    loadError,
    saveError,
    retry: load,
    flush,
    complete,
    initialPage: Math.min(savedPage ?? 0, Math.max(0, totalPages - 1)),
  }
}
