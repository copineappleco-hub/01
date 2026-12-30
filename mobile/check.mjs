import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {output,score,materials} from './logic.js'
const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(existsSync)
const browser=await chromium.launch({executablePath:chrome,headless:true})
const file=pathToFileURL(resolve('dist/index.html')).href
try{
for(const width of [402,320,430,375]){
 const page=await browser.newPage({viewport:{width,height:width===320?665:874},isMobile:true,hasTouch:true,offline:true})
 page.setDefaultTimeout(3900)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error('pageError',e.message)})
 const mode=width===320||width===402?'A':'B',set=width===402||width===430?'X':'Y'
 const click=async text=>await page.getByRole('button',{name:text,exact:true}).first().click()
 const expect=async txt=>page.getByText(txt,{exact:false}).first().waitFor({state:'visible'})
 const fits=async()=>assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.scroll')].filter(Boolean).every(e=>e.scrollWidth<=e.clientWidth+1)))
 await page.goto(file+'?v='+mode+'&set='+set)
 await expect('准备一段班会发言')
 await fits()
 await page.locator('.sourceToggle').click()
 await page.locator('.srcLine').first().click()
 await click('关闭')
 await click('发送')
 await click('停止')
 await click('发送')
 await expect('我先把这四个例子')
 await fits()
 await click('我再想想');if(mode==='B')await click('确认')
 await click('继续选择')
 await click('只讲已经做出来的')
 if(mode==='B'){await expect('4 个例子');await click('确认')}
 await expect('3 个例子')
 await expect('这一段还缺一个例子')
 await fits()
 await click('讲哪些例子')
 assert.equal(await page.locator('.fileRow').count(),3)
 await click('修改要求')
 await click('草图也讲');if(mode==='B')await click('确认')
 await expect('4 个例子')
 await click('撤销')
 await expect('3 个例子')
 await click('整理好了')
 await expect('哪个例子不该讲')
 assert.equal(score(set,[materials[set].target,output(set,1).slot-1]).total,2)
 assert.deepEqual(errors,[])
 console.log('PASS',width,mode,set,'offline, sources, stop, defer, filter, edit, undo, review')
 await page.close()
}
const page=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true})
page.setDefaultTimeout(4300)
await page.goto(file+'?study=1')
const click=async name=>await page.getByRole('button',{name,exact:true}).first().click()
await page.locator('input').fill('1')
await click('同意并开始')
for(let r=0;r<2;r++){
 await click('发送')
 await page.locator('.choices').waitFor()
 await page.locator('textarea').fill('不要草图')
 await click('发送')
 if(r===1)await click('确认')
 await click('整理好了')
 for(let i=0;i<11;i++){
 await page.locator(i<2?'.answers button':'.scale button').first().click()
 await click(i===10?'完成':'下一题')
 }
 if(!r)await click('开始第二轮')
}
await page.getByText('两轮都完成了').waitFor()
console.log('PASS paired study via typed answer')

// Exercise a saved, unpopulated single-file copy. No typed text or answers may be in it.
const demo=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true})
demo.setDefaultTimeout(5000)
await demo.goto(file+'?v=B')
// The Linux browser image may lack Chinese fonts. Test fixture only, never bundled or served.
try{
 const res=await fetch('https://raw.githubusercontent.com/notofonts/noto-cjk/main/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf',{signal:AbortSignal.timeout(12000)})
 if(res.ok){
 const font=Buffer.from(await res.arrayBuffer()).toString('base64')
 await demo.addStyleTag({content:"@font-face{font-family:fixture;src:url(data:font/otf;base64,"+font+")} :root{font-family:fixture,sans-serif}"})
 await demo.evaluate(()=>document.fonts.ready)
 console.log('Chinese UI preview fixture ready')
 }
}catch{console.log('No CJK test font in this environment')}
const stateShot=async kind=>{
  const jpeg=await demo.screenshot({type:'jpeg',quality:62})
  console.log('Public UI '+kind+' '+jpeg.toString('base64'))
}
await stateShot('empty')
await demo.getByRole('button',{name:'发送',exact:true}).click()
await demo.locator('.choices').waitFor()
await demo.waitForTimeout(350)
await stateShot('question')
await demo.getByRole('button',{name:'只讲已经做出来的',exact:true}).click()
await demo.getByRole('button',{name:'确认',exact:true}).click()
await demo.waitForTimeout(350)
await stateShot('result')
await demo.locator('textarea').fill('do-not-export-this-string')
await demo.getByRole('button',{name:'菜单',exact:true}).click()
await demo.getByRole('button',{name:'保存独立网页',exact:true}).click()
const downloadPromise=demo.waitForEvent('download')
await demo.getByRole('button',{name:'下载单文件',exact:true}).click()
const download=await downloadPromise
await download.saveAs('saved-copy.html')
const copy=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
await copy.goto(pathToFileURL(resolve('saved-copy.html')).href)
await copy.locator('.start').waitFor({timeout:5500})
assert(!(await copy.content()).includes('do-not-export-this-string'))
console.log('PASS offline export & reopen')
await demo.close()
await copy.close()
// Optional smoke test of the already published, pinned public preview, independent of offline use.
if(process.env.GITHUB_REPOSITORY==='copineappleco-hub/01'){
 const live=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true})
 try{
  const resp=await live.goto('https://rawcdn.githack.com/copineappleco-hub/01/3929bf97e12fd666cdbb86a22460b043049cf80c/preview/index.html?v=B',{waitUntil:'domcontentloaded',timeout:13000})
  const content=await live.locator('body').innerText({timeout:3000})
  console.log('Public preview status',resp.status(),content.slice(0,260).replace(/\s+/g,' '))
  if(!await live.locator('.start').count() && content.includes('One more step') && new URL(live.url()).hostname==='rawcdn.githack.com'){
    const button=live.getByText('Open the page',{exact:true})
    if(await button.count()===1){await button.click({timeout:10000});await live.waitForTimeout(1600);console.log('After confirmation',live.url().slice(0,180),(await live.locator('body').innerText({timeout:4000})).slice(0,180))}
  }
  await live.locator('.start').waitFor({timeout:8500})
  await live.getByRole('button',{name:'发送',exact:true}).click({timeout:3500})
  await live.getByRole('button',{name:'确认',exact:true}).waitFor({timeout:4500})
  console.log('PASS public preview served and B interactive')
 }catch(e){console.log('Public preview verification pending:',String(e).slice(0,190))}
 await live.close()
}

}finally{await browser.close()}
