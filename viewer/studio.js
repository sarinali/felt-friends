import {modelLink} from './model-link.js'
import walnutUrl from './walnut.jpg?inline'
import {FrameGuard} from './performance.js'
import {savory} from './savory.js'
import {market} from './market.js'
import {harvest} from './harvest.js'
import {indexBodies} from './proximity.js'
import {walker} from "./walk.js"
import {face} from './faces.js'
import {backdrop} from './backdrop.js'
import {unpack} from './wool.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
const $=s=>document.querySelector(s),canvas=$('canvas'),V=T.Vector3
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.012,20)
scene.background=new T.Color(0xf7f6f4)
const items=[]
let paused=false,editing=null
const pause=$('#pause')
pause.onclick=()=>{
 paused=!paused
 pause.setAttribute('aria-pressed',String(paused))
 pause.title=paused?'Resume movement':'Pause movement'
 dirty=true
}
function setName(o,name){
 o.tag?.remove()
 o.tag=null
 if(!name)return
 const tag=document.createElement('span')
 tag.className='tag'
 tag.textContent=name
 document.body.append(tag)
 o.tag=tag
}
function placeTag(o,tag){
 const box=o.mesh.geometry.boundingBox.clone().applyMatrix4(o.mesh.matrixWorld)
 const top=box.getCenter(new V())
 top.y=box.max.y
 top.project(cam)
 tag.hidden=Math.abs(top.z)>1
 const editor=tag===editing?.panel
 const x=(1+top.x)*innerWidth/2
 tag.style.left=(editor?T.MathUtils.clamp(x,112,innerWidth-112):x)+'px'
 tag.style.top=Math.max(editor?100:40,(1-top.y)*innerHeight/2-8)+'px'
}
function editName(o){
 editing?.finish()
 const [title,slug]=species[o.id]
 const panel=document.createElement('div')
 panel.className='tag model-editor'
 const input=document.createElement('input')
 input.placeholder='Name'
 input.maxLength=20
 input.setAttribute('aria-label','Name for '+title)
 const previous=o.tag?.textContent||''
 input.value=previous
 const model=modelLink(slug)
 const link=document.createElement('a')
 link.href=model.href
 link.target='_blank'
 link.rel='noopener noreferrer'
 link.textContent=model.label+' ↗'
 link.title='Open the Blender file for '+title+' on GitHub in a new tab'
 panel.append(input,link)
 if(o.tag)o.tag.hidden=true
 editing={item:o,panel,finish}
 document.body.append(panel)
 placeTag(o,panel)
 input.select()
 function finish(cancel=false){
  if(editing?.panel!==panel)return
  const name=cancel?previous:input.value.trim()
  editing=null
  panel.remove()
  setName(o,name)
  if(!cancel)try{localStorage.setItem('felt.name.'+slug,name)}catch{}
  dirty=true
 }
 panel.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape')finish(true)
  else if(e.key==='Enter'&&e.target===input)finish()
 }
 // Keep the link alive as focus moves off the input, including in Safari.
 link.onpointerdown=()=>link.focus({preventScroll:true})
 panel.onfocusout=e=>{
  if(!panel.contains(e.relatedTarget))finish()
 }
}
let focusItem=null,dirty=true
const halfRoom=.415
let yaw=0,tilt=.155,zoom=1,maxZoom=1.8,drag
const target=new V(0,.043,0)
function camera(){
 dirty=true
 const {columns,rows}=layout()
 const tallest=Math.max(.086,...items.map(o=>o.size.y))
 const focus=items.find(o=>o.mesh===focusItem)
 const baseRadius=(focus?Math.max(.448,.326/cam.aspect,5.6*focus.size.y,5.6*focus.size.x/cam.aspect):Math.max(2.65*tallest,.448+(rows-1)*.247+Math.max(0,rows-2)*.067,(columns*.258+.07)/cam.aspect+.07*(rows-1)))
 maxZoom=focusItem?1.8:Math.max(1.8,(.65+2.9/Math.min(1,cam.aspect))/baseRadius)
 const radius=baseRadius*zoom
 if(focusItem)target.copy(focusItem.position)
 else target.set(0,tallest/2,Math.max(0,rows-2)*.012)
 cam.position.setFromSphericalCoords(radius,Math.PI/2-tilt,yaw).add(target)
 cam.lookAt(target);cam.updateMatrixWorld()
}
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 renderer.setSize(innerWidth,innerHeight);camera()
}
window.onresize=resize;resize()
const key=new T.DirectionalLight(),rim=new T.DirectionalLight(),fill=new T.HemisphereLight(0xfffbf6,0xe5d5cd,1.32)
scene.add(key,rim,fill)
key.castShadow=true
Object.assign(key.shadow.camera,{left:-.62,right:.62,bottom:-.39,top:.65,near:.02,far:2})
key.shadow.camera.updateProjectionMatrix()
key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.00038;key.shadow.radius=2
// Fade the distant planks into the backdrop before the camera's far clip.
const wood=new T.TextureLoader().load(walnutUrl,()=>{dirty=true})
wood.colorSpace=T.SRGBColorSpace
wood.wrapS=wood.wrapT=T.RepeatWrapping
wood.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
wood.repeat.set(40/.96,40/.64)
wood.rotation=.39
wood.center.set(.5,.5)
const walnut=new T.MeshStandardMaterial({map:wood,color:0xd5d4da,roughness:.75,transparent:true})
walnut.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float distanceToFloor=length(vViewPosition);
  diffuseColor.a*=1.-smoothstep(.58,1.,distanceToFloor/roomFade);
  #include <opaque_fragment>
 `)
 shader.fragmentShader='uniform float roomFade;\n'+shader.fragmentShader
 shader.uniforms.roomFade=roomFade
}
const roomFade={value:5}
const floor=new T.Mesh(new T.PlaneGeometry(40,40,128,128),walnut)
floor.rotation.x=-Math.PI/2
floor.renderOrder=-5
floor.receiveShadow=true
floor.onBeforeRender=()=>{roomFade.value=Math.min(18,cam.position.length()*2+2)}
scene.add(floor)
const shade=document.createElement('canvas');shade.width=shade.height=256
const g=shade.getContext('2d'),gradient=g.createRadialGradient(128,128,0,128,128,128)
for(const [k,c] of [[0,.94],[.24,.68],[.5,.2],[.8,.04],[1,0]])gradient.addColorStop(k,'rgba(51,29,23,'+c+')')
g.fillStyle=gradient;g.fillRect(0,0,256,256)
const shadeMap=new T.CanvasTexture(shade)
const plate=backdrop();scene.add(plate)
key.position.set(-.42,.31,.22).multiplyScalar(2);key.color.set(0xffe0bc);key.intensity=3.55
rim.position.set(.22,.15,-.43);rim.color.set(0xffbe7b);rim.intensity=4.35
fill.intensity=.29;scene.background.set(0x131716)
const species=[
 ['Apple','wool0','#ef7761',.88],
 ['Onion','wool1','#dca274',.93],
 ['Lemon','lemon','#ffda58',.76],
 ['Banana','banana','#ffe599',1.18],
 ['Dragon fruit','dragon','#f779ab',1.08],
 ['Mango','ripe-mango','#f69342',.98],
 ['Orange','orange2','#ff851c',.88],
 ['Strawberry','berry3','#ff4958',.54],
 ['Avocado','avocado-scan','#83ac51',1],
 ['Peach','ripe-peach','#ff9a88',.82],
 ['Grapes','grapes1','#ad8ad7',1.1],
 ['Pineapple','pineapple1','#edb63f',1.73],
 ['Coconut','coconut0','#ab7553',1.1],
 ['Watermelon','watermelon-slice','#ff6a68',1.33],
 ['Cantaloupe','cantaloupe-half','#ffa35c',1.28],
 ['Honeydew','honeydew-melon','#b9db8a',1.28],
 ['Papaya','papaya-half','#ff843d',1.28],
 ...savory,...harvest,...market
]
let world
async function character(id){

 const [,file,,build]=species[id]
 const response=await fetch('/sources/'+file+'.bin')
 if(!response.ok)throw Error(file)
 const {geometry,fibers,felt}=unpack(await response.arrayBuffer(),key,rim,fill)
 const mesh=new T.Mesh(geometry,felt)
 mesh.add(fibers);mesh.castShadow=mesh.receiveShadow=true
 const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetUnits:-2}))
 shadow.rotation.x=-Math.PI/2
 const height=-geometry.boundingBox.min.y*build
 const size=geometry.boundingBox.getSize(new V()).multiplyScalar(build)
 const item={id,size,fullCount:fibers.geometry.instanceCount,near:[],radius:Math.max(size.x,size.z)*.5,mesh,shadow,fibers,height,animate:face(mesh,id,species[id][4])}
 mesh.scale.setScalar(build);mesh.matrixAutoUpdate=false

 try{setName(item,localStorage.getItem("felt.name."+file))}catch{}
 return item
}
// Sample the wool surface once at load time. Include the lowest point
// so the collision shape rests at the same height as the walking model.
function produceHull(o){
 const pos=o.mesh.geometry.attributes.position
 const points=[],v=new V()
 let bottom=0
 const stride=Math.max(1,Math.floor(pos.count/640))
 for(let j=0;j<pos.count;j++){
  if(pos.getY(j)<pos.getY(bottom))bottom=j
  if(j%stride===0)points.push(...v.fromBufferAttribute(pos,j).multiply(o.mesh.scale).toArray())
 }
 points.push(...v.fromBufferAttribute(pos,bottom).multiply(o.mesh.scale).toArray())
 return R.ColliderDesc.convexHull(new Float32Array(points))
}
function layout(){
 const columns=Math.min(items.length>24?7:6,items.length||1)
 return {columns,rows:Math.max(1,Math.ceil(items.length/columns))}
}
function arrange(){
 contacts.clear()
 focusItem=null;zoom=1;drag=null
 const {columns,rows}=layout()
 tilt=[0,.25,.52,.7,.76,.82,.86,.89,.92,.95][rows]
 items.sort((a,b)=>a.id-b.id)
 // Keep a gap between wide neighbors and center each row on the table.
 for(let start=0;start<items.length;start+=columns){
  const line=items.slice(start,start+columns)
  let x=0
  for(const o of line){
   const slot=Math.max(.108,o.size.x+.014)
   o.home=x+slot/2
   x+=slot
  }
  for(const o of line)o.home-=x/2
 }
 const reach=Math.max(.078,...items.map(o=>Math.abs(o.home)+.018))
 items.forEach((o,j)=>{
  const {mesh,body,height,id}=o
  const row=Math.floor(j/columns)
  o.limitX=Math.min(.35,reach)
  o.limitZ=Math.min(.358,Math.max(.079,(rows-1)*.0815+.03))
  o.fibers.geometry.instanceCount=Math.min(o.fullCount,Math.floor(490000/items.length))
  mesh.position.set(o.home,height,(row-(rows-1)/2)*(rows>5?.70/(rows-1):.163));mesh.quaternion.identity()
  body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
  body.setTranslation(mesh.position,true);body.setRotation(mesh.quaternion,true)
  body.setNextKinematicTranslation(mesh.position);body.setNextKinematicRotation(mesh.quaternion)
  Object.assign(o,{ready:false,walk:walker(mesh,id,species[id][5]),compression:0,speed:0,vy:0,retreat:null,joyUntil:0,hurtUntil:0,dropped:false})
 })
 camera()
}
let loading=false
const guard=new FrameGuard(g=>{
 const blocked=g.state==='blocked'
 if(g.fps)$('#picker').dataset.fps=g.fps
 $('#picker').dataset.mode=g.state
 $('#meter').textContent=blocked?
  'Additions paused at '+g.fps+' fps. Remove a character or retest.':
  g.state==='retesting'?'Checking speed…':g.state==='loading'?'Loading…':''
 $('#retest').hidden=!blocked
 for(const b of $('nav').children)b.disabled=!g.allowsAdd&&b.getAttribute('aria-pressed')!=='true'
})
$('#retest').onclick=()=>guard.check(items.length)
function release(o){
 if(editing?.item===o)editing.finish()
 o.tag?.remove()
 const geometries=new Set(),materials=new Set()
 for(const root of [o.mesh,o.shadow])root.traverse(node=>{
  if(node.isInstancedMesh){node.dispose();return}
  if(node.geometry)geometries.add(node.geometry)
  if(node.material)materials.add(node.material)
 })
 for(const resource of [...geometries,...materials])resource.dispose()
}
async function toggle(id,button,initial=false){
 const current=items.find(o=>o.id===id)
 if(!current&&!initial&&(loading||!guard.allowsAdd))return
 if(!current&&!initial){
  loading=true;guard.beginLoad()
  button.setAttribute('aria-busy','true')
 }
 try{
  if(current){
   world.removeRigidBody(current.body);scene.remove(current.mesh,current.shadow)
   items.splice(items.indexOf(current),1);release(current)
  }else{
   const o=await character(id)
   const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setCcdEnabled(true).setLinearDamping(.75).setAngularDamping(1.45))
   const r=({18:.045,19:.025,22:.033,23:.028,24:.018})[id]??[.037,.0315,.026,.026,.036][id]??Math.min(o.radius*.94,o.height*.94)
   const collider=market.includes(species[id])?produceHull(o):species[id][1]==="ginger"?R.ColliderDesc.roundCuboid(.007,.032,.002,.008):(id===29||id===31)?R.ColliderDesc.roundCuboid(.029*species[id][3]/.92,.030*species[id][3]/.92,.002,.008):id===3?R.ColliderDesc.roundCuboid(.031,.005,.002,.011).setTranslation(0,.016-o.height,0):R.ColliderDesc.ball(r).setTranslation(0,r-o.height,0)
   o.collider=world.createCollider(collider.setFriction(.85).setRestitution(.16).setMass(.065),body)
   o.body=body;scene.add(o.mesh,o.shadow);items.push(o)
  }
  arrange()
  button.setAttribute('aria-pressed',String(!current))
  $('#status').textContent=items.length?'':'Choose a fruit to start'
 }catch(e){console.error(e);$('#status').textContent='Could not load '+species[id][0]+'. Try again.'}
 finally{
  button.removeAttribute('aria-busy')
  if(!current&&!initial)loading=false
  if(!initial&&!loading)guard.check(items.length)
 }
}
async function init(){
 await R.init();setupWorld()
 const controls=species.map(([name,,color],id)=>{
  const b=document.createElement('button')
  b.style.setProperty('--fruit',color)
  b.textContent=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed','false')
  b.disabled=true;b.onclick=()=>toggle(id,b)
  $('nav').append(b);return b
 })
 await Promise.all([toggle(0,controls[0],true),toggle(1,controls[1],true)])
 guard.check(items.length)
 $('#loading').remove()
 const visibility=()=>{guard.reset();dirty=true;last=performance.now();renderer.setAnimationLoop(document.hidden?null:tick)}
 document.addEventListener('visibilitychange',visibility)
 visibility()
}
const caster=new T.Raycaster(),pointer=new T.Vector2()
function cast(e){
 pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);caster.setFromCamera(pointer,cam)
 return caster.ray
}
// Require travel on the same character. A stationary pointer or a tap
// does not count. Use the physics shapes for inexpensive hover tests.
let stroke=null
function strokeOver(e){
 if(!world||editing||e.shiftKey||e.buttons)return
 const ray=cast(e)
 const probe=new R.Ray(ray.origin,ray.direction)
 let item,nearest=Infinity
 for(const o of items){
  const t=o.collider.castRay(probe,10,true)
  if(t>=0&&t<nearest){nearest=t;item=o}
 }
 const now=performance.now()
 if(!item){stroke=null;return}
 if(stroke?.item!==item||now-stroke.time>300){
  stroke={item,x:e.clientX,y:e.clientY,time:now}
  return
 }
 stroke.time=now
 if(Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)<12)return
 stroke.x=e.clientX;stroke.y=e.clientY
 item.petUntil=now+720
 dirty=true
}
let cursor=null
canvas.addEventListener('pointermove',e=>{cursor={clientX:e.clientX,clientY:e.clientY}})
canvas.onpointerleave=()=>{stroke=null;cursor=null}
document.addEventListener('keydown',e=>{
 if(!e.shiftKey||e.code!=='KeyD'||e.altKey||e.ctrlKey||e.metaKey||e.repeat||editing||drag||!cursor)return
 cast(cursor)
 const hit=caster.intersectObjects(items.map(o=>o.mesh),false)[0]
 const item=items.find(o=>o.mesh===hit?.object)
 if(!item)return
 const {mesh,body}=item
 mesh.rotateOnWorldAxis(new V(0,1,0),Math.PI/4)
 body.setRotation(mesh.quaternion,true)
 if(body.isKinematic())body.setNextKinematicRotation(mesh.quaternion)
 mesh.updateMatrix()
 dirty=true
})
canvas.ondblclick=e=>{

 cast(e)
 const hit=caster.intersectObjects(items.map(o=>o.mesh),false)[0]
 if(hit&&!e.shiftKey)return editName(items.find(o=>o.mesh===hit.object))
 focusItem=hit?.object===focusItem?null:hit?.object||null
 zoom=focusItem?.45:1
 tilt=focusItem?.155:[0,.25,.52,.7,.76,.82,.86,.89,.92,.95][layout().rows]
 for(const o of items)o.fibers.geometry.instanceCount=focusItem===o.mesh?o.fullCount:Math.min(o.fullCount,Math.floor(490000/items.length))
 camera()
}
canvas.onpointerdown=e=>{
 if(!world||!items.length)return

 canvas.setPointerCapture(e.pointerId)
 cast(e)
 const hit=caster.intersectObjects(items.map(o=>o.mesh),false)[0]
 const item=items.find(o=>o.mesh===hit?.object)
 stroke=null
 drag={startX:e.clientX,startScreenY:e.clientY,travel:0,x:e.clientX,y:e.clientY,item,turn:e.shiftKey}
 if(!item||paused)return
 const {body,mesh}=item
 body.setBodyType(R.RigidBodyType.KinematicPositionBased,true)
 drag.startY=mesh.position.y;drag.dist=hit.distance;drag.offset=mesh.position.clone().sub(hit.point)
}
function move(e){
 if(!drag)return strokeOver(e)
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY
 drag.travel+=Math.hypot(dx,dy)
 if(!drag.item){yaw-=dx*.007;tilt=T.MathUtils.clamp(tilt+dy*.006,.07,1.42);camera();return}
 const {body,mesh}=drag.item
 // A short sideways rub stays on the surface. Moving vertically or
 // crossing the outline commits to the existing lift and drag gesture.
 if(!drag.turn&&!drag.moving&&e.type==='pointermove'){
  const across=Math.abs(e.clientX-drag.startX),up=Math.abs(e.clientY-drag.startScreenY)
  if(drag.travel<5)return
  if(up<18&&across>=up||paused||drag.rubbing&&up<24){
   cast(e)
   if(caster.intersectObject(mesh,false).length){
    if(drag.travel>=10){
     drag.rubbing=true
     drag.item.petUntil=performance.now()+720
     dirty=true
    }
    return
   }
  }
  drag.moving=true
  drag.item.petUntil=0
 }
 if(paused)return
 if(drag.turn){
 mesh.rotateOnWorldAxis(new V(0,1,0),dx*.014)
 mesh.rotateOnWorldAxis(new V(1,0,0).applyQuaternion(cam.quaternion),dy*.014)
 body.setNextKinematicRotation(mesh.quaternion)
 }else{
 const p=cast(e).at(drag.dist,new V()).add(drag.offset)
 p.clamp(new V(-.358,drag.item.height,-.358),new V(.358,.27,.358))
 body.setNextKinematicTranslation(p)
 }
}
canvas.onpointermove=move
canvas.onwheel=e=>{
 e.preventDefault()
 if(drag?.item){drag.travel+=10;drag.dist=T.MathUtils.clamp(drag.dist+e.deltaY*.00022,.12,.95);move(e)}
 else{zoom=T.MathUtils.clamp(zoom*Math.exp(e.deltaY*.0012),.31,maxZoom);camera()}
}
canvas.onpointerup=()=>{
 if(drag?.rubbing&&!drag.moving){drag=null;return}
 if(drag?.item&&!drag.turn&&drag.travel<5){
  drag.item.joyUntil=performance.now()+1350
  drag.item.hurtUntil=0
  drag=null
 }
}
canvas.onlostpointercapture=()=>{
 if(paused){drag=null;return}
 if(drag?.item){
 drag.item.dropped=!drag.turn&&drag.item.mesh.position.y>drag.startY+.003
 const b=drag.item.body
 b.setBodyType(R.RigidBodyType.Dynamic,true);b.setLinvel(new V(),true);b.setAngvel(new V(),true)
 b.wakeUp()
 }
 drag=null
}
// Damped deformation on the visual mesh and its child fibers, in table coordinates.
function soften(item,dt,ms){
 const {mesh,body,fibers}=item
 const held=drag?.item===item&&!drag.turn
 const vy=body.linvel().y
 if(!held&&item.vy<-.3&&vy>-.14&&mesh.position.y<.061){
  if(item.dropped){item.hurtUntil=ms+720;item.dropped=false}
  item.speed+=Math.min(4,-item.vy*2.8)
 }
 item.vy=vy
 const goal=held?-.058:0
 for(let t=dt;t>0;t-=.004){
  const h=Math.min(.004,t)
  item.speed+=((goal-item.compression)*840-32*item.speed)*h
  item.compression+=item.speed*h
 }
 const squash=fibers.visible?T.MathUtils.clamp(item.compression,-.085,.15):0
 const width=1/Math.sqrt(1-squash)
 mesh.updateMatrix()
 const m=mesh.matrix.elements
 for(let j=0;j<12;j++)m[j]*=j%4===1?1-squash:width
 if(mesh.position.y<item.height+.016)m[13]-=squash*item.height
 mesh.matrixWorldNeedsUpdate=true
}
// Rapier resolves dynamic contacts. Walking bodies are kinematic, so
// separate those pairs explicitly and trigger one reaction per contact.
let contacts=new Set()
function bumps(ms){
 const active=new Set()
 indexBodies(items)
 for(const a of items)for(const b of a.near){
  if(a.id>=b.id)continue
  const key=a.id*species.length+b.id
  const hit=a.collider.contactCollider(b.collider,contacts.has(key)?.004:.0008)
  if(!hit)continue
  active.add(key)
  const push=new V().subVectors(b.location,a.location)
  push.y=0
  if(push.lengthSq()<1e-9)push.x=1
  push.normalize()
  if(!contacts.has(key))for(const o of [a,b]){
   o.hurtUntil=ms+760;o.joyUntil=0
   o.retreat=push.clone().multiplyScalar(o===a?-1:1)
  }
  if(hit.distance>.001)continue
  push.multiplyScalar(Math.min(.012,Math.max(.0015,.002-hit.distance)))
  for(const o of [a,b]){
   if(!o.body.isKinematic()||drag?.item===o)continue
   const pos=new V().copy(o.body.translation()).addScaledVector(push,o===a?-1:1)
   pos.x=T.MathUtils.clamp(pos.x,-.358,.358);pos.z=T.MathUtils.clamp(pos.z,-.358,.358)
   o.body.setNextKinematicTranslation(pos)
  }
 }
 contacts=active
}
let last=0,acc=0,wasMoving=true
function tick(ms){
 if(!guard.checking&&!dirty&&!drag&&!wasMoving&&ms-last<40)return
 let moving=!!drag
 const dt=Math.min(.05,Math.max(0,ms-last)/1000);const frozen=paused||editing!==null;if(!frozen)acc+=dt;last=ms
 if(!moving&&!wasMoving&&!dirty&&items.every(o=>o.body.isKinematic()&&!o.retreat))acc=0
 while(acc>=world.timestep){for(const o of items)o.vy=Math.min(o.vy,o.body.linvel().y);world.step();bumps(ms);acc-=world.timestep}
 for(const {body,mesh} of items){mesh.position.copy(body.translation());mesh.quaternion.copy(body.rotation())}
 items.forEach(({mesh,shadow},i)=>{
 const update=!frozen||!items[i].ready
 if(update)soften(items[i],dt,ms)
 const expression=items[i].animate?.(ms,drag?.item===items[i] && !drag.turn && mesh.position.y>drag.startY+.003,ms<items[i].hurtUntil,items[i].joyUntil,items[i].petUntil)
 const motion=update&&items[i].walk?.(items[i],items,frozen?0:dt,drag,focusItem)
 items[i].ready=true
 if(expression||motion||Math.abs(items[i].compression)>.0001)moving=true
 const p=mesh.position,h=Math.max(0,p.y-items[i].height)
 shadow.position.set(p.x,.0002,p.z)
 shadow.scale.setScalar((.048+2.3*items[i].radius)+h*.6)
 shadow.material.color.set(0x201723);shadow.material.opacity=.96/(1+33*h)
 })
 const draw=moving||wasMoving||dirty||guard.checking
 guard.frame(ms,draw)
 if(draw){
  if(focusItem&&!drag)camera()
  renderer.render(scene,cam)
  for(const o of items){
   const tag=editing?.item===o?editing.panel:o.tag
   if(tag)placeTag(o,tag)
  }
  dirty=false
 }
 wasMoving=moving
}
init().catch(e=>{console.error(e);$('#status').textContent='Could not load the studio.'})

function setupWorld(){
 world=new R.World({x:0,y:-9.81,z:0})
 world.timestep=1/120
 world.createCollider(R.ColliderDesc.cuboid(.6,.025,.6).setTranslation(0,-.025,0).setFriction(.85))
 for(const s of [-1,1]){
 world.createCollider(R.ColliderDesc.cuboid(.01,.3,.45).setTranslation(s*(halfRoom+.01),.2,0))
 world.createCollider(R.ColliderDesc.cuboid(.45,.3,.01).setTranslation(0,.2,s*(halfRoom+.01)))
 }
}
import credits from './produce-credits.json'
$('#picker').addEventListener('selection',({detail})=>{
 const rows=credits.filter(([name])=>detail.includes(name))
 const panel=$('#credit')
 panel.hidden=!rows.length
 panel.replaceChildren()
 function link(label,url){
  const a=document.createElement('a')
  a.href=url;a.textContent=label;a.target='_blank';a.rel='noopener';a.style.color='inherit'
  return a
 }
 for(const [name,url,artist,license] of rows){
  const row=document.createElement('div')
  row.append(link(name,url),' by '+artist+' · ',link(license,license==='CC0'?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/by/4.0/'))
  panel.append(row)
 }
 if(rows.some(r=>r[3]!=='CC0'))panel.append('CC BY models optimized by paprika3D. ')
 panel.append('Remeshed, felted and animated.')
})
