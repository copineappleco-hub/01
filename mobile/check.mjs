import {chromium} from 'playwright-core'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {slidesFor} from './content.js'
import {output,score,materials,metrics,schedules,planRounds,classify,wording,outsideTask} from './logic.js'
for(const set of Object.keys(materials)){
 const init=slidesFor(set,0),updated=slidesFor(set,1),changed=output(set,1).slot
 for(let n=0;n<4;n++){
  if(n!==changed-1)assert.deepEqual(init[n],updated[n])
  else {assert.notEqual(init[n].note,updated[n].note);assert(!updated[n].note.includes(output(set,1).name))}
 }
 for(const voice of [0,1,2]){
  const input=wording(set,voice)
  assert(!outsideTask(input.initial)&&!outsideTask(input.prompt))
  assert.equal(classify(input.replace),1)
 }
}
for(const line of ['换成六页','都换成有展出记录的，但入围的也可以用','那个换一下','六分钟','做个封面'])assert.equal(classify(line),-1,line)
console.log('PASS 4 topics x 3 messages, ambiguous instructions and per-slide isolation')
const chrome=['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(existsSync)
const browser=await chromium.launch({executablePath:chrome,headless:true})
const file=pathToFileURL(resolve('dist/index.html')).href
try{
const webCheck=(async()=>{
// Optional smoke test of the already published, pinned public preview, independent of offline use.
const pinned='aab6d7b0e76b9fec9fab04f6bed485a8bdbdca7e'
if(pinned&&process.env.GITHUB_REPOSITORY==='copineappleco-hub/01'){
 const live=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true})
 try{
  const resp=await live.goto('https://rawcdn.githack.com/copineappleco-hub/01/'+pinned+'/preview/index.html?v=B',{waitUntil:'domcontentloaded',timeout:13000})
  const content=await live.locator('body').innerText({timeout:3000})
  console.log('Public preview status',resp.status(),content.slice(0,260).replace(/\s+/g,' '))
  if(!await live.locator('.start').count() && content.includes('One more step') && new URL(live.url()).hostname==='rawcdn.githack.com'){
    const button=live.getByText('Open the page',{exact:true})
    if(await button.count()===1){await button.click({timeout:10000});await live.waitForTimeout(1600);console.log('After confirmation',live.url().slice(0,180),(await live.locator('body').innerText({timeout:7500})).slice(0,180))}
  }
  await live.locator('.start').waitFor({timeout:8500})
  await live.getByRole('button',{name:'发送',exact:true}).click({timeout:3500})
  await live.locator('.ideas').waitFor({timeout:8200})
  await live.getByRole('button',{name:'发送',exact:true}).click()
  await live.getByRole('button',{name:'只用有展出记录的作品',exact:true}).click({timeout:7900})
  await live.locator('.make').click({timeout:8500})
  await live.locator('.deck').waitFor()
  await live.locator('.compare').waitFor({timeout:8500})
  const result=await live.locator('.document').innerHTML()
  await live.getByRole('button',{name:'菜单',exact:true}).click()
  await live.locator('.switcher button').first().click()
  await live.locator('.prose').last().waitFor({timeout:3000})
  assert.equal(await live.locator('.document').innerHTML(),result)
  console.log('PASS public preview served and B interactive, same output after switching to A')
  for(const dest of ['?survey=preview','?v=A&voice=repair','?v=A','?v=A&set=Y','?v=B&set=Z','?v=A&set=W','?study=1','?try=1','?try=5']){
    await live.goto(live.url().split('?')[0]+dest,{waitUntil:'domcontentloaded',timeout:14000})
    if(await live.getByText('Open the page',{exact:true}).count()){
     await live.getByText('Open the page',{exact:true}).click()
    }
    if(dest.includes('survey')){
       await live.locator('.single').waitFor({timeout:7000});assert.equal(await live.locator('.scale').count(),18)
       assert.equal(await live.locator('.scale button').count(),18*7);console.log('PASS public single-page questionnaire',dest)
     }else if(dest.includes('study')){
      await live.locator('input').fill('2',{timeout:5500})
      await live.getByRole('button',{name:'同意并选择任务',exact:true}).click({timeout:4000})
      await live.getByText(materials.Y.title,{exact:true}).waitFor({timeout:5000})
      assert.equal(await live.locator('.pick').count(),2)
      await live.locator('.pick[data-topic=X]').click()
      assert.equal(await live.locator('.typing').inputValue(),materials.X.initial)
      console.log('PASS public pilot invitation with first topic selection')
    }else if(dest.includes('try')){
      await live.locator('.duo').waitFor({timeout:5000})
      const other=dest==='?try=1'?'Y':'W'
      await live.locator('[data-topic="'+other+'"]').click()
      assert.equal(await live.locator('.typing').inputValue(),materials[other].initial)
      console.log('PASS public two-round preview',dest)
    }else{
      await live.getByText(materials[new URLSearchParams(dest).get('set')||'X'].title,{exact:true}).waitFor({timeout:5000})
      console.log('PASS public theme',dest)
    }
  }

 }catch(e){console.log('Public preview verification pending:',String(e).slice(0,190))}
 await live.close()
}

})()
for(const seq of schedules)assert(seq[0][0]!==seq[1][0]&&seq[0][1]!==seq[1][1])
assert.equal(schedules.length,8)
for(let i=0;i<8;i++){
 const assigned=schedules[i]
 const offer=planRounds(i+1)
 assert.deepEqual(offer.sequence,assigned)
 assert.deepEqual(planRounds(i+9).sequence,assigned)
 const swapped=planRounds(i+1,offer.offered[1])
 assert.deepEqual(swapped.order,offer.offered.slice().reverse())
 assert.deepEqual(swapped.sequence.map(s=>s[0]),assigned.map(s=>s[0]))
 assert.deepEqual(swapped.sequence.map(s=>s[1]),swapped.order)
 assert.deepEqual(offer.offered,swapped.offered)
}
console.log('PASS 8 default and 8 reversed orders keep A/B independent of the first topic')
for(const config of ['AX','AY','BX','BY','AZ','AW','BZ','BW']){
 assert.equal(schedules.filter(a=>a[0]===config).length,1)
 assert.equal(schedules.filter(a=>a[1]===config).length,1)
 const set=config[1],t=materials[set].target,p=materials[set].order.indexOf(t)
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
console.log('PASS 64 data paths, 392 scores, missing ratings, eight orders')
const widths=Promise.all([402,320,430,375,360,390].map(async width=>{
 const page=await browser.newPage({viewport:{width,height:width===320?665:874},isMobile:true,hasTouch:true,offline:true})
 page.setDefaultTimeout(10000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error('pageError',e.message)})
 const mode=width===320||width===402?'A':'B',set=width===360?'Z':width===390?'W':width===402||width===430?'X':'Y'
 const click=async text=>await page.getByRole('button',{name:text,exact:true}).first().click()
 const expect=async txt=>page.getByText(txt,{exact:false}).first().waitFor({state:'visible'})
 const fits=async()=>assert.ok(await page.evaluate(()=>[document.documentElement,document.querySelector('.scroll')].filter(Boolean).every(e=>e.scrollWidth<=e.clientWidth+1)))
 await page.goto(file+'?v='+mode+'&set='+set)
 await expect(materials[set].title)
 assert.equal(await page.locator('.pick').count(),4)
 assert.equal(await page.locator('.pick[aria-pressed=true]').getAttribute('data-topic'),set)
 assert.equal(await page.locator('.typing').inputValue(),materials[set].initial)
 const other=set==='X'?'Y':'X'
 await page.locator('.pick[data-topic='+other+']').click()
 assert.equal(await page.locator('.typing').inputValue(),materials[other].initial)
 await page.locator('.pick[data-topic='+set+']').click()
 assert.equal(await page.locator('.typing').inputValue(),materials[set].initial)
 assert.equal(await page.locator('.pick[aria-pressed=true]').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(247, 247, 247)')
 assert(await page.locator('.send').evaluate(el=>getComputedStyle(el).backgroundImage.includes('23, 23, 23')))
 await fits()
 const field=page.locator('textarea').first()
 await field.evaluate(el=>window.initialField=el)
 const persistent=async()=>assert(await field.evaluate(el=>{const b=el.getBoundingClientRect();return el===window.initialField&&b.bottom<=window.innerHeight+1&&b.top>=0}))
 await persistent()
 assert.equal(await page.locator('.fan,.start svg,.start img,.finish,.dockNote,.advance').count(),0)
 assert.equal(await page.getByRole('button',{name:'新对话',exact:true}).count(),1)
 if(width===402){
   const session=await page.context().newCDPSession(page)
   const origin=await page.locator('.start').boundingBox()
   const y=Math.ceil(origin.y+25)
   await page.evaluate(()=>{for(const kind of ['touchstart','touchmove','touchend','touchcancel'])document.addEventListener(kind,e=>console.log('Gesture',kind,e.target.tagName,e.changedTouches[0]?.clientX),{passive:true})})
   page.on('console',m=>{if(m.text().startsWith('Gesture'))console.log(m.text())})
   for(const [type,x] of [['touchStart',40],['touchMove',63],['touchMove',98],['touchMove',151],['touchMove',179],['touchEnd',0]]){
    await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
    await page.waitForTimeout(38)
   }
   await page.locator('.drawer').waitFor()
   await page.waitForTimeout(320)
   assert((await page.locator('.chatCanvas').boundingBox()).x>220)
   await page.touchscreen.tap(width-5,200)
   await page.locator('dialog').waitFor({state:'detached'})
   await click('菜单');await click('汇报要求')
   await page.waitForTimeout(300);await page.touchscreen.tap(80,38)
   await page.locator('dialog').waitFor({state:'detached'})
   console.log('PASS right swipe, canvas shift, outside dismiss all')
 }
 const t0=Date.now()
 await click('发送');await click('停止');await click('继续生成')
 if(width===402)await page.locator('.stream').waitFor()
 await page.locator('.ideas').waitFor()
 assert(Date.now()-t0>=2900)
 await page.locator(mode==='A'?'.prose':'.grouped').first().waitFor()
 await click('全部灵感 · 24');assert.equal(await page.locator('.gallery .srcLine').count(),24)
 await page.locator('.gallery .srcLine').first().click();await click('关闭')
 assert.equal(await page.locator('dialog').count(),0)
 await persistent();await click('发送');await page.locator('.choices').waitFor();await fits()
 await click('我再想想');await click('继续选择')
 if(width===402){
  await click('试用示例消息');await click('发送')
 }else await click('只用有展出记录的作品')
 await page.locator('.make').waitFor()
 assert.equal(await page.locator('.deck').count(),0)
 await page.locator('.openAt button').nth(output(set,1).slot-1).click()
 await page.locator('.deck').waitFor()
 assert((await page.locator('.speech').innerText()).includes(output(set,1).alt))
 await page.locator('.outlinePeek > summary').click()
 await page.locator('.compare').waitFor()
 const rows=page.locator('.para'),expected=output(set,1),slot=expected.slot-1
 assert.equal(await rows.count(),4)
 await page.locator('.roster summary').click()
 assert.equal(await page.locator('.roster button').count(),4)
 assert((await page.locator('.roster button').nth(slot).innerText()).includes(expected.alt))
 await page.locator('.roster summary').click()
 await page.waitForTimeout(1350)
 const body=await rows.nth(slot).innerText()
 assert(body.includes(expected.alt)&&body.includes(materials[set].tips[4]))
 assert.equal(body.includes(expected.name),false)
 const reply=await page.locator('.answer .said').last().innerText()
 assert(reply.includes(expected.name)&&reply.includes(expected.alt))
 await persistent();await fits()
 await click('修改前');assert((await rows.nth(slot).innerText()).includes(expected.name))
 await click('修改后');await page.locator('.outlinePeek > summary').click()
 await click('修改要求');await click('取消修改');await click('修改要求');await click('入围方案也可以用')
 await page.locator('.make').click()
 await page.locator('.outlinePeek > summary').click()
 assert((await rows.nth(slot).innerText()).includes(expected.name))
 await click('撤销');await page.locator('.compare').waitFor()
 const doc=await page.locator('.document').innerHTML()
 await click('菜单');await page.locator('.switcher button').nth(mode==='A'?1:0).click()
 await page.locator(mode==='A'?'.grouped':'.prose').last().waitFor()
 await persistent()
 assert.equal(await page.locator('.document').innerHTML(),doc)
 assert.equal(await page.locator('.paired,.finish,.advance').count(),0)
 await field.tap()
 await page.setViewportSize({width,height:420});await page.waitForTimeout(260);await persistent()
 await page.setViewportSize({width,height:800})
 await field.fill('待补充')
 await click('菜单')
 await page.locator('.topic',{hasText:set==='X'?materials.Y.name:materials.X.name}).click()
 await page.locator('.start').waitFor()
 await click('菜单')
 await page.locator('.topic',{hasText:materials[set].name}).click()
 await page.locator('.compare').waitFor()
 assert.equal(await page.locator('.document').innerHTML(),doc)
 assert.equal(await field.inputValue(),'待补充')
 await click('新对话');await click('重新开始')
 await page.locator('.start').waitFor()
 assert.equal(await page.getByText('进入调研问卷',{exact:true}).count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS',width,mode,set,'sources, pause, defer, filter, edit, undo, switch without losing input, keyboard viewport')
 await page.close()
}))
const screenshots=(async()=>{
// Exercise a saved, unpopulated single-file copy. No typed text or answers may be in it.
const demo=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true})
demo.setDefaultTimeout(9000)
demo.on('console',msg=>{if(msg.type()==='error')console.error('Demo Error',msg.text().slice(0,240))})
demo.on('pageerror',msg=>console.error('Page Error',msg))
await demo.goto(file+'?try=1')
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
await demo.waitForTimeout(300);await stateShot('duo')
assert.equal(await demo.locator('header span.title').evaluate(el=>getComputedStyle(el).textAlign),'center')
await demo.locator('.pick[data-topic=Y]').click()
await demo.waitForTimeout(260);await stateShot('chosen')
const face=await demo.locator('style').last().textContent()
await demo.goto(file+'?v=B')
if(face.includes('font-face')){await demo.addStyleTag({content:face});await demo.evaluate(()=>document.fonts.ready)}
await demo.waitForTimeout(280);await stateShot('empty')
assert(await demo.locator('.typing').evaluate(el=>el.scrollHeight<=el.clientHeight+1))
await demo.getByRole('button',{name:'发送',exact:true}).click()
await demo.locator('.ideas').waitFor()
await demo.waitForTimeout(1100);await stateShot('ideas')
await demo.getByRole('button',{name:'发送',exact:true}).click()
await demo.locator('.choices').waitFor()
await demo.waitForTimeout(1050);await stateShot('question')
await demo.getByRole('button',{name:'只用有展出记录的作品',exact:true}).click()
await demo.locator('.make').waitFor();await demo.waitForTimeout(280);await stateShot('plan')
await demo.locator('.openAt button').nth(2).click()
await demo.locator('.compare').waitFor();await demo.waitForTimeout(420);await stateShot('deck')
const dl=demo.waitForEvent('download')
await demo.locator('.ppt').click()
const deckfile=await (await dl).path()
execFileSync('python3',['-c',`import zipfile,sys,xml.etree.ElementTree as ET
z=zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
for i in range(1,5):
 s=z.read(f'ppt/slides/slide{i}.xml').decode()
 note=z.read(f'ppt/notesSlides/notesSlide{i}.xml').decode()
 ET.fromstring(s); ET.fromstring(note)
 assert '会听指挥的树' not in s+note
 if i==3: assert '会唱歌的秋千' in s and '会唱歌的秋千' in note
assert 'ppt/slides/slide5.xml' not in z.namelist()
assert len([n for n in z.namelist() if n.startswith("ppt/media/") and n.endswith(".png")])>=4`,deckfile])
console.log('PASS editable PPTX 4 slides, 4 image files and 4 speaker notes')
await demo.locator('.outlinePeek > summary').click()
await demo.locator('.para').nth(2).evaluate(el=>el.scrollIntoView({block:'center'}))
await demo.waitForTimeout(200);await stateShot('change')
await demo.locator('.compare').evaluate(el=>el.scrollIntoView({block:'center'}))
await demo.getByRole('button',{name:'菜单',exact:true}).click()
await demo.locator('.switcher button').first().click()
await demo.locator('.prose').last().evaluate(el=>el.scrollIntoView({block:'start'}))
await demo.waitForTimeout(360);await stateShot('aresult')
await demo.locator('textarea').fill('do-not-export-this-string')
await demo.getByRole('button',{name:'菜单',exact:true}).click()
await demo.waitForTimeout(350);await stateShot('menu')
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
await copy.close()
await demo.goto(file+'?survey=preview')
if(face.includes('font-face')){await demo.addStyleTag({content:face});await demo.evaluate(()=>document.fonts.ready)}
await demo.locator('.single').waitFor();await demo.waitForTimeout(260);await stateShot('survey')
await demo.locator('.qBlock').nth(2).evaluate(el=>el.scrollIntoView({block:'start'}))
await demo.locator('.scale').first().locator('button').nth(2).click()
await demo.waitForTimeout(250);await stateShot('rate')
await demo.close()
})()
const swappedRun=(async()=>{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
 p.setDefaultTimeout(14000)
 const button=async name=>p.getByRole('button',{name,exact:true}).first().click()
 await p.goto(file+'?try=5')
 await p.locator('.duo').waitFor()
 assert.equal(await p.locator('.pick').count(),2)
 assert.equal(await p.locator('.typing').inputValue(),materials.Z.initial)
 await p.locator('.pick[data-topic=W]').click()
 assert.equal(await p.locator('.typing').inputValue(),materials.W.initial)
 for(let i=0;i<2;i++){
  assert.equal(await p.locator('.typing').inputValue(),materials[i?'Z':'W'].initial)
  await button('发送')
  await p.locator('.ideas').waitFor()
  assert.equal(await p.locator('.pick').count(),0)
  assert.equal(await p.locator(i?'.grouped':'.prose').count(),1)
  if(i===0){
   await button('新对话');await button('重新开始')
   assert.equal(await p.locator('.pick').count(),0)
   assert.equal(await p.locator('.typing').inputValue(),materials.W.initial)
   await button('发送');await p.locator('.ideas').waitFor()
  }
  await button('发送')
  await button('只用有展出记录的作品')
  await p.locator('.make').click()
  await button(i===0?'下一轮 · 科技馆声音展':'进入调研问卷')
 }
 await button('暂离');await button('只保存操作记录');await button('继续')
 const download=p.waitForEvent('download');await button('保存本次记录')
 const result=JSON.parse(readFileSync(await (await download).path(),'utf8'))
 assert.equal(result.kind,'preview')
 assert.equal(result.participant,null)
 assert.deepEqual(result.topicChoice.offered,['Z','W'])
 assert.deepEqual(result.topicChoice.selectedOrder,['W','Z'])
 assert.equal(result.topicChoice.changedFromDefault,true)
 assert.deepEqual(result.sequence,['AW','BZ'])
 assert.deepEqual(result.records.map(r=>r.mode+r.set),result.sequence)
 await p.close()
 console.log('PASS reversed first topic, restart lock, next topic, correct preview export')
})()
const pilotTest=(async()=>{
const page=await browser.newPage({viewport:{width:402,height:874},isMobile:true,hasTouch:true,offline:true})
page.setDefaultTimeout(12000)
page.on('pageerror',e=>console.error('pageError',e.message))
await page.goto(file+'?study=1')
const click=async name=>{console.log('Pilot step',name);return page.getByRole('button',{name,exact:true}).first().click()}
await page.locator('input').fill('1')
await click('同意并选择任务')
await page.locator('.duo').waitFor()
assert.equal(await page.locator('.pick').count(),2)
const input=page.locator('.typing')
await input.evaluate(el=>window.activeInput=el)
await input.fill('我的毕业展互动灵感')
await page.locator('.pick[data-topic=Y]').click()
assert.equal(await input.inputValue(),materials.Y.initial)
assert(await input.evaluate(el=>window.activeInput===el))
await page.locator('.pick[data-topic=X]').click()
assert.equal(await input.inputValue(),'我的毕业展互动灵感')
await input.fill(materials.X.initial)
assert.equal(await page.locator('.pick[data-topic=Y] .pickState').innerText(),'下一轮')
await click('菜单')
assert.equal(await page.locator('.switcher,.topic').count(),0)
await click('关闭')
for(let r=0;r<2;r++){
 await click('发送')
 await page.locator('.ideas').waitFor()
 await click('发送')
 if(!r)await page.locator('.choices').waitFor()
 await page.locator('textarea').fill('只看有展出记录的')
 await click('发送')
  await page.locator('.make').click()
  await page.locator('.compare').waitFor()
 assert.equal(await page.getByRole('button',{name:'完成',exact:true}).count(),0)
 if(!r)assert.equal(await page.getByText('进入调研问卷',{exact:true}).count(),0)
 if(!r){
  await page.locator('.outlinePeek > summary').click()
  await page.locator('.roster summary').click()
  await page.locator('.roster button').first().click()
  await click('关闭')
  await page.locator('textarea').fill('可以给这个汇报配一个封面吗')
  await click('发送')
  await page.locator('dialog').waitFor()
  await click('关闭')
  assert.equal(await page.locator('textarea').inputValue(),'可以给这个汇报配一个封面吗')
  await page.locator('textarea').fill('')
 }
 await click(r===0?'下一轮 · 校园艺术节':'进入调研问卷')
 if(!r){assert.equal(await page.locator('.survey').count(),0);await page.locator('.start').waitFor();assert.equal(await page.locator('.pick').count(),0);assert.equal(await input.inputValue(),materials.Y.initial)}
}
await page.locator('.single').waitFor()
assert.equal(await page.locator('.answers').count(),6)
assert.equal(await page.locator('.scale').count(),18)
assert.equal(await page.getByText('下一页').count(),0)
await click('回看第 1 轮');await click('最后的大纲');await click('关闭')
for(let i=0;i<6;i++){
 const answers=page.locator('.answers').nth(i)
 if(i===3)continue
 if(i===2||i===5){
  for(const optionIndex of (i===2?[1,2,3,4]:[0,2,3,4]))await answers.locator('button').nth(optionIndex).click()
  assert.equal(await answers.locator('[aria-pressed="true"]').count(),4)
 }else await answers.locator('button').nth([1,2,3,2,1,3][i]).click()
}
for(let i=1;i<18;i++)await page.locator('.scale').nth(i).locator('button').nth(3).click()
const place=await page.locator('.survey').evaluate(el=>el.scrollTop)
await click('暂离');await click('继续调研问卷')
assert(Math.abs(await page.locator('.survey').evaluate(el=>el.scrollTop)-place)<8)
assert.equal(await page.locator('.scale [aria-pressed=true]').count(),17)
await page.locator('.firstMissing').click()
assert(await page.locator('.pickQuestion').nth(3).evaluate(el=>document.activeElement===el))
await click('跳过未答题并完成')
const saved=page.waitForEvent('download')
await click('保存本次记录')
const data=JSON.parse(readFileSync(await (await saved).path(),'utf8'))
assert.equal(data.records.length,2)
assert.equal(data.kind,'pilot')
assert.deepEqual(data.sequence,['AX','BY'])
assert.deepEqual(data.topicChoice.offered,['X','Y'])
assert.deepEqual(data.topicChoice.selectedOrder,['X','Y'])
assert(data.records.every(r=>r.fromFirstSendMs<=r.totalTaskMs))
assert(data.records[0].events.some(e=>e.type==='view-list'))
assert.equal(data.records[1].decisionMs,null)
assert(data.records[0].decisionMs>=0)
assert.equal(data.records[0].score.total,2)
assert.equal(data.records[0].recognition.point,1);assert.equal(data.records[1].recognition.point,1)
assert.equal(data.records[0].usefulness,null)
assert.equal(data.records[1].score.total,null)
assert.equal(data.records[1].ease,4)
assert(data.records.every(r=>r.chosen===1&&r.keptFromOriginal===3&&r.remaining===4))
assert.equal(data.ratingScale.max,7)
assert.equal(data.layout,'single')
assert(data.surveyMs>0)
assert.equal(data.records[0].firstPreview.match,null)
console.log('PASS paired pilot, early input, deferred survey, review, resume, skipped answers, JSON export')
await page.close()
})()
const results=await Promise.allSettled([webCheck,widths,swappedRun,screenshots,pilotTest])
const singleChecks=Promise.all([320,375,430].map(async width=>{
 const p=await browser.newPage({viewport:{width,height:width===320?650:850},isMobile:true,hasTouch:true,offline:true})
 p.setDefaultTimeout(7000)
 for(const n of [7]){
  await p.goto(file+'?survey=preview')
  await p.locator('.single').waitFor()
  assert.equal(await p.locator('.pickQuestion').count(),6)
  assert.equal(await p.locator('.response').count(),2)
  assert.equal(await p.locator('.stick .scaleKey').first().locator('small').nth(1).innerText(),'4 中立')
  assert.equal(await p.locator('.rating').count(),18)
  assert.equal(await p.locator('.scale button').count(),18*n)
  assert.equal(await p.locator('.rating [aria-pressed=true]').count(),0)
  assert(await p.locator('.single').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  const end=p.locator('.scale').nth(17).locator('button').last()
  await end.click()
  assert.equal(await end.getAttribute('aria-pressed'),'true')
  await end.click()
  assert.equal(await end.getAttribute('aria-pressed'),'false')
  await p.locator('.answers').nth(2).locator('button').first().click()
  await p.locator('.answers').nth(2).locator('button').last().click()
  assert.equal(await p.locator('.answers').nth(2).locator('[aria-pressed=true]').count(),1)
  await p.locator('.response textarea').last().fill('Just testing')
  await p.getByRole('button',{name:'结束预览'}).click()
  await p.locator('.picker').waitFor()
  assert.equal(await p.locator('.survey').count(),0)
 }
 console.log('PASS seven-point rating demo, overflow, correction, unsure and exit',width)
 await p.close()
}))
await singleChecks
for(const t of results)if(t.status==='rejected')console.error('Error in test',t.reason)
assert(results.every(t=>t.status==='fulfilled'))

}finally{await browser.close()}
