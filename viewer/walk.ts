import type { Item, Drag } from './types.ts'
import type { Anchors } from './catalog.ts'
import { insetJoint } from './joints.ts'
import { obstructed } from './proximity.ts'
import R from '@dimforge/rapier3d-compat'
import * as T from 'three'
const V = T.Vector3,
  tau = 2 * Math.PI
const thread = new T.MeshStandardMaterial({ color: 0x191216, roughness: 0.86 })
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const circle = Array.from({ length: 12 }, (_, i) => [
  Math.cos((i * tau) / 12),
  Math.sin((i * tau) / 12),
])
// Sweep one continuous tube along the curve, with a hemispherical tip.
function cord(parent: T.Group, r: number, isLeg = false) {
  const geometry = new T.BufferGeometry(),
    indices = []
  const steps = 8,
    rings = steps + 1 + (isLeg ? 2 : 0) + 4
  for (const name of ['position', 'normal']) {
    geometry.setAttribute(
      name,
      new T.BufferAttribute(new Float32Array(rings * 12 * 3), 3).setUsage(T.DynamicDrawUsage),
    )
  }
  for (let i = 0; i < rings - 1; i++)
    for (let j = 0; j < 12; j++) {
      const a = i * 12 + j,
        b = i * 12 + ((j + 1) % 12)
      indices.push(a, b, a + 12, b, b + 12, a + 12)
    }
  geometry.setIndex(indices)
  const mesh = new T.Mesh(geometry, thread)
  mesh.castShadow = true
  parent.add(mesh)
  const { position, normal } = geometry.attributes
  const curve = new T.QuadraticBezierCurve3()
  const tangent = new V(),
    u = new V(),
    v = new V(),
    point = new V(),
    endDir = new V()
  let index = 0
  function ring(center: T.Vector3, angle = 0) {
    v.crossVectors(tangent, u).normalize()
    u.crossVectors(v, tangent)
    const radial = Math.cos(angle),
      axial = Math.sin(angle)
    for (const [c, s] of circle) {
      const x = radial * (c * u.x + s * v.x) + axial * tangent.x
      const y = radial * (c * u.y + s * v.y) + axial * tangent.y
      const z = radial * (c * u.z + s * v.z) + axial * tangent.z
      normal.setXYZ(index, x, y, z)
      position.setXYZ(index++, center.x + r * x, center.y + r * y, center.z + r * z)
    }
  }
  return (start: T.Vector3, bend: T.Vector3, end: T.Vector3) => {
    index = 0
    tangent.subVectors(bend, start).normalize()
    endDir.subVectors(end, bend).normalize()
    if (Math.abs(tangent.x) < 0.9) u.set(1, 0, 0)
    else u.set(0, 1, 0)
    curve.v0.copy(start)
    curve.v1.copy(bend)
    curve.v2.copy(end)
    if (isLeg) {
      ring(start)
      // Round just the ankle, leaving the shin and sole straight.
      curve.v0.copy(bend).addScaledVector(tangent, -3.6)
      curve.v2.copy(bend).addScaledVector(endDir, 3.6)
    }
    for (let j = 0; j <= steps; j++) {
      curve.getTangent(j / steps, tangent)
      ring(curve.getPoint(j / steps, point))
    }
    if (isLeg) ring(end)
    for (let j = 1; j <= 4; j++) ring(end, (j * tau) / 16)
    position.needsUpdate = normal.needsUpdate = true
    geometry.computeBoundingSphere()
  }
}
const armRadius = 1.25,
  legRadius = 1.45 // millimetres in the scene
