interface ChapterItem {
  id: number;
  number: number;
  translations: { id: number; language: string; translator: { id: number } }[];
}
interface LastProgress {
  translationId: number;
  page: number;
  totalPages: number;
  lastReadAt: Date;
  translation: {
    chapter: { id: number };
    language: string;
    translator: { id: number };
  };
}

export function summarizeProgress(
  chapters: ChapterItem[],
  readChapterIds: number[],
  last?: LastProgress,
) {
  const readable = chapters
    .filter((chapter) => chapter.translations.length > 0)
    .sort((a, b) => Number(a.number) - Number(b.number));
  const unread = readable.filter(
    (chapter) => !readChapterIds.includes(chapter.id),
  );
  const current =
    last &&
    unread.find((chapter) => chapter.id === last.translation.chapter.id);
  const lastChapter =
    last && readable.find((item) => item.id === last.translation.chapter.id);
  const next =
    lastChapter &&
    unread.find((item) => Number(item.number) > Number(lastChapter.number));
  const chapter = current || next || unread[0];
  const translation =
    chapter &&
    (current
      ? chapter.translations.find((item) => item.id === last.translationId)
      : last &&
        chapter.translations.find(
          (item) =>
            item.language === last.translation.language &&
            item.translator.id === last.translation.translator.id,
        ));
  return {
    readChapterIds,
    unreadCount: unread.length,
    caughtUp: readable.length > 0 && unread.length === 0,
    started: !!last,
    lastReadAt: last?.lastReadAt ?? null,
    target: chapter
      ? {
          chapterId: chapter.id,
          number: Number(chapter.number),
          translationId:
            translation?.id ??
            (chapter.translations.length === 1 && !last
              ? chapter.translations[0].id
              : null),
          page: current ? last.page : 0,
          totalPages: current ? last.totalPages : null,
        }
      : null,
  };
}
