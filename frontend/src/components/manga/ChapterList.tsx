import type { ChapterDetail } from '#/services/api/mangaApi'
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty'
import { BookOpen, Square, SquareCheckBig } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { cn } from '#/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '#/components/ui/tooltip'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { formatDistanceToNow } from '#/lib/dateTimeFormatter'
import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'

interface ChapterListProps {
  chapterKey?: string | null
  chapters: ChapterDetail[]
  readChapterIds?: number[]
  onMark?: (chapterId: number, read: boolean, through?: boolean) => void
  marking?: boolean
}

export function ChapterList({
  chapters,
  chapterKey,
  readChapterIds = [],
  onMark,
  marking,
}: ChapterListProps) {
  const checkboxPrefix = useId()
  const [pendingChapter, setPendingChapter] = useState<ChapterDetail | null>(
    null,
  )
  const activeCheckbox = useRef<HTMLInputElement | null>(null)

  const confirmRead = (through: boolean) => {
    if (!pendingChapter || marking) return
    onMark?.(pendingChapter.id, true, through)
    setPendingChapter(null)
  }

  if (chapters.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookOpen />
          </EmptyMedia>
          <EmptyTitle>No chapters yet</EmptyTitle>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <TooltipProvider>
      <div className="space-y-3">
        {chapters.map((chapter) => (
          <div
            key={chapter.id}
            id={`chapter-${chapter.id}`}
            className="rounded-xl border bg-muted/40 px-4 py-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                Chapter {Number(chapter.number)}{' '}
                {chapter.title && ` | ${chapter.title}`}
              </span>
              {onMark && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Label
                      htmlFor={`${checkboxPrefix}-${chapter.id}`}
                      className={cn(
                        'inline-flex size-11 items-center justify-center rounded-md cursor-pointer',
                        marking && 'cursor-not-allowed opacity-50',
                      )}
                    >
                      <input
                        id={`${checkboxPrefix}-${chapter.id}`}
                        type="checkbox"
                        className="peer sr-only"
                        checked={readChapterIds.includes(chapter.id)}
                        disabled={marking}
                        onChange={(event) => {
                          activeCheckbox.current = event.currentTarget
                          if (event.currentTarget.checked)
                            setPendingChapter(chapter)
                          else onMark(chapter.id, false)
                        }}
                      />
                      <span className="rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring">
                        {readChapterIds.includes(chapter.id) ? (
                          <SquareCheckBig
                            className="size-5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square className="size-5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="sr-only">
                        Mark chapter {Number(chapter.number)} as{' '}
                        {readChapterIds.includes(chapter.id)
                          ? 'unread'
                          : 'read'}
                      </span>
                    </Label>
                  </TooltipTrigger>
                  <TooltipContent>
                    Mark chapter {Number(chapter.number)} as{' '}
                    {readChapterIds.includes(chapter.id) ? 'unread' : 'read'}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>

            <div className="mt-2 space-y-2 -mx-2">
              {chapter.translations.map((tr) => (
                <Link
                  to={`/reader/$translationId`}
                  params={{ translationId: tr.id.toString() }}
                  key={tr.id}
                >
                  <div
                    key={tr.id}
                    className={cn(
                      'flex items-center justify-between gap-2 py-1 px-2 rounded-lg cursor-pointer',
                      readChapterIds.includes(chapter.id)
                        ? 'bg-primary/30 hover:bg-primary/20'
                        : 'hover:bg-muted',
                    )}
                  >
                    <p className="text-base text-muted-foreground">
                      {chapterKey?.trim() || 'Chapter'} {Number(chapter.number)}{' '}
                      | {tr.language}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(tr.createdAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Dialog
        open={pendingChapter !== null}
        onOpenChange={(open) => {
          if (!open) setPendingChapter(null)
        }}
      >
        <DialogContent
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            activeCheckbox.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>
              Mark chapter {pendingChapter && Number(pendingChapter.number)} as
              read?
            </DialogTitle>
            <DialogDescription>
              Mark only this chapter, or this chapter and all earlier chapters
              as read.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-wrap">
            <Button
              type="button"
              variant="secondary"
              disabled={marking}
              onClick={() => confirmRead(true)}
            >
              This and earliers
            </Button>
            <Button
              type="button"
              disabled={marking}
              onClick={() => confirmRead(false)}
            >
              This only
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  )
}
