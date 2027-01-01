import {insetJoint} from './joints.js'
import {obstructed} from './proximity.js'
import R from "@dimforge/rapier3d-compat"
import * as T from 'three'
const V=T.Vector3, tau=2*Math.PI
const thread=new T.MeshStandardMaterial({color:0x191216,roughness:.86})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const circle=Array.from({length:12},(_,i)=>[Math.cos(i*tau/12),Math.sin(i*tau/12)])
// Sweep one continuous tube along the curve, with a hemispherical tip.
function cord(parent,r,isLeg=false){
 const geometry=new T.BufferGeometry(),indices=[]
 const steps=8,rings=steps+1+(isLeg?2:0)+4
 for(const name of ['position','normal']){
  geometry.setAttribute(name,new T.BufferAttribute(new Float32Array(rings*12*3),3).setUsage(T.DynamicDrawUsage))
 }
 for(let i=0;i<rings-1;i++)for(let j=0;j<12;j++){
  const a=i*12+j,b=i*12+(j+1)%12
  indices.push(a,b,a+12,b,b+12,a+12)
 }
 geometry.setIndex(indices)
 const mesh=new T.Mesh(geometry,thread)
 mesh.castShadow=true
 parent.add(mesh)
 const {position,normal}=geometry.attributes
 const curve=new T.QuadraticBezierCurve3()
 const tangent=new V(),u=new V(),v=new V(),point=new V(),endDir=new V()
 let index
 function ring(center,angle=0){
  v.crossVectors(tangent,u).normalize()
  u.crossVectors(v,tangent)
  const radial=Math.cos(angle),axial=Math.sin(angle)
  for(const [c,s] of circle){
   const x=radial*(c*u.x+s*v.x)+axial*tangent.x
   const y=radial*(c*u.y+s*v.y)+axial*tangent.y
   const z=radial*(c*u.z+s*v.z)+axial*tangent.z
   normal.setXYZ(index,x,y,z)
   position.setXYZ(index++,center.x+r*x,center.y+r*y,center.z+r*z)
  }
 }
 return (start,bend,end)=>{
  index=0
  tangent.subVectors(bend,start).normalize()
  endDir.subVectors(end,bend).normalize()
  if(Math.abs(tangent.x)<.9)u.set(1,0,0)
  else u.set(0,1,0)
  curve.v0.copy(start)
  curve.v1.copy(bend)
  curve.v2.copy(end)
  if(isLeg){
   ring(start)
   // Round just the ankle, leaving the shin and sole straight.
   curve.v0.copy(bend).addScaledVector(tangent,-3.6)
   curve.v2.copy(bend).addScaledVector(endDir,3.6)
  }
  for(let j=0;j<=steps;j++){
   curve.getTangent(j/steps,tangent)
   ring(curve.getPoint(j/steps,point))
  }
  if(isLeg)ring(end)
  for(let j=1;j<=4;j++)ring(end,j*tau/16)
  position.needsUpdate=normal.needsUpdate=true
  geometry.computeBoundingSphere()
 }
}
const armRadius=1.25,legRadius=1.45 // millimetres in the scene
export function joints(mesh,i,placement){
 const base=-mesh.geometry.boundingBox.min.y*1000
 const [edge,shoulderY,depth,stance]=placement??[[46,-5,25],[34,-14,19],[43,-7,22],[34,-11,8],[32,-21,18],
 [46,-7,27],[46,-11,27],[29,-11,17],[31,0,7],[42,-9,24],[23,-15,13],[16,-29,10],[42,-6,25],
 [29,-16,21],[40,-7,17],[40,-7,15],[25,-24,7]][i]
 const spacing=Math.min(7,(stance??(i===24||i===18?6:i===20?3.5:11))*.64)
 return [-1,1].map(sign=>{
  const x=sign*spacing
  const shoulder=insetJoint(mesh.geometry,new V(sign*edge*.78,shoulderY,depth),armRadius/mesh.scale.x)
  const hip=insetJoint(mesh.geometry,new V(i===45?sign*2:x,i===17||i===20?-14:-base+(i===42?18:i===45?12:10),i===45?-4:-1),legRadius/mesh.scale.x)
  return {sign,x,shoulder,hip}
 })
}
export function walker(mesh,i,placement){
 const previous=mesh.getObjectByName('limbs')
 if(previous){previous.children.forEach(m=>m.geometry.dispose());mesh.remove(previous)}
 const limbs=new T.Group()
 limbs.name='limbs'
 const base=-mesh.geometry.boundingBox.min.y*1000
 mesh.add(limbs);limbs.scale.setScalar(.001)
 // Limb lengths inherit body scale. Cancel it only for the tube radii.
 const scale=mesh.scale.x

 const standingHeight=10.5*scale+legRadius
 let settle=0
 const anchors=mesh.userData.anchors??=joints(mesh,i,placement)
 const sides=anchors.map(anchor=>({...anchor,angle:.42,bend:.28,swing:0,trail:0,next:4+Math.random()*9,gesture:0,reach:0,arm:cord(limbs,armRadius/scale),leg:cord(limbs,legRadius/scale,true)}))
 const direction=new V(),candidate=new V()
 let pause=2.5+Math.random()*6,steps=0,phase=0,elapsed=0,lift=0,panic=0
 let period=.55
 const start=new T.Quaternion(),target=new T.Quaternion(),axis=new V(0,1,0)
 let turning=0,turnTime=0,escaping=false
 let fallen=0,recovery=null,clock=0,rest=0
 const hull=mesh.geometry.attributes.position
 const support=new V(),vertex=new V()
 function rightSelf(body,dt,p){
  const r=recovery
  r.time+=dt
  const t=Math.min(1,r.time/r.duration)
  // Rock back for leverage, then roll over the lowest point of the hull.
  const progress=t<.18?-.055*Math.sin(t/.18*Math.PI):T.MathUtils.smootherstep(t,.18,1)
  const rotation=r.rotation.clone().slerp(r.goal,progress)
  support.set(0,-1,0).applyQuaternion(rotation.clone().invert())
  let floor=0
  for(let j=0;j<hull.count;j++)floor=Math.max(floor,vertex.fromBufferAttribute(hull,j).multiply(mesh.scale).dot(support))
  const next=r.p.clone().addScaledVector(r.roll,.008*Math.sin(Math.PI*t))
  next.y=floor+.0004
  body.setNextKinematicRotation(rotation)
  body.setNextKinematicTranslation(next)
  if(t===1){recovery=null;fallen=0;pause=1.7}
 }
 function plan(p,item,items){
  const forward=new V(0,0,1).applyQuaternion(mesh.quaternion)
  const yaw=Math.atan2(forward.x,forward.z)
  const limit=item.limitX
  period=.42+Math.random()*.24
  for(let trial=0;trial<24;trial++){
   let angle=Math.random()*tau
   if(!trial&&Math.random()<.5)angle=yaw+(Math.random()-.5)*1.3
   direction.set(Math.sin(angle),0,Math.cos(angle))
   const cycles=trial>15?1:2+Math.floor(Math.random()*3)
   candidate.copy(p).addScaledVector(direction,.021*cycles)
   if(Math.abs(candidate.x)>Math.max(limit,Math.abs(p.x)-.001)||Math.abs(candidate.z)>Math.max(item.limitZ,Math.abs(p.z)-.001))continue
   if(obstructed(item,p,direction,.021*cycles))continue
   start.copy(mesh.quaternion);target.setFromAxisAngle(axis,angle)
   turnTime=start.angleTo(target)/(3.5+Math.random()*1.6)
   turning=turnTime;steps=cycles;elapsed=0;phase=0;return
  }
  pause=.3
 }
 return (item,items,dt,drag,focus)=>{
  const {body,fibers}=item,p=mesh.position
  limbs.visible=fibers.visible
  const held=drag?.item===item
  clock+=dt
  const up=axis.clone().applyQuaternion(mesh.quaternion)
  const upright=up.y>.9986
  if(held){recovery=null;fallen=0}
  else if(!upright&&p.y<.065&&!recovery){
   fallen+=dt
   if(fallen>.48&&Math.abs(body.linvel().y)<.12){
    const rotation=mesh.quaternion.clone()
    const goal=new T.Quaternion().setFromUnitVectors(up,axis).multiply(rotation)
    const roll=new V(-up.x,0,-up.z).normalize()
    recovery={time:0,duration:reduced.matches?0.001:.72+.32*rotation.angleTo(goal),p:p.clone(),rotation,goal,roll}
    body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
   }
  }else if(!recovery)fallen=0
  if(recovery)rightSelf(body,dt,p)
  const grounded=p.y<item.height+.008&&upright
  if(!recovery&&!held&&grounded&&body.isDynamic()&&new V().copy(body.linvel()).length()<.016&&new V().copy(body.angvel()).length()<.65){
   body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
   body.setNextKinematicRotation(new T.Quaternion().setFromUnitVectors(up,axis).multiply(mesh.quaternion))
   body.setNextKinematicTranslation(new V(p.x,-mesh.geometry.boundingBox.min.y*mesh.scale.y,p.z))
  }
  const canWalk=!recovery&&limbs.visible&&!held&&focus!==mesh&&!reduced.matches&&grounded&&body.isKinematic()
  if(item.retreat&&!held&&grounded&&!recovery&&body.isKinematic()&&!reduced.matches){
   direction.copy(item.retreat);item.retreat=null
   // At the table edge, turn along it instead of walking out of view.
   const limit=item.limitX+.018
   if(Math.abs(p.x+direction.x*.042)>limit&&p.x*direction.x>0){
    direction.x=0;direction.z=p.z>0?-1:1
   }
   if(Math.abs(p.z+direction.z*.042)>item.limitZ+.014&&p.z*direction.z>0){
    direction.z=0;direction.x=p.x>0?-1:1
   }
   start.copy(mesh.quaternion)
   target.setFromAxisAngle(axis,Math.atan2(direction.x,direction.z))
   escaping=true;turning=0;elapsed=0;steps=2;phase=0;period=.39
  }else if(!canWalk){escaping=false;steps=turning=0;pause=2.5+Math.random()*5}
  else if(!steps&&(pause-=dt)<=0)plan(p,item,items)
  if(turning>0){
   turning=Math.max(0,turning-dt)
   const t=1-turning/turnTime
   body.setNextKinematicRotation(start.clone().slerp(target,T.MathUtils.smootherstep(t,0,1)))
   phase=tau*t*Math.max(1,Math.round(turnTime*2))
  }else if(steps){
   const delta=Math.min(dt,steps*period-elapsed)
   candidate.copy(p).addScaledVector(direction,.021*delta/period)
   if(obstructed(item,p,direction,Math.min(.019,.021*(steps-elapsed/period)))){
    // A neighbor entered the path after planning. Turn onto a free path.
    steps=0;escaping=false;pause=Math.random()*.16
   }else{
    if(escaping){
     const pivot=T.MathUtils.smootherstep(elapsed+delta,.09,.55)
     body.setNextKinematicRotation(start.clone().slerp(target,pivot))
    }
    body.setNextKinematicTranslation(candidate)
    elapsed+=delta;phase=tau*elapsed/period
    if(elapsed>=steps*period-1e-6){escaping=false;steps=0;pause=direction.z<0?1.2+Math.random()*2.1:4+Math.random()*8}
   }
  }
  const walk=steps?Math.sin(phase):0
  const lifted=held&&!drag.turn&&p.y>drag.startY+.003
  panic=T.MathUtils.damp(panic,lifted?1:0,lifted?16:24,dt)
  const wriggle=reduced.matches?0:panic
  const beat=clock*(i?15:13)+.68*Math.sin(clock*4.1)
  const height=limbs.visible?standingHeight*T.MathUtils.smoothstep(up.y,.82,1):0
  lift=T.MathUtils.damp(lift,height,17,dt)
  if(!limbs.visible)return
  rest=T.MathUtils.damp(rest,canWalk&&!steps?1:0,6,dt)
  const moving=held||steps>0||recovery||!body.isKinematic()||Math.abs(lift-height)>.03||panic>.01||
    (canWalk&&sides.some(j=>clock>=j.next||clock<j.gesture+(j.duration||0)))
  const shift=moving?rest*Math.sin(clock*2.1):0
  const bob=1.65*walk*walk-.85*shift*shift
  const m=mesh.matrix.elements
  m[13]+=(lift+bob)*.001
  const bottom=grounded&&!held?Math.max(base-2,(m[13]*1000-legRadius)/Math.hypot(m[4],m[5],m[6])):base+10.5

  if(moving)settle=.55
  else if(settle<=0)return false
  else settle-=dt
  for(const joint of sides){
   const {sign:s,arm,leg,x,hip,shoulder}=joint
   const step=s*walk
   // Keep the planted foot still while the body travels half a stride.
   const t=(phase/tau+(s<0?.5:0)+.25)%1
   const swing=steps&&!turning?(t<.5?5.25-21*t:10.5*T.MathUtils.smootherstep(t,.5,1)-5.25):0
   const rise=steps&&t>.5?Math.sin((t-.5)*tau)**2*4:0
   const kick=wriggle*(.5+.5*s*Math.sin(beat*1.17))
   const foot=new V(x+s*(kick*4+wriggle*2),-bottom+rise+kick*7, -1+swing+kick*12-wriggle*4)
   const toe=foot.clone().add(new V(0,kick*2,7))
   leg(hip,foot,toe)
   // Each wrist follows its shoulder with a short delay.
   if(clock>joint.next){
    joint.gesture=clock
    joint.duration=.85+Math.random()*1.2
    joint.reach=.38+Math.random()*1.6
    joint.next=clock+joint.duration+8+Math.random()*12
   }
   const tArm=(clock-joint.gesture)/(joint.duration||1)
   const wave=rest*joint.reach*Math.sin(Math.PI*Math.min(1,tArm))**2
   const sway=shift*.17*Math.sin(clock*2.45+s*1.6)
   const flap=s*wriggle*Math.sin(beat)
   const angle=.44+sway+wave+step*.21+panic*1.6+flap*.93
   joint.angle=T.MathUtils.damp(joint.angle,angle,panic>.1?35:14,dt)
   joint.bend=T.MathUtils.damp(joint.bend,joint.angle-.24+wave*.43+flap*.82,panic>.1?25:8,dt)
   joint.swing=T.MathUtils.damp(joint.swing,.73*step+.18*sway+flap*.3,18,dt)
   joint.trail=T.MathUtils.damp(joint.trail,joint.swing+wave*.25,10,dt)
   function segment(length,a,z){
    const plane=length*Math.cos(z)
    return new V(s*plane*Math.sin(a),-plane*Math.cos(a),length*Math.sin(z))
   }
   const elbow=shoulder.clone().add(segment(9,joint.angle,.4+joint.swing))
   const hand=elbow.clone().add(segment(7,joint.bend,.24+joint.trail))
   arm(shoulder,elbow,hand)
  }
  return true
 }
}
