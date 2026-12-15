import { useState } from 'react'
import { Input } from '#/components/ui/input'
import { Check, ListTree } from 'lucide-react'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '#/components/ui/field'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  DialogFooter,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '#/components/ui/dialog'
import { Button } from '#/components/ui/button'
import { fields, fieldLabels } from '#/services/api/metadataApi'
import type { SourceConfig } from '#/services/api/metadataApi'

export function SourceForm({
  initial,
  onSave,
  onClose,
  pending,
  error,
}: {
  initial?: SourceConfig
  onSave: (dto: SourceConfig) => void
  onClose: () => void
  pending: boolean
  error?: string
}) {
  const [data, setData] = useState<SourceConfig>(() => ({
    name: initial?.name ?? '',
    url: initial?.url ?? '',
    type: initial?.type ?? 'json',
    enabled: initial?.enabled ?? true,
    mapping: initial?.mapping ?? { title: 'title' },
  }))
  const html = data.type === 'html'
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit source' : 'Add source'}</DialogTitle>
          <DialogDescription>
            Configure where to search and how to read manga metadata.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            onSave(data)
          }}
        >
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="source-name">Name</FieldLabel>
              <Input
                required
                id="source-name"
                maxLength={120}
                value={data.name}
                onChange={(e) => setData({ ...data, name: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="source-type">Response type</FieldLabel>
              <Select
                value={data.type}
                onValueChange={(type) =>
                  setData({ ...data, type: type as SourceConfig['type'] })
                }
              >
                <SelectTrigger id="source-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="json">JSON</SelectItem>
                    <SelectItem value="html">HTML</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field className="sm:col-span-2">
              <FieldLabel htmlFor="source-url">Source URL</FieldLabel>
              <Input
                required
                id="source-url"
                aria-describedby="source-url-hint"
                placeholder="https://catalog.example/search?q={title}"
                value={data.url}
                onChange={(e) => setData({ ...data, url: e.target.value })}
              />
              <FieldDescription id="source-url-hint">
                Use {'{title}'} in the URL path or query for the search text.
              </FieldDescription>
            </Field>
            <Field orientation="horizontal">
              <input
                id="source-enabled"
                className="size-4 accent-primary"
                type="checkbox"
                checked={data.enabled}
                onChange={(e) =>
                  setData({ ...data, enabled: e.target.checked })
                }
              />
              <FieldLabel htmlFor="source-enabled">Enabled</FieldLabel>
            </Field>
          </FieldGroup>
          <FieldSet className="border-t pt-5">
            <FieldLegend className="float-left flex items-center gap-2">
              <ListTree className="size-4" />
              Field mapping
            </FieldLegend>
            <FieldDescription>
              {html
                ? 'Enter a CSS selector for each result and selectors for the text inside it.'
                : 'Use dot-separated property paths. Leave Results blank for a top-level array or object.'}
            </FieldDescription>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              {(['items', ...fields] as const).map((key) => (
                <Field
                  key={key}
                  className={key === 'items' ? 'sm:col-span-2' : undefined}
                >
                  <FieldLabel htmlFor={'source-map-' + key}>
                    {key === 'items' ? 'Results' : fieldLabels[key]}
                  </FieldLabel>
                  <Input
                    id={'source-map-' + key}
                    className="font-mono text-sm"
                    maxLength={250}
                    required={key === 'title' || (key === 'items' && html)}
                    value={data.mapping[key] ?? ''}
                    placeholder={
                      key === 'items'
                        ? html
                          ? '.search-result'
                          : 'data.results'
                        : undefined
                    }
                    onChange={(e) =>
                      setData({
                        ...data,
                        mapping: { ...data.mapping, [key]: e.target.value },
                      })
                    }
                  />
                </Field>
              ))}
            </FieldGroup>
          </FieldSet>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter className="border-t pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button disabled={pending}>
              <Check data-icon="inline-start" />
              Save source
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
