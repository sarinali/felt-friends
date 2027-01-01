import fs from 'node:fs';import * as T from 'three';import {unpack} from '../viewer/wool.js'
const {geometry}=unpack(fs.readFileSync('sources/dragon.bin').buffer,new T.DirectionalLight(),new T.DirectionalLight(),new T.HemisphereLight())
const m=new T.Mesh(geometry),arr=[]
for(let angle=0;angle<360;angle+=10){
 m.rotation.y=angle*Math.PI/180;m.updateMatrixWorld()
 let score=0
 for(let x=-16;x<=16;x+=2)for(let y=-20;y<=-4;y+=2){
 const hit=new T.Raycaster(new T.Vector3(x*.001,y*.001,.1),new T.Vector3(0,0,-1)).intersectObject(m,false)[0]
 const c=new T.Color().fromBufferAttribute(geometry.attributes.color,hit.face.a)
 score+=Math.max(0,c.g-c.r*.45)*20+1-hit.face.normal.clone().applyQuaternion(m.quaternion).z
 }
 arr.push([score,angle])
}
console.log(arr.sort((a,b)=>a[0]-b[0]).slice(0,5))
