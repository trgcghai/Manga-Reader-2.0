import { useCallback, useEffect } from 'react'
import {
  createFileRoute,
  useBlocker,
  useNavigate,
  useParams,
} from '@tanstack/react-router'
import { useTranslation } from '#/hooks/useManga'
import { useReaderStore } from '#/stores/rootStore'
import { useReaderPages } from '#/hooks/useReaderPages'
import { useReadingProgress } from '#/hooks/useReadingProgress'
import { PageViewer } from '#/components/reader/PageViewer'
import { ScrollViewer } from '#/components/reader/ScrollViewer'
import { useReaderKeyboard } from '#/hooks/useReaderKeyboard'
import {
  ErrorDisplay,
  ErrorTitle,
  ErrorDescription,
} from '#/components/ui/error-display'
import { Button } from '#/components/ui/button'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import {
  ReaderSettingsSheet,
  ReaderSettingsTrigger,
} from '#/components/reader/ReaderSettingsSheet'

export const Route = createFileRoute('/_reader/reader/$translationId')({
  component: ReaderPage,
})

function ReaderPage() {
  const { translationId } = useParams({
    from: '/_reader/reader/$translationId',
  })
  return <ReaderSession key={translationId} translationId={translationId} />
}

function ReaderSession({ translationId }: { translationId: string }) {
  const { data, isLoading, isError, refetch } = useTranslation(
    Number(translationId),
  )

  const {
    currentPage,
    displayMode,
    totalPages,
    readingMode,
    readingDirection,
    nextPage,
    prevPage,
    setCurrentTranslation,
  } = useReaderStore()
  const navigate = useNavigate()

  useEffect(() => {
    if (data?.chapter.number) {
      const chapterTitle = data.chapter.title ? ` - ${data.chapter.title}` : ''

      toast.message(`Chapter ${Number(data.chapter.number)}${chapterTitle}`, {
        duration: 2000,
      })
    }
  }, [data?.chapter.number])

  useEffect(() => {
    if (data) {
      setCurrentTranslation(data)
    }
  }, [data, setCurrentTranslation])

  const {
    pages,
    isLoading: pagesLoading,
    error: pagesError,
    retry: retryPages,
  } = useReaderPages(data?.url)
  const progress = useReadingProgress(
    Number(translationId),
    pages.length,
    currentPage,
  )
  useBlocker({
    shouldBlockFn: async () => {
      if (!(await progress.flush()))
        toast.error('Progress not saved. Check your connection.')
      return false
    },
    enableBeforeUnload: false,
  })

  const handleNextPage = useCallback(() => {
    const step = displayMode === 'double' ? 2 : 1
    if (currentPage < totalPages - step) {
      nextPage()
    } else if (data?.nextTranslationId) {
      navigate({
        to: '/reader/$translationId',
        params: { translationId: String(data.nextTranslationId) },
      })
    } else {
      toast.info('This is the latest chapter')
    }
  }, [
    currentPage,
    totalPages,
    nextPage,
    data?.nextTranslationId,
    navigate,
    displayMode,
  ])

  const handlePrevPage = useCallback(() => {
    if (currentPage > 0) {
      prevPage()
    } else if (data?.prevTranslationId) {
      navigate({
        to: '/reader/$translationId',
        params: { translationId: String(data.prevTranslationId) },
      })
    } else {
      toast.info('This is the first chapter')
    }
  }, [currentPage, prevPage, data?.prevTranslationId, navigate])

  const handleNextChapter = useCallback(() => {
    if (data?.nextTranslationId) {
      navigate({
        to: '/reader/$translationId',
        params: { translationId: String(data.nextTranslationId) },
      })
    } else {
      toast.info('This is the latest chapter')
    }
  }, [data?.nextTranslationId, navigate])

  const handlePrevChapter = useCallback(() => {
    if (data?.prevTranslationId) {
      navigate({
        to: '/reader/$translationId',
        params: { translationId: String(data.prevTranslationId) },
      })
    } else {
      toast.info('This is the first chapter')
    }
  }, [data?.prevTranslationId, navigate])

  useReaderKeyboard({
    onNext: readingMode === 'scroll' ? handleNextChapter : handleNextPage,
    onPrev: readingMode === 'scroll' ? handlePrevChapter : handlePrevPage,
    enabled: pages.length > 0,
    readingMode,
    readingDirection,
  })

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin" size={48} />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex h-screen items-center justify-center">
        <ErrorDisplay>
          <ErrorTitle>Failed to Load Reader</ErrorTitle>
          <ErrorDescription>
            Could not fetch translation data. The backend may be unavailable.
          </ErrorDescription>
          <Button onClick={() => refetch()} variant="default">
            Retry
          </Button>
        </ErrorDisplay>
      </div>
    )
  }

  if (progress.loadError) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3">
        <p>Could not restore reading progress.</p>
        <Button onClick={() => void progress.retry()}>Retry</Button>
      </div>
    )
  }

  if (pagesLoading || (pages.length > 0 && !progress.ready)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin" size={48} />
      </div>
    )
  }

  if (pagesError) {
    return (
      <div className="flex h-screen items-center justify-center">
        <ErrorDisplay>
          <ErrorTitle>Failed to Load Pages</ErrorTitle>
          <ErrorDescription>{pagesError.message}</ErrorDescription>
          <Button onClick={retryPages} variant="default">
            Retry
          </Button>
        </ErrorDisplay>
      </div>
    )
  }

  return (
    <ReaderSettingsSheet
      title={data?.chapter.manga.title}
      onPrevChapter={handlePrevChapter}
      onNextChapter={handleNextChapter}
      onNextPage={handleNextPage}
      onPrevPage={handlePrevPage}
    >
      <div className="relative h-screen">
        {progress.saveError && (
          <div
            role="alert"
            className="absolute top-2 left-2 z-50 rounded bg-background p-2 text-sm shadow"
          >
            Progress not saved. Check your connection.
          </div>
        )}
        {readingMode === 'scroll' ? (
          <ScrollViewer
            initialPage={currentPage}
            onComplete={progress.complete}
            pages={pages}
            readingDirection={readingDirection}
            displayMode={displayMode}
            onPrevChapter={handlePrevChapter}
            onNextChapter={handleNextChapter}
          />
        ) : (
          <PageViewer
            onComplete={progress.complete}
            pages={pages}
            readingDirection={readingDirection}
            displayMode={displayMode}
            currentPage={currentPage}
            onNextPage={handleNextPage}
            onPrevPage={handlePrevPage}
          />
        )}
        <ReaderSettingsTrigger />
      </div>
    </ReaderSettingsSheet>
  )
}
