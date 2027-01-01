import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
await p.click('#picker-toggle')
for(const name of ['Apple','Onion','Ginger','Pomegranate','Savoy cabbage']){
 const b=p.getByRole('button',{name,exact:true})
 await b.click({timeout:6500})
 await p.waitForFunction(n=>document.querySelector('button[aria-label="'+n+'"]').getAttribute('aria-pressed')===String(!['Apple','Onion'].includes(n)),name,{timeout:3500})
}
console.log(await p.locator('#count').textContent())
await p.keyboard.press('Escape')
await shot('nextproduce')
await p.mouse.move(265,372);await p.mouse.down();await p.mouse.move(550,372,{steps:6});await shot("nextcontact");await p.mouse.up()
await p.waitForTimeout(1400)
await shot('nextwalk')
}finally{await browser.close()}
