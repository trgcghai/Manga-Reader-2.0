import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import type { SourceMapping } from './source.dto';

@Entity()
export class MetadataSource {
  @PrimaryGeneratedColumn() id: number;
  @Column() name: string;
  @Column() url: string;
  @Column({ type: 'varchar' }) type: 'json' | 'html';
  @Column() enabled: boolean;
  @Column('jsonb') mapping: SourceMapping;
}
