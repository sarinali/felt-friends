import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readdir, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { studioServer } from '../serve.mjs'

test('serve the built viewer and revalidate model downloads', async (t) => {
  const server = studioServer().listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const get = (path, options) => fetch('http://127.0.0.1:' + server.address().port + path, options)
  const html = await (await get('/')).text()
  const script = html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(script)
  const js = await get(script)
  assert.match(js.headers.get('cache-control'), /immutable/)
  const texture = (await js.text()).match(/\/assets\/walnut-[\w-]+\.jpg/)?.[0]
  assert.ok(texture)
  const image = await get(texture, { method: 'HEAD' })
  assert.equal(image.headers.get('content-type'), 'image/jpeg')
  assert.match(image.headers.get('cache-control'), /immutable/)
  const path = '/sources/wool0.bin'
  const model = await get(path)
  assert.equal(model.status, 200)
  const size = Number(model.headers.get('content-length'))
  assert.ok(size > 0)
  assert.equal((await model.arrayBuffer()).byteLength, size)
  const cached = await get(path, { headers: { 'If-None-Match': model.headers.get('etag') } })
  assert.equal(cached.status, 304)
  assert.equal((await cached.arrayBuffer()).byteLength, 0)
  assert.equal((await get('/package.json')).status, 404)
  assert.equal((await get('/sources/absent.bin')).status, 404)
})

test('keep total built JavaScript under 5.2 MB', async () => {
  const assets = new URL('../dist/assets/', import.meta.url)
  let bytes = 0
  for (const file of await readdir(assets)) {
    if (file.endsWith('.js')) bytes += (await stat(new URL(file, assets))).size
  }
  assert.ok(bytes > 0 && bytes <= 5200000, 'Built JavaScript size: ' + bytes + ' bytes')
})
