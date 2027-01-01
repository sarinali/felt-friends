import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { test } from 'node:test'

test('all viewer modules go through TypeScript', async () => {
  const files = await readdir(new URL('../viewer/', import.meta.url), { recursive: true })
  assert.deepEqual(
    files.filter((path) => /\.(?:[cm]?js|jsx|tsx)$/i.test(path)),
    [],
  )
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  assert.doesNotMatch(html, /<script\b(?![^>]*\bsrc=)/i)
})
