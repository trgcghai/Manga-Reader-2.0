import { Module } from '@nestjs/common';
import { MangaService } from './services/manga.service';
import { MangaController } from './manga.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Manga } from 'src/modules/manga/entities/manga.entity';
import { Chapter } from './entities/chapter.entity';
import { Translation } from './entities/translation.entity';
import { MangaRepository } from 'src/modules/manga/repositories/manga.repository';
import { AuthorModule } from 'src/modules/author/author.module';
import { GenreModule } from 'src/modules/genre/genre.module';
import { ImportMangaService } from './services/import-manga.service';
import { ChapterService } from './services/chapter.service';
import { TranslationService } from './services/translation.service';
import { ChapterRepository } from './repositories/chapter.repository';
import { TranslationRepository } from './repositories/translation.repository';
import { TranslatorModule } from 'src/modules/translator/translator.module';

import { PageImportService } from '../file/page-import.service';
import { TranslationPage } from './entities/translation-page.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Manga, Chapter, Translation, TranslationPage]),
    AuthorModule,
    GenreModule,
    TranslatorModule,
  ],
  controllers: [MangaController],
  providers: [
    MangaService,
    MangaRepository,
    ImportMangaService,
    ChapterService,
    PageImportService,
    ChapterRepository,
    TranslationRepository,
    TranslationService,
  ],
  exports: [MangaRepository],
})
export class MangaModule {}
