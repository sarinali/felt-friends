import credits from "../viewer/produce-credits.json" with { type: "json" }
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { species } from '../viewer/catalog.ts'
import { studioServer } from '../serve.mjs'
import { once } from 'node:events'
const server = studioServer()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const p = await browser.newPage({ viewport: { width: 990, height: 640 } })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const wood = p.waitForResponse((r) => r.url().includes('/assets/walnut-'))
  await p.goto('http://127.0.0.1:' + server.address().port)
  assert.equal((await wood).status(), 200)
  await p.waitForSelector('#loading', { state: 'detached' })
  await p.waitForTimeout(650)
  await p.screenshot({ path: '/tmp/felt-walnut.jpg', quality: 93 })
  await p.click('#picker-toggle')
  await p.waitForSelector('#credit div')
  assert.equal(await p.locator('#credit div').count(), 2)
  await p.click('#credits-open')
  assert.equal(await p.locator('#credits-list li').count(), species.length)
  assert.equal(await p.locator('#credits-list a').count(), species.length + credits.filter(r => r.license !== "Original").length)
  await p.fill('#credits-search', 'Kaukonen')
  assert.match(await p.innerText('#credits-list'), /Pineapple/)
  await p.fill('#credits-search', 'Fig')
  assert.match(await p.innerText('#credits-list'), /businessyuen/)
  await p.keyboard.press('Escape')
  assert.equal(await p.isVisible('#credits-dialog'), false)
  await p.setViewportSize({ width: 375, height: 690 })
  await p.click('#credits-open')
  await p.screenshot({ path: '/tmp/felt-credits.png' })
  assert.ok(await p.locator('#credits-list').evaluate((e) => e.scrollWidth <= e.clientWidth))
  await p.click('#credits-close')
  assert.deepEqual(errors, [])
  console.log(
    'Verified walnut, selected artists, source links, search, keyboard and mobile layout.',
  )
} finally {
  server.close()
  await browser.close()
}
