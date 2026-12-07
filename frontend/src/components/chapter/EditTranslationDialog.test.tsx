import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EditTranslationDialog from './EditTranslationDialog'

const { updateTranslationMutation, uploadMutation, apiGet } = vi.hoisted(() => ({
  updateTranslationMutation: vi.fn(),
  uploadMutation: vi.fn(),
  apiGet: vi.fn(),
}))

vi.mock('#/hooks/useManga', () => ({
  useUpdateTranslation: () => ({ mutate: updateTranslationMutation }),
}))

vi.mock('#/hooks/useFile', () => ({
  useTranslationFileUpload: () => ({
    mutateAsync: uploadMutation,
    isPending: false,
  }),
}))

vi.mock('#/hooks/useTranslators', () => ({
  useTranslatorList: () => ({
    data: { data: [] },
    isLoading: false,
  }),
}))

vi.mock('#/services/api/api', () => ({
  default: { get: apiGet },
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

describe('EditTranslationDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('uses local language choices and submits the selected display name', async () => {
    const user = userEvent.setup()
    render(
      <EditTranslationDialog
        open
        onOpenChange={vi.fn()}
        mangaId={1}
        chapterId={2}
        chapterNumber={1}
        translation={{
          id: 3,
          url: '/chapter-1.zip',
          createdAt: '',
          language: 'English',
          translator: { id: 1, name: 'Scan Group' },
        }}
      />,
      { wrapper: createWrapper() },
    )

    await user.click(screen.getByRole('combobox', { name: /language/i }))
    await user.click(await screen.findByRole('option', { name: 'Japanese' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => {
      expect(updateTranslationMutation).toHaveBeenCalledWith(
        {
          translationId: 3,
          data: { language: 'Japanese', translatorId: 1 },
        },
        expect.any(Object),
      )
    })
    expect(apiGet).not.toHaveBeenCalledWith('/language')
  })
})
