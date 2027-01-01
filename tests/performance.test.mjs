import {FrameGuard} from '../viewer/performance.js'
import assert from 'node:assert/strict'
const guard=new FrameGuard(()=>{})
let t=0
function sample(ms,n){for(let i=0;i<n;i++)guard.frame(t+=ms,true)}
guard.check(2);sample(16,85)
assert(guard.allowsAdd)
guard.frame(t+=5000,false);sample(16,35);sample(500,1);sample(16,40)
assert(guard.allowsAdd)
sample(45,50);assert.equal(guard.state,'blocked')
guard.check(1);sample(16,90);assert(guard.allowsAdd)
guard.check(3);sample(100,20);assert.equal(guard.state,'blocked')
guard.check(0);assert(guard.allowsAdd)
console.log('Guard checks passed')

guard.check(2)
for(let count=3;count<=6;count++){
 assert(guard.allowsAdd)
 guard.beginLoad()
 assert(!guard.allowsAdd)
 t+=4000
 guard.check(count)
 assert(guard.allowsAdd)
 sample(50,10)
}
assert.equal(guard.state,'blocked')
guard.check(6)
assert(!guard.allowsAdd)
sample(16,90)
assert(guard.allowsAdd)
