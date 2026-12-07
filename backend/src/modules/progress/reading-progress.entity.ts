import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { Translation } from '../manga/entities/translation.entity';
import { Chapter } from '../manga/entities/chapter.entity';

@Entity()
export class ReadingProgress {
  @PrimaryColumn()
  translationId: number;

  @OneToOne(() => Translation, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'translationId' })
  translation: Translation;

  @Column({ default: 0 })
  page: number;

  @Column()
  totalPages: number;

  @Column({ type: 'timestamptz' })
  lastReadAt: Date;
}

@Entity()
export class ChapterReadState {
  @PrimaryColumn()
  chapterId: number;

  @OneToOne(() => Chapter, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'chapterId' })
  chapter: Chapter;

  @Column({ default: false })
  read: boolean;
}
