import { describe, expect, it } from 'vitest'
import type { Category } from './editions'
import { buildDeck } from './localDeck'

const cat = (id: string, names: string[]): Category => ({
  id,
  label: id,
  ready: true,
  terms: names.map((name) => ({ name })),
})

describe('buildDeck', () => {
  const categories = [cat('titles', ['Dracula', 'Matilda']), cat('characters', ['Matilda', 'Gandalf'])]

  it('deals a name in two selected categories once', () => {
    const deck = buildDeck(categories, ['titles', 'characters'], [], 50)
    expect(deck.sort()).toEqual(['Dracula', 'Gandalf', 'Matilda'])
  })

  it('stops at the deck size', () => {
    expect(buildDeck(categories, ['titles', 'characters'], [], 2)).toHaveLength(2)
  })
})
