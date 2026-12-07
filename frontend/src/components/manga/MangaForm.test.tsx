import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MangaForm } from './MangaForm'

describe('MangaForm', () => {
  it.each(['Joke', ''])(
    'submits optional chapter key %s with empty authors and genres',
    async (chapterKey) => {
      const user = userEvent.setup()
      const onSubmit = vi.fn()

      render(
        <MangaForm
          heading="Add Manga"
          defaultValues={{
            title: '',
            chapterKey: 'Old',
            status: 'ongoing',
            description: '',
            alternativeTitles: [],
            coverPath: '',
            coverFile: null,
            authors: [],
            genres: [],
          }}
          onSubmit={onSubmit}
          isPending={false}
          submitLabel="Create Manga"
          submitIcon={null}
          cancelLabel="Reset"
        />,
      )

      await user.type(
        screen.getByRole('textbox', { name: /title/i }),
        'Solo Leveling',
      )
      await user.clear(screen.getByRole('textbox', { name: /chapter key/i }))
      if (chapterKey)
        await user.type(
          screen.getByRole('textbox', { name: /chapter key/i }),
          chapterKey,
        )
      await user.click(screen.getByRole('button', { name: 'Create Manga' }))

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ authors: [], genres: [], chapterKey }),
          false,
        )
      })
      expect(screen.getByText('Authors').textContent).toBe('Authors')
      expect(screen.getByText('Genres').textContent).toBe('Genres')
    },
  )
})
