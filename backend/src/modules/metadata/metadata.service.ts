import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MetadataSource } from './entities/metadata-source.entity';
import { SourceDto } from './dto/metadata-source.dto';
import { parseCandidates, validateMapping } from './extractors/metadata-parser';
import { fetchSource, sourceUrl } from './utils/source-fetch';

@Injectable()
export class MetadataService {
  constructor(
    @InjectRepository(MetadataSource)
    private readonly sources: Repository<MetadataSource>,
  ) {}
  list() {
    return this.sources.find({ order: { name: 'ASC', id: 'ASC' } });
  }
  async save(dto: SourceDto, id?: number) {
    sourceUrl(dto.url, 'sample');
    validateMapping(dto.type, dto.mapping);
    const data = { ...dto, name: dto.name.trim() };
    if (id === undefined) return this.sources.save(this.sources.create(data));
    const result = await this.sources.update(id, data);
    if (!result.affected)
      throw new NotFoundException('Source no longer exists.');
  }
  async remove(id: number) {
    if (!(await this.sources.delete(id)).affected)
      throw new NotFoundException('Source no longer exists.');
  }
  async setEnabled(enabled: boolean, id?: number) {
    if (id === undefined) await this.sources.updateAll({ enabled });
    else if (!(await this.sources.update(id, { enabled })).affected)
      throw new NotFoundException('Source no longer exists.');
  }
  async search(id: number, query: string) {
    const source = await this.sources.findOneBy({ id });
    if (!source) throw new NotFoundException('Source no longer exists.');
    if (!source.enabled) throw new BadRequestException('Source is disabled.');
    return parseCandidates(
      source,
      await fetchSource(sourceUrl(source.url, query.trim()), source.type),
    );
  }
}
