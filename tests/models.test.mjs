import {species as catalog} from '../viewer/catalog.ts'
import assert from 'node:assert/strict'
import {readFileSync, statSync, writeFileSync} from 'node:fs'

const root = new URL('../', import.meta.url)
assert.ok(catalog.length > 0)
const lines = [
  '# Character models', '',
  'Each character has a separate Blender file. Some web meshes have revised shapes. See the [credits](../CREDITS.md) for details.', '',
  '| Character | Blender | Web mesh |', '| --- | --- | --- |'
]
for (const [name, slug] of catalog.toSorted(([a], [b]) => a.localeCompare(b, 'en'))) {
  const blend = 'sources/' + slug + '.blend'
  const mesh = 'sources/' + slug + '.bin'
  for (const path of [blend, mesh]) assert.ok(statSync(new URL(path, root)).size > 0, path)
  lines.push('| ' + name + ' | [Blender](../' + encodeURI(blend) + ') | [' + slug + '](../' + mesh + ') |')
}
const index = new URL('docs/models.md', root)
const output = lines.join('\n') + '\n'
if (process.argv.includes('--write')) writeFileSync(index, output)
assert.equal(readFileSync(index, 'utf8'), output, 'Run npm run models to refresh the character index')
console.log('Checked model files for', catalog.length, 'characters')
