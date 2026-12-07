import type { useLibraryFilters } from '#/hooks/useLibraryFilters'
import { READING_FLAGS } from '#/services/api/mangaApi'
import { Input } from '#/components/ui/input'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import { X } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'

const PUBLICATION_STATUS_OPTIONS = [
  {
    label: 'All statuses',
    value: 'all',
  },
  {
    label: 'Ongoing',
    value: 'ongoing',
  },
  {
    label: 'Completed',
    value: 'completed',
  },
  {
    label: 'Paused',
    value: 'paused',
  },
]

const READING_STATUS_OPTIONS = [
  {
    label: 'All manga',
    value: 'all',
  },
  {
    label: 'Any reading status',
    value: 'any',
  },
  ...READING_FLAGS.map((flag) => ({
    label: flag.charAt(0).toUpperCase() + flag.slice(1),
    value: flag,
  })),
]

const SORT_OPTIONS = [
  {
    label: 'Newest added',
    value: 'newest',
  },
  {
    label: 'Oldest added',
    value: 'oldest',
  },
  {
    label: 'Title A-Z',
    value: 'title-asc',
  },
  {
    label: 'Title Z-A',
    value: 'title-desc',
  },
  {
    label: 'Recently updated',
    value: 'updated',
  },
]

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
                  ? 'Title, description, author, genre...'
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
          <Select
            value={filters.status}
            onValueChange={(v) =>
              updateFilters({ status: v as typeof filters.status }, true)
            }
          >
            <SelectTrigger className={selectClass} id="library-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PUBLICATION_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="library-reading">Reading status</Label>
          <Select
            value={filters.readingFlag}
            onValueChange={(v) =>
              updateFilters(
                { readingFlag: v as typeof filters.readingFlag },
                true,
              )
            }
          >
            <SelectTrigger className={selectClass} id="library-reading">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {READING_STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="library-sort">Sort by</Label>
          <Select
            value={filters.sort}
            onValueChange={(v) =>
              // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
              updateFilters({ sort: v as typeof filters.sort }, true)
            }
          >
            <SelectTrigger className={selectClass} id="library-sort">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="destructive" onClick={() => void clear()}>
          <X className="size-4" aria-hidden="true" />
          Clear filters
        </Button>
      </div>
    </div>
  )
}
