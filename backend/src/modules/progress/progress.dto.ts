import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class SaveProgressDto {
  @IsInt()
  @Min(0)
  @Max(100000)
  page: number;

  @IsInt()
  @Min(1)
  @Max(100000)
  totalPages: number;

  @IsBoolean()
  completed: boolean;
}

export class MarkReadDto {
  @IsBoolean()
  read: boolean;

  @IsOptional()
  @IsBoolean()
  through?: boolean;
}
