import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { species } from '../viewer/catalog.ts'
import credits from '../viewer/produce-credits.json' with { type: 'json' }
const doc = readFileSync(new URL('../CREDITS.md', import.meta.url), 'utf8')
assert.equal(credits.length, species.length)
for (const [name, slug] of species) {
  const row = credits.find((r) => r.slug === slug)
  assert.equal(row?.name, name)
  assert.ok(row.artist && row.title && (row.license === 'Original' ? row.artist === 'Felt Friends' : ['CC0', 'CC BY 4.0'].includes(row.license)))
  assert.equal(new URL(row.url).protocol, 'https:')
  assert.ok(doc.includes(row.url) && doc.includes(row.artist), name)
}
console.log('Verified all model credits')
