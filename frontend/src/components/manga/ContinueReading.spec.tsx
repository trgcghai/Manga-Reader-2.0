import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { ContinueLink, ContinueReading } from './ContinueReading'
import { getContinueReading } from '#/services/api/progressApi'
import type { ProgressSummary } from '#/services/api/progressApi'

vi.mock('@tanstack/react-router', () => ({
  Link: ({
    children,
    to,
    params,
  }: {
    children: React.ReactNode
    to: string
    params: Record<string, string>
  }) => (
    <a href={to.replace(/\$(\w+)/g, (_, key: string) => params[key])}>
      {children}
    </a>
  ),
}))
vi.mock('#/services/api/progressApi', () => ({ getContinueReading: vi.fn() }))

const summary: ProgressSummary = {
  mangaId: 1,
  title: 'Example manga',
  coverPath: null,
  readChapterIds: [1],
  unreadCount: 2,
  caughtUp: false,
  started: true,
  lastReadAt: '2026-12-07T00:00:00Z',
  target: {
    chapterId: 2,
    number: 12,
    translationId: 3,
    page: 7,
    totalPages: 20,
  },
}

describe('Continue Reading', () => {
  it('links directly to the saved translation and displays the saved page', () => {
    render(<ContinueLink summary={summary} />)
    expect(
      screen.getByRole('link', { name: 'Continue · Chapter 12 · Page 8' }),
    ).toHaveAttribute('href', '/reader/3')
  })
  it('asks for a choice instead of selecting a different translator', () => {
    render(
      <ContinueLink
        summary={{
          ...summary,
          target: { ...summary.target!, translationId: null },
        }}
      />,
    )
    expect(
      screen.getByRole('link', { name: 'Choose translation · Chapter 12' }),
    ).toHaveAttribute('href', '#chapter-2')
  })
  it('shows caught up without a resume link', () => {
    render(
      <ContinueLink summary={{ ...summary, caughtUp: true, target: null }} />,
    )
    expect(screen.getByText('Caught up')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
  it('renders the server shelf with the saved reading position', async () => {
    vi.mocked(getContinueReading).mockResolvedValue([summary])
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ContinueReading />
      </QueryClientProvider>,
    )
    expect(await screen.findByText('Example manga')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      '/reader/3',
    )
    expect(screen.getByText('Chapter 12 · Page 8 of 20')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '8')
  })
})
