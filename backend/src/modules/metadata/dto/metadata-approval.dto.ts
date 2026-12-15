import { PickType } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';
import { UpdateMangaDto } from '../../manga/dto/manga.dto';

export class ApprovalDto extends PickType(UpdateMangaDto, [
  'title',
  'description',
  'coverPath',
  'status',
  'authors',
  'genres',
  'alternativeTitles',
]) {
  @IsISO8601() expectedUpdatedAt: string;
}
