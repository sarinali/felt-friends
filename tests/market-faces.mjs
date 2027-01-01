globalThis.matchMedia=()=>({matches:false})
import {market} from '../viewer/market.js'
import {face} from '../viewer/faces.js'
import {unpack} from '../viewer/wool.js'
import {Mesh,DirectionalLight} from 'three'
import {readFileSync} from 'node:fs'
for(const [name,slug,,,placement] of market){
 if(process.argv.length>2 && !process.argv.includes(slug))continue
 const {geometry,felt}=unpack(readFileSync('sources/'+slug+'.bin').buffer,new DirectionalLight(),new DirectionalLight())
 const mesh=new Mesh(geometry,felt)
 try{
  const animate=face(mesh,38+market.findIndex(row=>row[0]===name),placement)
  const start=performance.now()
  for(let t=0;t<16000;t+=50){
   animate(start+t,t<1000,t>=1000&&t<2000,start+3500)
   mesh.updateMatrixWorld()
   mesh.traverse(node=>{if(!node.matrixWorld.elements.every(Number.isFinite))throw Error("Invalid face transform")})
  }
  console.log(name,"passed")
 }
 catch(e){console.error(name,e.message);process.exitCode=1}
}
