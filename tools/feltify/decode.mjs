import fs from 'node:fs'
import {MeshoptDecoder as decoder} from 'three/addons/libs/meshopt_decoder.module.js'
await decoder.ready
for(const name of process.argv.slice(2)){
 const b=fs.readFileSync(name),end=20+b.readUInt32LE(12),g=JSON.parse(b.subarray(20,end)),src=b.subarray(end+8)
 let size=0
 const views=[]
 for(const v of g.bufferViews){
  const e=v.extensions?.EXT_meshopt_compression
  const data=e?Buffer.alloc(v.byteLength):src.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)
  if(e)decoder.decodeGltfBuffer(data,e.count,e.byteStride,src.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter)
  v.buffer=0;v.byteOffset=size;delete v.extensions
  views.push(data,Buffer.alloc((-data.length)&3));size+=data.length+((-data.length)&3)
 }
 for(const t of g.textures||[]){if(t.extensions?.EXT_texture_webp)t.source=t.extensions.EXT_texture_webp.source;delete t.extensions}
 if(!name.includes('grapes1'))for(const m of g.meshes)for(const prim of m.primitives)delete prim.attributes.COLOR_0
 for(const m of g.materials)delete m.extensions
 g.extensionsUsed=['KHR_mesh_quantization'];g.extensionsRequired=g.extensionsUsed
 g.buffers=[{byteLength:size}]
 const json=Buffer.from(JSON.stringify(g)),padded=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)])
 const header=Buffer.from(b.subarray(0,20));header.writeUInt32LE(28+size+padded.length,8);header.writeUInt32LE(padded.length,12)
 const bin=Buffer.alloc(8);bin.writeUInt32LE(size);bin.write('BIN',4)
 fs.writeFileSync(name.replace('.glb','-raw.glb'),Buffer.concat([header,padded,bin,...views]))
}
