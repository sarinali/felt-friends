import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {modelLink} from '../viewer/model-link.js'
import {savory} from '../viewer/savory.js'
import {harvest} from '../viewer/harvest.js'
import {market} from '../viewer/market.js'

test('Every character links to its Blender file',()=>{
 const source=readFileSync(new URL('../viewer/studio.js',import.meta.url),'utf8')
 const core=source.split('const species=[')[1].split('...savory')[0]
 const catalog=[...core.matchAll(/\['([^']+)','([^']+)'/g)].map(m=>m.slice(1)).concat(savory,harvest,market)
 assert.ok(catalog.length>=58)
 const published=process.env.PUBLISHED_MODELS&&new Set(readFileSync(process.env.PUBLISHED_MODELS,'utf8').split('\n'))
 for(const [name,slug] of catalog){
  const path=['Apple','Onion'].includes(name)?'Felt Studio.blend':'sources/'+slug+'.blend'
  assert.equal(modelLink(slug).href,'https://github.com/sarinali/felt-friends/blob/main/'+encodeURI(path))
  assert.ok(existsSync(new URL('../'+path,import.meta.url)),path)
  if(published)assert.ok(published.has(path),path)
 }
})
