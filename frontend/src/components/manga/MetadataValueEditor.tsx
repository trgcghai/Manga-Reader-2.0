import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { fieldLabels } from '#/lib/metadataFields'
import { addTag } from '#/lib/mangaUtils'
import type { Candidate, Field } from '#/services/api/metadataApi'

export function MetadataValueEditor({
  field,
  draft,
  onChange,
}: {
  field: Field
  draft: Partial<Candidate>
  onChange: (change: Partial<Candidate>) => void
}) {
  const [input, setInput] = useState('')
  const label = fieldLabels[field]
  const name = 'Proposed ' + label.toLowerCase()
  if (
    field === 'authors' ||
    field === 'genres' ||
    field === 'alternativeTitles'
  ) {
    const values = draft[field] ?? []
    const update = (items: string[]) => onChange({ [field]: items })
    const add = () =>
      addTag(
        { state: { value: values }, handleChange: update },
        input,
        setInput,
      )
    return (
      <div className="grid gap-2">
        <div className="flex gap-2">
          <Input
            aria-label={name}
            value={input}
            placeholder="Type and press Enter"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                add()
              }
            }}
          />
          <Button
            type="button"
            variant="secondary"
            aria-label={'Add to ' + label.toLowerCase()}
            onClick={add}
          >
            <Plus data-icon="inline-start" />
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {values.map((value, i) => (
            <Badge
              key={i}
              variant="secondary"
              className="max-w-full gap-1 whitespace-normal"
            >
              <span className="min-w-0 wrap-anywhere">{value}</span>
              <button
                type="button"
                aria-label={'Remove ' + value + ' from ' + label.toLowerCase()}
                onClick={() => update(values.filter((_, j) => i !== j))}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      </div>
    )
  }
  if (field === 'status')
    return (
      <Select
        value={draft.status || ''}
        onValueChange={(status) => onChange({ status })}
      >
        <SelectTrigger aria-label={name} className="w-full">
          <SelectValue placeholder="Choose a status" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="ongoing">Ongoing</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    )
  if (field === 'description')
    return (
      <Textarea
        aria-label={name}
        value={draft.description ?? ''}
        onChange={(e) => onChange({ description: e.target.value })}
        rows={3}
      />
    )
  return (
    <Input
      aria-label={name}
      type={field === 'coverPath' ? 'url' : 'text'}
      value={draft[field] ?? ''}
      onChange={(e) => onChange({ [field]: e.target.value })}
    />
  )
}
