import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { it, expect, vi } from 'vitest'
import { SourceForm } from './SourceForm'
import type { MetadataSource } from '#/services/api/metadataApi'

it('submits only writable source fields when editing a saved source', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  const source: MetadataSource = {
    id: 12,
    name: 'Original',
    url: 'https://example.org',
    enabled: false,
    type: 'html',
    mapping: { items: 'article', title: 'h2' },
  }
  render(
    <SourceForm
      initial={source}
      onClose={vi.fn()}
      pending={false}
      onSave={onSave}
    />,
  )
  await user.clear(screen.getByLabelText('Name'))
  await user.type(screen.getByLabelText('Name'), 'New name')
  await user.click(screen.getByRole('button', { name: 'Save source' }))
  expect(onSave).toHaveBeenCalledWith({
    name: 'New name',
    enabled: false,
    url: source.url,
    type: 'html',
    mapping: source.mapping,
  })
})
