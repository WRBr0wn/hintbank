import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import type { ServerMessage } from '../src/protocol'

const ANSWERS = 5

// Set directly rather than with the toggle, whose click would close an open list
// and leave the mouse over the page. Some text colors ease between themes, and a
// scan partway through would read a color that is in neither.
async function showTheme(page: Page, theme: 'light' | 'dark') {
  await page.evaluate(async (next) => {
    document.documentElement.dataset.theme = next
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
  }, theme)
}

async function checkAxe(page: Page, screen: string) {
  for (const theme of ['light', 'dark'] as const) {
    await showTheme(page, theme)
    const { violations, passes } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    const found = violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} (${n.any[0]?.message})`).join(', ')}`)
    expect(found, `axe on ${screen}, ${theme}`).toEqual([])
    expect(passes.map((p) => p.id), `axe judged contrast on ${screen}, ${theme}`).toContain('color-contrast')
  }
  await showTheme(page, 'light')
}

// Every address outside the test site that any page tried to reach.
let outsideCalls: string[] = []
test.beforeEach(() => {
  outsideCalls = []
})
test.afterEach(() => {
  expect(outsideCalls, 'pages must not contact outside hosts').toEqual([])
})

function watchNetwork(context: BrowserContext, baseURL: string) {
  const siteHost = new URL(baseURL).host
  const note = (address: string) => {
    const url = new URL(address)
    if (/^(https?|wss?):$/.test(url.protocol) && url.host !== siteHost) outsideCalls.push(address)
  }
  context.on('request', (request) => note(request.url()))
  const watchSockets = (page: Page) => page.on('websocket', (socket) => note(socket.url()))
  context.pages().forEach(watchSockets)
  context.on('page', watchSockets)
}

interface Frame {
  to: string
  turn: number
  // Answers the test had guessed in this turn when the message arrived.
  landed: number
  message: ServerMessage
}

interface Turn {
  hinter: string
  answers: string[]
}

function stringsIn(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (typeof value !== 'object' || value === null) return []
  return Object.entries(value).flatMap(([key, inner]) => [key, ...stringsIn(inner)])
}

// The answers a message gives away before they landed. An answer that has landed
// is public, and may contain another one's name (Niger, Nigeria).
function leakedAnswers(frame: Frame, turn: Turn): string[] {
  const landed = turn.answers.slice(0, frame.landed)
  const secret = turn.answers.slice(frame.landed)
  const strings = stringsIn(frame.message).filter((s) => !landed.includes(s))
  return secret.filter((answer) => strings.some((s) => s.includes(answer)))
}

