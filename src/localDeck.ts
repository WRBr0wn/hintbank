import type { Category, TagValue } from './editions'
import { filterPool } from './protocol'

// The deck for a turn on one device. Categories come from the active edition, so
// the platform holds no global list. The deck is names only; the board renders
// them verbatim.
export function buildDeck(categories: Category[], categoryIds: string[], tagValues: TagValue[], deckSize: number): string[] {
  const pool = filterPool(categories, categoryIds, tagValues)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, deckSize)
}
