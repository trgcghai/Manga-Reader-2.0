import { describe, expect, it } from 'vitest'
import { addTag } from './mangaUtils'

describe('addTag', () => {
  it.each([
    [' Alice, Bob, , Alice, Carol, ', ['Alice', 'Bob', 'Carol']],
    [' Bob ', ['Alice', 'Bob']],
    [' , , ', ['Alice']],
    ['Alice, Alice', ['Alice']],
  ])('adds distinct nonempty items from %s', (input, expected) => {
    let value = ['Alice']
    let draft = input
    addTag(
      {
        state: { value },
        handleChange: (next) => {
          value = next
        },
      },
      input,
      (next) => {
        draft = next
      },
    )
    expect(value).toEqual(expected)
    expect(draft).toBe('')
  })
})
