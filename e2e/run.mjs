// `npm run test:browser`: builds the site against a local room server, runs the
// browser test, and cleans up. Everything it writes goes in a new temporary
// folder, so each run starts with no rooms and no rate-limit counts, and neither
// dist/ nor the dev server's saved rooms are touched.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { buildMentions, liveRoomsHost } from '../scripts/live-rooms.mjs'
import { ROOMS_PORT, SITE_PORT } from './ports.mjs'

const root = join(import.meta.dirname, '..')

function answers(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host })
    const done = (open) => {
      socket.destroy()
      resolve(open)
    }
    socket.setTimeout(1000, () => done(false))
    socket.on('connect', () => done(true))
    socket.on('error', () => done(false))
  })
}

async function portsInUse() {
  const inUse = []
  for (const port of [ROOMS_PORT, SITE_PORT]) {
    if ((await answers(port, '127.0.0.1')) || (await answers(port, '::1'))) inUse.push(port)
  }
  return inUse
}

function runNode(args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } })
    // Ctrl+C reaches Playwright too, which stops its servers. Staying alive until
    // it is done leaves the cleanup below to run.
    // Playwright cleans up after Ctrl+C but not after a kill, so a kill is passed on
    // as Ctrl+C.
    const forward = () => child.kill('SIGINT')
    const wait = () => {}
    process.on('SIGINT', wait)
    process.on('SIGTERM', forward)
    child.on('error', reject)
    child.on('close', (code) => {
      process.off('SIGINT', wait)
      process.off('SIGTERM', forward)
      resolve(code ?? 1)
    })
  })
}

async function run() {
  const busy = await portsInUse()
  if (busy.length) {
    console.error(`Port ${busy.join(' and ')} is already in use. Stop what is running there (a dev room server uses ${ROOMS_PORT}), then try again.`)
    return 1
  }

  const temp = mkdtempSync(join(tmpdir(), 'hintbank-browser-test-'))
  const site = join(temp, 'site')
  try {
    // Set but empty wins over .env.production, so the site calls its own origin
    // and the preview server passes those calls to the local room server.
    const built = await runNode(
      ['node_modules/vite/bin/vite.js', 'build', '--outDir', site, '--emptyOutDir', '--logLevel', 'warn'],
      { VITE_ROOMS_URL: '' },
    )
    if (built !== 0) return built
    if (buildMentions(site, liveRoomsHost())) {
      console.error('The test build points at the live room server. Not running it.')
      return 1
    }
    return await runNode(
      ['node_modules/@playwright/test/cli.js', 'test', '--config', 'e2e/playwright.config.mjs'],
      { HINTBANK_TEST_SITE: site, HINTBANK_TEST_ROOMS: join(temp, 'rooms') },
    )
  } finally {
    for (let i = 0; i < 20 && (await portsInUse()).length; i++) await sleep(250)
    // Windows can hold the room database open briefly after its server stops.
    rmSync(temp, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  }
}

let code = await run()
if (code === 0) {
  const left = await portsInUse()
  if (left.length) {
    console.error(`The test left something running on port ${left.join(' and ')}.`)
    code = 1
  }
}
process.exitCode = code
