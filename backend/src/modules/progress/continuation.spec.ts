import { summarizeProgress } from './continuation';

describe('continuation', () => {
  const chapters = [1, 3, 5].map((number) => ({
    id: number,
    number,
    translations: [
      { id: number * 10, language: 'English', translator: { id: 1 } },
    ],
  }));
  const last = {
    translationId: 10,
    page: 4,
    totalPages: 10,
    lastReadAt: new Date(),
    translation: {
      id: 10,
      language: 'English',
      translator: { id: 1 },
      chapter: { id: 1 },
    },
  };
  it('resumes the last unfinished translation', () => {
    expect(summarizeProgress(chapters, [], last)).toMatchObject({
      unreadCount: 3,
      target: { translationId: 10, page: 4 },
    });
  });
  it('moves to next unread chapter across number gaps', () => {
    expect(summarizeProgress(chapters, [1], last)).toMatchObject({
      unreadCount: 2,
      target: { chapterId: 3, translationId: 30, page: 0 },
    });
  });
  it('offers a later unread chapter before earlier skipped chapters', () => {
    const later = {
      ...last,
      translationId: 30,
      translation: { ...last.translation, chapter: { id: 3 } },
    };
    expect(summarizeProgress(chapters, [3], later).target?.chapterId).toBe(5);
  });
  it('requires choice if preferred version is unavailable', () => {
    const different = [
      {
        ...chapters[1],
        translations: [{ id: 31, language: 'French', translator: { id: 2 } }],
      },
    ];
    expect(
      summarizeProgress([chapters[0], ...different], [1], last).target
        ?.translationId,
    ).toBeNull();
  });
  it('is caught up until a new readable chapter appears', () => {
    expect(summarizeProgress(chapters, [1, 3, 5], last).caughtUp).toBe(true);
    expect(
      summarizeProgress(
        [...chapters, { id: 6, number: 6, translations: [] }],
        [1, 3, 5],
        last,
      ).caughtUp,
    ).toBe(true);
    expect(summarizeProgress(chapters, [1, 3], last).caughtUp).toBe(false);
  });
});
