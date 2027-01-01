import {species as catalog} from '../viewer/catalog.ts'
// Extract the viewer's resting pose in world space, with the body centered at the feet.
import {readFileSync,writeFileSync} from 'node:fs'
import * as T from 'three'
import {face} from '../viewer/faces.ts'
globalThis.matchMedia=()=>({matches:true})
const {walker}=await import('../viewer/walk.ts')
const result=[]
for(const [id,[name,file,color,scale,features,anchors]] of catalog.entries()){
 const data=readFileSync(new URL('../sources/'+file+'.bin',import.meta.url))
 const n=data.readUInt32LE(4),f=data.readUInt32LE(8)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(data.buffer,data.byteOffset+16,n*3),3))
 g.setIndex(new T.BufferAttribute(new Uint32Array(data.buffer,data.byteOffset+16+n*24,f*3),1))
 g.computeBoundingBox()
 const mesh=new T.Mesh(g)
 face(mesh,id,features)(performance.now())
 mesh.scale.setScalar(+scale)
 mesh.matrixAutoUpdate=false
 const height=-g.boundingBox.min.y*scale
 mesh.position.y=height
 const walk=walker(mesh,id,anchors)
 const item={height,body:{isDynamic:()=>false,isKinematic:()=>true},fibers:{visible:true}}
 for(const dt of [.12,.19,.14]){
  mesh.updateMatrix()
  walk(item,[item],dt,null,mesh)
 }
 mesh.updateMatrixWorld(true)
 const parts={}
 mesh.traverseVisible(o=>{
  if(!o.isMesh||o===mesh)return
  const key=o.parent.name==='limbs'?'Limbs':o.material.roughness<.5?'Eyes':'Smile'
  const {points,triangles}=parts[key]??={points:[],triangles:[]}
  const offset=points.length/3
  const pos=o.geometry.attributes.position.clone().applyMatrix4(o.matrixWorld)
  points.push(...pos.array)
  for(const i of o.geometry.index?.array??Array.from({length:pos.count},(_,j)=>j))triangles.push(offset+i)
 })
 if(Object.keys(parts).length!==3)throw Error(name)
 result.push({name,file,color,scale:+scale,height:mesh.matrix.elements[13],parts})
}
writeFileSync(process.argv[2],JSON.stringify(result))
