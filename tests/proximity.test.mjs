import assert from 'node:assert/strict'
import {indexBodies,obstructed} from '../viewer/proximity.ts'
function fruit(x,z){
 const p={x,y:.04,z}
 return {body:{translation:()=>p},near:[],height:.04,radius:.04}
}
const a=fruit(-.048,0),b=fruit(.048,0),far=fruit(.25,0)
indexBodies([a,b,far])
assert.deepEqual(a.near,[b])
assert.deepEqual(b.near,[a])
assert.equal(far.near.length,0)
assert(obstructed(a,a.location,{x:1,z:0},.019))
assert(!obstructed(a,a.location,{x:-1,z:0},.019))
assert(!obstructed(a,a.location,{x:0,z:1},.019))
b.location.y=.16
assert(!obstructed(a,a.location,{x:1,z:0},.019))
indexBodies([a,far])
assert.equal(a.near.length,0)
const crowd=Array.from({length:100},(_,i)=>fruit(i*.1,0))
indexBodies(crowd)
assert.equal(crowd.reduce((n,f)=>n+f.near.length,0)/2,99)
console.log('Passed boundary, direction, height, removal and sparse-row checks')
