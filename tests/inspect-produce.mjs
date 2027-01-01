import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const ids of process.argv.slice(2)){
 const p=await browser.newPage({viewport:{width:930,height:540}})
 p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 p.on('pageerror',e=>{throw e})
 await p.route('**/assets/*.js',async r=>{
  const response=await r.fetch()
  const body=(await response.text()).replace(/\[([\w$]+)\(0,([\w$]+)\[0\],!0\),\1\(1,\2\[1\],!0\)\]/,'['+ids+'].map(i=>$1(i,$2[i],!0))')
  await r.fulfill({response,body})
 })
 await p.goto('http://127.0.0.1:5188')
 await p.waitForSelector('#loading',{state:'detached'})
 await p.waitForTimeout(850)
 await p.screenshot({path:'/tmp/produce-'+ids+'.jpg',quality:94})
 await p.mouse.move(145,68);await p.mouse.down();await p.mouse.move(594,68,{steps:6});await p.mouse.up()
 await p.waitForTimeout(350)
 await p.screenshot({path:"/tmp/back-"+ids+".jpg",quality:94})
 await p.close()
}
}finally{await browser.close()}
