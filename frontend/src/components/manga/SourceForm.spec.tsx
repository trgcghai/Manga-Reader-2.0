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
    coverUrlPrefix: 'https://img.example',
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
    url: source.url,
    coverUrlPrefix: source.coverUrlPrefix,
    type: 'html',
    mapping: source.mapping,
  })
})

it('shows JSON mapping examples without submitting them as source data', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  render(<SourceForm onClose={vi.fn()} pending={false} onSave={onSave} />)
  expect(screen.queryByRole('checkbox')).toBeNull()
  expect(screen.getByPlaceholderText('hits')).toHaveValue('')
  expect(screen.getByPlaceholderText('document.title')).toHaveValue('')
  await user.type(screen.getByLabelText('Name'), 'Catalog')
  await user.type(screen.getByLabelText('Source URL'), 'https://example.org')
  await user.type(screen.getByLabelText('Title'), 'name')
  await user.click(screen.getByRole('button', { name: 'Save source' }))
  expect(onSave).toHaveBeenCalledWith({
    name: 'Catalog',
    url: 'https://example.org',
    type: 'json',
    coverUrlPrefix: '',
    mapping: { title: 'name' },
  })
})

it('blocks invalid JSON settings and clears field errors as they are corrected', async () => {
  const user = userEvent.setup()
  const onSave = vi.fn()
  render(
    <SourceForm
      initial={{
        name: ' ',
        url: 'https://{title}.example.org',
        type: 'json',
        mapping: { title: 'hits[0]' },
      }}
      onClose={vi.fn()}
      pending={false}
      onSave={onSave}
    />,
  )
  await user.click(screen.getByRole('button', { name: 'Save source' }))
  expect(onSave).not.toHaveBeenCalled()
  for (const label of ['Name', 'Source URL', 'Title']) {
    expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
  }
  await user.type(screen.getByLabelText('Name'), 'Catalog')
  await user.clear(screen.getByLabelText('Source URL'))
  await user.type(
    screen.getByLabelText('Source URL'),
    'https://example.org/search',
  )
  await user.clear(screen.getByLabelText('Title'))
  await user.type(screen.getByLabelText('Title'), 'document.title')
  await user.click(screen.getByRole('button', { name: 'Save source' }))
  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      name: 'Catalog',
      mapping: { title: 'document.title' },
    }),
  )
})

it('requires HTML results and checks selector syntax', async () => {
  const onSave = vi.fn()
  render(
    <SourceForm
      initial={{
        name: 'Catalog',
        url: 'https://example.org',
        type: 'html',
        mapping: { title: '[' },
      }}
      onClose={vi.fn()}
      pending={false}
      onSave={onSave}
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Save source' }))
  expect(
    screen.getByText('Enter a result selector for HTML.'),
  ).toBeInTheDocument()
  expect(screen.getByText('Enter a valid CSS selector.')).toBeInTheDocument()
  expect(onSave).not.toHaveBeenCalled()
})
