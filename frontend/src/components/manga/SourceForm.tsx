import { useState } from 'react'
import { Input } from '#/components/ui/input'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '#/components/ui/dialog'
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
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit source' : 'Add source'}</DialogTitle>
          <DialogDescription>
            Configure where to search and how to read manga metadata.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            onSave(data)
          }}
        >
          <label>
            Name
            <Input
              required
              maxLength={120}
              value={data.name}
              onChange={(e) => setData({ ...data, name: e.target.value })}
            />
          </label>
          <label>
            Source URL
            <Input
              required
              placeholder="https://catalog.example/search?q={title}"
              value={data.url}
              onChange={(e) => setData({ ...data, url: e.target.value })}
            />
          </label>
          <p className="text-sm text-muted-foreground">
            Use {'{title}'} in the URL path or query for the search text.
          </p>
          <label>
            Response type
            <select
              className="ml-2 rounded border p-1"
              value={data.type}
              onChange={(e) =>
                setData({
                  ...data,
                  type: e.target.value as SourceConfig['type'],
                })
              }
            >
              <option value="json">JSON</option>
              <option value="html">HTML</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={data.enabled}
              onChange={(e) => setData({ ...data, enabled: e.target.checked })}
            />{' '}
            Enabled
          </label>
          <fieldset className="grid gap-2">
            <legend className="font-medium">Field mapping</legend>
            <p className="text-sm text-muted-foreground">
              {html
                ? 'Enter a CSS selector for each result and selectors for the text inside it.'
                : 'Use dot-separated property paths. Leave Results blank for a top-level array or object.'}
            </p>
            {(['items', ...fields] as const).map((key) => (
              <label key={key}>
                {key === 'items' ? 'Results' : fieldLabels[key]}
                <Input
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
              </label>
            ))}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button disabled={pending}>Save source</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
