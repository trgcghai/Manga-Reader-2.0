import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MetadataSource } from './entities/metadata-source.entity';

@Injectable()
export class MetadataSourceRepository {
  constructor(
    @InjectRepository(MetadataSource)
    private readonly sources: Repository<MetadataSource>,
  ) {}

  findAll() {
    return this.sources.find({ order: { name: 'ASC', id: 'ASC' } });
  }

  findById(id: number) {
    return this.sources.findOneBy({ id });
  }

  create(data: Partial<MetadataSource>) {
    return this.sources.save(this.sources.create(data));
  }

  async update(id: number, data: Partial<MetadataSource>): Promise<boolean> {
    const result = await this.sources.update(id, data);
    return (result.affected ?? 0) > 0;
  }

  async setAllEnabled(enabled: boolean): Promise<void> {
    await this.sources.updateAll({ enabled });
  }

  async delete(id: number): Promise<boolean> {
    const result = await this.sources.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
