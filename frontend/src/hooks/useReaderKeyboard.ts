import { useEffect } from 'react'

interface UseReaderKeyboardOptions {
  onNext: () => void
  onPrev: () => void
  enabled: boolean
  readingDirection?: 'ltr' | 'rtl'
  readingMode: 'page' | 'scroll'
}

export function useReaderKeyboard({
  onNext,
  onPrev,
  enabled,
  readingMode,
  readingDirection = 'ltr',
}: UseReaderKeyboardOptions): void {
  useEffect(() => {
    if (!enabled) return

    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement
      const tag = target.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'BUTTON' ||
        tag === 'SELECT' ||
        target.contentEditable === 'true'
      ) {
        return
      }

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault()
          ;(readingDirection === 'rtl' ? onNext : onPrev)()
          break
        case 'ArrowRight':
          e.preventDefault()
          ;(readingDirection === 'rtl' ? onPrev : onNext)()
          break
        case ' ':
          if (readingMode === 'scroll') break
          e.preventDefault()
          onNext()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onNext, onPrev, enabled, readingMode, readingDirection])
}
