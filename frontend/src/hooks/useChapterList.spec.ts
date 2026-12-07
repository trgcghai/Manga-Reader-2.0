import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { ChapterDetail } from '#/services/api/mangaApi'
import { useChapterList } from './useChapterList'

describe('chapter list tools', () => {
  it('sorts numerically without mutating input and finds decimal chapters', () => {
    const chapters = [
      { id: 10, number: 10 },
      { id: 2, number: 2 },
      { id: 3, number: 2.5 },
    ] as ChapterDetail[]
    const { result } = renderHook(() => useChapterList(chapters))
    expect(result.current.sortedChapters.map((c) => c.id)).toEqual([2, 3, 10])
    act(() => result.current.setSort('newest'))
    expect(result.current.sortedChapters.map((c) => c.id)).toEqual([10, 3, 2])
    expect(chapters.map((c) => c.id)).toEqual([10, 2, 3])
    act(() => result.current.setNumber('2.5'))
    act(() => expect(result.current.findChapter()).toBe(3))
    act(() => result.current.setNumber('99'))
    act(() => expect(result.current.findChapter()).toBeUndefined())
    expect(result.current.message).toBe('Chapter not found')
  })
})
