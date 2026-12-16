import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { Route } from '#/routes/admin/metadata-sources'
import { getSources, toggleSources } from '#/services/api/metadataApi'
import type { MetadataSource } from '#/services/api/metadataApi'

vi.mock(import('#/services/api/metadataApi'), async (original) => ({
  ...(await original()),
  getSources: vi.fn(),
  toggleSources: vi.fn(),
}))

it('shows source details in columns and refreshes status after row and bulk actions', async () => {
  const source: MetadataSource = {
    id: 12,
    name: 'Catalog',
    url: 'https://example.org',
    enabled: true,
    type: 'json',
    mapping: { title: 'name' },
  }
  vi.mocked(getSources)
    .mockResolvedValueOnce([source])
    .mockResolvedValueOnce([{ ...source, enabled: false }])
    .mockResolvedValue([source])
  const Page = Route.options.component!
  const user = userEvent.setup()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Page />
    </QueryClientProvider>,
  )
  await user.click(screen.getByRole('button', { name: 'Got it' }))
  const table = within(
    await screen.findByRole('table', { name: 'Metadata sources' }),
  )
  expect(
    table.getAllByRole('columnheader').map((header) => header.textContent),
  ).toEqual(['Name', 'URL', 'Format', 'Status', 'Actions'])
  await user.click(table.getByRole('button', { name: 'Disable Catalog' }))
  expect(await table.findByRole('cell', { name: 'Disabled' })).toBeVisible()
  expect(toggleSources).toHaveBeenCalledWith(false, 12)
  await user.click(screen.getByRole('button', { name: 'Enable all' }))
  expect(await table.findByRole('cell', { name: 'Enabled' })).toBeVisible()
  expect(toggleSources).toHaveBeenCalledWith(true, undefined)
})

it('remembers dismissal across visits and allows reopening the notice', async () => {
  const user = userEvent.setup()
  const { MetadataSourceNotice } = await import('./MetadataSourceNotice')
  const first = render(<MetadataSourceNotice />)
  expect(screen.getByRole('alertdialog')).toHaveAccessibleName(
    'Use trusted metadata sources',
  )
  await user.click(
    screen.getByRole('checkbox', { name: 'Don’t show this again' }),
  )
  await user.click(screen.getByRole('button', { name: 'Got it' }))
  first.unmount()
  render(<MetadataSourceNotice />)
  expect(screen.queryByRole('alertdialog')).toBeNull()
  await user.click(
    screen.getByRole('button', { name: 'About external metadata sources' }),
  )
  const checkbox = screen.getByRole('checkbox', {
    name: 'Don’t show this again',
  })
  expect(checkbox).toBeChecked()
  await user.click(checkbox)
  await user.click(screen.getByRole('button', { name: 'Got it' }))
})
