import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Patch,
  Delete,
  HttpCode,
  HttpStatus,
  StreamableFile,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_TRANSLATION_FILE_SIZE } from 'src/common/constants/file.constant';
import * as XLSX from 'xlsx';
import { ReadingFlag } from 'src/common/constants/manga.constant';
import { MangaService } from './services/manga.service';
import {
  ImportMangaService,
  ImportResult,
} from './services/import-manga.service';
import {
  CreateMangaDto,
  UpdateMangaDto,
  UpdateMangaFlagDto,
} from 'src/modules/manga/dto/manga.dto';
import { ChapterService } from './services/chapter.service';
import { TranslationService } from './services/translation.service';
import { CreateChapterDto } from 'src/modules/manga/dto/chapter.dto';
import {
  UpdateTranslationDto,
  ReaderChapterItem,
} from 'src/modules/manga/dto/translation.dto';
import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';

@ApiTags('Mangas')
@Controller('mangas')
export class MangaController {
  constructor(
    private readonly mangaService: MangaService,
    private readonly importMangaService: ImportMangaService,
    private readonly chapterService: ChapterService,
    private readonly translationService: TranslationService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a manga' })
  create(@Body() dto: CreateMangaDto) {
    return this.mangaService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List all mangas' })
  @ApiQuery({ name: 'page', required: false, example: '1' })
  @ApiQuery({ name: 'limit', required: false, example: '20' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({
    name: 'authors',
    required: false,
    description: 'Comma-separated author names',
  })
  @ApiQuery({
    name: 'genres',
    required: false,
    description: 'Comma-separated genre names',
  })
  @ApiQuery({
    name: 'readingFlag',
    required: false,
    description: 'Filter by reading flag. Use "any" for all flagged manga.',
    enum: [...Object.values(ReadingFlag), 'any'],
  })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: ['newest', 'oldest', 'title-asc', 'title-desc', 'updated'],
  })
  findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('readingFlag') readingFlag?: string,
    @Query('authors') authors?: string,
    @Query('genres') genres?: string,
    @Query('sort') sort?: string,
  ) {
    return this.mangaService.findAll(
      Number(page),
      Number(limit),
      search,
      status,
      readingFlag,
      authors,
      genres,
      sort,
    );
  }

  @Post('import')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Import mangas from Excel file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  async import(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<ImportResult> {
    if (!file) {
      throw new BadRequestException('File is required');
    }
    return this.importMangaService.import(file);
  }

  @Get('import-template')
  @ApiOperation({ summary: 'Download manga import Excel template' })
  downloadTemplate(): StreamableFile {
    const workbook = XLSX.utils.book_new();
    const headerRow = [
      {
        Title: '',
        Status: '',
        Description: '',
        'Alternative Titles': '',
        'Cover Path': '',
        Authors: '',
        Genres: '',
      },
    ];
    const sheet = XLSX.utils.json_to_sheet(headerRow);
    XLSX.utils.book_append_sheet(workbook, sheet, 'Template');
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: 'attachment; filename="manga-import-template.xlsx"',
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a manga by ID' })
  @ApiParam({ name: 'id', type: Number })
  @ApiQuery({ name: 'include', required: false })
  findOne(@Param('id') id: string, @Query('include') include?: string) {
    return this.mangaService.findOne(+id, include);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a manga' })
  @ApiParam({ name: 'id', type: Number })
  update(@Param('id') id: string, @Body() dto: UpdateMangaDto) {
    return this.mangaService.update(+id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a manga' })
  @ApiParam({ name: 'id', type: Number })
  delete(@Param('id') id: string) {
    return this.mangaService.delete(+id);
  }

  @Patch(':mangaId/flag')
  @ApiOperation({ summary: 'Update manga reading flag' })
  @ApiParam({ name: 'mangaId', type: Number })
  updateFlag(
    @Param('mangaId', ParseIntPipe) mangaId: number,
    @Body() dto: UpdateMangaFlagDto,
  ) {
    return this.mangaService.updateFlag(mangaId, dto.flag ?? null);
  }

  @Post(':mangaId/chapter')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_TRANSLATION_FILE_SIZE + 1, files: 1 },
    }),
  )
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a chapter with translation' })
  @ApiParam({ name: 'mangaId', type: Number })
  createChapter(
    @Param('mangaId', ParseIntPipe) mangaId: number,
    @Body() dto: CreateChapterDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('A chapter archive is required.');
    return this.chapterService.create(mangaId, dto, file);
  }

  @Patch(':mangaId/chapter/:chapterId/translations/:translationId')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_TRANSLATION_FILE_SIZE + 1, files: 1 },
    }),
  )
  @ApiOperation({ summary: 'Update a translation' })
  @ApiParam({ name: 'mangaId', type: Number })
  @ApiParam({ name: 'chapterId', type: Number })
  @ApiParam({ name: 'translationId', type: Number })
  updateTranslation(
    @Param('mangaId', ParseIntPipe) mangaId: number,
    @Param('chapterId', ParseIntPipe) chapterId: number,
    @Param('translationId', ParseIntPipe) translationId: number,
    @Body() dto: UpdateTranslationDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.translationService.update(
      mangaId,
      chapterId,
      translationId,
      dto,
      file,
    );
  }

  @Get('translations/:translationId')
  @ApiOperation({ summary: 'Get a translation by ID' })
  @ApiParam({ name: 'translationId', type: Number })
  getTranslation(@Param('translationId', ParseIntPipe) translationId: number) {
    return this.translationService.findOne(translationId);
  }

  @Delete(':mangaId/chapter/:chapterId/translations/:translationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a translation' })
  @ApiParam({ name: 'mangaId', type: Number })
  @ApiParam({ name: 'chapterId', type: Number })
  @ApiParam({ name: 'translationId', type: Number })
  deleteTranslation(
    @Param('mangaId', ParseIntPipe) mangaId: number,
    @Param('chapterId', ParseIntPipe) chapterId: number,
    @Param('translationId', ParseIntPipe) translationId: number,
  ) {
    return this.translationService.delete(mangaId, chapterId, translationId);
  }

  @Get('reader/chapters')
  @ApiOperation({ summary: 'Get chapters for reader view' })
  @ApiQuery({ name: 'mangaId', required: true, type: Number })
  @ApiQuery({ name: 'translatorId', required: true, type: Number })
  @ApiQuery({ name: 'language', required: true })
  getReaderChapters(
    @Query('mangaId', ParseIntPipe) mangaId: number,
    @Query('translatorId', ParseIntPipe) translatorId: number,
    @Query('language') language: string,
  ): Promise<ReaderChapterItem[]> {
    return this.chapterService.getChapterList(mangaId, translatorId, language);
  }
}