export function joints(mesh: T.Mesh, i: number, placement?: Anchors) {
  const base = -mesh.geometry.boundingBox!.min.y * 1000
  const [edge, shoulderY, depth, stance, legCenter = 0] =
    placement ??
    [
      [46, -5, 25],
      [34, -14, 19],
      [43, -7, 22],
      [34, -11, 8],
      [32, -21, 18],
      [46, -7, 27],
      [46, -11, 27],
      [29, -11, 17],
      [31, 0, 7],
      [42, -9, 24],
      [23, -15, 13],
      [16, -29, 10],
      [42, -6, 25],
      [29, -16, 21],
      [40, -7, 17],
      [40, -7, 15],
      [25, -24, 7],
    ][i]
  const spacing = Math.min(7, (stance ?? (i === 24 || i === 18 ? 6 : i === 20 ? 3.5 : 11)) * 0.64)
  return [-1, 1].map((sign) => {
    const x = legCenter + sign * spacing
    const shoulder = insetJoint(
      mesh.geometry,
      new V(sign * edge * 0.78, shoulderY, depth),
      armRadius / mesh.scale.x,
    )
    const hip = insetJoint(
      mesh.geometry,
      new V(
        x,
        i === 24
          ? -40
          : i === 17 || i === 20 || i === 56 || i === 45
            ? -14
            : -base + (i === 42 ? 18 : 10),
        -1,
      ),
      legRadius / mesh.scale.x,
    )
    return { sign, x, shoulder, hip }
  })
}
export function walker(mesh: T.Mesh, i: number, placement?: Anchors) {
  const previous = mesh.getObjectByName('limbs')
  if (previous) {
    previous.children.forEach((m) => {
      if (m instanceof T.Mesh) m.geometry.dispose()
    })
    mesh.remove(previous)
  }
  const limbs = new T.Group()
  limbs.name = 'limbs'
  const base = -mesh.geometry.boundingBox!.min.y * 1000
  mesh.add(limbs)
  limbs.scale.setScalar(0.001)
  // Limb lengths inherit body scale. Cancel it only for the tube radii.
  const scale = mesh.scale.x

  const standingHeight = 10.5 * scale + legRadius
  let settle = 0.55
  const anchors: ReturnType<typeof joints> = (mesh.userData.anchors ??= joints(mesh, i, placement))
  // Bring the arms forward so the corn husk does not hide them.
  const reachForward = i === 24 ? 0.58 : 0
  const sides = anchors.map((anchor) => ({
    ...anchor,
    angle: 0.42,
    bend: 0.28,
    swing: 0,
    trail: 0,
    next: 4 + Math.random() * 9,
    gesture: 0,
    duration: 0,
    reach: 0,
    arm: cord(limbs, armRadius / scale),
    leg: cord(limbs, legRadius / scale, true),
  }))
  const direction = new V(),
    candidate = new V()
  let pause = 2.5 + Math.random() * 6,
    steps = 0,
    phase = 0,
    elapsed = 0,
    lift = standingHeight,
    panic = 0
  let period = 0.55
  const start = new T.Quaternion(),
    target = new T.Quaternion(),
    axis = new V(0, 1, 0)
  let turning = 0,
    turnTime = 0,
    escaping = false
  let fallen = 0,
    recovery: {
      time: number
      duration: number
      p: T.Vector3
      rotation: T.Quaternion
      goal: T.Quaternion
      roll: T.Vector3
    } | null = null,
    clock = 0,
    rest = 0
  const hull = mesh.geometry.attributes.position
  // The cord builder copies its inputs. Reuse these vectors across both sides and frames.
  const up = new V(),
    foot = new V(),
    toe = new V(),
    elbow = new V(),
    hand = new V()
  const turn = new T.Quaternion()
  function segment(out: T.Vector3, sign: number, length: number, a: number, z: number) {
    const plane = length * Math.cos(z)
    return out.set(sign * plane * Math.sin(a), -plane * Math.cos(a), length * Math.sin(z))
  }
  const support = new V(),
    vertex = new V()
  function rightSelf(body: R.RigidBody, dt: number) {
    const r = recovery!
    r.time += dt
    const t = Math.min(1, r.time / r.duration)
    // Rock back for leverage, then roll over the lowest point of the hull.
    const progress =
      t < 0.18 ? -0.055 * Math.sin((t / 0.18) * Math.PI) : T.MathUtils.smootherstep(t, 0.18, 1)
    const rotation = r.rotation.clone().slerp(r.goal, progress)
    support.set(0, -1, 0).applyQuaternion(rotation.clone().invert())
    let floor = 0
    for (let j = 0; j < hull.count; j++)
      floor = Math.max(floor, vertex.fromBufferAttribute(hull, j).multiply(mesh.scale).dot(support))
    const next = r.p.clone().addScaledVector(r.roll, 0.008 * Math.sin(Math.PI * t))
    next.y = floor + 0.0004
    body.setNextKinematicRotation(rotation)
    body.setNextKinematicTranslation(next)
    if (t === 1) {
      recovery = null
      fallen = 0
      pause = 1.7
    }
  }
  function plan(p: T.Vector3, item: Item) {
    const forward = new V(0, 0, 1).applyQuaternion(mesh.quaternion)
    const yaw = Math.atan2(forward.x, forward.z)
    const limit = item.limitX
    period = 0.42 + Math.random() * 0.24
    for (let trial = 0; trial < 24; trial++) {
      let angle = Math.random() * tau
      if (!trial && Math.random() < 0.5) angle = yaw + (Math.random() - 0.5) * 1.3
      direction.set(Math.sin(angle), 0, Math.cos(angle))
      const cycles = trial > 15 ? 1 : 2 + Math.floor(Math.random() * 3)
      candidate.copy(p).addScaledVector(direction, 0.021 * cycles)
      if (
        Math.abs(candidate.x) > Math.max(limit, Math.abs(p.x) - 0.001) ||
        Math.abs(candidate.z) > Math.max(item.limitZ, Math.abs(p.z) - 0.001)
      )
        continue
      if (obstructed(item, p, direction, 0.021 * cycles)) continue
      start.copy(mesh.quaternion)
      target.setFromAxisAngle(axis, angle)
      turnTime = start.angleTo(target) / (3.5 + Math.random() * 1.6)
      turning = turnTime
      steps = cycles
      elapsed = 0
      phase = 0
      return
    }
    pause = 0.3
  }
  return (
    item: Item,
    _items: Item[],
    dt: number,
    drag: Drag | null,
    focus: T.Object3D | null,
  ): boolean => {
    const { body, fibers } = item,
      p = mesh.position
    limbs.visible = fibers.visible
    const held = drag?.item === item
    clock += dt
    up.copy(axis).applyQuaternion(mesh.quaternion)
    const upright = up.y > 0.9986
    if (held) {
      recovery = null
      fallen = 0
    } else if (!upright && p.y < 0.065 && !recovery) {
      fallen += dt
      if (fallen > 0.48 && Math.abs(body.linvel().y) < 0.12) {
        const rotation = mesh.quaternion.clone()
        const goal = new T.Quaternion().setFromUnitVectors(up, axis).multiply(rotation)
        const roll = new V(-up.x, 0, -up.z).normalize()
        recovery = {
          time: 0,
          duration: reduced.matches ? 0.001 : 0.72 + 0.32 * rotation.angleTo(goal),
          p: p.clone(),
          rotation,
          goal,
          roll,
        }
        body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      }
    } else if (!recovery) fallen = 0
    if (recovery) rightSelf(body, dt)
    const grounded = p.y < item.height + 0.008 && upright
    if (
      !recovery &&
      !held &&
      grounded &&
      body.isDynamic() &&
      new V().copy(body.linvel()).length() < 0.016 &&
      new V().copy(body.angvel()).length() < 0.65
    ) {
      body.setBodyType(R.RigidBodyType.KinematicPositionBased, true)
      body.setNextKinematicRotation(
        new T.Quaternion().setFromUnitVectors(up, axis).multiply(mesh.quaternion),
      )
      body.setNextKinematicTranslation(
        new V(p.x, -mesh.geometry.boundingBox!.min.y * mesh.scale.y, p.z),
      )
    }
    const canWalk =
      !recovery &&
      limbs.visible &&
      !held &&
      focus !== mesh &&
      !reduced.matches &&
      grounded &&
      body.isKinematic()
    if (item.retreat && !held && grounded && !recovery && body.isKinematic() && !reduced.matches) {
      direction.copy(item.retreat)
      item.retreat = null
      // At the table edge, turn along it instead of walking out of view.
      const limit = item.limitX + 0.018
      if (Math.abs(p.x + direction.x * 0.042) > limit && p.x * direction.x > 0) {
        direction.x = 0
        direction.z = p.z > 0 ? -1 : 1
      }
      if (Math.abs(p.z + direction.z * 0.042) > item.limitZ + 0.014 && p.z * direction.z > 0) {
        direction.z = 0
        direction.x = p.x > 0 ? -1 : 1
      }
      start.copy(mesh.quaternion)
      target.setFromAxisAngle(axis, Math.atan2(direction.x, direction.z))
      escaping = true
      turning = 0
      elapsed = 0
      steps = 2
      phase = 0
      period = 0.39
    } else if (!canWalk) {
      escaping = false
      steps = turning = 0
      pause = 2.5 + Math.random() * 5
    } else if (!steps && (pause -= dt) <= 0) plan(p, item)
    if (turning > 0) {
      turning = Math.max(0, turning - dt)
      const t = 1 - turning / turnTime
      body.setNextKinematicRotation(
        turn.copy(start).slerp(target, T.MathUtils.smootherstep(t, 0, 1)),
      )
      phase = tau * t * Math.max(1, Math.round(turnTime * 2))
    } else if (steps) {
      const delta = Math.min(dt, steps * period - elapsed)
      candidate.copy(p).addScaledVector(direction, (0.021 * delta) / period)
      if (obstructed(item, p, direction, Math.min(0.019, 0.021 * (steps - elapsed / period)))) {
        // A neighbor entered the path after planning. Turn onto a free path.
        steps = 0
        escaping = false
        pause = Math.random() * 0.16
      } else {
        if (escaping) {
          const pivot = T.MathUtils.smootherstep(elapsed + delta, 0.09, 0.55)
          body.setNextKinematicRotation(turn.copy(start).slerp(target, pivot))
        }
        body.setNextKinematicTranslation(candidate)
        elapsed += delta
        phase = (tau * elapsed) / period
        if (elapsed >= steps * period - 1e-6) {
          escaping = false
          steps = 0
          pause = direction.z < 0 ? 1.2 + Math.random() * 2.1 : 4 + Math.random() * 8
        }
      }
    }
    const walk = steps ? Math.sin(phase) : 0
    const lifted = held && !drag.turn && p.y > drag.startY + 0.003
    panic = T.MathUtils.damp(panic, lifted ? 1 : 0, lifted ? 16 : 24, dt)
    const wriggle = reduced.matches ? 0 : panic
    const beat = clock * (i ? 15 : 13) + 0.68 * Math.sin(clock * 4.1)
    const height = limbs.visible ? standingHeight * T.MathUtils.smoothstep(up.y, 0.82, 1) : 0
    lift = T.MathUtils.damp(lift, height, 17, dt)
    if (!limbs.visible) return false
    rest = T.MathUtils.damp(rest, canWalk && !steps ? 1 : 0, 6, dt)
    const moving =
      held ||
      steps > 0 ||
      !!recovery ||
      !body.isKinematic() ||
      Math.abs(lift - height) > 0.03 ||
      panic > 0.01 ||
      (canWalk && sides.some((j) => clock >= j.next || clock < j.gesture + (j.duration || 0)))
    const shift = moving ? rest * Math.sin(clock * 2.1) : 0
    const bob = 1.65 * walk * walk - 0.85 * shift * shift
    const m = mesh.matrix.elements
    m[13] += (lift + bob) * 0.001
    const bottom =
      grounded && !held
        ? Math.max(base - 2, (m[13] * 1000 - legRadius) / Math.hypot(m[4], m[5], m[6]))
        : base + 10.5

    if (moving) settle = 0.55
    else if (settle <= 0) return false
    else settle -= dt
    for (const joint of sides) {
      const { sign: s, arm, leg, x, hip, shoulder } = joint
      const step = s * walk
      // Keep the planted foot still while the body travels half a stride.
      const t = (phase / tau + (s < 0 ? 0.5 : 0) + 0.25) % 1
      const swing =
        steps && !turning
          ? t < 0.5
            ? 5.25 - 21 * t
            : 10.5 * T.MathUtils.smootherstep(t, 0.5, 1) - 5.25
          : 0
      const rise = steps && t > 0.5 ? Math.sin((t - 0.5) * tau) ** 2 * 4 : 0
      const kick = wriggle * (0.5 + 0.5 * s * Math.sin(beat * 1.17))
      foot.set(
        x + s * (kick * 4 + wriggle * 2),
        -bottom + rise + kick * 7,
        -1 + swing + kick * 12 - wriggle * 4,
      )
      toe.set(foot.x, foot.y + kick * 2, foot.z + 7)
      leg(hip, foot, toe)
      // Each wrist follows its shoulder with a short delay.
      if (clock > joint.next) {
        joint.gesture = clock
        joint.duration = 0.85 + Math.random() * 1.2
        joint.reach = 0.38 + Math.random() * 1.6
        joint.next = clock + joint.duration + 8 + Math.random() * 12
      }
      const tArm = (clock - joint.gesture) / (joint.duration || 1)
      const wave = rest * joint.reach * Math.sin(Math.PI * Math.min(1, tArm)) ** 2
      const sway = shift * 0.17 * Math.sin(clock * 2.45 + s * 1.6)
      const flap = s * wriggle * Math.sin(beat)
      const angle = 0.44 + sway + wave + step * 0.21 + panic * 1.6 + flap * 0.93
      joint.angle = T.MathUtils.damp(joint.angle, angle, panic > 0.1 ? 35 : 14, dt)
      joint.bend = T.MathUtils.damp(
        joint.bend,
        joint.angle - 0.24 + wave * 0.43 + flap * 0.82,
        panic > 0.1 ? 25 : 8,
        dt,
      )
      joint.swing = T.MathUtils.damp(joint.swing, 0.73 * step + 0.18 * sway + flap * 0.3, 18, dt)
      joint.trail = T.MathUtils.damp(joint.trail, joint.swing + wave * 0.25, 10, dt)
      segment(elbow, s, 9, joint.angle, 0.4 + reachForward + joint.swing).add(shoulder)
      segment(hand, s, 7, joint.bend, 0.24 + reachForward + joint.trail).add(elbow)
      arm(shoulder, elbow, hand)
    }
    return true
  }
}
