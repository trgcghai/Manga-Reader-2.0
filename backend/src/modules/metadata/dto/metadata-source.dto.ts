import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
  ValidateIf,
  Matches,
} from 'class-validator';

export class SourceMapping {
  @IsOptional() @IsString() @MaxLength(250) coverPath?: string;
  @IsOptional() @IsString() @MaxLength(250) items?: string;
  @IsString() @Matches(/\S/) @MaxLength(250) title: string;
  @IsOptional() @IsString() @MaxLength(250) description?: string;
  @IsOptional() @IsString() @MaxLength(250) authors?: string;
  @IsOptional() @IsString() @MaxLength(250) genres?: string;
  @IsOptional() @IsString() @MaxLength(250) alternativeTitles?: string;
  @IsOptional() @IsString() @MaxLength(250) status?: string;
}

export class SourceStatusDto {
  @IsBoolean() enabled: boolean;
}
export class SourceDto {
  @ValidateIf((_dto, value: unknown) => value !== undefined)
  @IsBoolean()
  enabled?: boolean;
  @IsString() @Matches(/\S/) @MaxLength(120) name: string;
  @IsString() @IsNotEmpty() @MaxLength(2048) url: string;
  @IsIn(['json', 'html']) type: 'json' | 'html';
  @ValidateIf((_dto, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(2048)
  coverUrlPrefix?: string;
  @IsObject()
  @ValidateNested()
  @Type(() => SourceMapping)
  mapping: SourceMapping;
}
export class SearchDto {
  @IsString() @Matches(/\S/) @MaxLength(250) query: string;
}
