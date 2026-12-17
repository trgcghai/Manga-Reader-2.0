import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import JSZip from 'jszip'
import { useReaderPages } from './useReaderPages'

const download = vi.hoisted(() => vi.fn())
vi.mock('./useFile', () => ({
  useFileDownload: () => ({ mutateAsync: download }),
}))

it('reports extraction errors and downloads the same archive again on retry', async () => {
  const invalid = new JSZip().file('ComicInfo.xml', '<ComicInfo/>')
  const valid = new JSZip().file('1.jpg', 'page')
  for (const archive of [invalid, valid]) {
    const bytes = await archive.generateAsync({ type: 'arraybuffer' })
    download.mockResolvedValueOnce({ arrayBuffer: async () => bytes })
  }
  const create = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:page')
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  try {
    const { result, unmount } = renderHook(() => useReaderPages('/chapter.cbz'))
    await waitFor(() =>
      expect(result.current.error?.message).toContain(
        'No supported page images',
      ),
    )
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.pages).toEqual(['blob:page']))
    expect(result.current.error).toBeNull()
    expect(download.mock.calls).toEqual([['/chapter.cbz'], ['/chapter.cbz']])
    unmount()
    expect(revoke).toHaveBeenCalledWith('blob:page')
  } finally {
    create.mockRestore()
    revoke.mockRestore()
  }
})

it('reports an unsupported legacy PDF chapter before downloading it', async () => {
  download.mockClear()
  const { result } = renderHook(() => useReaderPages('/chapter.PDF?version=1'))
  await waitFor(() =>
    expect(result.current.error?.message).toContain('ZIP or CBZ'),
  )
  expect(download).not.toHaveBeenCalled()
  expect(result.current.isLoading).toBe(false)
})
