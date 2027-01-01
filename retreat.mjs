import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
await p.mouse.move(385,375);await p.mouse.down();await p.mouse.move(560,375,{steps:4});await p.waitForTimeout(100);await p.mouse.up()
for(const n of ['bump','back','away']){await p.waitForTimeout(n==='bump'?75:350);await p.screenshot({path:'/tmp/'+n+'.png'})}
}finally{await browser.close()}
