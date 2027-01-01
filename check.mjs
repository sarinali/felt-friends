import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
await p.waitForTimeout(500);await shot('stand');await p.waitForTimeout(800);await shot('walk')
await p.mouse.move(365,365);await p.mouse.down();await p.mouse.move(365,250,{steps:4});await shot('up');await shot('up2');await p.mouse.up();await shot('hurt');await p.waitForTimeout(3300);await shot('down');await p.waitForTimeout(3000);await shot('later')
}finally{await browser.close()}
