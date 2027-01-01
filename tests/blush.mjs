import assert from "node:assert/strict"
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {savory} from '../viewer/savory.js'
import {harvest} from '../viewer/harvest.js'
import {market} from '../viewer/market.js'
globalThis.matchMedia=()=>({matches:false})
import {face} from '../viewer/faces.js'
const source=readFileSync(new URL('../viewer/studio.js',import.meta.url),'utf8')
const catalog=[...source.split('const species=[')[1].split('...savory')[0].matchAll(/\['([^']+)','([^']+)','([^']+)',([.\d]+)/g)].map(m=>m.slice(1)).concat(savory,harvest,market)
for(const [id,[name,file,,scale,placement]] of catalog.entries()){
 if(id%3!==Number(process.argv[2]??id%3))continue
 const data=readFileSync(new URL('../sources/'+file+'.bin',import.meta.url))
 const n=data.readUInt32LE(4),f=data.readUInt32LE(8)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(data.buffer,data.byteOffset+16,n*3),3))
 g.setIndex(new T.BufferAttribute(new Uint32Array(data.buffer,data.byteOffset+16+n*24,f*3),1))
 g.computeBoundingBox()
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial())
 const animate=face(mesh,id,placement)
 const marks=mesh.getObjectByName('blush')
 const count=new T.CapsuleGeometry(1,1,4,8).attributes.position.count
 assert.equal(marks?.geometry.attributes.position.count,6*count,name)
 assert.ok(marks.geometry.attributes.position.array.every(Number.isFinite),name)
 const lids=mesh.getObjectsByProperty('name','happy lid')
 assert.equal(lids.length,2,name)
 const start=performance.now()
 function check(active){
  assert.equal(marks.visible,active,name)
  for(const lid of lids)assert.equal(lid.visible,active,name)
 }
 check(false)
 for(let t=0;t<1500;t+=30){
  animate(start+t,false,false,0,start+720)
  if(t===300)check(true)
 }
 check(false)
 animate(start+1500,true,false,0,start+2000)
 check(false)
 console.log(name)
}
