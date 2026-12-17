import { Link } from '@tanstack/react-router'
import { useContinueReading } from '#/hooks/useProgress'
import type { ProgressSummary } from '#/services/api/progressApi'
import type { VariantProps } from 'class-variance-authority'
import { Button } from '#/components/ui/button'
import type { buttonVariants } from '#/components/ui/button'
import {
  ErrorDescription,
  ErrorDisplay,
  ErrorTitle,
} from '#/components/ui/error-display'
import { ArrowRight, BookOpen, Bookmark, Languages } from 'lucide-react'
import { Card } from '#/components/ui/card'
import { Skeleton } from '#/components/ui/skeleton'

export function ContinueLink({
  summary,
  size = 'default',
  variant = 'default',
}: {
  summary: ProgressSummary
  size?: VariantProps<typeof buttonVariants>['size']
  variant?: VariantProps<typeof buttonVariants>['variant']
}) {
  if (summary.caughtUp) {
    return <p className="text-sm text-muted-foreground">Caught up</p>
  }

  const target = summary.target

  if (!target) return null

  if (target.translationId === null) {
    return (
      <Button asChild variant="outline" size={size}>
        <a href={`#chapter-${target.chapterId}`}>
          Choose translation · Chapter {target.number}
        </a>
      </Button>
    )
  }

  return (
    <Button asChild size={size} variant={variant}>
      <Link
        to="/reader/$translationId"
        params={{ translationId: String(target.translationId) }}
      >
        {summary.started ? 'Continue' : 'Start reading'} · Chapter{' '}
        {target.number}
        {target.totalPages ? ` · Page ${target.page + 1}` : ''}
      </Link>
    </Button>
  )
}

export function ContinueReading() {
  const { data, isPending, isError, refetch } = useContinueReading()

  if (isPending) {
    return (
      <div role="status" className="mb-8 space-y-4">
        <span className="sr-only">Loading reading progress</span>
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-40 w-full rounded-xl sm:max-w-md" />
      </div>
    )
  }

  if (isError) {
    return (
      <ErrorDisplay role="alert" className="mb-6 text-sm">
        <ErrorTitle>Failed to load reading progress.</ErrorTitle>
        <ErrorDescription>
          Could not fetch reading progress. The backend may be unavailable.
        </ErrorDescription>
        <Button onClick={() => void refetch()}>Retry</Button>
      </ErrorDisplay>
    )
  }

  if (!data.length) return null

  return (
    <section className="mb-8 space-y-4" aria-labelledby="continue-reading">
      <h2
        id="continue-reading"
        className="flex items-center gap-2 text-xl font-semibold tracking-tight"
      >
        <Bookmark aria-hidden="true" className="size-5 text-primary" />
        Continue Reading
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((summary) => (
          <li key={summary.mangaId} className="min-w-0">
            <ReadingCard summary={summary} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function ReadingCard({ summary }: { summary: ProgressSummary }) {
  const { target, caughtUp } = summary
  const pageCount = target?.totalPages
  const currentPage =
    target && pageCount ? Math.min(target.page + 1, pageCount) : null
  return (
    <Card className="h-full min-h-40 flex-row gap-0 overflow-hidden py-0">
      <div className="relative w-1/3 max-w-28 shrink-0 bg-muted">
        {summary.coverPath ? (
          <img
            src={summary.coverPath}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="grid h-full place-items-center bg-linear-to-br from-primary/10 to-muted">
            <BookOpen
              aria-hidden="true"
              className="size-8 text-muted-foreground"
            />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2 p-3 sm:p-4">
        <h3 className="max-w-full font-semibold leading-snug">
          <Link
            to="/manga/$id"
            params={{ id: String(summary.mangaId) }}
            className="line-clamp-2 rounded-sm [overflow-wrap:anywhere] hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            {summary.title}
          </Link>
        </h3>
        {caughtUp ? (
          <p className="text-sm text-muted-foreground">Caught up</p>
        ) : (
          target && (
            <>
              <div className="w-full space-y-1.5">
                <p className="text-xs text-muted-foreground">
                  Chapter {target.number}
                  {currentPage !== null &&
                    ` · Page ${currentPage} of ${pageCount}`}
                </p>
                {currentPage !== null && pageCount && (
                  <progress
                    aria-label="Chapter reading progress"
                    value={currentPage}
                    max={pageCount}
                    className="block h-1 w-full overflow-hidden rounded-full border-0 bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                  />
                )}
              </div>
              {target.translationId === null ? (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="mt-auto h-auto min-h-8 whitespace-normal"
                >
                  <Link
                    to="/manga/$id"
                    params={{ id: String(summary.mangaId) }}
                  >
                    <Languages aria-hidden="true" />
                    Choose translation
                  </Link>
                </Button>
              ) : (
                <Button asChild size="sm" className="mt-auto">
                  <Link
                    to="/reader/$translationId"
                    params={{ translationId: String(target.translationId) }}
                  >
                    {summary.started ? 'Continue' : 'Start reading'}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              )}
            </>
          )
        )}
      </div>
    </Card>
  )
}
