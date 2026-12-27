// `npm run test:browser` and `npm run screenshots`: builds the site against a
// local room server, runs the browser test or takes the README's pictures, and
// cleans up. Everything it writes goes in a new temporary folder, so each run
// starts with no rooms and no rate-limit counts, and neither dist/ nor the dev
// server's saved rooms are touched. New pictures leave that folder only once
// everything else has succeeded.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { connect } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { buildMentions, liveRoomsHost } from '../scripts/live-rooms.mjs'
import { ROOMS_PORT, SITE_PORT } from './ports.mjs'

const root = join(import.meta.dirname, '..')
const project = process.argv[2] ?? 'browser-test'
const PICTURES = ['menu', 'hinter', 'guesser'].flatMap((name) => [`${name}-light.png`, `${name}-dark.png`])
let pictures = []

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

const current = join(root, 'screenshots')
const next = `${current}.new`
const previous = `${current}.old`

// A run killed between placePictures' two renames leaves only the old folder.
function restorePictures() {
  if (!existsSync(current) && existsSync(previous)) renameSync(previous, current)
}

// Swaps the whole folder, so screenshots/ only ever holds one run's pictures.
function placePictures() {
  // Any of these would otherwise end the process between the two renames.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => {})
  for (const dir of [next, previous]) rmSync(dir, { recursive: true, force: true })
  try {
    mkdirSync(next)
    for (const { name, data } of pictures) writeFileSync(join(next, name), data)
    const replacing = existsSync(current)
    if (replacing) renameSync(current, previous)
    try {
      renameSync(next, current)
    } catch (error) {
      if (replacing) renameSync(previous, current)
      throw error
    }
  } finally {
    rmSync(next, { recursive: true, force: true })
  }
  try {
    rmSync(previous, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  } catch {
    console.warn('The new pictures are in place, but screenshots.old could not be deleted. Delete it by hand.')
  }
  for (const { name, data } of pictures) console.log(`screenshots/${name}  ${Math.round(data.length / 1024)} KB`)
}

// Wrangler writes its bundles beside its config file, and on Windows it is stopped
// before it can delete them. A copy of the config in the temporary folder puts
// them there too, where the cleanup below gets them.
function copyWorkerConfig(dir) {
  const server = join(root, 'server')
  const config = readFileSync(join(server, 'wrangler.toml'), 'utf8')
  const main = /^main = "(.+)"/m
  if (!main.test(config)) throw new Error('server/wrangler.toml has no main line to point at the worker.')
  const copy = join(dir, 'wrangler.toml')
  writeFileSync(copy, config.replace(main, (_, file) => `main = ${JSON.stringify(join(server, file))}`))
  return copy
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
    const taken = join(temp, 'pictures')
    const code = await runNode(
      ['node_modules/@playwright/test/cli.js', 'test', '--config', 'e2e/playwright.config.mjs', '--project', project],
      {
        HINTBANK_TEST_SITE: site,
        HINTBANK_TEST_WORKER: copyWorkerConfig(temp),
        HINTBANK_TEST_ROOMS: join(temp, 'rooms'),
        HINTBANK_PICTURES: taken,
      },
    )
    if (code === 0 && project === 'screenshots') {
      pictures = PICTURES.map((name) => ({ name, data: readFileSync(join(taken, name)) }))
    }
    return code
  } finally {
    for (let i = 0; i < 20 && (await portsInUse()).length; i++) await sleep(250)
    // Windows can hold the room database open briefly after its server stops.
    rmSync(temp, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 })
  }
}

if (project === 'screenshots') restorePictures()
let code = await run()
if (code === 0) {
  const left = await portsInUse()
  if (left.length) {
    console.error(`The run left something running on port ${left.join(' and ')}.`)
    code = 1
  }
}
if (code === 0 && project === 'screenshots') placePictures()
process.exitCode = code
