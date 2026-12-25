import { useState } from 'react'
import { Input } from '#/components/ui/input'
import { sourceFormSchema } from '#/lib/sourceFormSchema'
import { Check } from 'lucide-react'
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
import { fields, fieldLabels, mappingExamples } from '#/lib/metadataFields'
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
    coverUrlPrefix: initial?.coverUrlPrefix ?? '',
    mapping: initial?.mapping ?? { title: '' },
  }))
  const [submitted, setSubmitted] = useState(false)
  const issues = submitted
    ? sourceFormSchema.safeParse(data).error?.issues
    : undefined
  const errorFor = (path: string) =>
    issues?.find((issue) => issue.path.join('.') === path)?.message
  const inputProps = (path: string, hint?: string) => ({
    'aria-invalid': !!errorFor(path),
    'aria-describedby':
      [hint, errorFor(path) && 'error-' + path].filter(Boolean).join(' ') ||
      undefined,
  })
  const fieldError = (path: string) =>
    errorFor(path) && (
      <FieldError id={'error-' + path}>{errorFor(path)}</FieldError>
    )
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
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault()
            setSubmitted(true)
            const result = sourceFormSchema.safeParse(data)
            if (!pending && result.success) onSave(result.data)
          }}
        >
          <FieldGroup className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="source-name">Name</FieldLabel>
              <Input
                required
                id="source-name"
                {...inputProps('name')}
                placeholder="Manga catalog"
                maxLength={120}
                value={data.name}
                onChange={(e) => setData({ ...data, name: e.target.value })}
              />
              {fieldError('name')}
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
                {...inputProps('url', 'source-url-hint')}
                placeholder="https://catalog.example/search?q={title}"
                value={data.url}
                onChange={(e) => setData({ ...data, url: e.target.value })}
              />
              {fieldError('url')}
              <FieldDescription id="source-url-hint">
                Use {'{title}'} in the URL path or query for the search text.
              </FieldDescription>
            </Field>
          </FieldGroup>
          <FieldSet>
            <FieldLegend>Field mapping</FieldLegend>
            <FieldDescription>
              {html
                ? 'Enter a CSS selector for each result and selectors for the text inside it.'
                : 'Use dot-separated property paths. Leave Results blank for a top-level array or object.'}
            </FieldDescription>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              {(['items', ...fields] as const).map((key) => (
                <Field
                  key={key}
                  className={
                    key === 'items' || key === 'coverPath'
                      ? 'sm:col-span-2'
                      : undefined
                  }
                >
                  <FieldLabel htmlFor={'source-map-' + key}>
                    {key === 'items' ? 'Results' : fieldLabels[key]}
                  </FieldLabel>
                  <Input
                    id={'source-map-' + key}
                    {...inputProps('mapping.' + key)}
                    className="font-mono text-sm"
                    maxLength={250}
                    required={key === 'title' || (key === 'items' && html)}
                    value={data.mapping[key] ?? ''}
                    placeholder={mappingExamples[data.type][key]}
                    onChange={(e) =>
                      setData({
                        ...data,
                        mapping: { ...data.mapping, [key]: e.target.value },
                      })
                    }
                  />
                  {fieldError('mapping.' + key)}
                  {key === 'coverPath' && html && (
                    <FieldDescription>
                      Choose the image element. Its src attribute supplies the
                      cover path.
                    </FieldDescription>
                  )}
                </Field>
              ))}
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="source-cover-prefix">
                  Cover URL prefix
                </FieldLabel>
                <Input
                  id="source-cover-prefix"
                  {...inputProps('coverUrlPrefix', 'source-cover-prefix-hint')}
                  placeholder="https://images.example.org"
                  maxLength={2048}
                  value={data.coverUrlPrefix}
                  onChange={(e) =>
                    setData({ ...data, coverUrlPrefix: e.target.value })
                  }
                />
                {fieldError('coverUrlPrefix')}
                <FieldDescription id="source-cover-prefix-hint">
                  This prefix is added exactly as entered. Leave it blank if the
                  source returns a full image URL. Include any / needed between
                  the prefix and the image path.
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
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
