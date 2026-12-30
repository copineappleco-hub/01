import React,{useState,useRef,useEffect,useLayoutEffect,createContext,useContext,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {AssistantRuntimeProvider,useExternalStoreRuntime,ThreadPrimitive,MessagePrimitive,useMessage} from '@assistant-ui/react'
import {Menu,SquarePen,Bookmark,ChevronRight,ChevronDown,Check,Plus,X,Files,Clipboard,ChevronLeft,PencilLine,Undo2,Copy,FileText,Ellipsis,SlidersHorizontal,Download,RotateCcw,Maximize,Images,ArrowDown,Speech,CheckCircle2} from 'lucide-react'
import {Sources,SourcesContent,SourcesTrigger,Source} from './Sources'
import {MobileComposer} from './MobileComposer'
import {materials,survey,planRounds,choices,output,classify} from './logic'
import {Thumb,Gallery} from './Gallery'
import {Questions} from './Survey'
import {rule,metrics} from './logic'
const params=new URLSearchParams(location.search),cx=createContext(null)
function useChat(){return useContext(cx)}
function IconButton({label,children,onClick}){return <button className="icon" onClick={onClick} aria-label={label}>{children}</button>}

function Starter(){
 const {m,set,study,round,offered,chooseTopic,canChoose,hasChat,trial}=useChat()
 if(!canChoose)return <section className="start"><div className="intro">
 <small>第 {round} 轮 / 共 2 轮</small>
 <h1>{m.title}</h1><p>挑 4 件作品，做 3 分钟汇报。<br/>老师提了新要求后，看看助手改了哪里。</p>
 </div></section>
 const items=study?offered:Object.keys(materials)
 const question=study?'想先做哪份汇报？':'想做哪份汇报？'
 return <section className={'start picker'+(study?' duo':'')}><div className="pickBody">
 <h1>{question}</h1>
 <p>{study?<>每轮挑 4 件作品，准备 3 分钟汇报。<br/>两轮里，助手的回复方式会有些不同。</>:'选个主题，挑 4 件作品，准备 3 分钟汇报。'}</p>
 <div className="topics" role="group" aria-label={question}>
 {items.map(k=>{
  const a=materials[k],current=k===set
  return <button type="button" className="pick" data-topic={k} aria-pressed={current} onClick={()=>chooseTopic(k)} key={k}>
   <span className="pickCopy"><b>{a.name}</b><small>{a.title}</small></span>
   {study?<span className="pickState">{current?'先做':'下一轮'}</span>:hasChat(k)&&!current?<span className="pickState">继续</span>:<i className="pickMark" aria-hidden="true"/>}
  </button>
 })}
 </div>
 <p className="watch">老师提了新要求后，看看助手改了哪里。</p>
 </div></section>
}
function Ideas(){
 const {m,set,openSource,open}=useChat()
 return <section className="ideas"><div className="line"><b>先看这四件作品</b><button onClick={()=>open('gallery')}>全部灵感 · 24 <ChevronRight size={15}/></button></div>
 {m.data.slice(0,4).map(([name,,int,copy,desc],i)=><button className="srcLine" key={i} onClick={()=>openSource(i)}><Thumb set={set} id={i}/><span>{name}<small>{desc}</small></span><ChevronRight size={16}/></button>)}
 <p className="promptNote">小组汇报有几分钟？我可以把这四件排成一份大纲。</p></section>
}
function Outline({set,mode,active,openSource,old=false,onList}){
 const m=materials[set],doc=output(set,old?null:active)
 return <article className="document" aria-label={old?'最初的大纲':'现在的大纲'}>
 <div className="docTitle"><FileText size={16}/>汇报大纲 · 4 页 · 3 分钟</div><h2>{m.title}</h2>
 <details className="roster" key={doc.ids.join('-')} onToggle={e=>{if(e.currentTarget.open)onList?.(old?'initial':'current')}}><summary>{old?'最初选的作品':'这份大纲用到的作品'} · 4 <ChevronDown size={15}/></summary>
 {doc.paras.map(({id},i)=><button key={id} onClick={()=>openSource(id)}><span>第 {i+1} 页</span>{m.data[id][0]}<ChevronRight size={15}/></button>)}</details>
 {doc.paras.map(({id,topic},i)=>{
 const d=m.data[id]
 return <section className="para" key={i}><small>第 {i+1} 页　·　45 秒</small><h3>{topic}</h3>
 <button className="cite" onClick={()=>openSource(id)}><Thumb set={set} id={id}/><span>{d[0]}<small>{d[1]}</small></span><ChevronRight size={17}/></button>
 <p>{d[3]}</p><p className="tip"><b>可以试试</b>　{m.tips[id]}</p>
 </section>
 })}
 <p className="endNote">{m.pitch}</p>
 </article>
}
function Clarify(){
 const {choose,active,editing,cancel,phase}=useChat()
 return <section className="clarify" aria-label="选择汇报要求">
 <p className="question">{editing?'想改成什么要求？':'有一件作品只有入围方案，没找到展出记录。汇报里也可以用吗？'}</p>
 <div className="choices">{choices.map((s,i)=><button className="option" key={s} onClick={()=>choose(i)} aria-pressed={active===i}>{s}{active===i?<Check size={16}/>:<ChevronRight size={16}/>}</button>)}</div>
 {editing&&<button className="textButton" onClick={cancel}>取消修改</button>}</section>
}
function Work(){
 const {mode,set,m,active,choose,editing,edit,undo,copy,open,openSource,history,tab,changeTab,phase,doc,study,round,done,log,nextTopic}=useChat()
 const last=history.at(-1),defer=last?.code===2
 const ask=editing||(!defer&&active==null)
 return <>
 {ask?<Clarify/>:<div className="tools">
 <button onClick={edit}><PencilLine size={16}/>{defer?'继续选择':'修改要求'}</button>
 {!!last?.stack?.length&&<button onClick={undo}><Undo2 size={16}/>撤销</button>}
 <button onClick={copy}><Copy size={15}/>复制大纲</button></div>}
 {active===1&&<div className="segments compare" role="group" aria-label="对比大纲">{['修改前','修改后'].map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>changeTab(i)}>{t}</button>)}</div>}
 {active===1&&tab===0&&<small className="oldNote">正在对照最初的四页，当前版本没有改变。</small>}
 <Outline set={set} mode={mode} active={active} openSource={openSource} old={tab===0&&active===1} onList={k=>log("view-list",k)}/>
 <div className="tools bottomTools"><button onClick={()=>open('sources')}><Files size={16}/>查看助手找到的 5 件作品</button></div>
 {study&&!editing&&tab===1&&(active!=null||defer)&&<footer className="advance"><button className="dark full" onClick={done}>{round===1?'下一轮 · '+materials[nextTopic].name:'进入调研问卷'}<ChevronRight size={17}/></button></footer>}
 {active===1&&tab===0&&<button className="ghost full" onClick={()=>changeTab(1)}>回到修改后的大纲</button>}
 </>
}
function Human(){return <MessagePrimitive.Root className="myMsg"><MessagePrimitive.Parts/></MessagePrimitive.Root>}
// The same propositions are used in both experimental conditions.
// In B the three clauses have labels, in A they read as a paragraph.
function plan(set,h){
 const m=materials[set],d=output(set,h?.active)
 if(h==='ideas')return [['主题',m.focus],['初选','我从 24 件作品里先挑了 4 件。'],['依据',m.filter]]
 if(h==='initial')return [['时间','3 分钟讲 4 页，每页 45 秒。'],['内容','每页讲一件作品，再说一个你们能试的做法。'],['初稿','先用刚才那四件，入围方案也在里面。']]
 if(h.code===8&&h.active==null)return [['撤销','已撤销刚才的选择。'],['大纲','现在是最初的四页。'],['要求','哪些作品能用，还可以重新选。']]
 if(h.code===2)return [['暂缓','好，先不改要求。'],['大纲','目前的四页和建议都留着。'],['后续','想好了随时可以继续选。']]
 if(h.code===4)return [['资料','《'+d.name+'》只有入围通知和效果图。'],['判断','光凭这些还不能确定它展出过。'],['备选','《'+d.alt+'》有现场记录。']]
 if(h.code===5)return [['开场','不妨先问大家，“'+m.title+'”'],['中间',m.lead],['结尾','最后留十秒说说你最想试的做法。']]
 if(h.active===0)return [['要求','入围方案也可以用。'],['作品',h.prev===1?'第 '+d.slot+' 页换回了《'+d.name+'》，建议也改回来了。':'四件作品和建议都照旧。'],['讲法','介绍《'+d.name+'》时会说明这只是设计设想。']]
 if(h.prev===1)return [['要求','只用有展出记录的作品。'],['核对','我又查了一遍，四件都符合。'],['保留','大纲和灵感集都没动。']]
 return [['替换','第 '+d.slot+' 页的《'+d.name+'》只有入围方案，换成了有展出记录的《'+d.alt+'》。'],['一起改','这页的设计建议也跟着改了。'],['保留','其他三页没动，原作品还在灵感集里。']]
}
function feedback(mode,set,h){return plan(set,h).map(([label,t])=>mode==='B'?label+'　'+t:t).join(mode==='B'?'\n':'')}
function Feedback({mode,set,h,progress=1}){
 const rows=plan(set,h),all=rows.map(r=>r[1]).join('')
 let n=Math.ceil(all.length*progress)
 function part(t){
  if(progress===1)return t
  const keep=Math.min(t.length,Math.max(n,0));n-=t.length
  return <>{t.slice(0,keep)}<span style={{visibility:'hidden'}}>{t.slice(keep)}</span></>
 }
 return mode==='A'?<p className="said prose">{part(all)}</p>:<dl className="said grouped">{rows.map(([key,t])=><div key={key}><dt style={n>0?undefined:{visibility:'hidden'}}>{key}</dt><dd>{part(t)}</dd></div>)}</dl>
}
function Assistant(){
 const {latest,mode,set,history}=useChat(),id=useMessage(s=>s.id),idea=id==='ideas'
 const live=latest===id,h=id.startsWith('update')?history[Number(id.slice(6))]:id
 return <MessagePrimitive.Root className="answer" data-id={id}>
 {h&&<Feedback mode={mode} set={set} h={h}/>}
 {idea&&<Ideas/>}
 {id==='initial'&&<div className="brief"><Bookmark size={16}/><p>{rule}</p></div>}
 {!idea&&live&&<Work/>}
 </MessagePrimitive.Root>
}
const msgComponents={UserMessage:Human,AssistantMessage:Assistant}
const convert=m=>({id:m.id,role:m.role,content:[{type:'text',text:m.text}]})
const latency={finding:3000,outlining:3900,changing:3200}
function Loading({phase,paused,resume}){
 const {set,mode,history,view}=useChat()
 const [clock,tick]=useState(0),elapsed=useRef(0),total=latency[phase]
 const h=phase==='finding'?'ideas':phase==='outlining'?'initial':history.at(-1)
 const lines=phase==='finding'?['在找相关作品','在看作品介绍']:phase==='outlining'?['在整理四页大纲','在写每页的建议']:['在核对要求','在检查大纲']
 useEffect(()=>{
  if(paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const start=performance.now()-elapsed.current
  const t=setInterval(()=>{elapsed.current=performance.now()-start;tick(elapsed.current)},42)
  return()=>clearInterval(t)
 },[paused])
 const progress=Math.max(0,Math.min(1,1-(total-clock)/1150))
 useLayoutEffect(()=>{
  if(progress<=0)return
  const sc=view.current,el=sc?.querySelector('.stream')
  if(el&&sc.scrollHeight-sc.clientHeight-sc.scrollTop<=el.offsetHeight+50)sc.scrollTop=sc.scrollHeight
 },[progress>0])
 return <div className="waiting" role="status">{paused?<button className="textButton" onClick={resume}>继续生成</button>:progress>0&&h?<div className="stream" aria-label="正在生成"><div aria-hidden="true"><Feedback mode={mode} set={set} h={h} progress={progress}/></div></div>:<><i aria-hidden="true"/>{lines[Number(clock>=1100)]}</>}</div>
}
function Thread(){
 const c=useChat(),{phase,view,send,history,mode,set,m,busy,open}=c
 const messages=useMemo(()=>{
  if(phase==='start')return []
  const ms=[{id:'ask',role:'user',text:c.first}]
  if(phase==='finding')return ms
  ms.push({id:'ideas',role:'assistant',text:feedback(mode,set,'ideas')})
  if(phase==='ideas')return ms
  ms.push({id:'brief',role:'user',text:c.brief})
  if(phase==='outlining')return ms
  ms.push({id:'initial',role:'assistant',text:feedback(mode,set,'initial')})
  history.forEach((h,i)=>{
   ms.push({id:'choice'+i,role:'user',text:h.text})
   if(i<history.length-1||!busy)ms.push({id:'update'+i,role:'assistant',text:feedback(mode,set,h)})
  })
  return ms
 },[phase,history,mode,set,c.first,c.brief])
 const runtime=useExternalStoreRuntime({messages,convertMessage:convert,isRunning:false,onNew:async m=>send(m.content?.[0]?.text||''),onCancel:async()=>c.stop()})
 const latest=messages.at(-1)?.id
 useEffect(()=>{
  const sc=view.current;if(!sc||phase==='start')return
  if(c.restoreScroll.current!=null&&!busy){sc.scrollTop=c.restoreScroll.current;c.restoreScroll.current=null;return}
  const id=setTimeout(()=>{
   const el=c.editing?sc.querySelector('.clarify'):busy?sc.querySelector('.waiting'):sc.querySelector('[data-id="'+latest+'"]')
   if(el)sc.scrollTop=Math.max(0,sc.scrollTop+el.getBoundingClientRect().top-sc.getBoundingClientRect().top-(c.editing?12:busy?110:latest==='initial'?14:76))
  },40)
  return ()=>clearTimeout(id)
 },[latest,c.editing])
 const v={...c,latest}
 return <cx.Provider value={v}><AssistantRuntimeProvider runtime={runtime}><ThreadPrimitive.Root className="thread">
 <ThreadPrimitive.Viewport className="scroll" ref={view} autoScroll={false} scrollToBottomOnRunStart={false} scrollToBottomOnInitialize={false} scrollToBottomOnThreadSwitch={false}>
 {phase==='start'?<Starter/>:<div className="flow"><ThreadPrimitive.Messages components={msgComponents}/>{busy&&<Loading key={phase+history.length} phase={phase} paused={c.paused} resume={c.resume}/>}</div>}
 </ThreadPrimitive.Viewport>
 <div className="dock">
 <MobileComposer actions={[]} keyboardOpen={c.keyboard} running={busy&&!c.paused&&!c.draft.trim()} value={c.draft} onValueChange={c.setDraft} onSend={()=>send(c.draft)} onStop={c.stop} onFocus={()=>c.focus(true)} onBlur={()=>c.focus(false)}/>
 </div>
 </ThreadPrimitive.Root></AssistantRuntimeProvider></cx.Provider>
}
function Sheet({name,close,children,side=false}){
 const ref=useRef(null),touch=useRef(null)
 useLayoutEffect(()=>{const el=ref.current;el.showModal();el.querySelector('h2').focus({preventScroll:true});return ()=>el.close()},[])
 function end(e){
  const p=touch.current,q=e.changedTouches[0];touch.current=null
  if(!p||!q)return
  const dx=p.clientX-q.clientX,dy=q.clientY-p.clientY
  if(side?dx>48&&dx>Math.abs(dy)*1.5:p.top&&ref.current.scrollTop<2&&dy>66&&dy>Math.abs(dx)*1.5)close()
 }
 return <dialog ref={ref} className={'sheet'+(side?' drawer':'')} aria-label={name}
 onTouchStart={e=>{touch.current=e.touches.length===1&&!e.target.closest('input,textarea,.rail')?{clientX:e.touches[0].clientX,clientY:e.touches[0].clientY,top:ref.current.scrollTop<2}:null}} onTouchEnd={end} onTouchCancel={()=>{touch.current=null}}
 onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="inside"><div className="sheetTitle"><h2 tabIndex={-1}>{name}</h2><IconButton label="关闭" onClick={close}><X size={20}/></IconButton></div>{children}</div></dialog>
}
function useToast(){
 const [msg,set]=useState(''),timer=useRef(null)
 const toast=s=>{clearTimeout(timer.current);set(s);timer.current=setTimeout(()=>set(''),2450)}
 useEffect(()=>()=>clearTimeout(timer.current),[])
 return [toast,msg?<div role="status" className="toast">{msg}</div>:null]
}
function exportFile(filename,content,type){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
async function copyText(s){
 try{await navigator.clipboard.writeText(s);return true}catch{}
 let a=document.createElement('textarea');a.value=s;a.setAttribute('readonly','');document.body.appendChild(a);a.select();a.setSelectionRange(0,s.length)
 try{return document.execCommand('copy')}catch{return false}finally{a.remove()}
}

function standalone(){return navigator.standalone===true||window.matchMedia('(display-mode: standalone)').matches}
function ScreenHelp(){
 const [full,setFull]=useState(!!document.fullscreenElement),[failed,fail]=useState(false)
 useEffect(()=>{const sync=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',sync);return()=>document.removeEventListener('fullscreenchange',sync)},[])
 return <>{standalone()?<p>你已经从主屏幕打开，系统状态栏和底部手势区仍可能显示。</p>:<>
 <p>用 iPhone 时，先在 Safari 里打开这个页面。点「共享」，选「添加到主屏幕」，开启「作为网页 App 打开」，再点「添加」。以后从新图标打开，就能收起浏览器工具栏。</p>
 <p className="fine">请在开始任务前添加。新图标会打开一份新页面，当前进度不会转过去。</p>
 {document.fullscreenEnabled&&document.documentElement.requestFullscreen&&<button className="dark full" onClick={async()=>{try{if(full)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{fail(true)}}}>{full?'退出全屏':'在此浏览器切换全屏'}</button>}
 {failed&&<p>当前浏览器没有允许全屏，可以按上面的步骤添加到主屏幕。</p>}</>}</>
}
function Chat({mode,set,study,round,exit,swap,complete,sessions,restart,attempt,offered,pickFirst,locked,commitOrder,trial,nextTopic}){
 const m=materials[set],saved=useRef(study?null:sessions.current.get(set)).current
 const [phase,step]=useState(saved?.phase??'start'),[draft,setDraft]=useState(saved?.draft??m.initial),[history,update]=useState(saved?.history??[]),[editing,editFlag]=useState(saved?.editing??false),[tab,setTab]=useState(saved?.tab??1),[sheet,openSheet]=useState(null),[keyboard,focus]=useState(false),[paused,pause]=useState(saved?.paused??false),[toast,notice]=useToast(),[first,saveFirst]=useState(saved?.first??m.initial),[brief,saveBrief]=useState(saved?.brief??m.prompt)
 const parentSheet=useRef(null),anchor=useRef(null),view=useRef(null),events=useRef([]),start=useRef(0),begun=useRef(Date.now()),pending=useRef(saved?.pending??null),gesture=useRef(null),restoreScroll=useRef(saved?.scroll??null),lock=useRef(false)
 const timer=useRef({phase:null,left:0})
 const log=(type,value)=>{if(study)events.current.push({ms:Date.now()-begun.current,type,value})}
 const open=s=>{if(s!==null&&document.activeElement?.tagName==='TEXTAREA')document.activeElement.blur();if(s==='gallery'||s==='task'||s==='sources')log('view',s);openSheet(s)}
 const last=history.at(-1),active=last?.active??null,doc=output(set,active),busy=['finding','outlining','changing'].includes(phase)
 function stop(){pause(true);log('pause')}
 function resume(){pause(false);log('resume')}
 const firstDrafts=useRef(new Map())
 const canChoose=!study||(round===1&&!locked)
 function chooseTopic(k){
  if(phase!=='start'||!canChoose||k===set)return
  if(!study){switchTo(mode,k);return}
  if(!offered.includes(k))return
  firstDrafts.current.set(set,draft)
  const a=materials[k]
  setDraft(firstDrafts.current.get(k)??a.initial);saveFirst(a.initial);saveBrief(a.prompt)
  pickFirst(k)
 }
 function remember(){
  if(!study)sessions.current.set(set,{phase,draft,history,editing,tab,paused,first,brief,pending:pending.current,scroll:view.current?.scrollTop??0})
 }
 function switchTo(v,k){
  if(study)return
  if(k!==set)remember()
  else if(v!==mode){
   const pane=view.current
   const edge=pane.getBoundingClientRect().top
   const el=Array.from(pane.querySelectorAll('.myMsg,.said,.ideas,.brief,.clarify,.tools,.document,.para')).find(x=>x.getBoundingClientRect().bottom>edge)
   if(el)anchor.current={el:el.closest('.answer')||el,y:(el.closest('.answer')||el).getBoundingClientRect().top}
   if(el?.closest('.document')||el?.matches('.ideas,.brief,.clarify,.tools'))anchor.current={el,y:el.getBoundingClientRect().top}
  }
  open(null);swap(v,k)
 }
 useLayoutEffect(()=>{
  const a=anchor.current
  if(a?.el?.isConnected&&view.current)view.current.scrollTop+=a.el.getBoundingClientRect().top-a.y
  anchor.current=null
 },[mode])
 function swipe(e){
  const p=gesture.current,q=p?.last??e.changedTouches[0];gesture.current=null
  if(!p||!q||sheet!=null||window.getSelection()?.toString())return
  const dx=q.clientX-p.clientX
  if(dx>54&&dx>Math.abs(q.clientY-p.clientY)*1.65)open('menu')
 }
 useEffect(()=>{
  if(!busy||paused)return
  const t0=Date.now(),clock=timer.current
  if(clock.phase!==phase){clock.phase=phase;clock.left=latency[phase]}
  const t=setTimeout(()=>{
   clock.phase=null
   if(phase==='finding'){step('ideas');setDraft(s=>s||m.prompt);log('ideas');return}
   if(phase==='outlining'){
    start.current=Date.now();log('ready')
    if(pending.current){const {code,text}=pending.current;pending.current=null;choose(code,text,true);return}
   }
   step('ready');log('result',active)
  },clock.left)
  return ()=>{clearTimeout(t);if(clock.phase===phase)clock.left=Math.max(0,clock.left-(Date.now()-t0))}
 },[phase,paused])
 function openSource(i){parentSheet.current=sheet;log('open-source',i);open(i)}
 function changeTab(i){log('view-version',i?'current':'initial');setTab(i)}
 function choose(i,text,queued=false){
  if(i==null||(!queued&&phase!=='ready'))return
  const fresh=i>1?active:i
  const stack=last?.stack||[]
  update(h=>[...h,{code:i,active:fresh,prev:active,text:text||choices[i],stack:i<3?[...stack,active]:stack}])
  log(i>2?'followup':i===2?'defer':'choose',{code:i,via:text?'typed':'button',changed:i<2&&active!==null&&active!==i})
  editFlag(false);setTab(1);pause(false);step('changing')
 }
 function edit(){editFlag(true);log('edit')}
 function cancel(){editFlag(false);log('cancel')}
 function undo(){
  if(!last?.stack?.length)return
  const previous=last.stack.at(-1)
  update(h=>[...h,{code:8,text:'撤销上一步',prev:active,active:previous,stack:last.stack.slice(0,-1)}])
  setTab(1);editFlag(false);log('undo',previous);step('changing')
 }
 function send(raw){
  const text=String(raw||'').trim()
  if(!text)return
  let code=classify(text)
  if(busy){
   if(['finding','outlining'].includes(phase)&&[0,1,2].includes(code)){pending.current={code,text};setDraft('');pause(false);toast('收到，整理时会一起考虑。');log('queued',code)}
   else toast('这条消息还在输入框里，等当前回复完成后可以再发。')
   return
  }
  if(phase==='start'||phase==='ideas'){
   const firstTurn=phase==='start',expected=firstTurn?m.initial:m.prompt
   if(text!==expected){
    if(!firstTurn&&code===3){open('gallery');return}
    if(!firstTurn&&[0,1,2].includes(code)){pending.current={code,text};log('queued',code)}
    else if(!(firstTurn?/毕业展|灵感|互动|装置|艺术节|科技馆|声音|阅读|图书馆|参考/.test(text):/四页|4页|大纲|汇报|三分钟|PPT/i.test(text))){
      open('prompt');return
    }
   }
   if(firstTurn){
    if(study&&round===1&&!locked)commitOrder(set,Date.now()-begun.current)
    saveFirst(text)
   }else saveBrief(pending.current?expected:text)
   log('send',firstTurn?'initial':'outline');step(firstTurn?'finding':'outlining');setDraft('');return
  }
  if(code===3){open('sources');setDraft('');return}
  if(code<0){open('help');return}
  setDraft('');choose(code,text)
 }
 async function copy(){
  const o=output(set,tab===0?null:active)
  const s=[m.title,...o.paras.map(({id,topic},i)=>'第 '+(i+1)+' 页　'+topic+'\n《'+m.data[id][0]+'》\n'+m.data[id][3]+'\n可以试试　'+m.tips[id]),m.pitch].join('\n\n')
  toast(await copyText(s)?(tab===0?'最初的大纲已复制':'大纲已复制'):'复制受限，请长按文字复制')
 }
 function done(){
  if(!study||busy||editing||lock.current||tab===0||(active==null&&last?.code!==2))return
  lock.current=true;log('advance',active)
  const t=Date.now(),ev=events.current,changes=ev.filter(e=>e.type==='choose'),snapshot=ev.slice()
  complete({set,mode,round,restarts:attempt,events:snapshot,lastFeedback:last?feedback(mode,set,last):m.lead,chosen:active,correctCondition:active===1,firstChoice:changes[0]?.value.code??null,numberOfChanges:changes.filter(e=>e.value.changed).length,openEdit:ev.filter(e=>e.type==='edit').length,cancelEdit:ev.filter(e=>e.type==='cancel').length,deferrals:ev.filter(e=>e.type==='defer').length,undoCount:ev.filter(e=>e.type==='undo').length,sourceViews:ev.filter(e=>e.type==='open-source').length,initial:output(set,null).paras.map(p=>p.id),pages:doc.paras.map(p=>p.id),finalWorks:doc.ids,remaining:doc.ids.length,keptFromOriginal:doc.ids.filter(i=>i!==4).length,durationMs:t-start.current,totalTaskMs:t-begun.current,fromFirstSendMs:t-begun.current-(ev.find(e=>e.type==='send')?.ms??0),decisionMs:!changes.length||ev.some(e=>e.type==='queued'&&e.ms<=(changes[0]?.ms??0))?null:Math.max(0,changes[0].ms-(ev.find(e=>e.type==='ready')?.ms??0))})
 }
 const name=typeof sheet==='number'?m.data[sheet][0]:({menu:study?'这次汇报':'对话',task:'汇报要求',sources:'助手找到的参考作品',gallery:'助手找到的灵感',restart:'新建对话？',exit:'退出这次体验？',save:'保存到设备',full:'全屏使用',prompt:'换个说法试试',help:'想补充什么？'})[sheet]
 const c={mode,set,m,first,brief,phase,draft,setDraft,history,editing,tab,open,keyboard,focus,view,active,doc,stop,send,openSource,changeTab,choose,edit,cancel,undo,copy,busy,paused,resume,study,round,done,restoreScroll,log,offered,chooseTopic,canChoose,trial,nextTopic,hasChat:k=>sessions.current.has(k)&&sessions.current.get(k)?.phase!=='start'}
 const found=!['start','finding'].includes(phase),showRule=['ready','changing'].includes(phase)
 return <cx.Provider value={c}>
 <div className={'chatCanvas'+(sheet==='menu'?' shifted':'')} onTouchStart={e=>{const a=e.touches[0];gesture.current=e.touches.length===1&&a.clientX>18&&a.clientX<100&&!e.target.closest('textarea,input,.rail,button')?{clientX:a.clientX,clientY:a.clientY}:null}} onTouchMove={e=>{if(e.touches.length!==1)gesture.current=null;else if(gesture.current)gesture.current.last=e.touches[0]}} onTouchEnd={swipe} onTouchCancel={()=>{gesture.current=null}}>
 <header><IconButton label="菜单" onClick={()=>open('menu')}><Menu size={22}/></IconButton>
 {phase==='start'&&canChoose?<span className="title">{study?(trial?'双轮预览':'双轮体验'):'新对话'}</span>:<button className="title" aria-label={'查看汇报要求，'+m.name} onClick={()=>open('task')}>{m.name}<ChevronDown size={14}/></button>}
 <IconButton label="新对话" onClick={()=>{if(phase==='start'&&draft===m.initial){view.current?.scrollTo(0,0);document.querySelector('.typing')?.focus();return}open('restart')}}><SquarePen size={20}/></IconButton></header>
 <Thread/></div>
 {sheet!==null&&<Sheet key={String(sheet)} side={sheet==='menu'} name={name} close={()=>open(null)}>
 {sheet==='menu'&&<>
 {!study&&<>
 <div className="segments switcher" role="group" aria-label="切换反馈方式">{['A','B'].map((t,i)=><button key={t} aria-pressed={mode===t} onClick={()=>switchTo(t,set)}>{i?'B　分项':'A　整段'}</button>)}</div>
 <div className="lab">换个主题</div>
 {Object.entries(materials).map(([k,a])=><button className="menuRow topic" key={k} aria-pressed={set===k} onClick={()=>switchTo(mode,k)}>{a.name}{set===k?<Check size={17}/>:sessions.current.has(k)&&sessions.current.get(k)?.phase!=='start'?<small>继续</small>:null}</button>)}
 <div className="divider"/></>}
 <button className="menuRow" onClick={()=>open('task')}><Bookmark size={18}/>汇报要求</button>
 {found&&<button className="menuRow" onClick={()=>open('gallery')}><Images size={18}/>全部灵感</button>}
 {found&&<button className="menuRow" onClick={()=>open('sources')}><Files size={18}/>助手找到的参考作品</button>}
 <button className="menuRow" onClick={()=>open('full')}><Maximize size={18}/>全屏使用</button>
 {study?<button className="menuRow quiet" onClick={()=>open('exit')}>退出本次体验</button>:<>
 <div className="divider"/>
 <button className="menuRow" onClick={()=>exit(true)}><SlidersHorizontal size={18}/>双轮体验</button>
 <button className="menuRow" onClick={()=>open('save')}><Download size={18}/>保存独立网页</button>
 <p className="fine">自由预览 · 作品是虚构的，助手按预设内容回复。切换主题会保留这次打开的对话。</p></>}
 </>}
 {sheet==='full'&&<ScreenHelp/>}
 {sheet==='task'&&<><p>{m.about}</p><p className="detail">{showRule?rule:'准备一份 3 分钟的汇报。老师提出新要求后，看看助手改了哪些地方，哪些没动。'}</p></>}
 {sheet==='gallery'&&<Gallery set={set} open={openSource}/>}
 {sheet==='sources'&&<Sources defaultOpen><SourcesTrigger count={5}>初选 4 件 · 备选 1 件<ChevronDown className="rotate" size={16}/></SourcesTrigger><SourcesContent>{m.data.map(([t,f],i)=><Source key={i} onClick={()=>openSource(i)}><Thumb set={set} id={i}/><span>{t}{showRule?(doc.ids.includes(i)?' · 已选':' · 未选'):(i===4?' · 备选':'')}<small>{f}</small></span><ChevronRight size={16}/></Source>)}</SourcesContent></Sources>}
 {typeof sheet==='number'&&<><small>{m.data[sheet][1]}</small><p className="detail">{m.data[sheet][2]}</p><button className="ghost" onClick={()=>open('sources')}>看助手找到的 5 件作品</button>{parentSheet.current==='gallery'&&<button className="textButton full" onClick={()=>open('gallery')}>回到灵感集</button>}</>}
 {sheet==='prompt'&&<><p>这次可以请助手找作品、整理汇报。试试下面这条消息，也可以关掉这里自己改。</p><button className="dark full" onClick={()=>{setDraft(phase==='start'?m.initial:m.prompt);open(null)}}>使用预设消息</button></>}
 {sheet==='help'&&<><p>我还没听懂。你可以接着改，也可以选一句。</p>{[...choices,'为什么这样选？','开场怎么讲？'].map(s=><button className="menuRow" key={s} onClick={()=>{setDraft(s);open(null)}}>{s}</button>)}</>}
 {sheet==='restart'&&<><p>{study?'只会重新开始这一轮，主题不变。':'只清空这个主题的对话，其他主题不变。'}</p><button className="dark full" onClick={()=>restart(set)}>重新开始</button></>}
 {sheet==='exit'&&<><p>这两轮的选择和打分都会清空。</p><button className="dark full" onClick={()=>exit(false)}>退出并清空</button></>}
 {sheet==='save'&&<><p>只保存完整网页，不带对话和答题记录。请用支持运行本地网页的浏览器打开。</p><button className="dark full" onClick={()=>exportFile('shiye.html',window.cleanHTML,'text/html;charset=utf-8')}>下载单文件</button></>}
 </Sheet>}{notice}
 </cx.Provider>
}

function emptyForm(){return {i:0,notes:['',''],forms:[0,1].map(()=>({picks:[null,null,null],ratings:Array(9).fill(null),reviewMs:0,surveyMs:0,views:[]}))}}
const trialSlot=/^[1-8]$/.test(params.get('try')||'')&&!params.has('study')?params.get('try'):''
function App(){
 const [mode,setMode]=useState(params.get('v')==='B'?'B':'A'),[set,pickSet]=useState(Object.keys(materials).includes(params.get('set'))?params.get('set'):'X')
 const [trial,preview]=useState(!!trialSlot),[locked,freeze]=useState(false),[firstTopic,changeFirst]=useState(null),[choiceLog,logOrder]=useState(null)
 const [stage,go]=useState(trialSlot?'pair':params.get('study')==='1'?'consent':'demo'),[num,number]=useState(trialSlot),[records,bank]=useState([]),[toast,notice]=useToast(),[nonce,reset]=useState(0),[progress,setProgress]=useState(emptyForm),[notes,note]=useState([]),[sheet,open]=useState(null),[started,start]=useState(false)
 const sessions=useRef(new Map()),[attempt,count]=useState(0)
 const restart=key=>{sessions.current.delete(key);reset(k=>k+1);count(n=>n+1)}
 const study=stage==='pair',id=Number(num),round=records.length+1
 const {sequence,offered,order}=planRounds(id,firstTopic)
 const commitOrder=(k,ms)=>{
  if(locked)return
  freeze(true);changeFirst(k)
  logOrder({offered,defaultFirst:offered[0],first:k,changedFromDefault:k!==offered[0],selectedOrder:order,initialScreenMs:ms})
 }
 const url=q=>{if(location.protocol==='https:')try{window.history.replaceState(null,'',location.pathname+'?'+q)}catch{}}
 const swap=(v,m)=>{setMode(v);pickSet(m);url('v='+v+'&set='+m)}
 const exit=join=>{preview(false);changeFirst(null);freeze(false);logOrder(null);sessions.current.clear();count(0);bank([]);number('');note([]);start(false);reset(k=>k+1);setProgress(emptyForm());open(null);go(join?'consent':'demo');url(join?'study=1':'v='+mode+'&set='+set)}
 const complete=r=>{count(0);bank([...records,r]);if(round===2){start(true);go('survey')}}
 const json=JSON.stringify({version:'clarification-pilot-5',kind:trial?'preview':'pilot',participant:trial?null:num,topicChoice:choiceLog,sequence,records,notes,questionnaire:stage==='export'?'finished':'not started',itemLabels:survey,works:Object.fromEntries(Object.keys(materials).map(key=>[key,materials[key].data.map(r=>r[0])]))},null,2)
 const clear=<button className="textButton" onClick={()=>open('clear')}>退出并清空</button>
 useEffect(()=>{if(!study&&stage!=='demo')document.querySelector('.stage')?.scrollTo(0,0)},[stage])
 if(study||stage==='demo'){
  const [v,m]=study?sequence[round-1]:[mode,set]
  return <Chat key={[study?'pair':m,round,stage,nonce].join('-')} offered={offered} pickFirst={changeFirst} locked={locked} commitOrder={commitOrder} trial={trial} nextTopic={order[1]} mode={v} set={m} study={study} round={round} exit={exit} swap={swap} complete={complete} sessions={sessions} attempt={attempt} restart={restart}/>
 }
 if(stage==='survey')return <Questions records={records} progress={progress} setProgress={setProgress} leave={()=>go('gate')} finish={(data,answers)=>{bank(data);note(answers);go('export')}} Sheet={Sheet} Outline={Outline}/>
 return <div className="stage solo">
 {stage==='consent'&&<>
  <small>自愿参加 · 两轮体验</small><h1>和助手一起准备两份汇报</h1><p>你来选先做哪份。两轮中，助手会用不同的方式回复。都做完后再填问卷。</p>
  <p className="fine">作品是虚构的，助手按预设内容回复。输入框里的话可以直接发。可随时退出或跳题。</p>
  <p className="fine">研究会记录操作、用时和问卷回答，用于了解大家怎么核对修改。记录只在本页，刷新或关闭会丢失。是否导出交给研究者由你决定。</p>
  <label>研究者给你的编号<input inputMode="numeric" type="text" placeholder="不需要姓名" value={num} onChange={e=>number(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>
  <button className="dark full" disabled={!id} onClick={()=>go('pair')}>同意并选择任务</button><div className="line"><button className="textButton" onClick={()=>exit(false)}>先不参加</button><button className="textButton" onClick={()=>open('full')}><Maximize size={16}/>全屏使用</button></div></>}
 {stage==='gate'&&<><CheckCircle2 size={30}/><h1>两轮任务都完成了</h1><p>接下来可以分别回看两份大纲，回答几个核对问题，再说说每次使用的感受。</p><p className="fine">共 13 页，可以跳题。进度只保留在当前页面，请先别刷新或关闭。</p>
 <button className="dark full" onClick={()=>{start(true);go('survey')}}>{started?'继续调研问卷':'进入调研问卷'}</button>
 <button className="textButton" onClick={()=>open('skip')}>只保存操作记录</button>{clear}</>}
 {(stage==='export'||stage==='skip')&&<><h1>{trial?'双轮预览结束':stage==='export'?'谢谢你的反馈':'两份大纲已保留'}</h1><p>{trial?'这份记录会标为预览，和参与者的回答分开。':'记录还在本页，没有自动上传。愿意交给研究者的话，请在关闭前保存或复制。'}</p>
 <button className="dark full" onClick={()=>exportFile((trial?'preview-':'pilot-')+num+'.json',json,'application/json')}>保存本次记录</button>
 <button className="ghost" onClick={async()=>toast(await copyText(json)?'已复制':'请使用保存按钮')}>复制本次记录</button>
 {stage==='skip'&&<button className="textButton" onClick={()=>go('gate')}>返回问卷入口</button>}{clear}</>}
 {sheet&&<Sheet name={sheet==='full'?'全屏使用':sheet==='clear'?'确定退出吗？':'先跳过问卷？'} close={()=>open(null)}>{sheet==='full'?<ScreenHelp/>:sheet==='clear'?<><p>关闭后，未导出的操作和回答都会清空。</p><button className="dark full" onClick={()=>exit(false)}>确认清空</button></>:<><p>可以单独保存两次任务的操作记录。</p><button className="dark full" onClick={()=>{open(null);go('skip')}}>继续</button></>}</Sheet>}
 {notice}</div>
}
let frame
function resize(){
 cancelAnimationFrame(frame)
 frame=requestAnimationFrame(()=>{
 const vv=window.visualViewport
 if(vv&&Math.abs(vv.scale-1)>.025)return
 const root=document.documentElement
 root.style.setProperty('--height',Math.round(vv?.height||window.innerHeight)+'px')
 root.style.setProperty('--top',Math.max(0,Math.round(vv?.offsetTop||0))+'px')
 root.classList.toggle('raised',!!vv&&window.innerHeight-vv.height>120)
 })
}
resize()
for(const event of ['resize','scroll'])window.visualViewport?.addEventListener(event,resize)
for(const event of ['resize','pageshow','orientationchange','focusin','focusout'])window.addEventListener(event,()=>{resize();setTimeout(resize,320)},{passive:true})
createRoot(document.getElementById('app')).render(<App/>)
