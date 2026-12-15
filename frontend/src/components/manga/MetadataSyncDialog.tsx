import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '#/components/ui/dialog'
import {
  fields,
  fieldLabels,
  applyMetadata,
  errorMessage,
  searchSource,
} from '#/services/api/metadataApi'
import type {
  Candidate,
  Field,
  MetadataSource,
} from '#/services/api/metadataApi'
import type { MangaResponse } from '#/services/api/mangaApi'
import { toast } from 'sonner'

function currentMetadata(manga: MangaResponse): Candidate {
  return {
    title: manga.title,
    description: manga.description,
    status: manga.status,
    alternativeTitles: manga.alternativeTitles,
    authors: manga.authors?.map((a) => a.name),
    genres: manga.genres?.map((g) => g.name),
  }
}
function displayValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value.join(', ') : value) || '—'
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
  const [review, setReview] = useState(false)
  const [approved, setApproved] = useState<Field[]>([])
  const client = useQueryClient()
  const search = useMutation({
    mutationFn: () => searchSource(sourceId, query.trim()),
  })
  const apply = useMutation({
    mutationFn: (changes: Partial<Candidate>) =>
      applyMetadata(manga.id, manga.updatedAt, changes),
    onSuccess: () => {
      toast.success('Metadata updated')
      onClose()
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['mangas'] }),
  })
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
    (k) => candidate?.[k]?.length && !sameValue(candidate[k], local[k]),
  )
  const beginReview = () => {
    setApproved(differences.filter((k) => !local[k]?.length))
    setReview(true)
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !apply.isPending) onClose()
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Sync metadata</DialogTitle>
          <DialogDescription>{manga.title}</DialogDescription>
        </DialogHeader>
        {!review ? (
          <>
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                reset()
                search.mutate()
              }}
            >
              <label>
                Source
                <select
                  value={sourceId}
                  className="block w-full rounded-md border bg-background p-2"
                  onChange={(e) => {
                    setSourceId(Number(e.target.value))
                    reset()
                  }}
                >
                  <option value={0}>Choose a source</option>
                  {enabled.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Search title
                <Input
                  maxLength={250}
                  required
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value)
                    reset()
                  }}
                />
              </label>
              <Button
                disabled={
                  !enabled.some((s) => s.id === sourceId) ||
                  !query.trim() ||
                  search.isPending
                }
              >
                {search.isPending ? 'Searching…' : 'Search'}
              </Button>
            </form>
            {search.isError && <p role="alert">{errorMessage(search.error)}</p>}
            {search.data &&
              (search.data.length ? (
                <fieldset className="grid gap-2">
                  <legend className="mb-2 font-medium">Choose a result</legend>
                  {search.data.map((item, i) => (
                    <label
                      key={i}
                      className="flex items-start gap-3 rounded-md border p-3"
                    >
                      <input
                        className="mt-1"
                        type="radio"
                        name="candidate"
                        checked={selected === i}
                        onChange={() => setSelected(i)}
                      />
                      <span>
                        <strong>{item.title}</strong>
                        {item.authors?.length ? (
                          <small className="block">
                            {item.authors.join(', ')}
                          </small>
                        ) : null}
                        {item.description && (
                          <small className="line-clamp-2">
                            {item.description}
                          </small>
                        )}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <p role="status">
                  No matches found. Try another search title or source.
                </p>
              ))}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button disabled={!candidate} onClick={beginReview}>
                Review changes
              </Button>
            </div>
          </>
        ) : (
          candidate && (
            <>
              <h3 className="font-semibold">
                Review changes from {candidate.title}
              </h3>
              {differences.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr>
                        <th>Apply field</th>
                        <th>Current value</th>
                        <th>Source value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {differences.map((k) => (
                        <tr className="border-t align-top" key={k}>
                          <td className="py-2 pr-2">
                            <label>
                              <input
                                type="checkbox"
                                checked={approved.includes(k)}
                                disabled={apply.isPending}
                                onChange={(e) =>
                                  setApproved(
                                    e.target.checked
                                      ? [...approved, k]
                                      : approved.filter((f) => f !== k),
                                  )
                                }
                              />{' '}
                              {fieldLabels[k]}
                            </label>
                          </td>
                          <td className="whitespace-pre-wrap break-words p-2">
                            {displayValue(local[k])}
                          </td>
                          <td className="whitespace-pre-wrap break-words p-2">
                            {displayValue(candidate[k])}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Already up to date.</p>
              )}
              {apply.isError && <p role="alert">{errorMessage(apply.error)}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  disabled={apply.isPending}
                  onClick={() => setReview(false)}
                >
                  Back to results
                </Button>
                <Button
                  disabled={!approved.length || apply.isPending}
                  onClick={() =>
                    apply.mutate(
                      Object.fromEntries(
                        approved.map((k) => [k, candidate[k]]),
                      ),
                    )
                  }
                >
                  Apply selected changes
                </Button>
              </div>
            </>
          )
        )}
      </DialogContent>
    </Dialog>
  )
}
