import type { Manga } from './entities/manga.entity';
import { extractKeyFromUrl } from 'src/common/utils/file-mime.util';
import type { FileService } from '../file/file.service';

type CoverStorage = Pick<
  FileService,
  'bucket' | 'publicUrl' | 'getPublicObjectUrl'
>;

function isUrl(value: string) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value);
}

export function storedCoverPath(
  value: string | undefined,
  files: CoverStorage,
) {
  if (!value) return value;
  if (!isUrl(value)) return '/' + value.replace(/^\/+/, '');
  const key = extractKeyFromUrl(value, files.publicUrl, files.bucket);
  return key ? '/' + key : value;
}

export function publicCoverPath(
  value: string | undefined,
  files: CoverStorage,
) {
  if (!value || isUrl(value)) return value;
  return files.getPublicObjectUrl(value.replace(/^\/+/, ''));
}

export function coverKey(value: string | undefined, files: CoverStorage) {
  const path = storedCoverPath(value, files);
  return path?.startsWith('/manga/cover/') ? path.slice(1) : undefined;
}

export function withPublicCover(manga: Manga, files: CoverStorage): Manga {
  return { ...manga, coverPath: publicCoverPath(manga.coverPath, files) };
}
