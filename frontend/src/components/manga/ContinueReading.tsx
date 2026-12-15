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
import { Loader2 } from 'lucide-react'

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
      <div className="flex items-center justify-center py-6">
        <Loader2 className="size-4 animate-spin" />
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
    <section className="mb-8 space-y-3" aria-label="Continue Reading">
      <h2 className="text-xl font-semibold">Continue Reading</h2>
      <div className="grid grid-cols-3 gap-3">
        {data.map((summary) => (
          <article
            key={summary.mangaId}
            className="flex gap-3 rounded-xl border p-3"
          >
            {summary.coverPath && (
              <img
                src={summary.coverPath}
                alt=""
                className="size-20 aspect-square rounded object-cover"
              />
            )}
            <div className="min-w-0 space-y-2 flex flex-col justify-between items-start">
              <Link
                to="/manga/$id"
                params={{ id: String(summary.mangaId) }}
                className="font-medium"
              >
                {summary.title}
              </Link>
              {summary.target?.translationId === null ? (
                <Button asChild variant="outline">
                  <Link
                    to="/manga/$id"
                    params={{ id: String(summary.mangaId) }}
                  >
                    Choose translation · Chapter {summary.target.number}
                  </Link>
                </Button>
              ) : (
                <ContinueLink summary={summary} size="sm" />
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
