import { createServer } from 'node:http'
import { open } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.jpg': 'image/jpeg',
  '.gltf': 'model/gltf+json',
}

function route(path) {
  if (path === '/') return 'dist/index.html'
  if (path === '/blend') return 'Felt Studio.blend'
  if (/^\/assets\/[\w-]+\.(js|jpg)$/.test(path)) return 'dist' + path
  if (/^\/sources\/(textures\/|felt\/)?[\w-]+\.(gltf|jpg|bin)$/.test(path)) return path.slice(1)
}

export function studioServer() {
  return createServer(async (req, res) => {
    let file
    try {
      const path = route(new URL(req.url, 'http://localhost').pathname)
      if (!path) return res.writeHead(404).end()
      file = await open(new URL(path, import.meta.url))
      const { size, mtimeMs } = await file.stat()
      const tag = 'W/"' + size + '-' + mtimeMs + '"'
      res.setHeader('ETag', tag)
      res.setHeader(
        'Cache-Control',
        path.startsWith('dist/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      )
      if (req.headers['if-none-match'] === tag) return res.writeHead(304).end()
      res.setHeader('Content-Type', types[extname(path)] ?? 'application/octet-stream')
      res.setHeader('Content-Length', size)
      if (req.method === 'HEAD') return res.end()
      await pipeline(file.createReadStream({ autoClose: false }), res)
    } catch (error) {
      if (!res.headersSent && !res.destroyed)
        res.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
    } finally {
      await file?.close()
    }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 5188)
  studioServer().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
}
