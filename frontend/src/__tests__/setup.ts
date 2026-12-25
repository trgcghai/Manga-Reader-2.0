import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Radix Select checks pointer capture and scrolls the active option into view.
if (typeof Element !== 'undefined') {
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.scrollIntoView = vi.fn()
}
