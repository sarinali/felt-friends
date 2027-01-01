import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({
    viewport: { width: 930, height: 540 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => {
    window.effects = []
    const original = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = original.apply(this, args)
      const samples = this.buffer.getChannelData(0)
      window.effects.push({
        duration: this.buffer.duration,
        active: this.context.state === 'running',
        audible: samples.some((s) => Math.abs(s) > 0.001),
      })
      return result
    }
  })
  await page.goto(process.argv[2] ?? 'https://felt-friends-nu.vercel.app/')
  await page.locator('#loading').waitFor({ state: 'detached' })
  await page.waitForSelector('button[aria-label="Apple"][aria-pressed=true]', { state: 'attached' })
  await page.waitForSelector('button[aria-label="Onion"][aria-pressed=true]', { state: 'attached' })
  await page.mouse.click(310, 260)
  await page.waitForFunction(() => window.effects.length > 0, null, { timeout: 6000 })
  await page.mouse.move(310, 260)
  await page.mouse.down()
  await page.mouse.move(310, 70, { steps: 9 })
  await page.waitForFunction(() => window.effects.length >= 2, null, { timeout: 6000 })
  await page.mouse.up()
  await page.waitForFunction(() => window.effects.length >= 3, null, { timeout: 6000 })
  const effects = await page.evaluate(() => window.effects)
  console.log('Click, lift and drop', effects)
  assert.ok(effects.every((e) => e.active && e.audible))
  assert.equal(new Set(effects.map((e) => e.duration)).size, 3)
  await page.click('#picker-toggle')
  await page.getByRole('button', { name: 'Orange slice', exact: true }).click()
  await page.waitForSelector('button[aria-label="Orange slice"][aria-pressed=true]', {
    state: 'attached',
  })
  console.log('Loaded the opening pair and the orange slice from a GitHub rewrite.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
