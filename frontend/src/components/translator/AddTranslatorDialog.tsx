import { useState } from 'react'
import { useCreateTranslator } from '#/hooks/useTranslators'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Textarea } from '#/components/ui/textarea'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import { Loader2 } from 'lucide-react'
import type { TranslatorResponse } from '#/services/api/translatorApi'

const AddTranslatorDialog = ({
  open,
  onOpenChange,
  initialName = '',
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialName?: string
  onCreated?: (translator: TranslatorResponse) => void
}) => {
  const [name, setName] = useState(initialName)
  const [note, setNote] = useState('')
  const createMutation = useCreateTranslator()

  const handleSave = () => {
    if (!name.trim() || createMutation.isPending) return
    createMutation.mutate(
      { name: name.trim(), note: note.trim() || undefined },
      {
        onSuccess: (translator) => {
          onCreated?.(translator)
          setName('')
          setNote('')
          onOpenChange(false)
        },
      },
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!createMutation.isPending) onOpenChange(next)
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Translator</DialogTitle>
          <DialogDescription>
            Enter the name and optional note for the new translator.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Input
            placeholder="Translator name"
            aria-label="Translator name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                e.stopPropagation()
                handleSave()
              }
            }}
          />
          <Textarea
            placeholder="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        {createMutation.isError && (
          <p role="alert" className="text-sm text-destructive">
            {createMutation.error instanceof Error
              ? createMutation.error.message
              : 'Failed to create translator. Please try again.'}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              disabled={createMutation.isPending}
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={handleSave}
            disabled={!name.trim() || createMutation.isPending}
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default AddTranslatorDialog
