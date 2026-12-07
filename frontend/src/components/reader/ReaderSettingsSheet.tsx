import { useCallback } from 'react'
import type { ReactNode } from 'react'
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '#/components/ui/command'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  PanelsLeftRight,
  PanelsTopBottom,
  Settings,
  SquareArrowLeft,
  SquareArrowRight,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '#/components/ui/sheet'
import { Separator } from '#/components/ui/separator'

import { ButtonGroup } from '#/components/ui/button-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { useReaderChapters } from '#/hooks/useManga'
import { useReaderStore } from '#/stores/rootStore'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#/components/ui/tooltip'

function getPageItems(displayMode: 'single' | 'double', totalPages: number) {
  if (displayMode === 'single') {
    return Array.from({ length: totalPages }, (_, i) => ({
      value: String(i),
      label: String(i + 1),
    }))
  }
  const items: { value: string; label: string }[] = []
  for (let i = 0; i < totalPages; i += 2) {
    const end = Math.min(i + 2, totalPages)
    items.push({
      value: String(i),
      label: end - i === 2 ? `${i + 1}-${end}` : String(i + 1),
    })
  }
  return items
}

interface ReaderSettingsSheetProps {
  children?: ReactNode
  title?: string
  onPrevChapter: () => void
  onNextChapter: () => void
  onPrevPage: () => void
  onNextPage: () => void
}

