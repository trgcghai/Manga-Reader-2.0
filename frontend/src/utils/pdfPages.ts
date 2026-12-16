import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerUrl

export async function renderPdfPages(
  buffer: ArrayBuffer,
  signal: AbortSignal,
): Promise<Blob[]> {
  signal.throwIfAborted()
  const assets = import.meta.env.BASE_URL + 'pdfjs/'
  const task = getDocument({
    data: buffer,
    cMapUrl: assets + 'cmaps/',
    standardFontDataUrl: assets + 'standard_fonts/',
    wasmUrl: assets + 'wasm/',
    iccUrl: assets + 'iccs/',
  })
  const abort = () => {
    void task.destroy()
  }
  signal.addEventListener('abort', abort, { once: true })
  const canvas = document.createElement('canvas')
  try {
    const pdf = await task.promise
    const pages: Blob[] = []
    for (let index = 1; index <= pdf.numPages; index++) {
      signal.throwIfAborted()
      const page = await pdf.getPage(index)
      const size = page.getViewport({ scale: 1 })
      const scale = Math.min(2, 2400 / Math.max(size.width, size.height))
      const viewport = page.getViewport({ scale })
      canvas.width = Math.max(1, Math.ceil(viewport.width))
      canvas.height = Math.max(1, Math.ceil(viewport.height))
      await page.render({ canvas, viewport }).promise
      const image = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) =>
            blob
              ? resolve(blob)
              : reject(new Error('Unable to render PDF page ' + index)),
          'image/webp',
          0.92,
        ),
      )
      pages.push(image)
      page.cleanup()
    }
    return pages
  } finally {
    signal.removeEventListener('abort', abort)
    canvas.width = canvas.height = 0
    await task.destroy()
  }
}
