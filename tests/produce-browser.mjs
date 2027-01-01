import { chromium } from 'playwright'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { studioServer } from '../serve.mjs'
const server = studioServer()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const page = await browser.newPage({
    viewport: { width: 375, height: 740 },
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(10000)
  let requests = 0
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const gate = Promise.withResolvers()
  await page.route('**/sources/lemon.bin', async (route) => {
    requests++
    if (requests === 1) return route.fulfill({ status: 503, body: 'retry' })
    await gate.promise
    await route.continue()
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForSelector('#loading', { state: 'detached' })
  const picker = page.locator('#picker-toggle')
  await picker.click()
  const lemon = page.getByRole('button', { name: 'Lemon', exact: true })
  await lemon.click()
  await page.waitForSelector('[aria-label=Lemon][data-failed=true]')
  await lemon.click()
  await page.waitForSelector('[aria-label=Lemon][aria-busy=true]')
  const label = page.locator('#load-label')
  assert.equal(await label.textContent(), 'Loading Lemon…')
  const box = await picker.boundingBox()
  assert.ok(box.x >= 0 && box.x + box.width <= 375)
  await picker.click()
  await label.waitFor()
  await page.evaluate(() => {
    window.phases = []
    const status = document.querySelector('#load-label')
    new MutationObserver(() => window.phases.push(status.textContent)).observe(status, {
      childList: true,
    })
  })
  gate.resolve()
  await page.waitForSelector('[aria-label=Lemon][aria-pressed=true]', { state: 'attached' })
  assert.ok((await page.evaluate(() => window.phases)).includes('Preparing Lemon…'))
  assert.equal(await label.textContent(), '')
  await picker.click()
  await lemon.click()
  await lemon.click()
  await page.waitForSelector('[aria-label=Lemon][aria-pressed=true]')
  assert.equal(requests, 2)
  assert.deepEqual(errors, [])
  console.log('Mobile loading feedback, collapsed menu, failure, retry and cache passed')
} finally {
  server.close()
  await browser.close()
}
