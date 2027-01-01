import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:800}})
 p.on('pageerror',e=>{throw e})
 await p.goto('http://127.0.0.1:5188')
 await p.waitForSelector('#loading',{state:'detached'})
 await p.click('#pause')
 const shot=async name=>{await p.waitForTimeout(300);await p.screenshot({path:'/tmp/guide-'+name+'.png'})}
 assert.ok(await p.isVisible('#guide-list'))
 console.log(await p.evaluate(()=>[document.fonts.check('14px "Comic Sans MS"'),getComputedStyle(document.querySelector('#guide')).fontFamily]))
 await p.mouse.move(445,390)
 await shot('desktop')
 await p.keyboard.press('Shift+d')
 await shot('turn')
 await p.click('#picker-toggle')
 assert.ok(await p.isHidden('#guide-list'))
 await shot('picker')
 await p.keyboard.press('Escape')
 await p.setViewportSize({width:390,height:844})
 await p.click('#guide-toggle')
 await shot('mobile')
 await p.keyboard.press('Escape')
 assert.ok(await p.isHidden('#guide-list'))
 await p.click('#picker-toggle')
 await shot('mobilepicker')
}finally{await browser.close()}
