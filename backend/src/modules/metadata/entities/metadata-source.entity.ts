import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import type { SourceMapping } from '../dto/metadata-source.dto';

@Entity()
export class MetadataSource {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column() url: string;
  @Column({ type: 'varchar' }) type: 'json' | 'html';
  @Column({ default: true }) enabled: boolean;
  @Column({ default: '' }) coverUrlPrefix: string;
  @Column('jsonb') mapping: SourceMapping;
}
