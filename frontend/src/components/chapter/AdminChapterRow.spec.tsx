import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { Route } from '#/routes/admin/mangas/$id.index'

vi.mock('@tanstack/react-router', async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useParams: () => ({ id: '1' }),
  useNavigate: () => vi.fn(),
  Link: 'a',
}))
vi.mock('#/hooks/useManga', () => ({
  useManga: () => ({
    data: {
      title: 'Test manga',
      alternativeTitles: [],
      chapters: [{ id: 3, number: 3, translations: [] }],
    },
  }),
  useDeleteTranslation: () => ({}),
}))
vi.mock('#/hooks/useFile', () => ({ useFileDownload: () => ({}) }))
vi.mock('#/components/chapter/BatchImportDialog', () => ({
  BatchImportDialog: () => null,
}))
vi.mock('#/components/chapter/AddChapterDialog', () => ({
  default: () => null,
}))
vi.mock('#/components/chapter/AddTranslationDialog', () => ({
  default: ({ open }: { open: boolean }) =>
    open ? <div role="dialog" aria-label="Add translation" /> : null,
}))

it('expands and collapses a chapter as sibling table rows', async () => {
  const user = userEvent.setup()
  const Page = Route.options.component!
  render(<Page />)
  const toggle = screen.getByRole('button', {
    name: 'Expand translations for chapter 3',
    expanded: false,
  })
  await user.click(toggle)
  const detailRow = screen.getByRole('row', {
    name: 'No translations for this chapter.',
  })
  expect(toggle.closest('tr')?.nextElementSibling).toBe(detailRow)
  await user.click(
    screen.getByRole('button', {
      name: 'Collapse translations for chapter 3',
      expanded: true,
    }),
  )
  expect(detailRow).not.toBeInTheDocument()
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

it('toggles from the chapter cells and keeps the actions cell independent', async () => {
  const user = userEvent.setup()
  const Page = Route.options.component!
  render(<Page />)
  const toggle = screen.getByRole('button', {
    name: 'Expand translations for chapter 3',
  })
  await user.click(screen.getByRole('cell', { name: '3' }))
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await user.click(screen.getByRole('cell', { name: '-' }))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  const addTranslation = screen.getByRole('button', { name: 'Add translation' })
  await user.click(addTranslation.closest('td')!)
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('dialog')).toBeNull()
  await user.click(addTranslation)
  expect(
    screen.getByRole('dialog', { name: 'Add translation' }),
  ).toBeInTheDocument()
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
})
