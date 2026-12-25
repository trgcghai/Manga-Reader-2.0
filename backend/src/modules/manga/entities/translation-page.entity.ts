import {
  Check,
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Translation } from './translation.entity';

@Entity()
@Unique(['translation', 'order'])
@Check('"order" > 0 AND "height" > 0 AND "width" > 0')
export class TranslationPage {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Translation, (translation) => translation.pages, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  translation: Translation;

  @Column()
  order: number;

  @Column()
  path: string;

  @Column()
  width: number;

  @Column()
  height: number;
}

export type PageInfo = Pick<
  TranslationPage,
  'order' | 'path' | 'width' | 'height'
>;
