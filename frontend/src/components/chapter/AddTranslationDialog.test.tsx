import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AddTranslationDialog from './AddTranslationDialog'

const { createChapterMutation, uploadMutation, apiGet } = vi.hoisted(() => ({
  createChapterMutation: vi.fn(),
  uploadMutation: vi.fn(),
  apiGet: vi.fn(),
}))

vi.mock('#/hooks/useManga', () => ({
  useCreateChapterForManga: () => ({
    mutate: createChapterMutation,
    isPending: false,
  }),
}))

vi.mock('#/hooks/useFile', () => ({
  useTranslationFileUpload: () => ({
    mutateAsync: uploadMutation,
    isPending: false,
  }),
}))

vi.mock('#/services/api/api', () => ({
  default: { get: apiGet },
}))

vi.mock('#/components/translator/TranslatorCombobox', () => ({
  TranslatorCombobox: ({
    onChange,
  }: {
    onChange: (id: number) => void
  }) => (
    <button type="button" onClick={() => onChange(1)}>
      Choose translator
    </button>
  ),
}))

vi.mock('#/components/ui/file-dropzone', () => ({
  FileDropzone: ({
    onFileSelect,
  }: {
    onFileSelect: (file: File) => void
  }) => (
    <input
      aria-label="Translation file"
      type="file"
      onChange={(event) => {
        const file = event.currentTarget.files?.item(0)
        if (file) onFileSelect(file)
      }}
    />
  ),
}))

global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Element.prototype.scrollIntoView = vi.fn()
Element.prototype.hasPointerCapture = vi.fn()

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    )
  }
}

describe('AddTranslationDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    uploadMutation.mockResolvedValue({ url: '/chapter-1.zip' })
  })

  it('uses local language choices and submits the selected display name', async () => {
    const user = userEvent.setup()
    render(
      <AddTranslationDialog
        open
        onOpenChange={vi.fn()}
        mangaId={1}
        chapterNumber="1"
      />,
      { wrapper: createWrapper() },
    )

    await user.click(screen.getByRole('combobox', { name: /language/i }))
    for (const language of ['Vietnamese', 'English', 'Japanese', 'German']) {
      expect(
        await screen.findByRole('option', { name: language }),
      ).toBeInTheDocument()
    }
    await user.click(await screen.findByRole('option', { name: 'German' }))
    await user.click(screen.getByRole('button', { name: 'Choose translator' }))
    await user.upload(
      screen.getByLabelText('Translation file'),
      new File(['chapter'], 'chapter.cbz', { type: 'application/zip' }),
    )
    await user.click(screen.getByRole('button', { name: 'Add Translation' }))

    await waitFor(() => {
      expect(createChapterMutation).toHaveBeenCalledWith(
        expect.objectContaining({
          language: 'German',
          translatorId: 1,
          number: 1,
          url: '/chapter-1.zip',
        }),
        expect.any(Object),
      )
    })
    expect(apiGet).not.toHaveBeenCalledWith('/language')
  })
})
