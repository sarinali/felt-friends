import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('#loading',{state:'detached',timeout:9000})
async function shot(n){await p.waitForTimeout(400);await p.screenshot({path:'/tmp/'+n+'.png'})}
async function pick(n){
 const b=p.getByRole('button',{name:n,exact:true})
 await b.click()
 await p.waitForFunction(name=>[...document.querySelectorAll('button')].some(x=>x.textContent===name&&!x.disabled),n)
 console.log(n,await b.getAttribute('aria-pressed'))
}
for(const n of ['Lemon','Banana','Dragon fruit'])await pick(n)
await shot('five')
for(const n of ['Apple','Onion'])await pick(n)
await shot('three')
for(const [x,name] of [[255,'lemon'],[600,'banana'],[945,'dragon']]){
 await p.mouse.move(x,420);await p.mouse.down();await p.mouse.move(x,300,{steps:5});await shot(name+'lift');await p.mouse.up();await shot(name+'drop')
}
}finally{await browser.close()}
