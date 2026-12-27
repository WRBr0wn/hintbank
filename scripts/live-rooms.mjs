import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')

// The live room server's host, from the setting the production build uses.
export function liveRoomsHost() {
  const match = readFileSync(join(root, '.env.production'), 'utf8').match(/^VITE_ROOMS_URL=(\S+)/m)
  if (!match) throw new Error('.env.production has no VITE_ROOMS_URL')
  return new URL(match[1]).host
}

export function buildMentions(dir, text) {
  return readdirSync(dir, { recursive: true, withFileTypes: true }).some(
    (entry) =>
      entry.isFile() && /\.(js|html)$/.test(entry.name) && readFileSync(join(entry.parentPath, entry.name), 'utf8').includes(text),
  )
}
