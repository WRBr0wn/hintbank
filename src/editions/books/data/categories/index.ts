import type { Category, Term } from '../../../terms'
import titles from './titles.json'
import authors from './authors.json'
import characters from './characters.json'
import places from './places.json'

// Tags are shelf names. Every entry has at least one, because an untagged term
// passes every filter.
const terms = (entries: { name: string; tags: string[] }[]): Term[] =>
  entries.map((e) => ({ name: e.name, tags: e.tags }))

export const CATEGORIES: Category[] = [
  { id: 'titles', label: 'Titles', ready: true, terms: terms(titles) },
  { id: 'authors', label: 'Authors', ready: true, terms: terms(authors) },
  { id: 'characters', label: 'Characters', ready: true, terms: terms(characters) },
  { id: 'places', label: 'Places', ready: true, terms: terms(places) },
]
