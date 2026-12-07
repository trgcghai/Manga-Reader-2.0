import { useMemo, useState } from 'react'
import type { ChapterDetail } from '#/services/api/mangaApi'

export function useChapterList(chapters: ChapterDetail[]) {
  const [sort, setSort] = useState<'oldest' | 'newest'>('oldest')
  const [number, setNumber] = useState('')
  const [message, setMessage] = useState('')
  const sortedChapters = useMemo(
    () =>
      [...chapters].sort(
        (a, b) =>
          (Number(a.number) - Number(b.number) || a.id - b.id) *
          (sort === 'oldest' ? 1 : -1),
      ),
    [chapters, sort],
  )
  function findChapter() {
    const chapter = number.trim()
      ? chapters.find((item) => Number(item.number) === Number(number))
      : undefined
    setMessage(
      chapter
        ? `Jumped to chapter ${Number(chapter.number)}`
        : 'Chapter not found',
    )
    return chapter?.id
  }
  return {
    sort,
    setSort,
    number,
    setNumber,
    message,
    sortedChapters,
    findChapter,
  }
}
