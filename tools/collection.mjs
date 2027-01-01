import { species as catalog } from '../viewer/catalog.ts'
// Extract the viewer's resting pose in world space, with the body centered at the feet.
import { readFileSync, writeFileSync } from 'node:fs'
import * as T from 'three'
import { unpack } from '../viewer/wool.ts'
import { join } from 'node:path'
import { face } from '../viewer/faces.ts'
globalThis.matchMedia = () => ({ matches: true })
const { walker } = await import('../viewer/walk.ts')
const result = []
for (const [id, [name, file, color, scale, features, anchors]] of catalog.entries()) {
  if (process.argv[4] && id % Number(process.argv[5]) !== Number(process.argv[4])) continue
  const data = readFileSync(new URL('../sources/' + file + '.bin', import.meta.url))
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
  const { geometry: g } = unpack(
    buffer,
    new T.DirectionalLight(),
    new T.DirectionalLight(),
    new T.HemisphereLight(),
    file,
  )
  // unpack applies the same body and strand transforms as the viewer, in place.
  if (process.argv[3]) writeFileSync(join(process.argv[3], file + '.bin'), new Uint8Array(buffer))
  const mesh = new T.Mesh(g)
  face(mesh, id, features)(performance.now())
  mesh.scale.setScalar(+scale)
  mesh.matrixAutoUpdate = false
  const height = -g.boundingBox.min.y * scale
  mesh.position.y = height
  const walk = walker(mesh, id, anchors)
  const item = {
    height,
    body: { isDynamic: () => false, isKinematic: () => true },
    fibers: { visible: true },
  }
  for (const dt of [0.12, 0.19, 0.14]) {
    mesh.updateMatrix()
    walk(item, [item], dt, null, mesh)
  }
  mesh.updateMatrixWorld(true)
  const parts = {}
  mesh.traverseVisible((o) => {
    if (!o.isMesh || o === mesh) return
    const key = o.parent.name === 'limbs' ? 'Limbs' : o.material.roughness < 0.5 ? 'Eyes' : 'Smile'
    const { points, triangles } = (parts[key] ??= { points: [], triangles: [] })
    const offset = points.length / 3
    const pos = o.geometry.attributes.position.clone().applyMatrix4(o.matrixWorld)
    points.push(...pos.array)
    for (const i of o.geometry.index?.array ?? Array.from({ length: pos.count }, (_, j) => j))
      triangles.push(offset + i)
  })
  if (Object.keys(parts).length !== 3) throw Error(name)
  result.push({ name, file, color, scale: +scale, height: mesh.matrix.elements[13], parts })
}
writeFileSync(process.argv[2], JSON.stringify(result))
