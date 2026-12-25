import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In, LessThanOrEqual } from 'typeorm';
import { Chapter } from '../manga/entities/chapter.entity';
import { Translation } from '../manga/entities/translation.entity';
import { Manga } from '../manga/entities/manga.entity';
import { ChapterReadState, ReadingProgress } from './reading-progress.entity';
import { MarkReadDto, SaveProgressDto } from './progress.dto';
import { FileService } from '../file/file.service';
import { publicCoverPath } from '../manga/cover-path';
import { summarizeProgress } from './continuation';

@Injectable()
export class ProgressService {
  constructor(
    private readonly db: DataSource,
    private readonly files: FileService,
  ) {}

  async get(translationId: number) {
    const translation = await this.db
      .getRepository(Translation)
      .findOneBy({ id: translationId });
    if (!translation) throw new NotFoundException('Translation not found');
    const progress = await this.db
      .getRepository(ReadingProgress)
      .findOneBy({ translationId });
    return {
      page: progress?.page ?? 0,
      totalPages: progress?.totalPages ?? null,
    };
  }

  async save(translationId: number, dto: SaveProgressDto) {
    if (dto.page >= dto.totalPages)
      throw new BadRequestException('Page is outside the chapter');
    return this.db.transaction(async (manager) => {
      const translation = await manager.findOne(Translation, {
        where: { id: translationId },
        relations: ['chapter'],
      });
      if (!translation) throw new NotFoundException('Translation not found');
      // Lock the chapter so manual read/unread and saves are atomic relative to one another.
      await manager.findOne(Chapter, {
        where: { id: translation.chapter.id },
        lock: { mode: 'pessimistic_write' },
      });
      await manager.upsert(
        ReadingProgress,
        {
          translationId,
          page: dto.page,
          totalPages: dto.totalPages,
          lastReadAt: new Date(),
        },
        ['translationId'],
      );
      if (dto.completed)
        await manager.upsert(
          ChapterReadState,
          { chapterId: translation.chapter.id, read: true },
          ['chapterId'],
        );
      return { saved: true };
    });
  }

  async mark(chapterId: number, dto: MarkReadDto) {
    if (dto.through && !dto.read)
      throw new BadRequestException(
        'Through is only supported for marking read',
      );
    return this.db.transaction(async (manager) => {
      const chapter = await manager.findOne(Chapter, {
        where: { id: chapterId },
        relations: ['manga'],
      });
      if (!chapter) throw new NotFoundException('Chapter not found');
      const chapters = await manager.find(Chapter, {
        where: dto.through
          ? {
              manga: { id: chapter.manga.id },
              number: LessThanOrEqual(chapter.number),
            }
          : { id: chapterId },
        order: { id: 'ASC' },
      });
      for (const item of chapters) {
        await manager.findOne(Chapter, {
          where: { id: item.id },
          lock: { mode: 'pessimistic_write' },
        });
        await manager.upsert(
          ChapterReadState,
          { chapterId: item.id, read: dto.read },
          ['chapterId'],
        );
      }
      if (!dto.read) {
        const translations = await manager.find(Translation, {
          where: { chapter: { id: chapterId } },
        });
        if (translations.length)
          await manager.update(
            ReadingProgress,
            { translationId: In(translations.map((item) => item.id)) },
            { page: 0 },
          );
      }
      return { saved: true };
    });
  }

  async summary(mangaId: number) {
    const manga = await this.db.getRepository(Manga).findOneBy({ id: mangaId });
    if (!manga) throw new NotFoundException('Manga not found');
    const [chapters, states, last] = await Promise.all([
      this.db.getRepository(Chapter).find({
        where: { manga: { id: mangaId } },
        relations: ['translations', 'translations.translator'],
      }),
      this.db
        .getRepository(ChapterReadState)
        .find({ where: { chapter: { manga: { id: mangaId } }, read: true } }),
      this.db.getRepository(ReadingProgress).findOne({
        where: { translation: { chapter: { manga: { id: mangaId } } } },
        relations: [
          'translation',
          'translation.chapter',
          'translation.translator',
        ],
        order: { lastReadAt: 'DESC', translationId: 'DESC' },
      }),
    ]);
    return {
      mangaId,
      title: manga.title,
      coverPath: publicCoverPath(manga.coverPath, this.files),
      ...summarizeProgress(
        chapters,
        states.map((item) => item.chapterId),
        last ?? undefined,
      ),
    };
  }

  async shelf() {
    const rows = await this.db
      .getRepository(ReadingProgress)
      .createQueryBuilder('progress')
      .innerJoin('progress.translation', 'translation')
      .innerJoin('translation.chapter', 'chapter')
      .innerJoin(
        Chapter,
        'unreadChapter',
        'unreadChapter.mangaId = chapter.mangaId',
      )
      .innerJoin(
        Translation,
        'available',
        'available.chapterId = unreadChapter.id',
      )
      .leftJoin(ChapterReadState, 'state', 'state.chapterId = unreadChapter.id')
      .where('state.read IS NULL OR state.read = false')
      .select('chapter.mangaId', 'mangaId')
      .addSelect('MAX(progress.lastReadAt)', 'lastReadAt')
      .groupBy('chapter.mangaId')
      .orderBy('MAX(progress.lastReadAt)', 'DESC')
      .limit(20)
      .getRawMany<{ mangaId: number }>();
    const summaries = await Promise.all(
      rows.map((row) => this.summary(Number(row.mangaId))),
    );
    return summaries
      .filter((item) => item.target && !item.caughtUp)
      .slice(0, 20);
  }
}
