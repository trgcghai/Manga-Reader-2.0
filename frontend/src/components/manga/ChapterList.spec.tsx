import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ChapterList } from './ChapterList'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}))

describe('ChapterList chapter key', () => {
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
                  url: '',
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
      expect(screen.getByText('CH. 12 | A title')).toBeInTheDocument()
    },
  )
})
