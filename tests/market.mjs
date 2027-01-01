import {chromium} from 'playwright'
import {market} from '../viewer/market.js'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:700}})
 p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 p.on('pageerror',e=>{throw e})
 await p.goto('http://127.0.0.1:5188')
 await p.waitForSelector('#loading',{state:'detached'})
 const toggle=async(name,on)=>{
  const b=p.getByRole('button',{name,exact:true})
  await b.click({timeout:7000})
  await p.waitForFunction(([n,on])=>document.querySelector('button[aria-label="'+n+'"]').getAttribute('aria-pressed')===String(on),[name,on],{timeout:9000})
 }
 let previous=['Apple','Onion']
 for(const i of process.argv.length>2?process.argv.slice(2).map(Number):[0,3,6,9,12]){
  await p.click('#picker-toggle')
  for(const name of previous)await toggle(name,false)
  previous=market.slice(i,i+3).map(r=>r[0])
  for(const name of previous)await toggle(name,true)
  assert.equal(await p.locator('#credit div').count(),3)
  console.log(previous,await p.locator('#count').textContent())
  await p.keyboard.press('Escape')
  await p.waitForTimeout(450)
  await p.screenshot({path:'/tmp/market'+i+'.png'})
  await p.mouse.move(540,345);await p.mouse.down();await p.mouse.move(804,345,{steps:5})
  await p.waitForTimeout(180)
  await p.screenshot({path:'/tmp/bump'+i+'.png'})
  await p.mouse.up()
 }
}finally{await browser.close()}
