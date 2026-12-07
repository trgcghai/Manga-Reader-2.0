import { useState, useEffect, useRef } from 'react'
import { useReaderStore } from '#/stores/rootStore'
import { ScrollArea } from '#/components/ui/scroll-area'
import { Button } from '#/components/ui/button'
import { ButtonGroup, ButtonGroupSeparator } from '#/components/ui/button-group'
import { ArrowLeft, ArrowRight } from 'lucide-react'

interface ScrollViewerProps {
  pages: string[]
  readingDirection?: 'ltr' | 'rtl'
  displayMode: 'single' | 'double'
  onPrevChapter: () => void
  onNextChapter: () => void
  initialPage?: number
  onComplete?: () => void
}

export function ScrollViewer(props: ScrollViewerProps) {
  return <ScrollContent key={props.displayMode} {...props} />
}

function ScrollContent({
  pages,
  displayMode,
  readingDirection = 'ltr',
  onPrevChapter,
  onNextChapter,
  initialPage = 0,
  onComplete,
}: ScrollViewerProps) {
  const [errored, setErrored] = useState<Set<number>>(new Set())
  const containerRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const startPage = useRef(initialPage)
  const [loaded, setLoaded] = useState<Set<number>>(new Set())
  const [restored, setRestored] = useState(false)

  useEffect(() => {
    if (loaded.size !== pages.length || !pages.length || restored) return
    const container = containerRef.current
    const index =
      displayMode === 'double'
        ? Math.floor(startPage.current / 2) * 2
        : startPage.current
    const target = container?.querySelector<HTMLElement>(
      `[data-page-index="${index}"]`,
    )
    if (container && target)
      container.scrollTop +=
        target.getBoundingClientRect().top -
        container.getBoundingClientRect().top
    setRestored(true)
  }, [loaded, pages, restored, displayMode])

  useEffect(() => {
    if (!restored || !endRef.current || errored.size) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onComplete?.()
      },
      { root: containerRef.current, threshold: 1 },
    )
    observer.observe(endRef.current)
    return () => observer.disconnect()
  }, [restored, onComplete, errored])

  useEffect(() => {
    setErrored(new Set())
  }, [pages])

  function renderPage(index: number, fullWidth?: boolean) {
    if (errored.has(index)) {
      return (
        <div
          key={`placeholder-${index}`}
          className="flex items-center justify-center bg-zinc-800 text-zinc-400 max-h-screen max-w-full aspect-3/4"
        >
          Page {index + 1}
        </div>
      )
    }
    return (
      <img
        key={`img-${index}`}
        src={pages[index]}
        alt={`Page ${index + 1}`}
        className={
          displayMode === 'single' || fullWidth
            ? 'max-h-screen max-w-full object-contain'
            : 'max-w-[50vw] max-h-screen object-contain'
        }
        onLoad={() => setLoaded((prev) => new Set(prev).add(index))}
        onError={() => {
          setErrored((prev) => new Set(prev).add(index))
          setLoaded((prev) => new Set(prev).add(index))
        }}
      />
    )
  }

  function renderContent() {
    if (displayMode === 'single') {
      return pages.map((_, i) => (
        <div
          key={`page-${i}`}
          data-page-index={i}
          className="flex items-center justify-center"
        >
          {renderPage(i)}
        </div>
      ))
    }

    const spreads: React.ReactNode[] = []
    for (let i = 0; i < pages.length; i += 2) {
      if (i + 1 < pages.length) {
        spreads.push(
          <div
            key={`spread-${i}`}
            data-page-index={i}
            style={{
              flexDirection: readingDirection === 'rtl' ? 'row-reverse' : 'row',
            }}
            className="flex items-center justify-center gap-1"
          >
            {renderPage(i)}
            {renderPage(i + 1)}
          </div>,
        )
      } else {
        spreads.push(
          <div
            key={`spread-${i}`}
            data-page-index={i}
            className="flex items-center justify-center"
          >
            {renderPage(i, true)}
          </div>,
        )
      }
    }
    return spreads
  }

  useEffect(() => {
    const container = containerRef.current
    if (!container || !restored) return

    const sentinels =
      container.querySelectorAll<HTMLElement>('[data-page-index]')
    if (sentinels.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const intersecting = entries.filter((e) => e.isIntersecting)
        if (intersecting.length === 0) return

        intersecting.sort(
          (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
        )

        const target = intersecting[0]
        const index = Number(
          (target.target as HTMLElement).getAttribute('data-page-index'),
        )
        if (!isNaN(index)) {
          useReaderStore.getState().setCurrentPage(index)
        }
      },
      {
        root: container,
        rootMargin: '-40% 0px -40% 0px',
        threshold: 0,
      },
    )

    sentinels.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [pages, displayMode, restored])

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const container = containerRef.current
      if (!container) return

      const tag = (e.target as HTMLElement).tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        (e.target as HTMLElement).isContentEditable
      )
        return

      const viewportHeight = container.clientHeight

      switch (e.key) {
        case 'ArrowUp':
          if (container.scrollTop > 0) {
            e.preventDefault()
            container.scrollBy({
              top: -(viewportHeight * 0.9),
              behavior: 'auto',
            })
          }
          break
        case 'ArrowDown':
          if (container.scrollTop + viewportHeight < container.scrollHeight) {
            e.preventDefault()
            container.scrollBy({ top: viewportHeight * 0.9, behavior: 'auto' })
          }
          break
        case 'PageUp':
          if (container.scrollTop > 0) {
            e.preventDefault()
            container.scrollBy({ top: -viewportHeight, behavior: 'auto' })
          }
          break
        case 'PageDown':
          if (container.scrollTop + viewportHeight < container.scrollHeight) {
            e.preventDefault()
            container.scrollBy({ top: viewportHeight, behavior: 'auto' })
          }
          break
        case ' ':
          if (container.scrollTop + viewportHeight < container.scrollHeight) {
            e.preventDefault()
            container.scrollBy({ top: viewportHeight, behavior: 'auto' })
          }
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (pages.length === 0) return null

  return (
    <div className="relative h-full">
      <ScrollArea
        ref={containerRef}
        className="h-full"
        data-testid="scroll-viewer-container"
      >
        <div className="mx-auto max-w-8xl">
          <div className="flex items-center justify-center gap-2 py-4">
            <ButtonGroup
              className={
                readingDirection === 'rtl' ? 'flex-row-reverse' : undefined
              }
            >
              <Button
                variant="default"
                className="border"
                size="sm"
                onClick={onPrevChapter}
              >
                <ArrowLeft
                  className={`mr-1 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                />
                Previous Chapter
              </Button>
              <ButtonGroupSeparator />
              <Button
                variant="default"
                className="border"
                size="sm"
                onClick={onNextChapter}
              >
                Next Chapter
                <ArrowRight
                  className={`mr-1 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                />
              </Button>
            </ButtonGroup>
          </div>
          {renderContent()}
          <div ref={endRef} className="h-px" aria-hidden="true" />
          <div className="flex items-center justify-center gap-2 py-4">
            <ButtonGroup
              className={
                readingDirection === 'rtl' ? 'flex-row-reverse' : undefined
              }
            >
              <Button
                variant="default"
                className="border"
                size="sm"
                onClick={onPrevChapter}
              >
                <ArrowLeft
                  className={`mr-1 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                />
                Previous Chapter
              </Button>
              <ButtonGroupSeparator />
              <Button
                variant="default"
                className="border"
                size="sm"
                onClick={onNextChapter}
              >
                Next Chapter
                <ArrowRight
                  className={`mr-1 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                />
              </Button>
            </ButtonGroup>
          </div>
        </div>
      </ScrollArea>
    </div>
  )
}
