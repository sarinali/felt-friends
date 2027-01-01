import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { studioServer } from '../serve.mjs'
import { once } from 'node:events'
const server = studioServer()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const context = await browser.newContext({ viewport: { width: 930, height: 540 } })
  await context.route('https://github.com/**', (r) => r.fulfill({ body: 'Model link test' }))
  const p = await context.newPage()
  p.setDefaultTimeout(6000)
  p.on('pageerror', (e) => {
    throw e
  })
  await p.goto('http://127.0.0.1:' + server.address().port)
  await p.waitForSelector('#loading', { state: 'detached' })
  await p.click('#pause')
  await p.mouse.dblclick(310, 260)
  const input = p.getByRole('textbox')
  const link = p.locator('.model-editor a')
  await input.fill('Pip')
  await p.keyboard.press('Tab')
  assert.ok(await link.evaluate((a) => document.activeElement === a))
  await p.keyboard.press('Escape')
  assert.equal(await input.count(), 0)
  await p.mouse.dblclick(310, 260)
  await input.fill('Pip')
  await p.screenshot({ path: '/tmp/feltmodel.png' })
  const popup = context.waitForEvent('page')
  await link.click()
  const tab = await popup
  await tab.waitForLoadState()
  assert.equal(tab.url(), 'https://github.com/sarinali/felt-friends/blob/main/sources/wool0.blend')
  await tab.close()
  await p.bringToFront()
  await p.mouse.click(110, 410)
  await p.getByText('Pip', { exact: true }).waitFor()
  await p.mouse.dblclick(615, 270)
  assert.equal(
    await link.getAttribute('href'),
    'https://github.com/sarinali/felt-friends/blob/main/sources/wool1.blend',
  )
  await input.fill('Pearl')
  await p.mouse.click(110, 410)
  assert.equal(await input.count(), 0)
  await p.getByText('Pearl', { exact: true }).waitFor()
  await p.mouse.dblclick(310, 260)
  await input.waitFor()
  await p.click('#picker-toggle')
  assert.equal(await input.count(), 0)
  for (const name of ['Apple', 'Onion', 'Lemon'])
    await p.getByRole('button', { name, exact: true }).click()
  await p.waitForSelector('button[aria-label="Lemon"][aria-pressed=true]')
  await p.keyboard.press('Escape')
  await p.waitForTimeout(300)
  await p.mouse.dblclick(465, 270)
  assert.equal(
    await link.getAttribute('href'),
    'https://github.com/sarinali/felt-friends/blob/main/sources/lemon.blend',
  )
  await p.screenshot({ path: '/tmp/feltlemon.png' })
  await input.fill('Sunny')
  await p.keyboard.press('Enter')
  await p.getByText('Sunny', { exact: true }).waitFor()
  console.log('Model links, popup, keyboard, cancel and rename passed')
} finally {
  server.close()
  await browser.close()
}
