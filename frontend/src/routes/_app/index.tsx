import { ClientOnly, createFileRoute, Link } from '@tanstack/react-router'
import { NuqsAdapter } from 'nuqs/adapters/tanstack-router'
import { useLibraryManga } from '#/hooks/useLibraryFilters'
import { MangaCard } from '#/components/manga/MangaCard'
import { ContinueReading } from '#/components/manga/ContinueReading'
import { LibraryFilters } from '#/components/library/LibraryFilters'
import { Pagination } from '#/components/ui/pagination'
import { Skeleton } from '#/components/ui/skeleton'
import {
  ErrorDisplay,
  ErrorTitle,
  ErrorDescription,
} from '#/components/ui/error-display'
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '#/components/ui/empty'
import { BookOpen } from 'lucide-react'
import { Button } from '#/components/ui/button'

export const Route = createFileRoute('/_app/')({ component: LibraryPage })

function LibraryPage() {
  return (
    <>
      <ContinueReading />
      <ClientOnly fallback={<LibrarySkeleton />}>
        <NuqsAdapter>
          <LibraryContent />
        </NuqsAdapter>
      </ClientOnly>
    </>
  )
}

function LibrarySkeleton() {
  return (
    <div
      aria-label="Loading library"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4"
    >
      {Array.from({ length: 8 }, (_, i) => (
        <Skeleton key={i} className="aspect-3/4 rounded-lg" />
      ))}
    </div>
  )
}

function LibraryContent() {
  const { controls, query } = useLibraryManga()
  const { data, isLoading, isError, refetch } = query
  return (
    <div>
      <LibraryFilters {...controls} />
      {isLoading ? (
        <LibrarySkeleton />
      ) : isError ? (
        <ErrorDisplay>
          <ErrorTitle>Failed to Load Library</ErrorTitle>
          <ErrorDescription>
            Could not fetch manga list. The backend may be unavailable.
          </ErrorDescription>
          <Button onClick={() => void refetch()}>Retry</Button>
        </ErrorDisplay>
      ) : !data?.data.length ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BookOpen />
            </EmptyMedia>
            <EmptyTitle>No mangas match this page or your filters</EmptyTitle>
          </EmptyHeader>
          {controls.filters.page > 1 && (
            <Button variant="outline" onClick={() => void controls.setPage(1)}>
              Go to first page
            </Button>
          )}
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:gap-6">
            {data.data.map((manga) => (
              <Link
                key={manga.id}
                to="/manga/$id"
                params={{ id: String(manga.id) }}
              >
                <MangaCard manga={manga} />
              </Link>
            ))}
          </div>
          <Pagination
            page={data.page}
            totalPages={data.totalPages}
            totalItems={data.total}
            pageSize={data.limit}
            onPageChange={(page) => void controls.setPage(page)}
            onPageSizeChange={(limit) => void controls.updateFilters({ limit })}
          />
        </>
      )}
    </div>
  )
}
