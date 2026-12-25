import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractChapter } from './chapter-archive';
import { FileService } from './file.service';
import type { PageInfo } from '../manga/entities/translation-page.entity';

export interface PageSet {
  folderPath: string;
  pages: PageInfo[];
}

@Injectable()
export class PageImportService {
  constructor(private readonly storage: FileService) {}

  async import<T>(
    mangaId: number,
    chapterNumber: number,
    archive: Express.Multer.File,
    publish: (set: PageSet) => Promise<T>,
  ) {
    const directory = await mkdtemp(join(tmpdir(), 'manga-pages-'));
    const prefix = `manga/${mangaId}/chapter/${Number(chapterNumber)}/translations/${randomUUID()}/`;
    try {
      const images = await extractChapter(archive, directory);
      const pages: PageInfo[] = [];
      try {
        for (const { filename, mime, ...info } of images) {
          const key = prefix + filename;
          await this.storage.putPage(
            key,
            await readFile(join(directory, filename)),
            mime,
          );
          pages.push({ ...info, path: '/' + key });
        }
        return await publish({ folderPath: '/' + prefix, pages });
      } catch (error) {
        await this.storage.removeFolder(prefix);
        throw error;
      }
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }
}
