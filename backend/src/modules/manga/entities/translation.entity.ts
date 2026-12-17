import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
} from 'typeorm';
import { Chapter } from './chapter.entity';
import { Translator } from 'src/modules/translator/entities/translator.entity';

import { TranslationPage } from './translation-page.entity';

@Entity()
@Unique(['chapter', 'language', 'translator'])
export class Translation {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Chapter, (chapter) => chapter.translations, {
    onDelete: 'CASCADE',
  })
  chapter: Chapter;

  @Column()
  language: string;

  @ManyToOne(() => Translator, {
    eager: true,
  })
  translator: Translator;

  @Column()
  folderPath: string;

  @OneToMany(() => TranslationPage, (page) => page.translation, {
    cascade: ['insert'],
  })
  pages: TranslationPage[];

  @Column({ type: 'text', nullable: true })
  note: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
