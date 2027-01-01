import { test } from 'node:test'
import assert from 'node:assert/strict'
import { unpack } from '../viewer/wool.ts'
import { DirectionalLight, HemisphereLight } from 'three'

test('validate the mesh before narrowing its vertex indices', () => {
  const data = new ArrayBuffer(16 + 3 * 24 + 12 + 84)
  const header = new Uint32Array(data, 0, 4)
  header.set([0x544c4546, 3, 1, 1])
  const indices = new Uint32Array(data, 16 + 3 * 24, 3)
  indices.set([0, 1, 65536])
  const decode = (buffer) =>
    unpack(buffer, new DirectionalLight(), new DirectionalLight(), new HemisphereLight())
  assert.throws(() => decode(data.slice(0, 8)), /Truncated/)
  assert.throws(() => decode(data.slice(0, -1)), /Invalid/)
  assert.throws(() => decode(data), /out of range/)
  indices[2] = 2
  const model = decode(data)
  assert.ok(model.geometry.index.array instanceof Uint16Array)
  assert.equal(model.fibers.geometry.instanceCount, 1)
})
