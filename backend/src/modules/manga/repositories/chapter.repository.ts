import { ConflictException, NotFoundException } from '@nestjs/common';
import { Manga } from '../entities/manga.entity';
import { Translation } from '../entities/translation.entity';
import type { Translator } from '../../translator/entities/translator.entity';
import type { CreateChapterDto } from '../dto/chapter.dto';
import type { PageSet } from '../../file/page-import.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Chapter } from 'src/modules/manga/entities/chapter.entity';
import { LessThan, MoreThan, Repository } from 'typeorm';

export class ChapterRepository {
  constructor(
    @InjectRepository(Chapter)
    private readonly repo: Repository<Chapter>,
  ) {}

  findByMangaAndNumber = async (
    mangaId: number,
    number: number,
  ): Promise<Chapter | null> => {
    return await this.repo.findOne({
      where: { manga: { id: mangaId }, number },
      relations: ['translations', 'translations.translator'],
    });
  };

  create = async (data: Partial<Chapter>): Promise<Chapter> => {
    return await this.repo.save(data);
  };

  async createWithPages(
    mangaId: number,
    dto: CreateChapterDto,
    translator: Translator,
    set: PageSet,
  ) {
    return this.repo.manager.transaction(async (manager) => {
      const manga = await manager.findOne(Manga, {
        where: { id: mangaId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!manga) throw new NotFoundException('Manga not found');
      let chapter = await manager.findOneBy(Chapter, {
        manga: { id: mangaId },
        number: dto.number,
      });
      if (!chapter)
        chapter = await manager.save(Chapter, {
          manga,
          number: dto.number,
          title: dto.title,
        });
      const identity = {
        chapter: { id: chapter.id },
        language: dto.language,
        translator: { id: translator.id },
      };
      if (await manager.existsBy(Translation, identity))
        throw new ConflictException('Translation already exists.');
      await manager.save(
        Translation,
        manager.create(Translation, {
          chapter,
          translator,
          language: dto.language,
          ...set,
        }),
      );
      return chapter;
    });
  }

  findAdjacent = async (
    mangaId: number,
    currentNumber: number,
    direction: 'prev' | 'next',
  ): Promise<Chapter | null> => {
    const operator = direction === 'prev' ? LessThan : MoreThan;
    const order: 'DESC' | 'ASC' = direction === 'prev' ? 'DESC' : 'ASC';

    return await this.repo.findOne({
      where: { manga: { id: mangaId }, number: operator(currentNumber) },
      order: { number: order },
      relations: ['translations', 'translations.translator'],
    });
  };

  findAllByMangaId = async (mangaId: number): Promise<Chapter[]> => {
    return await this.repo.find({
      where: { manga: { id: mangaId } },
      order: { number: 'ASC' },
      relations: ['translations', 'translations.translator'],
    });
  };
}
