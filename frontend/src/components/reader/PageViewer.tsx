import type { TranslationPage } from '#/services/api/mangaApi'
import { mediaUrl } from '#/lib/mediaUrl'
import { useState, useEffect } from 'react'
import { PageIndicator } from './PageIndicator'

interface PageViewerProps {
  pages: TranslationPage[]
  readingDirection?: 'ltr' | 'rtl'
  displayMode: 'single' | 'double'
  currentPage: number
  onNextPage: () => void
  onPrevPage: () => void
  onComplete?: () => void
}

export function PageViewer({
  pages,
  displayMode,
  readingDirection = 'ltr',
  currentPage,
  onNextPage,
  onPrevPage,
  onComplete,
}: PageViewerProps) {
  const [errored, setErrored] = useState<Set<number>>(new Set())

  useEffect(() => {
    setErrored(new Set())
  }, [pages])

  if (pages.length === 0) return null

  const clampedPage = Math.min(currentPage, pages.length - 1)

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const third = rect.width / 3

    if (x < third) {
      ;(readingDirection === 'rtl' ? onNextPage : onPrevPage)()
    } else if (x > third * 2) {
      ;(readingDirection === 'rtl' ? onPrevPage : onNextPage)()
    }
  }

  function handleImgError(index: number) {
    setErrored((prev) => new Set(prev).add(index))
  }

  function renderImage(index: number, fullWidth?: boolean) {
    if (errored.has(index)) {
      return (
        <div
          key={`placeholder-${index}`}
          className="flex items-center justify-center bg-zinc-800 text-zinc-400 max-h-screen max-w-full aspect-3/4"
          data-testid={`page-placeholder-${index}`}
        >
          Page {index + 1}
        </div>
      )
    }
    return (
      <img
        key={`img-${index}`}
        src={mediaUrl(pages[index].path)}
        width={pages[index].width}
        height={pages[index].height}
        alt={`Page ${index + 1}`}
        className={
          displayMode === 'single' || fullWidth
            ? 'max-h-screen max-w-full object-contain'
            : 'max-h-screen max-w-[50vw] object-contain'
        }
        onError={() => handleImgError(index)}
        onLoad={() => {
          if (index === pages.length - 1) onComplete?.()
          const next = clampedPage + (displayMode === 'double' ? 2 : 1)
          if (pages[next] && index === clampedPage) {
            const image = new Image()
            image.src = mediaUrl(pages[next].path)
          }
        }}
      />
    )
  }

  return (
    <div
      className="flex items-center justify-center h-full relative"
      onClick={handleClick}
      data-testid="page-viewer-container"
    >
      {displayMode === 'double' && clampedPage + 1 < pages.length ? (
        <div
          style={{
            flexDirection: readingDirection === 'rtl' ? 'row-reverse' : 'row',
          }}
          className="flex items-center justify-center gap-1 h-full"
        >
          {renderImage(clampedPage)}
          {renderImage(clampedPage + 1)}
        </div>
      ) : (
        renderImage(clampedPage, displayMode === 'double')
      )}
      <PageIndicator
        current={clampedPage}
        total={pages.length}
        displayMode={displayMode}
      />
    </div>
  )
}
