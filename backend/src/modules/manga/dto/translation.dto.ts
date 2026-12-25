import { Type } from 'class-transformer';
import type { PageInfo } from '../entities/translation-page.entity';
import { IsNumber, IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateTranslationDto {
  @ApiPropertyOptional({ example: 'English' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  language?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  translatorId?: number;
}

export class TranslationDetailResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  folderPath: string;

  @ApiProperty({
    example: [
      {
        order: 1,
        path: '/manga/1/chapter/1/translations/revision/001.jpg',
        url: 'https://storage.example/manga-pages/manga/1/chapter/1/translations/revision/001.jpg',
        width: 1200,
        height: 1800,
      },
    ],
  })
  pages: (PageInfo & { url: string })[];

  @ApiPropertyOptional()
  note?: string;

  @ApiProperty()
  createdAt: string;

  @ApiProperty({ example: 'English' })
  language: string;

  @ApiProperty({
    example: { id: 1, name: 'Scan Group A' },
  })
  translator: { id: number; name: string };

  @ApiProperty({
    example: {
      id: 1,
      number: 1,
      title: 'Chapter 1',
      manga: { id: 1, title: 'One Piece' },
    },
  })
  chapter: {
    id: number;
    number: number;
    title?: string;
    manga: { id: number; title: string };
  };

  @ApiProperty({ example: null, nullable: true })
  prevTranslationId: number | null;

  @ApiProperty({ example: null, nullable: true })
  nextTranslationId: number | null;
}

export class ReaderChapterItem {
  @ApiProperty()
  chapterId: number;

  @ApiProperty()
  number: number;

  @ApiProperty({ nullable: true })
  title: string | null;

  @ApiProperty({ nullable: true })
  translationId: number | null;

  @ApiProperty()
  isFirstChapter: boolean;

  @ApiProperty()
  isLatestChapter: boolean;
}
