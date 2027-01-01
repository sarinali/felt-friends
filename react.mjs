import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
await p.mouse.click(385,370);await shot('happy')
await p.mouse.move(385,375);await p.mouse.down();await p.mouse.move(650,375,{steps:12});await shot('ouch');await p.mouse.up()
for(const n of ['Dragon fruit','Apple','Onion'])await p.getByRole('button',{name:n,exact:true}).click()
await p.waitForSelector('button[aria-label="Dragon fruit"][aria-pressed=true]');await p.waitForTimeout(180);await p.mouse.click(605,430);await shot('dragjoy')
}finally{await browser.close()}
