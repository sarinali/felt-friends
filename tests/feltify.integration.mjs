import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {copyFileSync, existsSync, mkdtempSync, rmSync, statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {test} from 'node:test'
import {fileURLToPath} from 'node:url'

const command = fileURLToPath(new URL('../feltify', import.meta.url))

test('Feltify validates inputs and protects existing conversions', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'feltify-'))
  t.after(() => rmSync(cwd, {recursive: true, force: true}))
  const input = 'Sample banana.glb'
  copyFileSync(new URL('../sources/banana.glb', import.meta.url), join(cwd, input))
  const run = (status, ...args) => {
    const result = spawnSync(command, args, {cwd, encoding: 'utf8'})
    assert.equal(result.status, status, result.stderr + result.stdout)
    return result
  }
  assert.match(run(0, '--help').stdout, /--force/)
  assert.match(run(2, 'missing.obj').stderr, /File not found/)
  assert.match(run(2, input, '--color', 'XX').stderr, /hex digits/)
  const folder = join(cwd, 'Sample banana - felt')
  assert.ok(!existsSync(folder))
  const args = [input, '--density', '0.1', '--voxel-mm', '3']
  run(0, ...args)
  const outputs = ['blend', 'felt'].map(ext => join(folder, 'Sample banana.' + ext))
  for (const file of outputs) assert.ok(statSync(file).size > 0)
  const times = () => outputs.map(file => statSync(file).mtimeMs)
  const before = times()
  assert.match(run(2, ...args).stderr, /exists/)
  assert.deepEqual(times(), before)
  run(0, ...args, '--force')
  for (const file of outputs) assert.ok(statSync(file).size > 0)
})
