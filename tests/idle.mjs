import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.addInitScript(()=>{
 let frames=0,draws=0
 const api=WebGL2RenderingContext.prototype,draw=api.drawElementsInstanced
 api.drawElementsInstanced=function(...a){draws++;return draw.apply(this,a)}
 function count(){frames++;requestAnimationFrame(count)}count()
 window.stats=()=>[frames,draws]
})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached'})
await p.waitForTimeout(1150)
console.log(await p.evaluate(()=>stats()))
await p.waitForTimeout(650)
console.log(await p.evaluate(()=>stats()))
await p.mouse.click(380,370);await p.waitForTimeout(400)
console.log(await p.evaluate(()=>stats()))
await p.screenshot({path:'/tmp/clicktest.png'})
}finally{await browser.close()}
