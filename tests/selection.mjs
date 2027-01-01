import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1200,height:800}})
p.on('console',m=>console.log(m.text().slice(0,300)))
p.on('pageerror',e=>{throw e})
await p.goto('http://127.0.0.1:5188')
await p.waitForSelector('[data-mode=ready]',{timeout:10000})
const names=await p.locator('nav button').allTextContents()
console.log('characters',names.length)
await p.click('#picker-toggle')
await p.screenshot({path:'/tmp/produce.png'})
async function choose(i){
 const b=p.locator('nav button').nth(i)
 const before=await b.getAttribute('aria-pressed')
 await b.click({timeout:4000})
 await p.waitForFunction(()=>['blocked','ready'].includes(document.querySelector('#picker').dataset.mode),null,{timeout:10000})
 if(await b.getAttribute('aria-pressed')===before)throw Error('toggle failed '+names[i])
 console.log(names[i],await p.locator('#picker').getAttribute('data-mode'))
}
for(const id of [0,1,...process.argv.slice(2).map(Number)])await choose(id)
await p.keyboard.press('Escape')
await p.screenshot({path:'/tmp/group'+process.argv[2]+'.png'})
}finally{await browser.close()}
