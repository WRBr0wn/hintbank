// `npm run check`: everything that has to pass before Hint Bank ships. Every
// check runs even after one fails, so one run names every problem.
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { buildMentions, liveRoomsHost } from './live-rooms.mjs'

const root = join(import.meta.dirname, '..')
const results = []

function check(name, command, verify) {
  const started = Date.now()
  return new Promise((resolve) => {
    // The commands are fixed strings; the shell finds them in node_modules/.bin,
    // which npm puts on the PATH.
    const child = spawn(command, { cwd: root, shell: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('error', (error) => (output += `${error.message}\n`))
    child.on('close', (code) => {
      let passed = code === 0
      if (passed && verify) {
        try {
          verify()
        } catch (error) {
          passed = false
          output += `${error.message}\n`
        }
      }
      const seconds = Math.round((Date.now() - started) / 1000)
      results.push({ name, passed, seconds })
      console.log(`\n=== ${name}: ${passed ? 'passed' : 'FAILED'} (${seconds}s)\n${output.trim()}`)
      resolve()
    })
  })
}

function verifyLiveBuild() {
  const host = liveRoomsHost()
  if (!buildMentions(join(root, 'dist'), host)) {
    throw new Error(`dist/ does not point at the live room server (${host}).`)
  }
}

const started = Date.now()
await Promise.all([
  check('lint', 'npm run lint'),
  // `npm run build` type-checks too, so these two take turns with the same cache.
  check('client types', 'tsc -b').then(() => check('production build', 'npm run build', verifyLiveBuild)),
  check('server types', 'tsc -p server/tsconfig.json'),
  check('browser test types', 'tsc -p e2e/tsconfig.json'),
  check('client tests', 'vitest run'),
  check('worker tests', 'npm run test:worker'),
])
// Alone, so the load from the others cannot slow a page into a timeout.
await check('browser test', 'npm run test:browser')

console.log('\n=== Summary')
for (const { name, passed, seconds } of results) {
  console.log(`${passed ? 'passed' : 'FAILED'}  ${name} (${seconds}s)`)
}
const failed = results.filter((result) => !result.passed).map((result) => result.name)
console.log(`\n${failed.length ? `Not safe to ship. Failed: ${failed.join(', ')}.` : 'Safe to ship.'} Took ${Math.round((Date.now() - started) / 1000)}s.`)
process.exitCode = failed.length ? 1 : 0
