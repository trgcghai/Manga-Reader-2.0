import { IsISO8601 } from 'class-validator';
import { MangaMetadataDto } from '../../manga/dto/manga.dto';

export class ApprovalDto extends MangaMetadataDto {
  @IsISO8601()
  expectedUpdatedAt: string;
}
