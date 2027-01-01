import {alignBody} from "../viewer/upright.ts"
import {species as catalog} from '../viewer/catalog.ts'
import {insetJoint} from "../viewer/joints.ts"
import assert from "node:assert/strict"
import * as T from 'three'
import {readFileSync} from 'node:fs'
globalThis.matchMedia=()=>({matches:false})
const {joints}=await import('../viewer/walk.ts')
for(const [id,[name,file,,scale,,placement]] of catalog.entries()){
 const data=readFileSync(new URL('../sources/'+file+'.bin',import.meta.url))
 const n=data.readUInt32LE(4),f=data.readUInt32LE(8)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(data.buffer,data.byteOffset+16,n*3),3))
 g.setIndex(new T.BufferAttribute(new Uint32Array(data.buffer,data.byteOffset+16+n*24,f*3),1))
 alignBody(file,g,new Int16Array())
 g.computeBoundingBox()
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}))
 mesh.scale.setScalar(+scale)
 for(const j of joints(mesh,id,placement)){
  if(name==="Zucchini")assert.equal(j.x,j.sign*3.2)
  if(name==="Lettuce"||name==="Zucchini"){
   assert.equal(j.hip.x,j.x)
   assert.equal(j.hip.z,-1)
  }
  for(const key of ['hip','shoulder']){
   const radius=(key==="hip"?1.45:1.25)/scale
   assert.deepEqual(insetJoint(g,j[key],radius),j[key],name+" "+j.sign+" "+key)
   // Overlapping leaves can give an even number of intersections inside the body.
   if(name==="Cauliflower"||name==="Lettuce")continue
   const p=j[key].clone().multiplyScalar(.001)
   const ray=new T.Raycaster(p,new T.Vector3(.37,.18,.91).normalize())
   const hits=ray.intersectObject(mesh)
   assert.equal(hits.length%2,1,name+" "+j.sign+" "+key)
  }
 }
}
assert.ok(catalog.length>=58)
console.log("Checked",catalog.length*4,"joint anchors")
