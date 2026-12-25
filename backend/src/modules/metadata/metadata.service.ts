import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SourceDto } from './dto/metadata-source.dto';
import { parseCandidates, validateMapping } from './extractors/metadata-parser';
import { MetadataSourceRepository } from './metadata-source.repository';
import { fetchSource, sourceUrl } from './utils/source-fetch';

@Injectable()
export class MetadataService {
  constructor(private readonly sources: MetadataSourceRepository) {}

  list() {
    return this.sources.findAll();
  }

  async create(dto: SourceDto) {
    return this.sources.create(this.prepareSource(dto));
  }

  async update(id: number, dto: SourceDto) {
    const updated = await this.sources.update(id, this.prepareSource(dto));
    if (!updated) throw new NotFoundException('Source no longer exists.');
  }

  async remove(id: number) {
    if (!(await this.sources.delete(id)))
      throw new NotFoundException('Source no longer exists.');
  }

  setAllEnabled(enabled: boolean) {
    return this.sources.setAllEnabled(enabled);
  }

  async setEnabled(id: number, enabled: boolean) {
    if (!(await this.sources.update(id, { enabled })))
      throw new NotFoundException('Source no longer exists.');
  }

  async search(id: number, query: string) {
    const source = await this.sources.findById(id);
    if (!source) throw new NotFoundException('Source no longer exists.');
    if (!source.enabled) throw new BadRequestException('Source is disabled.');

    const url = sourceUrl(source.url, query.trim());
    const response = await fetchSource(url, source.type);
    return parseCandidates(source, response);
  }

  private prepareSource(dto: SourceDto) {
    sourceUrl(dto.url, 'sample');
    validateMapping(dto.type, dto.mapping);
    return { ...dto, name: dto.name.trim() };
  }
}
