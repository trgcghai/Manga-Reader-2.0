import { createFileRoute } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { DeleteConfirmDialog } from '#/components/common/DeleteConfirmDialog'
import { Badge } from '#/components/ui/badge'
import { ButtonGroup } from '#/components/ui/button-group'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '#/components/ui/table'
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '#/components/ui/empty'
import {
  ErrorDisplay,
  ErrorTitle,
  ErrorDescription,
} from '#/components/ui/error-display'
import { Skeleton } from '#/components/ui/skeleton'
import {
  CheckCircle2,
  CircleMinus,
  Code2,
  Braces,
  Database,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Trash2,
} from 'lucide-react'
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
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Metadata sources</h1>
        <Button
          onClick={() => {
            action.reset()
            setEditing('new')
          }}
        >
          <Plus data-icon="inline-start" /> Add source
        </Button>
      </header>
      <ButtonGroup aria-label="Bulk source actions">
        {[true, false].map((enabled) => (
          <Button
            key={String(enabled)}
            variant="outline"
            disabled={
              action.isPending || !rows.some((s) => s.enabled !== enabled)
            }
            onClick={() => action.mutate(() => toggleSources(enabled))}
          >
            {enabled ? (
              <Power data-icon="inline-start" />
            ) : (
              <PowerOff data-icon="inline-start" />
            )}
            {enabled ? 'Enable all' : 'Disable all'}
          </Button>
        ))}
      </ButtonGroup>
      {sources.isLoading ? (
        <div role="status" className="flex flex-col gap-2">
          <span className="sr-only">Loading sources�</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : sources.isError ? (
        <ErrorDisplay role="alert">
          <ErrorTitle>Couldn�t load metadata sources</ErrorTitle>
          <ErrorDescription>{errorMessage(sources.error)}</ErrorDescription>
        </ErrorDisplay>
      ) : !rows.length ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Database />
            </EmptyMedia>
            <EmptyTitle>No metadata sources configured</EmptyTitle>
            <EmptyDescription>
              Add a source to look up manga metadata.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table aria-label="Metadata sources">
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="pl-4">Source</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((source) => {
                const ToggleIcon = source.enabled ? PowerOff : Power
                const toggleLabel =
                  (source.enabled ? 'Disable ' : 'Enable ') + source.name
                return (
                  <TableRow key={source.id}>
                    <TableCell className="min-w-40 max-w-0 py-3 pl-4">
                      <div className="truncate font-medium" title={source.name}>
                        {source.name}
                      </div>
                      <div
                        className="mt-0.5 truncate font-mono text-xs text-muted-foreground"
                        title={source.url}
                      >
                        {source.url}
                      </div>
                    </TableCell>
                    <TableCell className="w-24">
                      <Badge variant="outline">
                        {source.type === 'json' ? <Braces /> : <Code2 />}
                        {source.type.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell className="w-28">
                      <Badge variant={source.enabled ? 'default' : 'secondary'}>
                        {source.enabled ? <CheckCircle2 /> : <CircleMinus />}
                        {source.enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell className="w-32 pr-4">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title={toggleLabel}
                          aria-label={toggleLabel}
                          disabled={action.isPending}
                          onClick={() =>
                            action.mutate(() =>
                              toggleSources(!source.enabled, source.id),
                            )
                          }
                        >
                          <ToggleIcon />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title={'Edit ' + source.name}
                          aria-label={'Edit ' + source.name}
                          disabled={action.isPending}
                          onClick={() => {
                            action.reset()
                            setEditing(source)
                          }}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive"
                          title={'Remove ' + source.name}
                          aria-label={'Remove ' + source.name}
                          disabled={action.isPending}
                          onClick={() => {
                            action.reset()
                            setDeleting(source)
                          }}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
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
