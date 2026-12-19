import { createFileRoute } from '@tanstack/react-router'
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
import { Database, Pencil, Plus, Power, PowerOff, Trash2 } from 'lucide-react'
import { MetadataSourceNotice } from '#/components/manga/MetadataSourceNotice'
import { SourceForm } from '#/components/manga/SourceForm'
import { errorMessage } from '#/lib/apiErrorMessage'
import {
  useSources,
  useSaveSource,
  useRemoveSource,
  useToggleSources,
} from '#/hooks/useMetadataSources'
import type { MetadataSource } from '#/services/api/metadataApi'

export const Route = createFileRoute('/admin/metadata-sources')({
  component: SourcesPage,
})
function SourcesPage() {
  const sources = useSources()
  const save = useSaveSource()
  const remove = useRemoveSource()
  const toggle = useToggleSources()
  const [editing, setEditing] = useState<MetadataSource | 'new' | null>(null)
  const [deleting, setDeleting] = useState<MetadataSource | null>(null)
  const rows = sources.data ?? []
  const pending = save.isPending || remove.isPending || toggle.isPending
  const resetErrors = () => {
    save.reset()
    remove.reset()
    toggle.reset()
  }
  const changeStatus = (enabled: boolean, id?: number) => {
    resetErrors()
    toggle.mutate({ enabled, id })
  }
  const error = save.error ?? remove.error ?? toggle.error
  const message = error ? errorMessage(error) : undefined
  return (
    <section className="min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">Metadata sources</h1>
          <MetadataSourceNotice />
        </div>
        <Button
          onClick={() => {
            resetErrors()
            setEditing('new')
          }}
        >
          <Plus data-icon="inline-start" /> Add source
        </Button>
      </header>
      <ButtonGroup className="mt-4" aria-label="Bulk source actions">
        {[true, false].map((enabled) => (
          <Button
            key={String(enabled)}
            variant={enabled ? 'default' : 'destructive'}
            disabled={pending || !rows.some((s) => s.enabled !== enabled)}
            onClick={() => changeStatus(enabled)}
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
        <div role="status" className="mt-6 flex flex-col gap-3">
          <span className="sr-only">Loading sources…</span>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : sources.isError ? (
        <ErrorDisplay className="mt-6" role="alert">
          <ErrorTitle>Failed to load metadata sources</ErrorTitle>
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
        <div className="mt-6">
          <Table className="border" aria-label="Metadata sources">
            <TableHeader>
              <TableRow>
                {['Name', 'URL', 'Format', 'Status', 'Actions'].map(
                  (heading) => (
                    <TableHead
                      key={heading}
                      className="text-base font-semibold text-muted-foreground"
                    >
                      {heading}
                    </TableHead>
                  ),
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((source) => {
                const ToggleIcon = source.enabled ? PowerOff : Power
                const toggleLabel =
                  (source.enabled ? 'Disable ' : 'Enable ') + source.name
                return (
                  <TableRow key={source.id}>
                    <TableCell className="font-medium">{source.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      <span
                        className="block max-w-80 truncate"
                        title={source.url}
                      >
                        {source.url}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {source.type.toUpperCase()}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={source.enabled ? 'default' : 'destructive'}
                      >
                        {source.enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title={toggleLabel}
                          aria-label={toggleLabel}
                          disabled={pending}
                          onClick={() =>
                            changeStatus(!source.enabled, source.id)
                          }
                        >
                          <ToggleIcon className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          title={'Edit ' + source.name}
                          aria-label={'Edit ' + source.name}
                          disabled={pending}
                          onClick={() => {
                            resetErrors()
                            setEditing(source)
                          }}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive"
                          title={'Remove ' + source.name}
                          aria-label={'Remove ' + source.name}
                          disabled={pending}
                          onClick={() => {
                            resetErrors()
                            setDeleting(source)
                          }}
                        >
                          <Trash2 className="size-4" />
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
          pending={pending}
          error={message}
          onSave={(data) =>
            save.mutate(
              { data, id: editing === 'new' ? undefined : editing.id },
              { onSuccess: () => setEditing(null) },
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
          isPending={pending}
          onConfirm={() =>
            remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
          }
        />
      )}
    </section>
  )
}