test('the menu, setup, and randomizer pages pass axe', async ({ context, page, baseURL }) => {
  watchNetwork(context, baseURL!)

  await page.goto('/hintbank/')
  await expect(page.getByRole('heading', { name: 'Hint Bank' })).toBeVisible()
  await checkAxe(page, 'the main menu')

  for (const edition of ['geography', 'pokemon']) {
    await page.goto(`/hintbank/${edition}-edition/`)
    await expect(page.getByRole('heading', { name: 'Mode' })).toBeVisible()
    await checkAxe(page, `${edition} setup`)

    await page.goto(`/hintbank/${edition}-edition/randomizer/`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await checkAxe(page, `the ${edition} randomizer`)
  }
})

test('the theme toggle recolors the edition name without a reload', async ({ context, page, baseURL }) => {
  watchNetwork(context, baseURL!)

  for (const path of ['geography-edition/', 'geography-edition/randomizer/']) {
    await page.goto(`/hintbank/${path}`)
    const name = page.getByRole('banner').getByText('Geography', { exact: true })
    await expect(name).toHaveCSS('color', 'rgb(9, 103, 179)')

    let reloaded = false
    page.once('load', () => (reloaded = true))
    await page.getByRole('button', { name: 'Switch to dark mode' }).click()
    await expect(name).toHaveCSS('color', 'rgb(66, 165, 245)')
    await page.getByRole('button', { name: 'Switch to light mode' }).click()
    await expect(name).toHaveCSS('color', 'rgb(9, 103, 179)')
    expect(reloaded).toBe(false)
  }
})

test('two players finish a typed game and no answer reaches the guesser early', async ({ browser, baseURL }) => {
  test.setTimeout(90_000)
  const frames: Frame[] = []
  const turns: Turn[] = []
  let landed = 0

  async function openEntry(name: string): Promise<Page> {
    const context = await browser.newContext()
    watchNetwork(context, baseURL!)
    const page = await context.newPage()
    page.on('websocket', (socket) => {
      socket.on('framereceived', ({ payload }) => {
        frames.push({ to: name, turn: turns.length - 1, landed, message: JSON.parse(String(payload)) })
      })
    })
    await page.goto('/hintbank/geography-edition/')
    await page.getByRole('button', { name: 'Online: Multiplayer' }).click()
    await page.getByLabel('Your name').fill(name)
    return page
  }

  const host = await openEntry('Ann')
  await checkAxe(host, 'the entry form')
  await host.getByRole('button', { name: 'Create room' }).click()
  await host.getByRole('button', { name: 'Reveal room code' }).click()
  const code = await host.getByRole('button', { name: 'Hide room code' }).innerText()

  const guest = await openEntry('Bob')
  await guest.getByLabel('Room code', { exact: true }).fill(code)
  await expect(guest.getByText('Room found')).toBeVisible()
  await checkAxe(guest, 'the entry form with a code')
  await guest.getByRole('button', { name: 'Join', exact: true }).click()

  await expect(host.getByText('Bob')).toBeVisible()
  await host.getByRole('button', { name: 'Typed' }).click()
  await expect(guest.getByRole('button', { name: 'Typed' })).toHaveAttribute('aria-pressed', 'true')
  const fewer = host.getByRole('button', { name: 'Fewer answers' })
  for (let n = 9; n >= ANSWERS; n--) {
    await fewer.click()
    await expect(host.getByText(String(n), { exact: true })).toBeVisible()
  }
  await checkAxe(host, "the host's lobby")
  await checkAxe(guest, "the guest's lobby")
  await host.getByRole('button', { name: 'Start', exact: true }).click()

  async function playTurn(hinter: Page, hinterName: string, guesser: Page) {
    const ready = hinter.getByRole('button', { name: "I'm ready" })
    await expect(ready).toBeVisible()
    await expect(guesser.getByRole('heading', { name: `${hinterName} is hinting next` })).toBeVisible()
    await checkAxe(hinter, "the hinter's ready screen")
    await checkAxe(guesser, "the guesser's waiting screen")

    const turn: Turn = { hinter: hinterName, answers: [] }
    turns.push(turn)
    landed = 0
    await ready.click()
    await hinter.getByLabel('Add a word to the bank').fill('clue')
    await hinter.getByRole('button', { name: 'Add', exact: true }).click()

    for (let i = 0; i < ANSWERS; i++) {
      const progress = `Answer ${i + 1} of ${ANSWERS}`
      await expect(hinter.getByText(progress)).toBeVisible()
      await expect(guesser.getByText(progress)).toBeVisible()
      const answer = await hinter.getByText('Secret answer').locator('xpath=following-sibling::*[1]').innerText()
      expect(answer).not.toBe('')
      turn.answers.push(answer)

      await hinter.getByRole('button', { name: 'clue', exact: true }).click()
      await hinter.getByRole('button', { name: 'Give hint' }).click()
      await guesser.getByLabel('Your guess').fill(answer)
      const pick = guesser.getByRole('button', { name: answer, exact: true })
      await expect(pick).toBeVisible()
      if (i === 0) {
        await checkAxe(hinter, "the hinter's board")
        await checkAxe(guesser, "the guesser's board")
      }
      landed = i + 1
      await pick.click()
    }

    await expect(hinter.getByText('Turn complete')).toBeVisible()
    await expect(guesser.getByText('Turn complete')).toBeVisible()
    await checkAxe(hinter, "the hinter's finished turn")
    await checkAxe(guesser, "the guesser's finished turn")
    await hinter.getByRole('button', { name: 'Continue' }).click()
  }

  await playTurn(host, 'Ann', guest)
  await playTurn(guest, 'Bob', host)

  for (const page of [host, guest]) {
    await expect(page.getByRole('heading', { name: 'Leaderboard' })).toBeVisible()
    await checkAxe(page, 'the leaderboard')
  }

  turns.forEach((turn, i) => {
    const during = frames.filter((frame) => frame.turn === i)
    const toHinter = during.filter((frame) => frame.to === turn.hinter)
    const toGuesser = during.filter((frame) => frame.to !== turn.hinter)

    // The hinter is sent each answer early by design, so finding all of them
    // there shows the search below can find one.
    const seenByHinter = new Set(toHinter.flatMap((frame) => leakedAnswers(frame, turn)))
    expect([...seenByHinter].sort()).toEqual([...turn.answers].sort())

    // At least the deal, and a hint and a landing for each answer.
    expect(toGuesser.length).toBeGreaterThan(ANSWERS * 2)
    for (const frame of toGuesser) {
      expect(leakedAnswers(frame, turn), 'answers sent to the guesser early').toEqual([])
      if ('view' in frame.message) expect(frame.message.view.hinter, "the hinter's private data").toBeNull()
    }
  })
})
