// @vitest-environment node
import JSZip from 'jszip'
import { expect, it } from 'vitest'
import { parsePages } from './fileParser'

it('reads image bytes in numeric order from a compressed comic archive', async () => {
  const zip = new JSZip()
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD0kAAAAASUVORK5CYII=',
    'base64',
  )
  const gif = Buffer.from(
    'R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    'base64',
  )
  zip.file('chapter/10.gif', gif)
  zip.file('chapter/2.PNG', png)
  zip.file('__MACOSX/chapter/._2.PNG', 'resource fork')
  zip.file('ComicInfo.xml', '<ComicInfo/>')
  const pages = await parsePages(
    await zip.generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' }),
  )
  expect(pages.map((page) => page.type)).toEqual(['image/png', 'image/gif'])
  expect(Buffer.from(await pages[0].arrayBuffer())).toEqual(png)
  expect(Buffer.from(await pages[1].arrayBuffer())).toEqual(gif)
})

it('explains when the archive has no supported page images', async () => {
  const zip = new JSZip().file('ComicInfo.xml', '<ComicInfo/>')
  await expect(
    parsePages(await zip.generateAsync({ type: 'arraybuffer' })),
  ).rejects.toThrow('No supported page images')
})
