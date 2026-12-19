import { ConflictException } from '@nestjs/common';
import { TranslationPage } from '../entities/translation-page.entity';
import type { PageSet } from '../../file/page-import.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Translation } from 'src/modules/manga/entities/translation.entity';
import { Repository } from 'typeorm';

export class TranslationRepository {
  constructor(
    @InjectRepository(Translation)
    private readonly repo: Repository<Translation>,
  ) {}

  findByChapterAndLanguageAndTranslator = async (
    chapterId: number,
    language: string,
    translatorId: number,
  ): Promise<Translation | null> => {
    return await this.repo.findOne({
      where: {
        chapter: { id: chapterId },
        language,
        translator: { id: translatorId },
      },
    });
  };

  create = async (data: Partial<Translation>): Promise<Translation> => {
    return await this.repo.save(data);
  };

  async findWithPages(id: number) {
    return this.repo.findOne({
      where: { id },
      relations: ['chapter', 'chapter.manga', 'pages'],
      order: { pages: { order: 'ASC' } },
    });
  }

  async replacePages(
    id: number,
    expectedFolder: string,
    changes: Partial<Translation>,
    set: PageSet,
  ) {
    return this.repo.manager.transaction(async (manager) => {
      const updated = await manager.update(
        Translation,
        { id, folderPath: expectedFolder },
        {
          language: changes.language,
          translator: changes.translator,
          folderPath: set.folderPath,
        },
      );
      if (!updated.affected)
        throw new ConflictException(
          'Translation changed during import. Please retry.',
        );
      await manager.delete(TranslationPage, { translation: { id } });
      await manager.insert(
        TranslationPage,
        set.pages.map((page) => ({ ...page, translation: { id } })),
      );
      return manager.findOneByOrFail(Translation, { id });
    });
  }

  findById = async (id: number): Promise<Translation | null> => {
    return await this.repo.findOne({
      where: { id },
      relations: ['chapter', 'chapter.manga'],
    });
  };

  update = async (
    id: number,
    data: Partial<Translation>,
  ): Promise<Translation | null> => {
    await this.repo.update(id, data);
    return await this.repo.findOne({ where: { id } });
  };

  delete = async (id: number, folderPath: string): Promise<void> => {
    const result = await this.repo.delete({ id, folderPath });
    if (!result.affected)
      throw new ConflictException('Translation changed. Please retry.');
  };
}
