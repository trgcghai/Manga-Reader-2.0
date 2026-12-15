import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetadataSource } from './entities/metadata-source.entity';
import { MetadataController } from './metadata.controller';
import { MetadataService } from './metadata.service';
import { MetadataApprovalService } from './metadata-approval.service';

@Module({
  imports: [TypeOrmModule.forFeature([MetadataSource])],
  controllers: [MetadataController],
  providers: [MetadataService, MetadataApprovalService],
})
export class MetadataModule {}
