import { expect, test as base, type BrowserContext, type Page } from '@playwright/test'

// Every page a test opens has to go through watchNetwork. The test fails at the
// end if any of them tried an address outside the test site.
export const test = base.extend<{ watchNetwork: (context: BrowserContext) => void }>({
  watchNetwork: async ({ baseURL }, provide) => {
    const siteHost = new URL(baseURL!).host
    const outsideCalls: string[] = []
    const note = (address: string) => {
      const url = new URL(address)
      if (/^(https?|wss?):$/.test(url.protocol) && url.host !== siteHost) outsideCalls.push(address)
    }
    await provide((context) => {
      context.on('request', (request) => note(request.url()))
      const watchSockets = (page: Page) => page.on('websocket', (socket) => note(socket.url()))
      context.pages().forEach(watchSockets)
      context.on('page', watchSockets)
    })
    expect(outsideCalls, 'pages must not contact outside hosts').toEqual([])
  },
})

export async function animationsDone(page: Page) {
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished))
  })
}
