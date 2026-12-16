import JSZip from 'jszip'
import { IMAGE_EXTENSIONS_REGEX, mimeFromExtension } from '#/constants/file'

export async function parsePages(buffer: ArrayBuffer): Promise<Blob[]> {
  const zip = await JSZip.loadAsync(buffer)
  const order = new Intl.Collator(undefined, {
    numeric: true,
    sensitivity: 'base',
  })
  const pages = Object.values(zip.files)
    .filter(
      (file) =>
        !file.dir &&
        !file.name
          .split('/')
          .some((part) => part === '__MACOSX' || part.startsWith('._')) &&
        IMAGE_EXTENSIONS_REGEX.test(file.name),
    )
    .sort((a, b) => order.compare(a.name, b.name))

  if (!pages.length) {
    throw new Error(
      'No supported page images in this ZIP/CBZ archive. Use JPEG, PNG, WebP, GIF, or AVIF pages.',
    )
  }
  return Promise.all(
    pages.map(async (page) => {
      const bytes = await page.async('arraybuffer')
      return new Blob([bytes], { type: mimeFromExtension(page.name) })
    }),
  )
}

export function loadPagesAsObjectUrls(blobs: Blob[]): string[] {
  try {
    return blobs.map((b) => URL.createObjectURL(b))
  } catch (e) {
    console.log('Error in loadPagesAsObjectUrls: ', e)
    throw e
  }
}

export function revokeObjectUrls(urls: string[]): void {
  try {
    urls.forEach((url) => URL.revokeObjectURL(url))
  } catch (e) {
    console.log('Error in revokeObjectUrls: ', e)
  }
}
