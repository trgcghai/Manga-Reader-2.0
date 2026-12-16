import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import JSZip from 'jszip'
import { useReaderPages } from './useReaderPages'

vi.mock('#/utils/pdfPages', () => ({ renderPdfPages: vi.fn() }))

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

it('opens a PDF chapter as ordered pages and releases them on close', async () => {
  const { renderPdfPages } = await import('#/utils/pdfPages')
  const data = new TextEncoder().encode('%PDF-1.7').buffer
  download.mockResolvedValueOnce({
    type: 'application/pdf',
    arrayBuffer: async () => data,
  })
  vi.mocked(renderPdfPages).mockResolvedValueOnce([new Blob(), new Blob()])
  const create = vi
    .spyOn(URL, 'createObjectURL')
    .mockReturnValueOnce('blob:first')
    .mockReturnValueOnce('blob:second')
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  try {
    const { result, unmount } = renderHook(() => useReaderPages('/chapter.PDF'))
    await waitFor(() =>
      expect(result.current.pages).toEqual(['blob:first', 'blob:second']),
    )
    expect(renderPdfPages).toHaveBeenCalledWith(data, expect.any(AbortSignal))
    unmount()
    expect(revoke.mock.calls).toEqual([['blob:first'], ['blob:second']])
  } finally {
    create.mockRestore()
    revoke.mockRestore()
  }
})
