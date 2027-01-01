// Generate a seamless 12-course walnut texture. Run with node on macOS.
import {writeFileSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
let seed=1845
const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
const values=Float32Array.from({length:65536},()=>rand()-.5)
const fade=t=>t*t*(3-2*t)
function noise(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=fade(x-i),b=fade(y-j),k=i+317*j
 return (1-b)*((1-a)*values[k&65535]+a*values[k+1&65535])+b*((1-a)*values[k+317&65535]+a*values[k+318&65535])
}
const w=3072,h=2048,course=w/12
const data=Buffer.alloc(54+w*h*3)
data.write('BM')
for(const [i,n] of [[2,data.length],[10,54],[14,40],[18,w],[22,h],[26,1],[28,24]])data.writeUInt32LE(n,i)
for(let row=0;row<12;row++){
 const offset=Math.floor(rand()*h),tone=rand()*35-17,warm=rand()*10-5
 const core=rand()*400-80,center=rand()*h
 for(let j=0;j<h;j++){
  const y=j/256,Y=y+row*29
  const bend=22*noise(Y*.9,17)+5*noise(Y*3,11)
  for(let x=0;x<course;x++){
   const X=x+bend+12*noise(x/130,Y)+2*noise(x/34,Y*3)
   const r=Math.hypot(X-core,(j-center)*.087)
   const grain=r*.56+2*noise(X/45,Y*2)+.55*noise(X/8,Y*5)
   let v=105+tone+39*noise(X/58,Y*.6)+24*noise(grain/3,Y*.9)+19*noise(grain,Y*3)+22*noise(X*1.15,Y*13)+16*noise(X*2,j*.32)+13*(rand()-.5)
   v-=10*Math.max(0,Math.cos(grain))**6+32*Math.exp(-r/15)
   if(x===0||j===0)v*=.39
   else if(x===1||j===1)v*=.7
   else if(x===255||j===2047)v+=10
   const k=54+3*(((j+offset)%h)*w+row*course+x)
   data[k]=Math.max(0,v*.63-4-warm)
   data[k+1]=v*.8+2
   data[k+2]=v+warm
  }
 }
}
writeFileSync('walnut.bmp',data)
execFileSync('sips',['-s','format','jpeg','-s','formatOptions','94','walnut.bmp','--out','walnut.jpg'])
unlinkSync('walnut.bmp')
