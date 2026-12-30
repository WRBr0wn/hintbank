import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '.'

const SHELVES = [
  'Classics',
  'Fantasy',
  'Kids',
  'Modern Fiction',
  'Mystery & Horror',
  'Sci-Fi & Dystopian',
  'Young Adult',
]
const SHELF_MINIMUM = 10

it('has the four categories', () => {
  expect(CATEGORIES.map((c) => c.id)).toEqual(['titles', 'authors', 'characters', 'places'])
})

describe.each(CATEGORIES)('$label', ({ id, terms }) => {
  // An entry with no shelf would show up under every filter.
  it('puts every entry on at least one known shelf', () => {
    const bad = terms.filter((t) => !t.tags?.length || t.tags.some((tag) => !SHELVES.includes(String(tag))))
    expect(bad).toEqual([])
  })

  it('names each entry once', () => {
    const names = terms.map((t) => t.name)
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
  })

  it('uses straight apostrophes', () => {
    expect(terms.filter((t) => /[\u2018\u2019]/.test(t.name))).toEqual([])
  })

  // Few modern novels have a place that is known by name.
  const filled = SHELVES.filter((shelf) => !(id === 'places' && shelf === 'Modern Fiction'))
  it.each(filled)(`has at least ${SHELF_MINIMUM} entries on %s`, (shelf) => {
    expect(terms.filter((t) => t.tags?.includes(shelf)).length).toBeGreaterThanOrEqual(SHELF_MINIMUM)
  })
})

// The pool keeps the first copy of a shared name, so different shelves would make
// the result depend on category order.
it('gives a name in two categories the same shelves in both', () => {
  const shelvesByName = new Map<string, string>()
  const mismatched: string[] = []
  for (const term of CATEGORIES.flatMap((c) => c.terms)) {
    const shelves = [...(term.tags ?? [])].sort().join(', ')
    if ((shelvesByName.get(term.name) ?? shelves) !== shelves) mismatched.push(term.name)
    shelvesByName.set(term.name, shelves)
  }
  expect(mismatched).toEqual([])
})
