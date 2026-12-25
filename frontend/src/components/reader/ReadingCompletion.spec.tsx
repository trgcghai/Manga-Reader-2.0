import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PageViewer } from './PageViewer'
import { ScrollViewer } from './ScrollViewer'

vi.mock('#/components/ui/scroll-area', async () => {
  const { forwardRef } = await import('react')
  return {
    ScrollArea: forwardRef<
      HTMLDivElement,
      React.HTMLAttributes<HTMLDivElement>
    >((props, ref) => <div {...props} ref={ref} />),
  }
})

const chapterPages = Array.from({ length: 6 }, (_, i) => ({
  path: '/' + (i + 1),
  url: 'https://storage.example/manga-pages/' + (i + 1),
  order: i + 1,
  width: 800,
  height: 1200,
}))

describe('reader completion and scroll restoration', () => {
  const observers: {
    callback: IntersectionObserverCallback
    targets: Element[]
    options?: IntersectionObserverInit
  }[] = []
  beforeEach(() => {
    observers.length = 0
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        record: (typeof observers)[number]
        constructor(
          callback: IntersectionObserverCallback,
          options?: IntersectionObserverInit,
        ) {
          this.record = { callback, options, targets: [] }
          observers.push(this.record)
        }
        observe(target: Element) {
          this.record.targets.push(target)
        }
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        return {
          top: Number(this.dataset.pageIndex ?? 0) * 100,
          left: 0,
          right: 100,
          bottom: 100,
          width: 100,
          height: 100,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }
      },
    )
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('uses the left tap zone to advance RTL spreads without changing page numbering', () => {
    const onNextPage = vi.fn()
    const onPrevPage = vi.fn()
    render(
      <PageViewer
        pages={chapterPages.slice(0, 2)}
        currentPage={0}
        displayMode="double"
        readingDirection="rtl"
        onNextPage={onNextPage}
        onPrevPage={onPrevPage}
      />,
    )
    expect(screen.getByAltText('Page 1')).toHaveAttribute(
      'src',
      chapterPages[0].url,
    )
    expect(screen.getByAltText('Page 1').parentElement).toHaveStyle({
      flexDirection: 'row-reverse',
    })
    fireEvent.click(screen.getByTestId('page-viewer-container'), {
      clientX: 10,
    })
    expect(onNextPage).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByTestId('page-viewer-container'), {
      clientX: 90,
    })
    expect(onPrevPage).toHaveBeenCalledOnce()
  })

  it('reverses double-page scroll spreads in RTL', () => {
    render(
      <ScrollViewer
        pages={chapterPages.slice(0, 2)}
        displayMode="double"
        readingDirection="rtl"
        onPrevChapter={() => {}}
        onNextChapter={() => {}}
      />,
    )
    expect(screen.getByAltText('Page 1')).toHaveAttribute(
      'src',
      chapterPages[0].url,
    )
    expect(screen.getByAltText('Page 1').parentElement).toHaveStyle({
      flexDirection: 'row-reverse',
    })
  })

  it.each(['single', 'double'] as const)(
    'completes %s mode only after the final image loads',
    (displayMode) => {
      const onComplete = vi.fn()
      render(
        <PageViewer
          pages={chapterPages.slice(0, 2)}
          currentPage={displayMode === 'double' ? 0 : 1}
          displayMode={displayMode}
          onNextPage={() => {}}
          onPrevPage={() => {}}
          onComplete={onComplete}
        />,
      )
      expect(onComplete).not.toHaveBeenCalled()
      fireEvent.load(screen.getByAltText('Page 2'))
      expect(onComplete).toHaveBeenCalledOnce()
    },
  )

  it('restores the logical page after a layout switch without completing early', () => {
    const pages = chapterPages
    const onComplete = vi.fn()
    const props = {
      pages,
      initialPage: 3,
      onComplete,
      onPrevChapter: () => {},
      onNextChapter: () => {},
    }
    const view = render(<ScrollViewer {...props} displayMode="single" />)
    expect(screen.getByTestId('scroll-viewer-container').scrollTop).toBe(300)
    screen.getAllByRole('img').forEach((img) => fireEvent.load(img))
    expect(screen.getByTestId('scroll-viewer-container').scrollTop).toBe(300)
    view.rerender(<ScrollViewer {...props} displayMode="double" />)
    screen.getAllByRole('img').forEach((img) => fireEvent.load(img))
    expect(screen.getByTestId('scroll-viewer-container').scrollTop).toBe(200)
    expect(onComplete).not.toHaveBeenCalled()
    const end = observers
      .filter((observer) => observer.options?.threshold === 1)
      .at(-1)!
    act(() =>
      end.callback(
        [
          {
            isIntersecting: true,
            target: end.targets[0],
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      ),
    )
    expect(onComplete).toHaveBeenCalledOnce()
  })
})
