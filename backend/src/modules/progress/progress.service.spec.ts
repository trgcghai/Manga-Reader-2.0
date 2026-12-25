import type { FileService } from '../file/file.service';
import { DataSource, In } from 'typeorm';
import { ProgressService } from './progress.service';
import { Chapter } from '../manga/entities/chapter.entity';
import { Translation } from '../manga/entities/translation.entity';
import { ReadingProgress, ChapterReadState } from './reading-progress.entity';

describe('ProgressService writes', () => {
  const manager = {
    findOne: jest.fn(),
    find: jest.fn(),
    upsert: jest.fn(),
    update: jest.fn(),
  };
  const db = {
    transaction: (work: (value: typeof manager) => unknown) => work(manager),
  };
  const service = new ProgressService(
    db as unknown as DataSource,
    {} as FileService,
  );
  beforeEach(() => {
    jest.resetAllMocks();
    manager.findOne.mockImplementation((entity) =>
      entity === Translation
        ? { id: 11, chapter: { id: 1 } }
        : { id: 1, number: 1, manga: { id: 5 } },
    );
  });
  it('rejects invalid page ranges before writing', async () => {
    await expect(
      service.save(11, { page: 5, totalPages: 5, completed: false }),
    ).rejects.toThrow('Page is outside');
    expect(manager.upsert).not.toHaveBeenCalled();
  });
  it('saves completion on the chapter, not the translation', async () => {
    await service.save(11, { page: 4, totalPages: 5, completed: true });
    expect(manager.upsert).toHaveBeenCalledWith(
      ChapterReadState,
      { chapterId: 1, read: true },
      ['chapterId'],
    );
  });
  it('does not reset completed chapters when rereading earlier pages', async () => {
    await service.save(11, { page: 0, totalPages: 5, completed: false });
    expect(manager.upsert).toHaveBeenCalledTimes(1);
    expect(manager.upsert).toHaveBeenCalledWith(
      ReadingProgress,
      expect.objectContaining({ page: 0 }),
      ['translationId'],
    );
  });
  it('clears every translation position when marking a chapter unread', async () => {
    manager.find.mockImplementation((entity) =>
      entity === Chapter ? [{ id: 1 }] : [{ id: 11 }, { id: 12 }],
    );
    await service.mark(1, { read: false });
    expect(manager.upsert).toHaveBeenCalledWith(
      ChapterReadState,
      { chapterId: 1, read: false },
      ['chapterId'],
    );
    expect(manager.update).toHaveBeenCalledWith(
      ReadingProgress,
      { translationId: In([11, 12]) },
      { page: 0 },
    );
  });
  it('marks through chapters in a single transaction', async () => {
    manager.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    await service.mark(2, { read: true, through: true });
    expect(manager.upsert).toHaveBeenCalledWith(
      ChapterReadState,
      { chapterId: 1, read: true },
      ['chapterId'],
    );
    expect(manager.upsert).toHaveBeenCalledWith(
      ChapterReadState,
      { chapterId: 2, read: true },
      ['chapterId'],
    );
  });
});
