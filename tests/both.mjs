import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
await shot('stand')
for(const [x,y,n] of [[365,365,'apple'],[822,405,'onion']]){
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-135,{steps:4});await shot(n+'up');await p.mouse.up();await shot(n+'hurt');await shot(n+'rest')
}
}finally{await browser.close()}
