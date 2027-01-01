import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
const names=await p.locator('nav button').allTextContents()
await p.click('#picker-toggle')
await shot('chooser');await p.getByRole("button",{name:"Mango",exact:true}).click();await p.waitForSelector("button[aria-label=Mango][aria-pressed=true]")
async function show(ids,n){
 await p.evaluate(ids=>{document.querySelectorAll('nav button').forEach((b,i)=>{if(ids.includes(i)!==(b.getAttribute('aria-pressed')==='true'))b.click()})},ids)
 await p.waitForFunction(()=>!document.querySelector('nav button:disabled'))
 console.log(n,await p.locator('#count').textContent())
 await p.keyboard.press('Escape');await shot(n)
}
for(const id of process.argv.slice(2).map(Number)){
 await show([id],'single'+id)
 await p.mouse.dblclick(600,420);await shot('close'+id)
}
}finally{await browser.close()}
