import { BadRequestException } from '@nestjs/common';
import { imageSize } from 'image-size';
import { writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { buffer } from 'node:stream/consumers';
import { crc32 } from 'node:zlib';
import { fromBufferPromise, type Entry, type ZipFile } from 'yauzl';
import {
  ALLOWED_TRANSLATION_EXTENSIONS,
  ALLOWED_TRANSLATION_MIME_TYPES,
  MAX_TRANSLATION_FILE_SIZE,
} from 'src/common/constants/file.constant';

const MAX_PAGES = 2000;
const MAX_PAGE_BYTES = 32 * 1024 * 1024;
const MAX_EXPANDED_BYTES = 512 * 1024 * 1024;
const MAX_PIXELS = 64_000_000;
const naturalOrder = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: 'base',
});
const imageExtension = /\.(jpe?g|png|gif|webp|avif)$/i;

export async function extractChapter(
  file: Express.Multer.File,
  directory: string,
) {
  if (
    !ALLOWED_TRANSLATION_EXTENSIONS.includes(
      extname(file.originalname).slice(1).toLowerCase(),
    ) ||
    (file.mimetype &&
      !ALLOWED_TRANSLATION_MIME_TYPES.includes(file.mimetype)) ||
    file.buffer.length > MAX_TRANSLATION_FILE_SIZE ||
    file.buffer.length < 4 ||
    file.buffer.readUInt32LE(0) !== 0x04034b50
  ) {
    throw new BadRequestException(
      'Expected a ZIP or CBZ archive up to 150 MiB.',
    );
  }

  let zip: ZipFile | undefined;
  try {
    zip = await fromBufferPromise(file.buffer, {
      lazyEntries: true,
      autoClose: false,
    });
    if (zip.entryCount > MAX_PAGES * 4)
      throw new Error('Too many archive entries.');
    const images: Entry[] = [];
    let total = 0;
    for await (const entry of zip.eachEntry()) {
      if (
        !imageExtension.test(entry.fileName) ||
        entry.fileName
          .split('/')
          .some((part) => part === '__MACOSX' || part.startsWith('._'))
      )
        continue;
      total += entry.uncompressedSize;
      if (
        images.length >= MAX_PAGES ||
        total > MAX_EXPANDED_BYTES ||
        entry.uncompressedSize > MAX_PAGE_BYTES ||
        entry.isEncrypted()
      ) {
        throw new Error(
          'Archive exceeds page limits or contains an encrypted image.',
        );
      }
      images.push(entry);
    }
    if (!images.length) throw new Error('No supported page images.');
    images.sort((a, b) => naturalOrder.compare(a.fileName, b.fileName));
    const pages: Array<{
      filename: string;
      mime: string;
      order: number;
      width: number;
      height: number;
    }> = [];
    for (const [index, entry] of images.entries()) {
      // yauzl validates actual inflated bytes against the bounded declared size.
      const bytes = await buffer(await zip.openReadStreamPromise(entry));
      const extension = extname(entry.fileName)
        .slice(1)
        .toLowerCase()
        .replace('jpeg', 'jpg');
      let dimensions: ReturnType<typeof imageSize>;
      try {
        dimensions = imageSize(bytes);
      } catch {
        throw new Error(`Unreadable image: ${entry.fileName}`);
      }
      const { type, width, height, orientation } = dimensions;
      if (
        type !== extension ||
        !width ||
        !height ||
        width * height > MAX_PIXELS ||
        crc32(bytes) !== entry.crc32
      ) {
        throw new Error(`Invalid image: ${entry.fileName}`);
      }
      const filename = `${String(index + 1).padStart(3, '0')}.${extension}`;
      await writeFile(join(directory, filename), bytes);
      const rotated =
        orientation !== undefined && orientation >= 5 && orientation <= 8;
      pages.push({
        filename,
        order: index + 1,
        width: rotated ? height : width,
        height: rotated ? width : height,
        mime: extension === 'jpg' ? 'image/jpeg' : 'image/' + extension,
      });
    }
    return pages;
  } catch (error) {
    throw new BadRequestException(
      error instanceof Error ? error.message : 'Invalid chapter archive.',
    );
  } finally {
    zip?.close();
  }
}
