import {species as catalog} from '../viewer/catalog.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {modelLink} from '../viewer/model-link.ts'

test('Every character links to its Blender file',()=>{
 assert.ok(catalog.length>=58)
 const published=process.env.PUBLISHED_MODELS&&new Set(readFileSync(process.env.PUBLISHED_MODELS,'utf8').split('\n'))
 for(const [,slug] of catalog){
  const path='sources/'+slug+'.blend'
  assert.equal(modelLink(slug).href,'https://github.com/sarinali/felt-friends/blob/main/'+encodeURI(path))
  assert.ok(existsSync(new URL('../'+path,import.meta.url)),path)
  if(published)assert.ok(published.has(path),path)
 }
})
