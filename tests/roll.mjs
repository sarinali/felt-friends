import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
await p.waitForTimeout(450)
await p.mouse.move(365,365);await p.keyboard.down('Shift');await p.mouse.down();await p.mouse.move(365,570,{steps:7});await shot('inverted');await p.mouse.up();await p.keyboard.up('Shift');await p.waitForTimeout(800);await shot('rolling');await p.waitForTimeout(1700);await shot('righted');await p.waitForTimeout(3000);await shot('later2')
}finally{await browser.close()}
