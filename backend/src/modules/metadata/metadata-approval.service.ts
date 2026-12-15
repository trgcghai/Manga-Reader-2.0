import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In, Repository } from 'typeorm';
import { PickType } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';
import { UpdateMangaDto } from '../manga/dto/manga.dto';
import { Manga } from '../manga/entities/manga.entity';
import { Author } from '../author/entities/author.entity';
import { Genre } from '../genre/entities/genre.entity';

export class ApprovalDto extends PickType(UpdateMangaDto, [
  'title',
  'description',
  'status',
  'authors',
  'genres',
  'alternativeTitles',
]) {
  @IsISO8601() expectedUpdatedAt: string;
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
  constructor(private readonly db: DataSource) {}
  async apply(id: number, dto: ApprovalDto) {
    const { expectedUpdatedAt, authors, genres, ...fields } = dto;
    const changes = Object.values({ ...fields, authors, genres }).filter(
      (v) => v !== undefined,
    );
    if (
      !changes.length ||
      changes.some((v) =>
        Array.isArray(v) ? !v.length || v.some((s) => !s.trim()) : !v?.trim(),
      )
    )
      throw new BadRequestException(
        'Select at least one nonempty metadata field.',
      );
    return this.db.transaction(async (manager) => {
      const repo = manager.getRepository(Manga);
      const manga = await repo.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!manga) throw new NotFoundException('Manga no longer exists.');
      if (manga.updatedAt.toISOString() !== expectedUpdatedAt)
        throw new ConflictException(
          'This manga has changed. Reopen the preview to compare the latest values.',
        );
      Object.assign(manga, fields);
      if (authors)
        manga.authors = await resolveNames(
          manager.getRepository(Author),
          authors,
        );
      if (genres)
        manga.genres = await resolveNames(manager.getRepository(Genre), genres);
      manga.updatedAt = new Date();
      try {
        await repo.save(manga);
      } catch (error) {
        if (error instanceof Error && 'code' in error && error.code === '23505')
          throw new ConflictException('Another manga already uses this title.');
        throw error;
      }
    });
  }
}
