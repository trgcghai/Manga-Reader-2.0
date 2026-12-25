import type { Manga } from './entities/manga.entity';
import { BadRequestException } from '@nestjs/common';
import type { FileService } from '../file/file.service';

type CoverStorage = Pick<FileService, 'getPublicObjectUrl'>;

export function storedCoverPath(key: string | undefined) {
  if (!key) return key;
  if (!/^\/?manga\/cover\/.+/.test(key)) {
    throw new BadRequestException(
      'coverPath must be a manga/cover/ storage path',
    );
  }
  return '/' + key.replace(/^\//, '');
}

export function publicCoverPath(path: string | undefined, files: CoverStorage) {
  return path ? files.getPublicObjectUrl(path.slice(1)) : path;
}

export function withPublicCover(manga: Manga, files: CoverStorage): Manga {
  return { ...manga, coverPath: publicCoverPath(manga.coverPath, files) };
}
