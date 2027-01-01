// Export only published runtime files. Never submit the repository to Vercel.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024 })
const sha = git('rev-parse', 'HEAD').toString().trim()
const published = git('ls-remote', 'origin', 'refs/heads/main').toString().split(/\s/)[0]
if (sha !== published) throw Error('Deploy from the commit published on GitHub main.')
const manifest = JSON.parse(git('show', sha + ':asset-release.json').toString())
const site = mkdtempSync(join(tmpdir(), 'felt-friends-'))
const assets = git('ls-tree', '-r', '--name-only', sha, 'dist').toString().trim().split('\n')
function exportFile(source, dest) {
  const filename = join(site, dest)
  mkdirSync(join(filename, '..'), { recursive: true })
  writeFileSync(filename, git('show', sha + ':' + source))
}
for (const path of assets) {
  if (!/^dist\/(index\.html|assets\/[\w.-]+\.(js|jpg|css|wav))$/.test(path))
    throw Error('Unexpected file: ' + path)
  exportFile(path, path.slice(5))
}
const rewrites = []
for (const [index, { slug }] of manifest.characters.entries()) {
  if (!/^[\w-]+$/.test(slug)) throw Error('Invalid model slug')
  const path = 'sources/' + slug + '.bin'
  if (index < 2) exportFile(path, path)
  else
    rewrites.push({
      source: '/' + path,
      destination: 'https://raw.githubusercontent.com/sarinali/felt-friends/' + sha + '/' + path,
    })
}
writeFileSync(
  join(site, 'vercel.json'),
  JSON.stringify(
    {
      framework: null,
      buildCommand: null,
      outputDirectory: '.',
      rewrites,
      headers: [
        {
          source: '/assets/(.*)',
          headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
        },
      ],
    },
    null,
    2,
  ),
)
console.log(site)
