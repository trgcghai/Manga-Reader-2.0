import { fireEvent, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useReaderKeyboard } from './useReaderKeyboard'

describe('reading direction', () => {
  it.each(['ltr', 'rtl'] as const)(
    'maps horizontal navigation in %s mode',
    (readingDirection) => {
      const onNext = vi.fn()
      const onPrev = vi.fn()
      renderHook(() =>
        useReaderKeyboard({
          onNext,
          onPrev,
          enabled: true,
          readingMode: 'page',
          readingDirection,
        }),
      )
      fireEvent.keyDown(window, {
        key: readingDirection === 'rtl' ? 'ArrowLeft' : 'ArrowRight',
      })
      expect(onNext).toHaveBeenCalledOnce()
      expect(onPrev).not.toHaveBeenCalled()
      fireEvent.keyDown(window, { key: ' ' })
      expect(onNext).toHaveBeenCalledTimes(2)
    },
  )
})
