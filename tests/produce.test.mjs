import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { faceSurface } from '../viewer/faces.ts'
import { ModelCache } from '../viewer/model-cache.ts'

test('cached bytes stay unmodified and the least recently used model is evicted', () => {
  const cache = new ModelCache(6)
  const data = new Uint8Array([4, 5, 6])
  cache.put('a', data.buffer)
  data[0] = 100
  cache.put('b', data.buffer)
  const copy = new Uint8Array(cache.get('a'))
  assert.equal(copy[0], 4)
  copy[0] = 200
  cache.put('c', data.buffer)
  assert.equal(cache.get('b'), undefined)
  assert.equal(new Uint8Array(cache.get('a'))[0], 4)
  cache.put('large', new ArrayBuffer(7))
  assert.equal(cache.get('large'), undefined)
  cache.remove('a')
  assert.equal(cache.get('a'), undefined)
})

test('face lookup matches Three.js on front surfaces, empty space and cell edges', () => {
  const mesh = new T.Mesh(new T.SphereGeometry(0.04, 36, 24))
  const grid = faceSurface(mesh.geometry)
  const direction = new T.Vector3(0, 0, -1)
  for (let x = -18; x <= 18; x++)
    for (let y = -16; y <= 16; y += 4) {
      const origin = new T.Vector3(x / 400, y / 400, 0.1)
      const expected = new T.Raycaster(origin, direction).intersectObject(mesh, false)[0]?.point
      const actual = grid.intersect(origin)
      if (expected) assert.ok(actual && expected.distanceTo(actual) < 1e-10)
      else assert.equal(actual, null)
    }
  grid.clear()
})
