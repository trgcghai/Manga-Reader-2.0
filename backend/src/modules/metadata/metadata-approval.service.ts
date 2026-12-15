import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In, Repository } from 'typeorm';
import { FileService } from '../file/file.service';
import { extractKeyFromUrl } from 'src/common/utils/file-mime.util';
import { fetchCover } from './utils/source-fetch';
import { ApprovalDto } from './dto/metadata-approval.dto';
import { Manga } from '../manga/entities/manga.entity';
import { Author } from '../author/entities/author.entity';
import { Genre } from '../genre/entities/genre.entity';

function hasText(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

async function resolveNames<T extends Author | Genre>(
  repo: Repository<T>,
  names: string[],
) {
  // Both catalogs use a unique name. Concurrent imports can safely share entries.
  const catalog: Repository<Author | Genre> = repo as Repository<
    Author | Genre
  >;
  const values = [...new Set(names.map((n) => n.trim()))].sort();
  await catalog
    .createQueryBuilder()
    .insert()
    .values(values.map((name) => ({ name })))
    .orIgnore()
    .execute();
  return catalog.findBy({ name: In(values) }) as Promise<T[]>;
}

@Injectable()
export class MetadataApprovalService {
  private readonly logger = new Logger(MetadataApprovalService.name);
  constructor(
    private readonly db: DataSource,
    private readonly files: FileService,
  ) {}

  private assertCurrent(
    manga: Manga | null,
    expectedUpdatedAt: string,
  ): asserts manga is Manga {
    if (!manga) throw new NotFoundException('Manga no longer exists.');
    if (manga.updatedAt.toISOString() !== expectedUpdatedAt)
      throw new ConflictException(
        'This manga has changed. Reopen the preview to compare the latest values.',
      );
  }

  private async discard(key: string) {
    try {
      await this.files.delete(key);
    } catch {
      this.logger.warn('Could not delete unused cover: ' + key);
    }
  }
  async apply(id: number, dto: ApprovalDto) {
    const { expectedUpdatedAt, authors, genres, coverPath, ...fields } = dto;
    const changes = Object.values({
      ...fields,
      authors,
      genres,
      coverPath,
    }).filter((v) => v !== undefined);
    if (
      !changes.length ||
      changes.some((v) =>
        Array.isArray(v) ? !v.length || !v.every(hasText) : !hasText(v),
      )
    )
      throw new BadRequestException(
        'Select at least one nonempty metadata field.',
      );
    let uploaded: { key: string; url: string } | undefined;
    if (coverPath) {
      const current = await this.db.getRepository(Manga).findOneBy({ id });
      this.assertCurrent(current, expectedUpdatedAt);
      if (current.coverSourceUrl !== coverPath || !current.coverPath) {
        const image = await fetchCover(coverPath);
        uploaded = await this.files.upload(
          'manga/cover',
          image.buffer,
          image.mimetype,
        );
      }
    }

    let previousCover: string | undefined;
    try {
      await this.db.transaction(async (manager) => {
        const repo = manager.getRepository(Manga);
        const manga = await repo.findOne({
          where: { id },
          lock: { mode: 'pessimistic_write' },
        });
        this.assertCurrent(manga, expectedUpdatedAt);
        if (uploaded) {
          previousCover = manga.coverPath;
          manga.coverPath = uploaded.url;
          manga.coverSourceUrl = coverPath;
        }
        Object.assign(manga, fields);
        if (authors)
          manga.authors = await resolveNames(
            manager.getRepository(Author),
            authors,
          );
        if (genres)
          manga.genres = await resolveNames(
            manager.getRepository(Genre),
            genres,
          );
        manga.updatedAt = new Date();
        await repo.save(manga);
      });
    } catch (error) {
      if (uploaded) await this.discard(uploaded.key);
      throw error;
    }
    if (previousCover) {
      const key = extractKeyFromUrl(
        previousCover,
        this.files.publicUrl,
        this.files.bucket,
      );
      if (key?.startsWith('manga/cover/')) {
        try {
          if (
            !(await this.db
              .getRepository(Manga)
              .existsBy({ coverPath: previousCover }))
          )
            await this.discard(key);
        } catch {
          this.logger.warn(
            'Could not check references to replaced cover: ' + key,
          );
        }
      }
    }
  }
}
