import { MetadataValueEditor } from './MetadataValueEditor'
import { useState } from 'react'
import { useSearchSource, useApplyMetadata } from '#/hooks/useMetadataSources'
import { Button } from '#/components/ui/button'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LoaderCircle,
  Search,
} from 'lucide-react'
import { ScrollArea } from '#/components/ui/scroll-area'
import { Field, FieldError, FieldLabel } from '#/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Input } from '#/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { fields, fieldLabels } from '#/lib/metadataFields'
import { errorMessage } from '#/lib/apiErrorMessage'
import type {
  Candidate,
  Field as MetadataField,
  MetadataSource,
} from '#/services/api/metadataApi'
import type { MangaResponse } from '#/services/api/mangaApi'

function currentMetadata(manga: MangaResponse): Candidate {
  return {
    title: manga.title,
    coverPath: manga.coverPath,
    description: manga.description,
    status: manga.status,
    alternativeTitles: manga.alternativeTitles,
    authors: manga.authors?.map((a) => a.name),
    genres: manga.genres?.map((g) => g.name),
  }
}
function displayValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value.join(', ') : value) || '-'
}
function sameValue(
  a: string | string[] | undefined,
  b: string | string[] | undefined,
) {
  if (Array.isArray(a) && Array.isArray(b))
    return JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
  return a === b
}
export function MetadataSyncDialog({
  manga,
  sources,
  onClose,
}: {
  manga: MangaResponse
  sources: MetadataSource[]
  onClose: () => void
}) {
  const enabled = sources.filter((s) => s.enabled)
  const [sourceId, setSourceId] = useState(
    enabled.length === 1 ? enabled[0].id : 0,
  )
  const [query, setQuery] = useState(manga.title)
  const [selected, setSelected] = useState<number | null>(null)
  const [draft, setDraft] = useState<Partial<Candidate>>({})
  const [review, setReview] = useState(false)
  const [approved, setApproved] = useState<MetadataField[]>([])
  const search = useSearchSource()
  const apply = useApplyMetadata()
  const reset = () => {
    search.reset()
    setSelected(null)
    setReview(false)
    setApproved([])
    apply.reset()
  }
  const candidate = selected === null ? undefined : search.data?.[selected]
  const local = currentMetadata(manga)
  const differences = fields.filter(
    (k) =>
      candidate?.[k]?.length &&
      (k === 'coverPath'
        ? candidate.coverPath !== manga.coverSourceUrl
        : !sameValue(candidate[k], local[k])),
  )
  const selectedChanges = approved.filter((key) =>
    key === 'coverPath'
      ? draft.coverPath !== manga.coverSourceUrl
      : !sameValue(draft[key], local[key]),
  )
  const invalid = selectedChanges.some((key) => {
    const value = draft[key]
    if (key === 'coverPath') {
      try {
        const url = new URL(draft.coverPath ?? '')
        return url.protocol !== 'https:' || !!url.username || !!url.password
      } catch {
        return true
      }
    }
    return !Array.isArray(value) && !value?.trim()
  })
  const beginReview = () => {
    setDraft({ ...local, coverPath: manga.coverSourceUrl ?? '', ...candidate })
    setApproved(differences)
    setReview(true)
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !apply.isPending) onClose()
      }}
    >
      <DialogContent className="grid max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-4xl!">
        <DialogHeader className="shrink-0 border-b px-5 py-4 pr-12 text-left sm:px-6">
          <DialogTitle className="flex items-center gap-2">
            Sync metadata
          </DialogTitle>
        </DialogHeader>
        <ScrollArea
          key={review ? 'review' : 'search'}
          className="min-h-0 overflow-hidden [&>[data-slot=scroll-area-viewport]>div]:block!"
        >
          <div className="flex flex-col gap-5 p-5 sm:p-6">
            {!review ? (
              <>
                <form
                  className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-end"
                  onSubmit={(e) => {
                    e.preventDefault()
                    reset()
                    search.mutate({ id: sourceId, query: query.trim() })
                  }}
                >
                  <Field>
                    <FieldLabel htmlFor="sync-source">Source</FieldLabel>
                    <Select
                      value={
                        enabled.some((s) => s.id === sourceId)
                          ? String(sourceId)
                          : ''
                      }
                      onValueChange={(v) => {
                        setSourceId(Number(v))
                        reset()
                      }}
                    >
                      <SelectTrigger id="sync-source" className="w-full">
                        <SelectValue placeholder="Choose a source" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {enabled.map((s) => (
                            <SelectItem key={s.id} value={String(s.id)}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="sync-query">Search title</FieldLabel>
                    <Input
                      id="sync-query"
                      required
                      maxLength={250}
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value)
                        reset()
                      }}
                    />
                  </Field>
                  <Button
                    disabled={
                      !enabled.some((s) => s.id === sourceId) ||
                      !query.trim() ||
                      search.isPending
                    }
                  >
                    {search.isPending ? (
                      <LoaderCircle
                        data-icon="inline-start"
                        className="animate-spin"
                      />
                    ) : (
                      <Search data-icon="inline-start" />
                    )}
                    {search.isPending ? 'Searching…' : 'Search'}
                  </Button>
                </form>
                {search.isError && (
                  <FieldError>{errorMessage(search.error)}</FieldError>
                )}
                {search.data &&
                  (search.data.length ? (
                    <fieldset className="grid min-w-0 gap-2">
                      <legend className="mb-2 text-sm font-medium">
                        Choose a result{' '}
                        <span className="text-muted-foreground">
                          ({search.data.length})
                        </span>
                      </legend>
                      {search.data.map((item, i) => (
                        <label
                          key={i}
                          className="flex cursor-pointer items-start gap-3 rounded-md border px-4 py-3 transition-colors hover:bg-accent/50 has-checked:border-primary has-checked:bg-accent/50 focus-within:ring-2 focus-within:ring-ring"
                        >
                          <input
                            className="mt-1 shrink-0 accent-primary"
                            type="radio"
                            name="candidate"
                            checked={selected === i}
                            onChange={() => setSelected(i)}
                          />
                          <span className="grid min-w-0 gap-1 text-sm">
                            <strong className="wrap-break-word font-medium">
                              {item.title}
                            </strong>
                            {item.authors?.length ? (
                              <span className="text-muted-foreground">
                                {item.authors.join(', ')}
                              </span>
                            ) : null}
                            {item.description && (
                              <span className="line-clamp-2 text-muted-foreground">
                                {item.description}
                              </span>
                            )}
                          </span>
                        </label>
                      ))}
                    </fieldset>
                  ) : (
                    <p role="status" className="text-sm text-muted-foreground">
                      No matches found. Try another search title or source.
                    </p>
                  ))}
              </>
            ) : (
              candidate && (
                <>
                  <h3 className="text-base font-semibold">
                    Review changes from {candidate.title}
                  </h3>
                  {!differences.length && (
                    <p role="status">Already up to date.</p>
                  )}
                  {
                    <div className="divide-y rounded-md border">
                      {fields.map((key) => (
                        <div key={key} className="grid gap-2 p-4">
                          <label className="flex w-fit items-center gap-2 text-sm font-medium">
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              checked={approved.includes(key)}
                              disabled={apply.isPending}
                              onChange={(e) =>
                                setApproved(
                                  e.target.checked
                                    ? [...approved, key]
                                    : approved.filter((f) => f !== key),
                                )
                              }
                            />
                            {fieldLabels[key]}
                          </label>
                          {key === 'coverPath' && (
                            <p className="text-xs text-muted-foreground">
                              Applying this cover saves a copy in your manga
                              storage.
                            </p>
                          )}
                          <dl className="grid gap-3 text-sm sm:grid-cols-2 sm:gap-6">
                            <div className="min-w-0">
                              <dt className="text-xs text-muted-foreground">
                                Current value
                              </dt>
                              <dd className="mt-1 whitespace-pre-wrap wrap-anywhere text-muted-foreground">
                                {key === 'coverPath' && local.coverPath && (
                                  <img
                                    src={local.coverPath}
                                    alt="Current cover"
                                    referrerPolicy="no-referrer"
                                    className="mb-2 h-24 w-16 rounded border object-contain"
                                  />
                                )}
                                {displayValue(local[key])}
                              </dd>
                            </div>
                            <div className="min-w-0">
                              <dt className="text-xs text-muted-foreground">
                                Proposed value
                              </dt>
                              <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">
                                <fieldset disabled={apply.isPending}>
                                  <MetadataValueEditor
                                    field={key}
                                    draft={draft}
                                    onChange={(change) => {
                                      setDraft((previous) => ({
                                        ...previous,
                                        ...change,
                                      }))
                                      setApproved((previous) =>
                                        previous.includes(key)
                                          ? previous
                                          : [...previous, key],
                                      )
                                    }}
                                  />
                                </fieldset>
                              </dd>
                            </div>
                          </dl>
                        </div>
                      ))}
                    </div>
                  }
                  {invalid && (
                    <FieldError>
                      Enter a value for each selected field and use a public
                      HTTPS URL for the cover.
                    </FieldError>
                  )}
                  {apply.isError && (
                    <FieldError>{errorMessage(apply.error)}</FieldError>
                  )}
                </>
              )
            )}
          </div>
        </ScrollArea>
        <DialogFooter className="shrink-0 border-t px-5 py-3 sm:px-6">
          {review && candidate ? (
            <>
              <Button
                variant="outline"
                disabled={apply.isPending}
                onClick={() => setReview(false)}
              >
                <ArrowLeft data-icon="inline-start" />
                Back to results
              </Button>
              <Button
                disabled={!selectedChanges.length || invalid || apply.isPending}
                onClick={() =>
                  apply.mutate(
                    {
                      id: manga.id,
                      expectedUpdatedAt: manga.updatedAt,
                      changes: Object.fromEntries(
                        selectedChanges.map((key) => [key, draft[key]]),
                      ),
                    },
                    { onSuccess: onClose },
                  )
                }
              >
                <Check data-icon="inline-start" />
                Apply selected changes
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button disabled={!candidate} onClick={beginReview}>
                Review changes
                <ArrowRight data-icon="inline-end" />
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
