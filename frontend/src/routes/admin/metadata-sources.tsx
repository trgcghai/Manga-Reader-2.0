import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { DeleteConfirmDialog } from '#/components/common/DeleteConfirmDialog'
import { SourceForm } from '#/components/manga/SourceForm'
import {
  errorMessage,
  useSources,
  saveSource,
  toggleSources,
  removeSource,
  sourcesKey,
} from '#/services/api/metadataApi'
import type { MetadataSource } from '#/services/api/metadataApi'

export const Route = createFileRoute('/admin/metadata-sources')({
  component: SourcesPage,
})
function SourcesPage() {
  const sources = useSources()
  const client = useQueryClient()
  const [editing, setEditing] = useState<MetadataSource | 'new' | null>(null)
  const [deleting, setDeleting] = useState<MetadataSource | null>(null)
  const action = useMutation({
    mutationFn: (operation: () => Promise<unknown>) => operation(),
    onSuccess: async () => {
      setEditing(null)
      setDeleting(null)
      await client.invalidateQueries({ queryKey: sourcesKey })
    },
  })
  const rows = sources.data ?? []
  const message = action.error ? errorMessage(action.error) : undefined
  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Metadata sources</h1>
        <Button
          onClick={() => {
            action.reset()
            setEditing('new')
          }}
        >
          Add source
        </Button>
      </header>
      <div className="flex gap-2">
        {[true, false].map((enabled) => (
          <Button
            key={String(enabled)}
            variant="outline"
            disabled={
              action.isPending || !rows.some((s) => s.enabled !== enabled)
            }
            onClick={() => action.mutate(() => toggleSources(enabled))}
          >
            {enabled ? 'Enable all' : 'Disable all'}
          </Button>
        ))}
      </div>
      {sources.isLoading ? (
        <p>Loading sources…</p>
      ) : sources.isError ? (
        <p role="alert">{errorMessage(sources.error)}</p>
      ) : !rows.length ? (
        <p>No metadata sources configured.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {rows.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                <h2 className="font-semibold">{s.name}</h2>
                <p className="break-all text-sm text-muted-foreground">
                  {s.url}
                </p>
                <p className="text-sm">
                  {s.type.toUpperCase()} · {s.enabled ? 'Enabled' : 'Disabled'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  disabled={action.isPending}
                  variant="outline"
                  onClick={() =>
                    action.mutate(() => toggleSources(!s.enabled, s.id))
                  }
                >
                  {s.enabled ? 'Disable' : 'Enable'}
                </Button>
                <Button
                  variant="outline"
                  disabled={action.isPending}
                  onClick={() => {
                    action.reset()
                    setEditing(s)
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="destructive"
                  disabled={action.isPending}
                  onClick={() => {
                    action.reset()
                    setDeleting(s)
                  }}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {message && !editing && <p role="alert">{message}</p>}
      {editing && (
        <SourceForm
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          pending={action.isPending}
          error={message}
          onSave={(data) =>
            action.mutate(() =>
              saveSource(data, editing === 'new' ? undefined : editing.id),
            )
          }
        />
      )}
      {deleting && (
        <DeleteConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
          title="Remove metadata source"
          entityName={deleting.name}
          isPending={action.isPending}
          onConfirm={() => action.mutate(() => removeSource(deleting.id))}
        />
      )}
    </section>
  )
}
