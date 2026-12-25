import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Manga } from 'src/modules/manga/entities/manga.entity';
import { ReadingFlag } from 'src/common/constants/manga.constant';
import { MangaRepository } from 'src/modules/manga/repositories/manga.repository';
import {
  CreateMangaDto,
  UpdateMangaDto,
} from 'src/modules/manga/dto/manga.dto';
import {
  MangaResponse,
  MangaDetailResponse,
} from 'src/modules/manga/dto/manga.dto';
import { AuthorService } from 'src/modules/author/author.service';
import { GenreService } from 'src/modules/genre/genre.service';
import { FileService } from 'src/modules/file/file.service';
import {
  coverKey,
  storedCoverPath,
  publicCoverPath,
  withPublicCover,
} from '../cover-path';
import { Logger } from '@nestjs/common';

@Injectable()
export class MangaService {
  private readonly logger = new Logger(MangaService.name);

  constructor(
    private readonly mangaRepository: MangaRepository,
    private readonly authorService: AuthorService,
    private readonly genreService: GenreService,
    private readonly fileService: FileService,
  ) {}

  findAll = async (
    page: number = 1,
    limit: number = 20,
    search?: string,
    status?: string,
    readingFlag?: string,
    authors?: string,
    genres?: string,
    sort?: string,
  ): Promise<{
    data: Manga[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> => {
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException(
        'Page must be positive and limit must be between 1 and 100',
      );
    }
    if (
      sort &&
      !['newest', 'oldest', 'title-asc', 'title-desc', 'updated'].includes(sort)
    ) {
      throw new BadRequestException('Invalid manga sort');
    }
    const parseNames = (value?: string) =>
      value
        ?.split(',')
        .map((name) => name.trim())
        .filter(Boolean);
    const VALID_FLAG_FILTERS = [...Object.values(ReadingFlag), 'any'];
    if (readingFlag && !VALID_FLAG_FILTERS.includes(readingFlag)) {
      throw new BadRequestException(
        `Invalid readingFlag value. Allowed: ${VALID_FLAG_FILTERS.join(', ')}`,
      );
    }
    const result = await this.mangaRepository.findAll(
      page,
      limit,
      search,
      status,
      parseNames(authors),
      parseNames(genres),
      readingFlag,
      sort,
    );
    return {
      ...result,
      data: result.data.map((manga) =>
        withPublicCover(manga, this.fileService),
      ),
    };
  };

  findOne = async (
    id: number,
    include?: string,
  ): Promise<MangaResponse | MangaDetailResponse | null> => {
    const included = include?.split(',').map((s) => s.trim()) ?? [];
    const includeDetail =
      included.includes('chapters') && included.includes('translations');
    const manga = await this.mangaRepository.findOneByIdWithRelations(
      id,
      includeDetail,
    );

    if (!manga) {
      if (includeDetail) {
        return null;
      }
      throw new NotFoundException(`Manga with ID ${id} not found`);
    }

    const base: MangaResponse = {
      id: manga.id,
      title: manga.title,
      chapterKey: manga.chapterKey ?? null,
      alternativeTitles: manga.alternativeTitles ?? undefined,
      description: manga.description ?? undefined,
      coverPath:
        publicCoverPath(manga.coverPath, this.fileService) ?? undefined,
      coverSourceUrl: manga.coverSourceUrl ?? undefined,
      status: manga.status,
      readingFlag: manga.readingFlag ?? undefined,
      authors: manga.authors.map((a) => ({ id: a.id, name: a.name })),
      genres: manga.genres.map((g) => ({ id: g.id, name: g.name })),
      createdAt: manga.createdAt.toISOString(),
      updatedAt: manga.updatedAt.toISOString(),
    };

    if (!includeDetail) {
      return base;
    }

    return {
      ...base,
      chapters:
        (manga.chapters ?? [])
          .sort((a, b) => a.number - b.number)
          .map((ch) => ({
            id: ch.id,
            number: ch.number,
            title: ch.title ?? undefined,
            releaseDate: ch.releaseDate
              ? new Date(ch.releaseDate).toISOString().split('T')[0]
              : undefined,
            note: ch.note ?? undefined,
            translations:
              ch.translations?.map((tr) => ({
                id: tr.id,
                folderPath: tr.folderPath,
                note: tr.note ?? undefined,
                createdAt: tr.createdAt.toISOString(),
                language: tr.language,
                translator: {
                  id: tr.translator.id,
                  name: tr.translator.name,
                },
              })) ?? [],
          })) ?? [],
    };
  };

  create = async (dto: CreateMangaDto): Promise<Manga> => {
    try {
      const authors = await Promise.all(
        (dto.authors ?? []).map((name) =>
          this.authorService.findOrCreate(name),
        ),
      );
      const genres = await Promise.all(
        (dto.genres ?? []).map((name) => this.genreService.findOrCreate(name)),
      );

      const manga = await this.mangaRepository.create({
        title: dto.title,
        chapterKey: dto.chapterKey?.trim() || null,
        status: dto.status,
        description: dto.description,
        alternativeTitles: [...(dto.alternativeTitles || []), dto.title],
        coverPath: storedCoverPath(dto.coverPath, this.fileService),
        authors,
        genres,
      });

      return withPublicCover(manga, this.fileService);
    } catch (error) {
      throw new BadRequestException(`Failed to create manga: ${error}`);
    }
  };

  update = async (id: number, dto: UpdateMangaDto): Promise<Manga> => {
    try {
      const existing = await this.mangaRepository.findOneByIdWithRelations(id);
      if (!existing) {
        throw new NotFoundException(`Manga with ID ${id} not found`);
      }

      const updateData: Partial<Manga> = {};
      if (dto.chapterKey !== undefined) {
        updateData.chapterKey = dto.chapterKey?.trim() || null;
      }

      if (dto.title) updateData.title = dto.title;
      if (dto.status) updateData.status = dto.status;
      if (dto.description) updateData.description = dto.description;
      if (dto.alternativeTitles)
        updateData.alternativeTitles = dto.alternativeTitles;
      if (dto.coverPath !== undefined) {
        updateData.coverPath = storedCoverPath(dto.coverPath, this.fileService);
      }

      if (dto.authors) {
        const authors = await Promise.all(
          dto.authors.map(async (name) => {
            return await this.authorService.findOrCreate(name);
          }),
        );
        updateData.authors = authors;
      }

      if (dto.genres) {
        const genres = await Promise.all(
          dto.genres.map(async (name) => {
            return await this.genreService.findOrCreate(name);
          }),
        );
        updateData.genres = genres;
      }

      if (Object.keys(updateData).length === 0) {
        throw new BadRequestException('No updatable fields provided');
      }

      const updated = await this.mangaRepository.update(id, updateData);
      if (!updated) {
        throw new NotFoundException(`Manga with ID ${id} not found`);
      }
      if (
        dto.coverPath !== undefined &&
        storedCoverPath(existing.coverPath, this.fileService) !==
          updateData.coverPath
      ) {
        await this.removeUnusedCover(existing.coverPath);
      }
      return withPublicCover(updated, this.fileService);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new BadRequestException(`Failed to update manga: ${error}`);
    }
  };

  private async removeUnusedCover(path: string | undefined) {
    const key = coverKey(path, this.fileService);
    if (
      key &&
      !(await this.mangaRepository.hasCover(
        key,
        this.fileService.getPublicObjectUrl(key),
      ))
    ) {
      await this.fileService.delete(key);
    }
  }

  delete = async (id: number): Promise<void> => {
    try {
      const existing = await this.mangaRepository.findOneById(id);
      if (!existing) {
        throw new NotFoundException(`Manga with ID ${id} not found`);
      }

      await this.mangaRepository.delete(id);
      await this.removeUnusedCover(existing.coverPath);
      await this.fileService.removeFolder(`manga/${id}/chapter/`);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new BadRequestException(`Failed to delete manga: ${error}`);
    }
  };

  updateFlag = async (id: number, flag: ReadingFlag | null): Promise<Manga> => {
    const existing = await this.mangaRepository.findOneByIdWithRelations(id);
    if (!existing) {
      throw new NotFoundException(`Manga with ID ${id} not found`);
    }

    const updated = await this.mangaRepository.updateFlag(id, flag);
    if (!updated) {
      throw new NotFoundException(`Manga with ID ${id} not found`);
    }
    return withPublicCover(updated, this.fileService);
  };
}
