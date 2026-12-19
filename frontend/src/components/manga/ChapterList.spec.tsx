import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChapterList } from './ChapterList'
import userEvent from '@testing-library/user-event'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))

describe('ChapterList chapter key', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
  })
  afterEach(() => vi.unstubAllGlobals())
  const chapters = [{ id: 1, number: 12, translations: [] }]
  it('sorts chapter rows and jumps to a decimal chapter with keyboard focus', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <ChapterList
        chapters={[
          { id: 10, number: 10, translations: [] },
          { id: 2, number: 2.5, translations: [] },
        ]}
      />,
    )
    expect(
      Array.from(container.querySelectorAll('[id^="chapter-"]')).map(
        (row) => row.id,
      ),
    ).toEqual(['chapter-2', 'chapter-10'])
    await user.selectOptions(screen.getByLabelText('Chapter order'), 'newest')
    expect(
      Array.from(container.querySelectorAll('[id^="chapter-"]')).map(
        (row) => row.id,
      ),
    ).toEqual(['chapter-10', 'chapter-2'])
    const target = document.getElementById('chapter-2')!
    target.scrollIntoView = vi.fn()
    await user.type(screen.getByLabelText('Jump to chapter'), '2.5')
    await user.click(screen.getByRole('button', { name: 'Jump' }))
    expect(target.scrollIntoView).toHaveBeenCalled()
    expect(target).toHaveFocus()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Jumped to chapter 2.5',
    )
  })
  it.each([
    ['This only', false],
    ['This and earliers', true],
  ] as const)('asks for scope before marking: %s', async (choice, through) => {
    const user = userEvent.setup()
    const onMark = vi.fn()
    render(<ChapterList chapters={chapters} onMark={onMark} />)
    await user.click(
      screen.getByRole('checkbox', { name: 'Mark chapter 12 as read' }),
    )
    expect(onMark).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: choice }))
    expect(onMark).toHaveBeenCalledWith(1, true, through)
  })
  it('supports keyboard activation and cancellation without changing status', async () => {
    const user = userEvent.setup()
    const onMark = vi.fn()
    render(<ChapterList chapters={chapters} onMark={onMark} />)
    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Mark chapter 12 as read',
    )
    await user.keyboard(' ')
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onMark).not.toHaveBeenCalled()
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.getByRole('checkbox')).toHaveFocus()
  })
  it('unchecks a read chapter directly and disables changes while saving', async () => {
    const user = userEvent.setup()
    const onMark = vi.fn()
    const view = render(
      <ChapterList chapters={chapters} readChapterIds={[1]} onMark={onMark} />,
    )
    await user.click(
      screen.getByRole('checkbox', { name: 'Mark chapter 12 as unread' }),
    )
    expect(onMark).toHaveBeenCalledWith(1, false)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    view.rerender(
      <ChapterList
        chapters={chapters}
        readChapterIds={[1]}
        onMark={onMark}
        marking
      />,
    )
    expect(screen.getByRole('checkbox')).toBeDisabled()
  })
  it.each(['Joke', '', '   ', null, undefined])(
    'renders key %s only in translation rows',
    (chapterKey) => {
      render(
        <ChapterList
          chapterKey={chapterKey}
          chapters={[
            {
              id: 1,
              number: 12,
              title: 'A title',
              translations: [
                {
                  id: 1,
                  folderPath: '',
                  language: 'English',
                  createdAt: '2026-01-01',
                  translator: { id: 1, name: 'Team' },
                },
              ],
            },
          ]}
        />,
      )
      expect(
        screen.getByText(`${chapterKey?.trim() || 'Chapter'} 12 | English`),
      ).toBeInTheDocument()
      expect(screen.getByText('Chapter 12 | A title')).toBeInTheDocument()
    },
  )
})
