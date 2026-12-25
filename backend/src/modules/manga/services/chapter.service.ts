import { FileService } from '../../file/file.service';
import { withPublicCover } from '../cover-path';
import { PageImportService } from '../../file/page-import.service';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MangaRepository } from 'src/modules/manga/repositories/manga.repository';
import { TranslatorService } from 'src/modules/translator/translator.service';
import { ChapterRepository } from 'src/modules/manga/repositories/chapter.repository';
import { TranslationRepository } from 'src/modules/manga/repositories/translation.repository';
import { CreateChapterDto } from 'src/modules/manga/dto/chapter.dto';
import { Translation } from 'src/modules/manga/entities/translation.entity';
import { ReaderChapterItem } from 'src/modules/manga/dto/translation.dto';

@Injectable()
export class ChapterService {
  constructor(
    private readonly mangaRepo: MangaRepository,
    private readonly translatorService: TranslatorService,
    private readonly chapterRepo: ChapterRepository,
    private readonly translationRepo: TranslationRepository,
    private readonly files: FileService,
    private readonly pageImport: PageImportService,
  ) {}

  create = async (
    mangaId: number,
    dto: CreateChapterDto,
    file: Express.Multer.File,
  ) => {
    const manga = await this.mangaRepo.findOneById(mangaId);
    if (!manga) {
      throw new NotFoundException('Manga #' + mangaId + ' not found');
    }

    const translator = await this.translatorService.findOne(dto.translatorId);

    const existingChapter = await this.chapterRepo.findByMangaAndNumber(
      mangaId,
      dto.number,
    );

    if (existingChapter) {
      const existingTranslation =
        await this.translationRepo.findByChapterAndLanguageAndTranslator(
          existingChapter.id,
          dto.language,
          dto.translatorId,
        );

      if (existingTranslation) {
        throw new ConflictException(
          'A translation for chapter #' +
            dto.number +
            ' with this language and translator already exists',
        );
      }
    }
    const chapter = await this.pageImport.import(
      mangaId,
      dto.number,
      file,
      (set) => this.chapterRepo.createWithPages(mangaId, dto, translator, set),
    );
    return chapter.manga
      ? { ...chapter, manga: withPublicCover(chapter.manga, this.files) }
      : chapter;
  };

  private static findBestTranslationId(
    translations: Translation[],
    translatorId: number,
    language: string,
  ): number | null {
    const exact = translations.find(
      (t) => t.translator.id === translatorId && t.language === language,
    );
    if (exact) return exact.id;

    const langMatch = translations.find((t) => t.language === language);
    if (langMatch) return langMatch.id;

    return null;
  }

  getChapterList = async (
    mangaId: number,
    translatorId: number,
    language: string,
  ): Promise<ReaderChapterItem[]> => {
    const manga = await this.mangaRepo.findOneById(mangaId);
    if (!manga) {
      throw new NotFoundException('Manga #' + mangaId + ' not found');
    }

    const chapters = await this.chapterRepo.findAllByMangaId(mangaId);
    const lastIndex = chapters.length - 1;

    return chapters.map((chapter, index) => ({
      chapterId: chapter.id,
      number: chapter.number,
      title: chapter.title ?? null,
      translationId: ChapterService.findBestTranslationId(
        chapter.translations ?? [],
        translatorId,
        language,
      ),
      isFirstChapter: index === 0,
      isLatestChapter: index === lastIndex,
    }));
  };
}
