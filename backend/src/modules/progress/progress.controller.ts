import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Put,
} from '@nestjs/common';
import { ProgressService } from './progress.service';
import { MarkReadDto, SaveProgressDto } from './progress.dto';

@Controller('progress')
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get('continue')
  shelf() {
    return this.progress.shelf();
  }

  @Get('manga/:id')
  summary(@Param('id', ParseIntPipe) id: number) {
    return this.progress.summary(id);
  }

  @Get('translations/:id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.progress.get(id);
  }

  @Put('translations/:id')
  save(@Param('id', ParseIntPipe) id: number, @Body() dto: SaveProgressDto) {
    return this.progress.save(id, dto);
  }

  @Patch('chapters/:id')
  mark(@Param('id', ParseIntPipe) id: number, @Body() dto: MarkReadDto) {
    return this.progress.mark(id, dto);
  }
}
