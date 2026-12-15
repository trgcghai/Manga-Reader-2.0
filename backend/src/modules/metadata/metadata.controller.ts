import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { MetadataService } from './metadata.service';
import {
  SearchDto,
  SourceDto,
  SourceStatusDto,
} from './dto/metadata-source.dto';

import { MetadataApprovalService } from './metadata-approval.service';
import { ApprovalDto } from './dto/metadata-approval.dto';

@Controller('metadata-sources')
export class MetadataController {
  constructor(
    private readonly metadata: MetadataService,
    private readonly approvals: MetadataApprovalService,
  ) {}
  @Patch('mangas/:id/metadata') apply(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApprovalDto,
  ) {
    return this.approvals.apply(id, dto);
  }
  @Get() list() {
    return this.metadata.list();
  }
  @Post() create(@Body() dto: SourceDto) {
    return this.metadata.save(dto);
  }
  @Put(':id') edit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SourceDto,
  ) {
    return this.metadata.save(dto, id);
  }
  @Patch('status') bulk(@Body() dto: SourceStatusDto) {
    return this.metadata.setEnabled(dto.enabled);
  }
  @Patch(':id/status') status(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SourceStatusDto,
  ) {
    return this.metadata.setEnabled(dto.enabled, id);
  }
  @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) {
    return this.metadata.remove(id);
  }
  @Post(':id/search') search(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SearchDto,
  ) {
    return this.metadata.search(id, dto.query);
  }
}
