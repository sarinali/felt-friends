import type * as T from 'three'
import type R from '@dimforge/rapier3d-compat'
import type { unpack } from './wool.ts'
import type { face } from './faces.ts'
import type { walker } from './walk.ts'
export interface Model {
  id: number
  size: T.Vector3
  fullCount: number
  radius: number
  height: number
  mesh: T.Mesh
  shadow: T.Mesh<T.PlaneGeometry, T.MeshBasicMaterial>
  fibers: ReturnType<typeof unpack>['fibers']
  animate: ReturnType<typeof face>
  tag?: HTMLElement | null
}
export interface Item extends Model {
  body: R.RigidBody
  collider: R.Collider
  near: Item[]
  nextInCell?: Item
  location: R.Vector
  home: number
  limitX: number
  limitZ: number
  ready: boolean
  walk?: ReturnType<typeof walker>
  compression: number
  speed: number
  vy: number
  retreat: T.Vector3 | null
  joyUntil: number
  hurtUntil: number
  petUntil: number
  dropped: boolean
}
export interface Drag {
  startX: number
  startScreenY: number
  travel: number
  x: number
  y: number
  item?: Item
  turn: boolean
  startY: number
  dist: number
  offset: T.Vector3
  rubbing?: boolean
  moving?: boolean
  lifted?: boolean
}
