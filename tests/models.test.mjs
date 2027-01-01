import assert from 'node:assert/strict'
import {readFileSync, statSync, writeFileSync} from 'node:fs'
import {savory} from '../viewer/savory.js'
import {harvest} from '../viewer/harvest.js'
import {market} from '../viewer/market.js'

const root = new URL('../', import.meta.url)
const studio = readFileSync(new URL('viewer/studio.js', root), 'utf8')
const initial = studio.split('const species=[')[1].split('...savory')[0]
const entries = [...initial.matchAll(/\['([^']+)','([^']+)'/g)].map(match => match.slice(1))
assert.ok(entries.length > 0)
const catalog = [...entries, ...savory, ...harvest, ...market]
const lines = [
  '# Character models', '',
  'Apple and Onion share the studio file. Some web meshes have revised shapes. See the [credits](../CREDITS.md) for details.', '',
  '| Character | Blender | Web mesh |', '| --- | --- | --- |'
]
for (const [name, slug] of catalog.sort(([a], [b]) => a.localeCompare(b, 'en'))) {
  const blend = ['wool0', 'wool1'].includes(slug) ? 'Felt Studio.blend' : 'sources/' + slug + '.blend'
  const mesh = 'sources/' + slug + '.bin'
  for (const path of [blend, mesh]) assert.ok(statSync(new URL(path, root)).size > 0, path)
  lines.push('| ' + name + ' | [Blender](../' + encodeURI(blend) + ') | [' + slug + '](../' + mesh + ') |')
}
const index = new URL('docs/models.md', root)
const output = lines.join('\n') + '\n'
if (process.argv.includes('--write')) writeFileSync(index, output)
assert.equal(readFileSync(index, 'utf8'), output, 'Run npm run models to refresh the character index')
console.log('Checked model files for', catalog.length, 'characters')
