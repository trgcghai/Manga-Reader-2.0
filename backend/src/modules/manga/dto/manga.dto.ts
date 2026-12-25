import {
  IsString,
  IsEnum,
  IsOptional,
  MinLength,
  IsArray,
  ArrayMinSize,
} from 'class-validator';
import { MangaStatus, ReadingFlag } from 'src/common/constants/manga.constant';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AuthorRef {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

export class GenreRef {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

export class MangaResponse {
  @ApiPropertyOptional({ type: String, nullable: true, example: 'Joke' })
  chapterKey?: string | null;
  @ApiProperty()
  id: number;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  alternativeTitles?: string[];

  @ApiPropertyOptional()
  description?: string;

  @ApiPropertyOptional({
    example: 'https://storage.example/manga-pages/manga/cover/uuid.jpg',
  })
  coverPath?: string;

  @ApiPropertyOptional()
  coverSourceUrl?: string;

  @ApiProperty()
  status: string;

  @ApiProperty({ enum: ReadingFlag, nullable: true })
  readingFlag?: ReadingFlag | null;

  @ApiProperty({ type: AuthorRef, isArray: true })
  authors: AuthorRef[];

  @ApiProperty({ type: GenreRef, isArray: true })
  genres: GenreRef[];

  @ApiProperty()
  createdAt: string;

  @ApiProperty()
  updatedAt: string;
}

export class ChapterTranslationResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  folderPath: string;

  @ApiPropertyOptional()
  note?: string;

  @ApiProperty()
  createdAt: string;

  @ApiProperty({ example: 'English' })
  language: string;

  @ApiProperty({ example: { id: 1, name: 'Scan Group A' } })
  translator: { id: number; name: string };
}

export class ChapterDetailResponse {
  @ApiProperty()
  id: number;

  @ApiProperty()
  number: number;

  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional()
  releaseDate?: string;

  @ApiPropertyOptional()
  note?: string;

  @ApiProperty({ type: ChapterTranslationResponse, isArray: true })
  translations: ChapterTranslationResponse[];
}

export class MangaDetailResponse extends MangaResponse {
  @ApiProperty({ type: ChapterDetailResponse, isArray: true })
  chapters: ChapterDetailResponse[];
}

export class CreateMangaDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: 'Joke' })
  @IsOptional()
  @IsString()
  chapterKey?: string | null;
  @ApiProperty({ example: 'One Piece' })
  @IsString()
  @MinLength(1)
  title: string;

  @ApiProperty({ enum: MangaStatus, example: 'ongoing' })
  @IsEnum(MangaStatus)
  status: MangaStatus;

  @ApiPropertyOptional({ example: 'A pirate adventure story' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: ['One Piece', 'ワンピース'] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  alternativeTitles?: string[];

  @ApiPropertyOptional({ example: 'manga/cover/uuid.jpg' })
  @IsOptional()
  @IsString()
  coverPath?: string;

  @ApiPropertyOptional({ example: ['Eiichiro Oda'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  authors?: string[];

  @ApiPropertyOptional({ example: ['Action', 'Adventure'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genres?: string[];
}

export class MangaMetadataDto {
  @ApiPropertyOptional({ example: 'One Piece' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  title?: string;

  @ApiPropertyOptional({ enum: MangaStatus, example: 'ongoing' })
  @IsOptional()
  @IsEnum(MangaStatus)
  status?: MangaStatus;

  @ApiPropertyOptional({ example: 'A pirate adventure story' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: ['One Piece', 'ワンピース'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  alternativeTitles?: string[];

  @ApiPropertyOptional({ example: 'manga/cover/uuid.jpg' })
  @IsOptional()
  @IsString()
  coverPath?: string;

  @ApiPropertyOptional({ example: ['Eiichiro Oda'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  authors?: string[];

  @ApiPropertyOptional({ example: ['Action', 'Adventure'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  genres?: string[];
}

export class UpdateMangaDto extends MangaMetadataDto {
  @ApiPropertyOptional({ type: String, nullable: true, example: 'Joke' })
  @IsOptional()
  @IsString()
  chapterKey?: string | null;
}

export class UpdateMangaFlagDto {
  @ApiProperty({ enum: ReadingFlag, nullable: true })
  @IsOptional()
  @IsEnum(ReadingFlag)
  flag?: ReadingFlag;
}
