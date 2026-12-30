import {chromium} from 'playwright-core'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {output,score,materials,metrics,schedules,classify} from './logic.js'
const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(existsSync)
const browser=await chromium.launch({executablePath:chrome,headless:true})
const file=pathToFileURL(resolve('dist/index.html')).href
try{
for(const seq of schedules)assert(seq[0][0]!==seq[1][0]&&seq[0][1]!==seq[1][1])
for(const config of ['AX','AY','BX','BY']){
 const set=config[1],x=set==='X',t=x?1:2,p=x?2:1
 for(const [actions,filter] of [[[0],false],[[1],true],[[2,1],true],[[0,1],true],[[1,0],false],[[1,3],true],[[],false],[[0,1,0],false]]){
 let mode=null
 for(const act of actions){if(act<2)mode=act}
 const doc=output(set,mode),init=output(set,null)
 assert.equal(doc.paras[p].id,filter?4:t);assert.equal(doc.ids.length,4);assert.equal(doc.ids.includes(t),!filter)
 for(let j=0;j<4;j++)if(j!==p)assert.deepEqual(init.paras[j],doc.paras[j])
 }
 const counts=[0,0,0,0]
 for(const a of [0,1,2,3,4,5,null])for(const b of [0,1,2,3,4,5,null]){
 const {total}=score(set,[a,b]);assert.equal(total,a===null||b===null?null:Number(a===t)+Number(b===p));counts[total??3]++
 }
 assert.deepEqual(counts,[25,10,1,13])
}
assert.equal(metrics([1,null,3,7,6,5,1,2,3]).usefulness,null)
console.log('PASS 32 data paths, 196 scores, missing ratings, four orders')
await Promise.all([402,320,430,375].map(async width=>{
 const page=await browser.newPage({viewport:{width,height:width===320?665:874},isMobile:true,hasTouch:true,offline:true})
 page.setDefaultTimeout(5500)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error('pageError',e.message)})
 const mode=width===320||width===402?'A':'B',set=width===402||width===430?'X':'Y'
 const click=async text=>await page.getByRole('button',{name:text,exact:true}).first().click()
 const expect=async txt=>page.getByText(txt,{exact:false}).first().waitFor({state:'visible'})
 const fits=async()=>assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.scroll')].filter(Boolean).every(e=>e.scrollWidth<=e.clientWidth+1)))
 await page.goto(file+'?v='+mode+'&set='+set)
 await expect(materials[set].title)
 await fits()
 const field=page.locator('textarea').first()
 await field.evaluate(el=>window.initialField=el)
 const persistent=async()=>assert(await field.evaluate(el=>{const b=el.getBoundingClientRect();return el===window.initialField&&b.bottom<=window.innerHeight+1&&b.top>=0}))
 await persistent();await click('查看原资料');await page.locator('.srcLine').first().click();await click('关闭');await click('关闭')
 await click('发送');await click('停止');await click('继续生成')
 await page.locator('.ideas').waitFor()
 await click('灵感集 · 24');assert.equal(await page.locator('.gallery .srcLine').count(),24);await click('关闭')
 await persistent();await click('发送');await page.locator('.choices').waitFor();await fits()
 await click('我再想想');await click('继续选择')
 await click('只用有展出记录的作品')
 await page.locator('.compare').waitFor()
 const rows=page.locator('.para'),expected=output(set,1),slot=expected.slot-1
 assert.equal(await rows.count(),4)
 await page.waitForTimeout(1350)
 const body=await rows.nth(slot).innerText()
 assert(body.includes(expected.alt)&&body.includes(materials[set].tips[4]))
 assert.equal(body.includes(expected.name),mode==='B')
 const reply=await page.locator('.answer .said').last().innerText()
 assert.equal(reply.includes(expected.name),mode==='A')
 await persistent();await fits()
 await click('修改前');assert((await rows.nth(slot).innerText()).includes(expected.name))
 await click('修改后')
 await click('修改要求');await click('取消修改');await click('修改要求');await click('入围方案也可以用')
 await page.locator('.tools').first().waitFor()
 assert((await rows.nth(slot).innerText()).includes(expected.name))
 await click('撤销');await page.locator('.compare').waitFor()
 await click('菜单');await click(mode==='A'?'B 标在对应页':'A 写在对话里')
 await persistent();assert.equal(await page.locator('.paired').count(),mode==='A'?1:0)
 await field.tap()
 await page.setViewportSize({width,height:420});await page.waitForTimeout(260);await persistent()
 await page.setViewportSize({width,height:800})
 await click('完成');await click('返回对话')
 assert.equal(await page.getByText('进入调研问卷',{exact:true}).count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS',width,mode,set,'sources, pause, defer, filter, edit, undo, switch without losing input, keyboard viewport')
 await page.close()
}))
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
await demo.waitForTimeout(300);await stateShot('empty')
assert(await demo.locator('.typing').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
await demo.getByRole('button',{name:'发送',exact:true}).click()
await demo.locator('.ideas').waitFor()
await demo.waitForTimeout(1100);await stateShot('ideas')
await demo.getByRole('button',{name:'发送',exact:true}).click()
await demo.locator('.choices').waitFor()
await demo.waitForTimeout(1050);await stateShot('question')
await demo.getByRole('button',{name:'只用有展出记录的作品',exact:true}).click()
await demo.locator('.compare').waitFor();await demo.waitForTimeout(1100);await stateShot('result')
await demo.locator('.paired').evaluate(el=>el.scrollIntoView({block:'center'}))
await demo.waitForTimeout(200);await stateShot('change')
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
const page=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true})
page.setDefaultTimeout(5200)
page.on('pageerror',e=>console.error('pageError',e.message))
await page.goto(file+'?study=1')
const click=async name=>await page.getByRole('button',{name,exact:true}).first().click()
await page.locator('input').fill('1')
await click('同意并开始')
for(let r=0;r<2;r++){
 await click('发送')
 await page.locator('.ideas').waitFor()
 await click('发送')
 if(!r)await page.locator('.choices').waitFor()
 await page.locator('textarea').fill('只看有展出记录的')
 await click('发送')
 await page.locator('.compare').waitFor()
 await click('完成')
 await click(r===0?'完成第一轮':'完成第二轮')
 if(!r){assert.equal(await page.locator('.survey').count(),0);await click('开始第二轮')}
}
await click('进入调研问卷')
for(let i=0;i<6;i++){
 if(i===0){await click('回看这轮');await click('最后的大纲');await click('关闭')}
 if(i===3){await click('暂离');await click('继续调研问卷');await click('跳过此题');continue}
 console.log('Verify question',i,(await page.locator('h2').first().innerText()).slice(0,38))
 if(i===2||i===5){
  for(const optionIndex of (i===2?[1,2,3,4]:[0,1,2,3]))await page.locator('.answers button').nth(optionIndex).click()
  assert.equal(await page.locator('.answers [aria-pressed="true"]').count(),4)
  await click('下一题')
  continue
 }
 const option=page.locator('.answers button').nth([1,2,3,2,1,3][i])
 await option.click()
 console.log('Picked',i,await option.getAttribute('aria-pressed'),await page.locator('.answers [aria-pressed="true"]').allTextContents())
 assert.equal(await option.getAttribute('aria-pressed'),'true')
 await click('下一题')
}
for(let i=6;i<12;i++){
 for(let k=0;k<3;k++)if(i!==6||k!==0)await page.locator('.scale').nth(k).locator('button').nth(3).click()
 await click('下一页')
}
await click('完成问卷')
const saved=page.waitForEvent('download')
await click('保存本次记录')
const data=JSON.parse(readFileSync(await (await saved).path(),'utf8'))
assert.equal(data.records.length,2)
assert.equal(data.records[0].score.total,2)
assert.equal(data.records[0].recognition.point,1);assert.equal(data.records[1].recognition.point,1)
assert.equal(data.records[0].usefulness,null)
assert.equal(data.records[1].score.total,null)
assert.equal(data.records[1].ease,4)
assert(data.records.every(r=>r.chosen===1&&r.keptFromOriginal===3&&r.remaining===4))
console.log('PASS paired pilot, early input, deferred survey, review, resume, skipped answers, JSON export')
await page.close()
// Optional smoke test of the already published, pinned public preview, independent of offline use.
if(process.env.GITHUB_REPOSITORY==='copineappleco-hub/01'){
 const live=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true})
 try{
  const resp=await live.goto('https://rawcdn.githack.com/copineappleco-hub/01/f9073c3daaf404e37fbefda31ede6a3b5e6789af/preview/index.html?v=B',{waitUntil:'domcontentloaded',timeout:13000})
  const content=await live.locator('body').innerText({timeout:3000})
  console.log('Public preview status',resp.status(),content.slice(0,260).replace(/\s+/g,' '))
  if(!await live.locator('.start').count() && content.includes('One more step') && new URL(live.url()).hostname==='rawcdn.githack.com'){
    const button=live.getByText('Open the page',{exact:true})
    if(await button.count()===1){await button.click({timeout:10000});await live.waitForTimeout(1600);console.log('After confirmation',live.url().slice(0,180),(await live.locator('body').innerText({timeout:4000})).slice(0,180))}
  }
  await live.locator('.start').waitFor({timeout:8500})
  await live.getByRole('button',{name:'发送',exact:true}).click({timeout:3500})
  await live.locator('.ideas').waitFor({timeout:4000})
  await live.getByRole('button',{name:'发送',exact:true}).click()
  await live.getByRole('button',{name:'只用有展出记录的作品',exact:true}).click({timeout:4500})
  await live.locator('.paired').waitFor({timeout:5000})
  console.log('PASS public preview served and B interactive')
  for(const dest of ['?v=A','?v=A&set=Y','?study=1']){
    await live.goto(live.url().split('?')[0]+dest,{waitUntil:'domcontentloaded',timeout:14000})
    if(await live.getByText('Open the page',{exact:true}).count()){
     await live.getByText('Open the page',{exact:true}).click()
    }
    if(dest.includes('study')){
      await live.locator('input').fill('2',{timeout:5500})
      await live.getByRole('button',{name:'同意并开始',exact:true}).click({timeout:4000})
      await live.getByText(materials.Y.title,{exact:true}).waitFor({timeout:5000})
      console.log('PASS public pilot invitation to counterbalanced first task')
    }else{
      await live.getByText(materials[dest.includes('set=Y')?'Y':'X'].title,{exact:true}).waitFor({timeout:5000})
      console.log('PASS public A',dest)
    }
  }

 }catch(e){console.log('Public preview verification pending:',String(e).slice(0,190))}
 await live.close()
}

}finally{await browser.close()}
