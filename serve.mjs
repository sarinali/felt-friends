import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const types={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.gltf':'model/gltf+json'}
createServer(async(req,res)=>{
 try{
 const path=new URL(req.url,'http://localhost').pathname
 let f=path==='/'?'dist/index.html':path==='/blend'?'Felt Studio.blend':/^\/assets\/[\w-]+\.js$/.test(path)?'dist'+path:/^\/sources\/(textures\/|felt\/)?[\w-]+\.(gltf|jpg|bin)$/.test(path)?path.slice(1):null
 if(!f)throw Error()
 const bytes=await readFile(new URL(f,import.meta.url))
 res.setHeader('Content-Type',types[extname(f)]||'application/octet-stream')
 res.end(bytes)
 }catch{res.writeHead(404);res.end()}
}).listen(5188,'127.0.0.1',()=>console.log('http://127.0.0.1:5188'))
