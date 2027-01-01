import { Euler, Matrix3, Matrix4, Vector3, type BufferGeometry } from 'three'

// Pitch and roll in degrees, then horizontal and depth offsets in local mm.
// Align the body between its base and crown, ignoring overhanging stems and leaves.
const poses: Record<string, [number, number, number, number]> = {
  wool0: [-16, 1, 0, 0],
  wool1: [-4, -5, 0, 0],
  berry3: [-3, -3, -1, 0],
  pineapple1: [-8, 0, 0, 0],
  coconut0: [-4, 5, 0, 0],
  'green-broccoli-head': [-2, -3, -1, 0],
  'purple-eggplant': [-8, 1, 0, -2],
  'red-bell-pepper': [-5, 5, 2, 0],
  'white-garlic-bulb': [-3, 2, 0, 0],
  'purple-plum': [4, 0, 0, 0],
  pomegranate: [-4, 3, 0, 0],
  lime: [-2, 2, 0, 0],
  lychee: [-2, 2, 0, 0],
  'sweet-potato': [3, -1, 0, -2],
  mushroom: [6, -4, -1, -2],
  zucchini: [1, 3, -1, 1],
}

export function alignBody(file: string, geometry: BufferGeometry, wool: Int16Array) {
  const pose = poses[file]
  if (!pose) return
  const [pitch, roll, x, z] = pose
  const radians = Math.PI / 180
  const transform = new Matrix4().makeRotationFromEuler(
    new Euler(pitch * radians, 0, roll * radians),
  )
  const rotation = new Matrix3().setFromMatrix4(transform)
  geometry.applyMatrix4(transform.setPosition(x / 1000, 0, z / 1000))

  // Each wool record holds 12 points (500 units/mm), a normal and the dye.
  const offset = new Vector3(x * 500, 0, z * 500)
  const v = new Vector3()
  for (let start = 0; start < wool.length; start += 42) {
    for (let j = start; j <= start + 36; j += 3) {
      v.fromArray(wool, j).applyMatrix3(rotation)
      if (j < start + 36) v.add(offset)
      v.round().toArray(wool, j)
    }
  }
}
