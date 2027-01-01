import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:930,height:540}})
 p.on('pageerror',e=>{throw e})
 await p.goto('http://127.0.0.1:5188')
 await p.waitForSelector('#loading',{state:'detached'})
 const shot=async(name,ms=200)=>{
  await p.waitForTimeout(ms)
  await p.screenshot({path:'/tmp/pet-'+name+'.png'})
 }
 await p.mouse.move(280,235)
 await shot('idle')
 await p.mouse.move(363,235,{steps:8})
 await shot('hover')
 await shot('rest',1100)
 await p.mouse.move(610,261)
 await p.mouse.down()
 await p.mouse.move(660,266,{steps:6})
 await p.mouse.move(590,263,{steps:6})
 await shot('rub')
 await p.mouse.up()
 await p.mouse.down()
 await p.mouse.move(590,140,{steps:6})
 await shot('lift')
 await p.mouse.up()
}finally{await browser.close()}
