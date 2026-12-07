import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { TranslatorCombobox } from './TranslatorCombobox'

import { getTranslators, createTranslator } from '#/services/api/translatorApi'
import type { Mock } from 'vitest'

// Polyfill ResizeObserver and scrollIntoView for jsdom (required by cmdk)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Element.prototype.scrollIntoView = vi.fn()

vi.mock('#/services/api/translatorApi', () => ({
  getTranslators: vi.fn(),
  createTranslator: vi.fn(),
}))

const mockTranslators = [
  { id: 1, name: 'Oda', note: null, createdAt: '', updatedAt: '' },
  { id: 2, name: 'Miura', note: null, createdAt: '', updatedAt: '' },
]

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    )
  }
}

describe('TranslatorCombobox', () => {
  it('keeps the selected translator when creation is cancelled', async () => {
    vi.mocked(getTranslators).mockResolvedValue({
      data: mockTranslators,
      total: 2,
      page: 1,
      limit: 50,
      totalPages: 1,
    })
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TranslatorCombobox value={1} onChange={onChange} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByText('Oda'))
    onChange.mockClear()
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('button', { name: /add translator/i }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('combobox')).toHaveTextContent('Oda')
    expect(onChange).not.toHaveBeenCalled()
    expect(createTranslator).not.toHaveBeenCalled()
  })

  it('keeps the name and displays creation errors for retry', async () => {
    vi.mocked(getTranslators).mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
    })
    vi.mocked(createTranslator).mockRejectedValue(
      new Error('Name already exists'),
    )
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TranslatorCombobox value={0} onChange={onChange} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('button', { name: /add translator/i }))
    await user.type(screen.getByPlaceholderText('Translator name'), 'New Team')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Name already exists',
    )
    expect(screen.getByPlaceholderText('Translator name')).toHaveValue(
      'New Team',
    )
    expect(onChange).not.toHaveBeenCalled()
  })

  it('creates a searched translator and selects it without submitting the parent form', async () => {
    vi.mocked(getTranslators).mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
    })
    vi.mocked(createTranslator).mockResolvedValue({
      ...mockTranslators[0],
      id: 3,
      name: 'New Team',
    })
    const onChange = vi.fn()
    const onSubmit = vi.fn((event) => event.preventDefault())
    const user = userEvent.setup()
    render(
      <form onSubmit={onSubmit}>
        <TranslatorCombobox value={0} onChange={onChange} />
      </form>,
      { wrapper: createWrapper() },
    )
    await user.click(screen.getByRole('combobox'))
    await user.type(
      screen.getByPlaceholderText('Search translator...'),
      'New Team',
    )
    await user.click(screen.getByRole('button', { name: /add translator/i }))
    expect(screen.getByPlaceholderText('Translator name')).toHaveValue(
      'New Team',
    )
    await user.keyboard('{Enter}')
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(3))
    expect(screen.getByRole('combobox')).toHaveTextContent('New Team')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders trigger with placeholder when no translator selected', () => {
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    expect(screen.getByText('Select translator...')).toBeInTheDocument()
  })

  it('opens popover on trigger click', async () => {
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    expect(
      screen.getByPlaceholderText('Search translator...'),
    ).toBeInTheDocument()
  })

  it('displays translators in the list', async () => {
    ;(getTranslators as Mock).mockResolvedValue({
      data: mockTranslators,
      total: 2,
      page: 1,
      limit: 50,
      totalPages: 1,
    })
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await waitFor(() => {
      expect(screen.getByText('Oda')).toBeInTheDocument()
      expect(screen.getByText('Miura')).toBeInTheDocument()
    })
  })

  it('calls onChange when a translator is selected', async () => {
    ;(getTranslators as Mock).mockResolvedValue({
      data: mockTranslators,
      total: 2,
      page: 1,
      limit: 50,
      totalPages: 1,
    })
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={onChange} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await waitFor(() => screen.getByText('Oda'))
    await user.click(screen.getByText('Oda'))
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('shows empty state when no results', async () => {
    ;(getTranslators as Mock).mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
    })
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await waitFor(() => {
      expect(screen.getByText('No translators found.')).toBeInTheDocument()
    })
  })

  it('shows error and retry on API failure', async () => {
    ;(getTranslators as Mock).mockRejectedValue(new Error('Network error'))
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await waitFor(() => {
      expect(
        screen.getByText('Failed to load translators.'),
      ).toBeInTheDocument()
      expect(screen.getByText('Retry')).toBeInTheDocument()
    })
  })

  it('retry button re-fetches', async () => {
    const mockGetTranslators = getTranslators as Mock
    mockGetTranslators
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        data: mockTranslators,
        total: 2,
        page: 1,
        limit: 50,
        totalPages: 1,
      })
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    await waitFor(() => screen.getByText('Retry'))
    await user.click(screen.getByText('Retry'))
    await waitFor(() => {
      expect(screen.getByText('Oda')).toBeInTheDocument()
    })
  })

  it('shows loading spinner while fetching', async () => {
    ;(getTranslators as Mock).mockImplementation(() => new Promise(() => {}))
    const user = userEvent.setup()
    render(<TranslatorCombobox value={0} onChange={() => {}} />, {
      wrapper: createWrapper(),
    })
    await user.click(screen.getByRole('combobox'))
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