export function ReaderSettingsSheet({
  children,
  title,
  onPrevChapter,
  onNextChapter,
  onPrevPage,
  onNextPage,
}: ReaderSettingsSheetProps) {
  const {
    displayMode,
    readingMode,
    readingDirection,
    setReadingDirection,
    currentChapter,
    currentTranslation,
    setDisplayMode,
    setReadingMode,
    currentPage,
    totalPages,
    setCurrentPage,
  } = useReaderStore()

  const navigate = useNavigate()

  const { data: chapters, isLoading: chaptersLoading } = useReaderChapters(
    currentChapter?.mangaId,
    currentTranslation?.translator.id,
    currentTranslation?.language,
  )

  const handleJumpChapter = useCallback(
    (chapterId: string) => {
      const chapter = chapters?.find((c) => c.chapterId === Number(chapterId))
      if (chapter?.translationId) {
        navigate({
          to: '/reader/$translationId',
          params: { translationId: String(chapter.translationId) },
        })
      }
    },
    [chapters, navigate],
  )

  return (
    <Sheet>
      {children}
      <SheetContent side="right" className="w-80 gap-6" showOverlay={false}>
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
        </SheetHeader>
        <div className="flex flex-col gap-6 px-4">
          <div className="flex flex-col gap-3">
            <Link
              className="text-sm font-medium text-muted-foreground line-clamp-2 hover:text-primary hover:bg-muted p-2 rounded-lg"
              to="/manga/$id"
              params={{ id: String(currentChapter?.mangaId) }}
            >
              {title}
            </Link>
          </div>
          {currentChapter && readingMode === 'page' && (
            <>
              <Separator />
              <div className="flex flex-col gap-3">
                <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Chapter
                </h3>
                <div
                  className={`flex items-center gap-1 ${readingDirection === 'rtl' ? 'flex-row-reverse' : ''}`}
                >
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous chapter"
                    onClick={onPrevChapter}
                  >
                    <ChevronLeft
                      className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                    />
                  </Button>
                  <Select
                    value={String(currentChapter.id)}
                    onValueChange={handleJumpChapter}
                  >
                    <SelectTrigger
                      disabled={chaptersLoading}
                      className="w-full"
                    >
                      {chaptersLoading ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="size-3 animate-spin" />
                        </span>
                      ) : (
                        <SelectValue placeholder="Jump to chapter..." />
                      )}
                    </SelectTrigger>
                    <SelectContent>
                      {chapters?.map((ch) => (
                        <SelectItem
                          key={ch.chapterId}
                          value={String(ch.chapterId)}
                          disabled={
                            !ch.translationId ||
                            ch.chapterId === currentChapter.id
                          }
                        >
                          {`Chapter ${Number(ch.number)}`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next chapter"
                    onClick={onNextChapter}
                  >
                    <ChevronRight
                      className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                    />
                  </Button>
                </div>
              </div>
            </>
          )}
          {readingMode === 'page' && totalPages > 0 && (
            <>
              <div className="flex flex-col gap-3">
                <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Page
                </h3>
                <div
                  className={`flex items-center gap-1 ${readingDirection === 'rtl' ? 'flex-row-reverse' : ''}`}
                >
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous page"
                    onClick={onPrevPage}
                  >
                    <ChevronLeft
                      className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                    />
                  </Button>
                  <Select
                    value={String(
                      displayMode === 'double'
                        ? currentPage - (currentPage % 2)
                        : currentPage,
                    )}
                    onValueChange={(v) => setCurrentPage(Number(v))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {getPageItems(displayMode, totalPages).map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next page"
                    onClick={onNextPage}
                  >
                    <ChevronRight
                      className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                    />
                  </Button>
                </div>
              </div>
            </>
          )}
          <Separator />
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Reading direction
            </h3>
            <ButtonGroup aria-label="Reading direction" className="w-full">
              {(['rtl', 'ltr'] as const).map((direction) => (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      key={direction}
                      className="flex-1"
                      aria-pressed={readingDirection === direction}
                      variant={
                        readingDirection === direction ? 'default' : 'outline'
                      }
                      onClick={() => setReadingDirection(direction)}
                    >
                      {direction === 'rtl' ? (
                        <SquareArrowLeft
                          className="size-4"
                          aria-label="Left to right"
                        />
                      ) : (
                        <SquareArrowRight
                          className="size-4"
                          aria-label="Right to left"
                        />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    {direction === 'rtl' ? 'Right to left' : 'Left to right'}
                  </TooltipContent>
                </Tooltip>
              ))}
            </ButtonGroup>
          </div>
          <Separator />
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Display Mode
            </h3>
            <ButtonGroup
              className="w-full"
              role="radiogroup"
              aria-label="Display Mode"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={displayMode === 'single' ? 'default' : 'outline'}
                    className="flex-1"
                    onClick={() => setDisplayMode('single')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M10 12H8" />
                      <path d="M16 12h-2" />
                      <path d="M21 16v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3" />
                      <path d="M21 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v3" />
                      <path d="M22 12h-2" />
                      <path d="M4 12H2" />
                    </svg>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Single</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={displayMode === 'double' ? 'default' : 'outline'}
                    className="flex-1"
                    onClick={() => setDisplayMode('double')}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    >
                      <path d="M12 14v2" />
                      <path d="M12 20v2" />
                      <path d="M12 2v2" />
                      <path d="M12 8v2" />
                      <path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3" />
                      <path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3" />
                    </svg>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Double</TooltipContent>
              </Tooltip>
            </ButtonGroup>
          </div>
          <Separator />
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Reading Mode
            </h3>
            <ButtonGroup
              className="w-full"
              role="radiogroup"
              aria-label="Reading Mode"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={readingMode === 'page' ? 'default' : 'outline'}
                    className="flex-1"
                    onClick={() => setReadingMode('page')}
                  >
                    <PanelsLeftRight className="size-4" aria-label="Page" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Page</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={readingMode === 'scroll' ? 'default' : 'outline'}
                    className="flex-1"
                    onClick={() => setReadingMode('scroll')}
                  >
                    <PanelsTopBottom className="size-4" aria-label="Scroll" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">Scroll</TooltipContent>
              </Tooltip>
            </ButtonGroup>
          </div>
          <Separator />
          <div className="flex flex-col gap-3">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Navigation
            </h3>
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-medium text-muted-foreground mb-2">
                  Page Mode
                </h4>
                <Command className="rounded-lg border-border">
                  <CommandList className="max-h-none overflow-visible">
                    <CommandGroup>
                      <CommandItem>
                        <span>Next Page</span>
                        <CommandShortcut className="flex items-center gap-1">
                          <ArrowRight
                            className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                          />
                          <span>/ Space</span>
                        </CommandShortcut>
                      </CommandItem>
                      <CommandItem>
                        <span>Prev Page</span>
                        <CommandShortcut>
                          <ArrowLeft
                            className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                          />
                        </CommandShortcut>
                      </CommandItem>
                    </CommandGroup>
                  </CommandList>
                </Command>
              </div>
              <div>
                <h4 className="text-xs font-medium text-muted-foreground mb-2">
                  Scroll Mode
                </h4>
                <Command className="rounded-lg border-border">
                  <CommandList className="max-h-none overflow-visible">
                    <CommandGroup>
                      <CommandItem>
                        <span>Scroll Up</span>
                        <CommandShortcut className="flex items-center gap-1">
                          <ArrowUp className="size-4" />
                          <span>/ PgUp</span>
                        </CommandShortcut>
                      </CommandItem>
                      <CommandItem>
                        <span>Scroll Down</span>
                        <CommandShortcut className="flex items-center gap-1">
                          <ArrowDown className="size-4" />
                          <span>/ PgDn / Space</span>
                        </CommandShortcut>
                      </CommandItem>
                      <CommandItem>
                        <span>Prev Chapter</span>
                        <CommandShortcut>
                          <ArrowLeft
                            className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                          />
                        </CommandShortcut>
                      </CommandItem>
                      <CommandItem>
                        <span>Next Chapter</span>
                        <CommandShortcut>
                          <ArrowRight
                            className={`size-4 ${readingDirection === 'rtl' ? 'rotate-180' : ''}`}
                          />
                        </CommandShortcut>
                      </CommandItem>
                    </CommandGroup>
                  </CommandList>
                </Command>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}

export function ReaderSettingsTrigger() {
  return (
    <SheetTrigger asChild>
      <Button variant="ghost" size="icon" className="absolute top-2 right-2">
        <Settings className="size-5" />
      </Button>
    </SheetTrigger>
  )
}
