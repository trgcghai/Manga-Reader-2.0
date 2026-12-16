import { useForm } from '@tanstack/react-form'
import { z } from 'zod'
import { translationLanguages } from '#/constants/translationLanguages'
import { useTranslationFileUpload } from '#/hooks/useFile'
import { TranslatorCombobox } from '#/components/translator/TranslatorCombobox'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'
import {
  Field as UiField,
  FieldLabel,
  FieldError as UiFieldError,
} from '#/components/ui/field'
import { FileArchive, Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useCreateChapterForManga } from '#/hooks/useManga'
import { FileDropzone } from '#/components/ui/file-dropzone'
import { TRANSLATION_ACCEPT, MAX_TRANSLATION_FILE_SIZE } from '#/constants/file'

const chapterSchema = z.object({
  number: z.number().min(0, 'Number is required'),
  title: z.string().optional(),
  language: z.string().min(1, 'Language is required'),
  translatorId: z.number().refine((n) => n > 0, 'Translator is required'),
  file: z.instanceof(File, { message: 'Chapter file is required' }),
})

type FormValues = z.infer<typeof chapterSchema>

const defaultValues: FormValues = {
  number: 1,
  title: '',
  language: '',
  translatorId: 0,
  file: null as unknown as File,
}

interface AddChapterDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  mangaId: number
}

export default function AddChapterDialog({
  open,
  onOpenChange,
  mangaId,
}: AddChapterDialogProps) {
  const createMutation = useCreateChapterForManga(mangaId)
  const uploadMutation = useTranslationFileUpload(mangaId)

  useEffect(() => {
    if (!open) {
      form.reset()
    }
  }, [open])

  const form = useForm({
    validators: { onSubmit: chapterSchema },
    defaultValues,
    onSubmit: async (values) => {
      try {
        const { url } = await uploadMutation.mutateAsync({
          file: values.value.file,
          chapterNumber: values.value.number,
        })
        createMutation.mutate(
          {
            number: values.value.number,
            title: values.value.title,
            language: values.value.language,
            translatorId: values.value.translatorId,
            url,
          },
          {
            onSuccess: () => {
              onOpenChange(false)
              form.reset()
            },
          },
        )
      } catch {
        // error displayed via uploadMutation.error
      }
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Chapter</DialogTitle>
          <DialogDescription>
            Create a new chapter with its initial translation.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            e.stopPropagation()
            form.handleSubmit()
          }}
        >
          <div className="space-y-4 py-4 sm:max-w-md">
            <form.Field name="number">
              {(field) => (
                <UiField>
                  <FieldLabel htmlFor="chapter-number" required>
                    Chapter Number
                  </FieldLabel>
                  <Input
                    id="chapter-number"
                    type="number"
                    min={0}
                    step={0.1}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(Number(e.target.value))}
                    aria-invalid={
                      field.state.meta.errors.length > 0 || undefined
                    }
                  />
                  {field.state.meta.errors.length > 0 && (
                    <UiFieldError errors={field.state.meta.errors} />
                  )}
                </UiField>
              )}
            </form.Field>

            <form.Field name="title">
              {(field) => (
                <UiField>
                  <FieldLabel htmlFor="chapter-title">
                    Title
                  </FieldLabel>
                  <Input
                    id="chapter-title"
                    placeholder="Chapter title"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={
                      field.state.meta.errors.length > 0 || undefined
                    }
                  />
                  {field.state.meta.errors.length > 0 && (
                    <UiFieldError errors={field.state.meta.errors} />
                  )}
                </UiField>
              )}
            </form.Field>

            <form.Field name="language">
              {(field) => (
                <UiField>
                  <FieldLabel htmlFor="chapter-language" required>
                    Language
                  </FieldLabel>
                  <Select
                    value={field.state.value}
                    onValueChange={field.handleChange}
                  >
                    <SelectTrigger
                      id="chapter-language"
                      aria-invalid={
                        field.state.meta.errors.length > 0 || undefined
                      }
                    >
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      {translationLanguages.map((language) => (
                        <SelectItem key={language} value={language}>
                          {language}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {field.state.meta.errors.length > 0 && (
                    <UiFieldError errors={field.state.meta.errors} />
                  )}
                </UiField>
              )}
            </form.Field>

            <form.Field name="translatorId">
              {(field) => (
                <UiField>
                  <FieldLabel htmlFor="chapter-translator" required>
                    Translator
                  </FieldLabel>
                  <TranslatorCombobox
                    id="chapter-translator"
                    value={field.state.value}
                    onChange={(id) => field.handleChange(id)}
                    invalid={field.state.meta.errors.length > 0 || undefined}
                  />
                  {field.state.meta.errors.length > 0 && (
                    <UiFieldError errors={field.state.meta.errors} />
                  )}
                </UiField>
              )}
            </form.Field>

            <form.Field name="file">
              {(field) => (
                <UiField>
                  <FieldLabel required>File</FieldLabel>
                  <FileDropzone
                    accept={TRANSLATION_ACCEPT}
                    maxSize={MAX_TRANSLATION_FILE_SIZE}
                    value={field.state.value}
                    onFileSelect={(file) => field.handleChange(file!)}
                    error={field.state.meta.errors[0]?.message}
                    message="Drag and drop your file here, or click to browse"
                    hint="CBZ, ZIP, PDF · up to 150 MiB"
                    selectedDisplay="icon"
                    icon={<FileArchive className="size-8 text-gray-600" />}
                  />
                </UiField>
              )}
            </form.Field>
          </div>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting || uploadMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || uploadMutation.isPending}
                >
                  {isSubmitting || uploadMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {uploadMutation.isPending
                        ? 'Uploading...'
                        : 'Creating...'}
                    </>
                  ) : (
                    'Create'
                  )}
                </Button>
              </DialogFooter>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  )
}
