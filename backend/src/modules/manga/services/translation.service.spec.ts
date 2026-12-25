import { PageImportService } from '../../file/page-import.service';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { TranslationService } from './translation.service';
import { TranslationRepository } from 'src/modules/manga/repositories/translation.repository';
import { TranslatorService } from 'src/modules/translator/translator.service';
import { FileService } from 'src/modules/file/file.service';
import { Translation } from 'src/modules/manga/entities/translation.entity';
import { Translator } from 'src/modules/translator/entities/translator.entity';
import { ChapterRepository } from 'src/modules/manga/repositories/chapter.repository';
import { Chapter } from 'src/modules/manga/entities/chapter.entity';
import type { UpdateTranslationDto } from 'src/modules/manga/dto/translation.dto';

describe('TranslationService', () => {
  let service: TranslationService;

  const pageImport = { import: jest.fn() };
  const mockTranslationRepo = {
    findById: jest.fn(),
    findWithPages: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findByChapterAndLanguageAndTranslator: jest.fn(),
  };

  const mockTranslatorService = {
    findOne: jest.fn(),
  };

  const mockFileService = {
    publicUrl: 'https://cdn.example.com/assets',
    bucket: 'manga-pages',
    getPublicObjectUrl: FileService.prototype.getPublicObjectUrl,
    removeFolder: jest.fn(),
  };

  const mockChapterRepo = {
    findAdjacent: jest.fn(),
  };

  const language = 'English';
  const translator = { id: 1, name: 'Translator A' } as Translator;

  const translation = {
    id: 1,
    folderPath: '/path/',
    language,
    translator,
    chapter: { id: 5, manga: { id: 10 } },
  } as unknown as Translation;

  const dto: UpdateTranslationDto = {
    language: 'German',
  };

  beforeEach(async () => {
    jest.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TranslationService,
        { provide: PageImportService, useValue: pageImport },
        { provide: TranslationRepository, useValue: mockTranslationRepo },
        { provide: TranslatorService, useValue: mockTranslatorService },
        { provide: FileService, useValue: mockFileService },
        { provide: ChapterRepository, useValue: mockChapterRepo },
      ],
    }).compile();

    service = module.get(TranslationService);
  });

  describe('update', () => {
    it('preserves the published folder when importing a replacement fails', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      pageImport.import.mockRejectedValue(new Error('invalid archive'));
      await expect(
        service.update(10, 5, 1, {}, {} as Express.Multer.File),
      ).rejects.toThrow('invalid archive');
      expect(mockFileService.removeFolder).not.toHaveBeenCalled();
    });

    it('removes the previous revision only after publishing a replacement', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      const updated = { ...translation, folderPath: '/replacement/' };
      pageImport.import.mockResolvedValue(updated);
      await expect(
        service.update(10, 5, 1, {}, {} as Express.Multer.File),
      ).resolves.toBe(updated);
      expect(mockFileService.removeFolder).toHaveBeenCalledWith(
        translation.folderPath,
      );
    });

    it('should update the language using its string value', async () => {
      const languageUpdate: UpdateTranslationDto = { language: 'German' };
      const updated = { ...translation, language: 'German' };
      mockTranslationRepo.findById.mockResolvedValue(translation);
      mockTranslationRepo.findByChapterAndLanguageAndTranslator.mockResolvedValue(
        null,
      );
      mockTranslationRepo.update.mockResolvedValue(updated);

      const result = await service.update(10, 5, 1, languageUpdate);

      expect(
        mockTranslationRepo.findByChapterAndLanguageAndTranslator,
      ).toHaveBeenCalledWith(5, 'German', 1);
      expect(mockTranslationRepo.update).toHaveBeenCalledWith(1, {
        language: 'German',
      });
      expect(result.language).toBe('German');
    });

    it('should throw NotFoundException when translation does not exist', async () => {
      mockTranslationRepo.findById.mockResolvedValue(null);
      await expect(service.update(10, 5, 999, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when chapterId does not match', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      await expect(service.update(10, 99, 1, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when mangaId does not match', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      await expect(service.update(99, 5, 1, dto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when translator does not exist', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      const dtoWithTranslator: UpdateTranslationDto = { translatorId: 99 };
      mockTranslatorService.findOne.mockRejectedValue(new NotFoundException());
      await expect(service.update(10, 5, 1, dtoWithTranslator)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException when duplicate language+translator exists', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      mockTranslationRepo.findByChapterAndLanguageAndTranslator.mockResolvedValue(
        { id: 2 },
      );
      await expect(service.update(10, 5, 1, dto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findOne', () => {
    it('should return TranslationDetailResponse when translation exists', async () => {
      const found = {
        id: 1,
        folderPath: '/path/',
        pages: [
          { order: 1, path: '/path/page 1.jpg', width: 100, height: 200 },
        ],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 1,
          title: 'Chapter 1',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      mockTranslationRepo.findWithPages.mockResolvedValue(found);

      const result = await service.findOne(1);

      expect(mockTranslationRepo.findWithPages).toHaveBeenCalledWith(1);
      expect(result).toEqual({
        id: 1,
        folderPath: '/path/',
        pages: [
          {
            order: 1,
            path: '/path/page 1.jpg',
            url: 'https://cdn.example.com/assets/manga-pages/path/page%201.jpg',
            width: 100,
            height: 200,
          },
        ],
        note: 'v2',
        createdAt: '2026-01-01T00:00:00.000Z',
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 1,
          title: 'Chapter 1',
          manga: { id: 10, title: 'One Piece' },
        },
        prevTranslationId: null,
        nextTranslationId: null,
      });
    });

    it('should throw NotFoundException when translation does not exist', async () => {
      mockTranslationRepo.findWithPages.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      expect(mockTranslationRepo.findWithPages).toHaveBeenCalledWith(999);
    });

    it('should set prevTranslationId and nextTranslationId to null when no adjacent chapters exist', async () => {
      const baseTranslation = {
        id: 1,
        folderPath: '/path/',
        pages: [],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 3,
          title: 'Chapter 3',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      mockTranslationRepo.findWithPages.mockResolvedValue(baseTranslation);
      mockChapterRepo.findAdjacent.mockResolvedValue(null);

      const result = await service.findOne(1);

      expect(result.prevTranslationId).toBeNull();
      expect(result.nextTranslationId).toBeNull();
    });

    it('should find prevTranslationId with exact translator+language match', async () => {
      const baseTranslation = {
        id: 1,
        folderPath: '/path/',
        pages: [],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 3,
          title: 'Chapter 3',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      const exactTranslation = {
        id: 100,
        translator: { id: 1 },
        language: 'English',
      } as Translation;
      const chExact = {
        id: 4,
        translations: [exactTranslation],
      } as unknown as Chapter;

      mockTranslationRepo.findWithPages.mockResolvedValue(baseTranslation);
      mockChapterRepo.findAdjacent
        .mockResolvedValueOnce(chExact)
        .mockResolvedValueOnce(null);

      const result = await service.findOne(1);

      expect(result.prevTranslationId).toBe(100);
      expect(result.nextTranslationId).toBeNull();
    });

    it('should fall back to same language match when no exact translator match for prev', async () => {
      const baseTranslation = {
        id: 1,
        folderPath: '/path/',
        pages: [],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 3,
          title: 'Chapter 3',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      const langFallbackTranslation = {
        id: 101,
        translator: { id: 2 },
        language: 'English',
      } as Translation;
      const chLangFallback = {
        id: 4,
        translations: [langFallbackTranslation],
      } as unknown as Chapter;

      mockTranslationRepo.findWithPages.mockResolvedValue(baseTranslation);
      mockChapterRepo.findAdjacent
        .mockResolvedValueOnce(chLangFallback)
        .mockResolvedValueOnce(null);

      const result = await service.findOne(1);

      expect(result.prevTranslationId).toBe(101);
      expect(result.nextTranslationId).toBeNull();
    });

    it('should fall back to first translation when no language match for prev', async () => {
      const baseTranslation = {
        id: 1,
        folderPath: '/path/',
        pages: [],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 3,
          title: 'Chapter 3',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      const anyTranslation = {
        id: 102,
        translator: { id: 2 },
        language: 'Vietnamese',
      } as Translation;
      const chAny = {
        id: 4,
        translations: [anyTranslation],
      } as unknown as Chapter;

      mockTranslationRepo.findWithPages.mockResolvedValue(baseTranslation);
      mockChapterRepo.findAdjacent
        .mockResolvedValueOnce(chAny)
        .mockResolvedValueOnce(null);

      const result = await service.findOne(1);

      expect(result.prevTranslationId).toBe(102);
      expect(result.nextTranslationId).toBeNull();
    });

    it('should set prevTranslationId to null when prev chapter has no translations', async () => {
      const baseTranslation = {
        id: 1,
        folderPath: '/path/',
        pages: [],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 3,
          title: 'Chapter 3',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      const chEmpty = { id: 4, translations: [] } as unknown as Chapter;

      mockTranslationRepo.findWithPages.mockResolvedValue(baseTranslation);
      mockChapterRepo.findAdjacent
        .mockResolvedValueOnce(chEmpty)
        .mockResolvedValueOnce(null);

      const result = await service.findOne(1);

      expect(result.prevTranslationId).toBeNull();
      expect(result.nextTranslationId).toBeNull();
    });

    it('should set both prevTranslationId and nextTranslationId when both exist with exact matches', async () => {
      const baseTranslation = {
        id: 1,
        folderPath: '/path/',
        pages: [],
        note: 'v2',
        createdAt: new Date('2026-01-01'),
        language: 'English',
        translator: { id: 1, name: 'Translator A' },
        chapter: {
          id: 5,
          number: 3,
          title: 'Chapter 3',
          manga: { id: 10, title: 'One Piece' },
        },
      } as unknown as Translation;
      const exactTranslation = {
        id: 100,
        translator: { id: 1 },
        language: 'English',
      } as Translation;
      const chExact = {
        id: 4,
        translations: [exactTranslation],
      } as unknown as Chapter;

      mockTranslationRepo.findWithPages.mockResolvedValue(baseTranslation);
      mockChapterRepo.findAdjacent
        .mockResolvedValueOnce(chExact)
        .mockResolvedValueOnce(chExact);

      const result = await service.findOne(1);

      expect(result.prevTranslationId).toBe(100);
      expect(result.nextTranslationId).toBe(100);
    });
  });

  describe('delete', () => {
    it('should throw NotFoundException when translation does not exist', async () => {
      mockTranslationRepo.findById.mockResolvedValue(null);
      await expect(service.delete(10, 5, 999)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when chapterId does not match', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      await expect(service.delete(10, 99, 1)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when mangaId does not match', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      await expect(service.delete(99, 5, 1)).rejects.toThrow(NotFoundException);
    });

    it('should delete when translation exists and ownership matches', async () => {
      mockTranslationRepo.findById.mockResolvedValue(translation);
      mockTranslationRepo.delete.mockResolvedValue(undefined);
      await service.delete(10, 5, 1);
      expect(mockTranslationRepo.delete).toHaveBeenCalledWith(1, '/path/');
      expect(mockFileService.removeFolder).toHaveBeenCalledWith('/path/');
    });
  });
});
