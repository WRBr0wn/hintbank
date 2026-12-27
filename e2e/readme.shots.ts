import { expect, type Page } from '@playwright/test'
import { HINT_WORDS } from './hintWords'
import { animationsDone, test } from './shared'

const ANSWERS = 6
const WIDTH = 1000

// The server allows a burst of 10 messages, then 10 a second, and drops the rest.
const PACE_MS = 110

// How far the page's content runs past what is on screen, in the page itself and
// in the boards' own scrolling area.
function hiddenHeight(page: Page) {
  return page.evaluate(() => {
    const scrollers = Array.from(document.querySelectorAll('*')).filter((el) => getComputedStyle(el).overflowY === 'auto')
    return [document.documentElement, ...scrollers].reduce((sum, el) => sum + el.scrollHeight - el.clientHeight, 0)
  })
}

// Text wider than the button that holds it, or past the edge of a clipped box.
function cutOffText(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('main *'))
      .filter((el) => {
        const { overflowX, overflowY } = getComputedStyle(el)
        const tooWide = el.scrollWidth > el.clientWidth + 1
        const tooTall = el.scrollHeight > el.clientHeight + 1
        return (tooWide && (el.tagName === 'BUTTON' || overflowX !== 'visible')) || (tooTall && overflowY === 'hidden')
      })
      .map((el) => el.textContent),
  )
}

async function takePictures(page: Page, name: string) {
  await page.setViewportSize({ width: WIDTH, height: 600 })
  await page.setViewportSize({ width: WIDTH, height: 600 + (await hiddenHeight(page)) })
  expect(await hiddenHeight(page), `${name}: content below the edge of the picture`).toBe(0)
  expect(await cutOffText(page), `${name}: text cut off`).toEqual([])

  // Leaves out the theme toggle, whose icon is meant to change.
  const content = page.getByRole('main')
  const before = await content.innerText()
  for (const theme of ['light', 'dark'] as const) {
    // The real toggle, so its icon matches the theme.
    if (theme === 'dark') await page.getByRole('button', { name: 'Switch to dark mode' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    await page.mouse.move(0, 0)
    await page.evaluate(async () => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      await document.fonts.ready
    })
    await animationsDone(page)
    await page.screenshot({ path: `${test.info().project.metadata.pictures}/${name}-${theme}.png` })
  }
  expect(await content.innerText(), `${name}: the page changed between its two pictures`).toBe(before)
}

test('the main menu', async ({ context, page, watchNetwork }) => {
  watchNetwork(context)
  await page.goto('/hintbank/')
  await expect(page.getByRole('heading', { name: 'Hint Bank' })).toBeVisible()
  await takePictures(page, 'menu')
})

test("the hinter's and the guesser's boards", async ({ browser, watchNetwork }) => {
  test.setTimeout(120_000)

  async function openEntry(name: string, avatar: string): Promise<Page> {
    const context = await browser.newContext()
    watchNetwork(context)
    const page = await context.newPage()
    await page.goto('/hintbank/geography-edition/')
    await page.getByRole('button', { name: 'Online: Multiplayer' }).click()
    await page.getByLabel('Your name').fill(name)
    await page.getByRole('button', { name: avatar }).click()
    return page
  }

  async function join(page: Page, code: string) {
    await page.getByLabel('Room code', { exact: true }).fill(code)
    await expect(page.getByText('Room found')).toBeVisible()
    await page.getByRole('button', { name: 'Join', exact: true }).click()
    await expect(page.getByText('Waiting for the host to start')).toBeVisible()
  }

  const wren = await openEntry('Wren', '🇯🇵')
  await wren.getByRole('button', { name: 'Create room' }).click()
  await wren.getByRole('button', { name: 'Reveal room code' }).click()
  const code = await wren.getByRole('button', { name: 'Hide room code' }).innerText()
  const mika = await openEntry('Mika', '🇰🇪')
  await join(mika, code)
  const otto = await openEntry('Otto', '🇬🇷')
  await join(otto, code)

  await wren.getByRole('button', { name: 'Typed' }).click()
  await wren.getByRole('button', { name: 'South America' }).click()
  await expect(wren.getByRole('button', { name: 'South America' })).toHaveAttribute('aria-pressed', 'true')
  await expect(wren.getByRole('button', { name: 'Countries' })).toHaveAttribute('aria-pressed', 'true')
  for (let n = 9; n >= ANSWERS; n--) {
    await wren.getByRole('button', { name: 'Fewer answers' }).click()
    await expect(wren.getByText(String(n), { exact: true })).toBeVisible()
    await wren.waitForTimeout(PACE_MS)
  }
  await wren.getByRole('button', { name: 'Start', exact: true }).click()

  async function startTurn(hinter: Page) {
    await hinter.getByRole('button', { name: "I'm ready" }).click()
  }

  let banked = 0
  // Banks the answer's words, gives them as the hint, and waits for every guesser
  // to have it. Returns the answer.
  async function hint(hinter: Page, number: number, wordCount: number): Promise<string> {
    if (number === 1) banked = 0
    await expect(hinter.getByText(`Answer ${number} of ${ANSWERS}`)).toBeVisible()
    const answer = await hinter.getByText('Secret answer').locator('xpath=following-sibling::*[1]').innerText()
    expect(Object.keys(HINT_WORDS)).toContain(answer)
    const words = HINT_WORDS[answer].words.slice(0, wordCount)
    for (const word of words) {
      await hinter.getByLabel('Add a word to the bank').fill(word)
      await hinter.getByRole('button', { name: 'Add', exact: true }).click()
      await expect(hinter.getByText(`${++banked} / 40`)).toBeVisible()
      await hinter.waitForTimeout(PACE_MS)
    }
    for (const word of words) await hinter.getByRole('button', { name: word, exact: true }).click()
    await hinter.getByRole('button', { name: 'Give hint' }).click()
    for (const guesser of [wren, mika, otto]) {
      if (guesser !== hinter) await expect(guesser.getByLabel('Your guess')).toBeVisible()
    }
    await hinter.waitForTimeout(PACE_MS)
    return answer
  }

  async function guess(guesser: Page, term: string) {
    await guesser.getByLabel('Your guess').fill(term)
    await guesser.getByRole('button', { name: term, exact: true }).click()
  }

  // A whole turn first, so the hinter in the pictures already has points.
  await startTurn(wren)
  const firstTurn = [mika, otto, otto, mika, otto, otto]
  for (const [i, guesser] of firstTurn.entries()) {
    await guess(guesser, await hint(wren, i + 1, 1 + (i % 2)))
  }
  await expect(wren.getByText('Turn complete')).toBeVisible()
  await wren.getByRole('button', { name: 'Continue' }).click()

  await startTurn(mika)
  const landed: string[] = []
  for (const guesser of [otto, wren, otto]) {
    const answer = await hint(mika, landed.length + 1, 3)
    await guess(guesser, answer)
    landed.push(answer)
  }
  const secret = await hint(mika, landed.length + 1, 3)
  await guess(wren, HINT_WORDS[secret].wrongGuesses.find((term) => !landed.includes(term))!)

  for (const board of [mika, otto]) {
    await expect(board.getByText('miss', { exact: true })).toBeVisible()
    await expect(board.getByText('landed', { exact: true })).toHaveCount(landed.length)
    await expect(board.locator('body')).not.toContainText(code)
  }
  await expect(mika.locator('body')).toContainText(secret)
  await expect(otto.locator('body')).not.toContainText(secret)

  await takePictures(mika, 'hinter')
  await takePictures(otto, 'guesser')
})
