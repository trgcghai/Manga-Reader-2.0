import type { useLibraryFilters } from '#/hooks/useLibraryFilters'
import { READING_FLAGS } from '#/services/api/mangaApi'
import { Input } from '#/components/ui/input'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'

export function LibraryFilters({
  filters,
  updateFilters,
  clear,
}: ReturnType<typeof useLibraryFilters>) {
  const selectClass = 'h-9 w-full rounded-md border bg-background px-3 text-sm'
  return (
    <div className="mb-6 space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {(['search', 'authors', 'genres'] as const).map((key) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={`library-${key}`}>
              {key === 'search'
                ? 'Search library'
                : key === 'authors'
                  ? 'Authors'
                  : 'Genres'}
            </Label>
            <Input
              id={`library-${key}`}
              value={filters[key]}
              placeholder={
                key === 'search'
                  ? 'Title, description, author, genre�'
                  : 'Names, separated by commas'
              }
              onChange={(event) =>
                void updateFilters({ [key]: event.target.value }, true)
              }
            />
          </div>
        ))}
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="library-status">Publication status</Label>
          <select
            id="library-status"
            className={selectClass}
            value={filters.status}
            onChange={(event) =>
              void updateFilters({
                status: event.target.value as typeof filters.status,
              })
            }
          >
            <option value="all">All statuses</option>
            <option value="ongoing">Ongoing</option>
            <option value="completed">Completed</option>
            <option value="paused">Paused</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="library-reading">Reading status</Label>
          <select
            id="library-reading"
            className={selectClass}
            value={filters.readingFlag}
            onChange={(event) =>
              void updateFilters({
                readingFlag: event.target.value as typeof filters.readingFlag,
              })
            }
          >
            <option value="all">All manga</option>
            <option value="any">Any reading status</option>
            {READING_FLAGS.map((flag) => (
              <option key={flag} value={flag}>
                {flag.charAt(0).toUpperCase() + flag.slice(1)}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="library-sort">Sort by</Label>
          <select
            id="library-sort"
            className={selectClass}
            value={filters.sort}
            onChange={(event) =>
              void updateFilters({
                sort: event.target.value as typeof filters.sort,
              })
            }
          >
            <option value="newest">Newest added</option>
            <option value="oldest">Oldest added</option>
            <option value="title-asc">Title A�Z</option>
            <option value="title-desc">Title Z�A</option>
            <option value="updated">Recently updated</option>
          </select>
        </div>
        <Button variant="outline" onClick={() => void clear()}>
          Clear filters
        </Button>
      </div>
    </div>
  )
}
