import { cloudflareTest } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

// Worker integration tests run in a real workerd runtime with the room and
// rate-limiter Durable Objects from wrangler.toml. Kept in its own project so
// the client suite (npx vitest run, scoped to src/) is untouched; run this with
// `npm run test:worker`.
export default defineConfig({
  plugins: [cloudflareTest({ wrangler: { configPath: './server/wrangler.toml' } })],
  test: {
    // Tests in one file share storage. They stay independent because each room
    // gets a random code and each test uses its own client IP for the
    // rate-limit keys.
    include: ['server/**/*.test.ts'],
  },
})
