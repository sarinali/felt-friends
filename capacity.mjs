import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:!process.env.HEADED,args:['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
try{
const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
p.on('pageerror',e=>console.log('ERROR',e.message))
await p.goto('http://127.0.0.1:5188')
console.log(await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight]}))
const wait=async()=>p.waitForFunction(()=>['ready','blocked'].includes(document.querySelector('#picker').dataset.mode),null,{timeout:20000})
await wait()
for(let n=2;n<=35;n++){
 if(n>2){await p.evaluate(id=>document.querySelectorAll('nav button')[id].click(),n-1);await wait()}
 const result=await p.evaluate(()=>[document.querySelector('#count').textContent,document.querySelector('#picker').dataset.mode,document.querySelector('#picker').dataset.fps])
 console.log(...result)
 if(result[1]==='blocked'||!result[0].startsWith(n+' '))break
}
await p.screenshot({path:'/tmp/capacity.png'})
console.log('active sample',await p.evaluate(async()=>{
 const start=performance.now()
 let frames=0,now=start
 while(now-start<10000){await new Promise(requestAnimationFrame);frames++;now=performance.now()}
 return {fps:1000*frames/(now-start),count:document.querySelector('#count').textContent,mode:document.querySelector('#picker').dataset.mode}
}))
}finally{await browser.close()}
