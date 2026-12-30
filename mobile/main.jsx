import React,{useState,useRef,useEffect,useLayoutEffect,createContext,useContext,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {AssistantRuntimeProvider,useExternalStoreRuntime,ThreadPrimitive,MessagePrimitive,useMessage} from '@assistant-ui/react'
import {Menu,SquarePen,Bookmark,ChevronRight,ChevronDown,Check,Plus,X,Files,Clipboard,ChevronLeft,PencilLine,Undo2,Copy,FileText,Ellipsis,SlidersHorizontal,Download,RotateCcw,Maximize,Images,ArrowDown,Speech,CheckCircle2} from 'lucide-react'
import {Sources,SourcesContent,SourcesTrigger,Source} from './Sources'
import {MobileComposer} from './MobileComposer'
import {materials,survey,schedules,choices,output,classify} from './logic'
import {Thumb,Gallery} from './Gallery'
import {Questions} from './Survey'
import {rule,metrics} from './logic'
const params=new URLSearchParams(location.search),cx=createContext(null)
function useChat(){return useContext(cx)}
function IconButton({label,children,onClick}){return <button className="icon" onClick={onClick} aria-label={label}>{children}</button>}

function Starter(){
 const {m,set}=useChat()
 return <section className="start"><div className="intro">
 <div className="fan" aria-hidden="true">{[0,2,1].map(i=><Thumb set={set} id={i} key={i}/>)}</div>
 <h1>{m.title}</h1><p>{m.about}</p>
 <p className="actionHint">先发送下面的消息找灵感。看到作品后，再发送下一条消息，把它们整理成大纲。</p>
 </div></section>
}
function Ideas(){
 const {m,set,openSource,open}=useChat()
 return <section className="ideas"><div className="line"><b>先看这四件作品</b><button onClick={()=>open('gallery')}>灵感集 · 24 <ChevronRight size={15}/></button></div>
 {m.data.slice(0,4).map(([name,,int,copy,desc],i)=><button className="srcLine" key={i} onClick={()=>openSource(i)}><Thumb set={set} id={i}/><span>{name}<small>{desc}</small></span><ChevronRight size={16}/></button>)}
 <p className="promptNote">要拿去汇报的话，打算讲多久？我可以帮你把这四件串成一个故事。</p></section>
}
function Outline({set,mode,active,openSource,old=false}){
 const m=materials[set],doc=output(set,old?null:active)
 return <article className="document" aria-label={old?'最初的大纲':'现在的大纲'}>
 <div className="docTitle"><FileText size={16}/>汇报大纲 · 4 页 · 3 分钟</div><h2>{m.title}</h2>
 {doc.paras.map(({id,topic},i)=>{
 const d=m.data[id],mark=mode==='B'&&id===4
 return <section key={i} className={'para '+(mark?'paired':'')}><small>第 {i+1} 页　·　45 秒</small><h3>{topic}</h3>
 {mark&&<div className="annotation">原来的《{doc.name}》只有入围方案，换成下面这件有展出记录的作品。设计建议也一起改了。</div>}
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
 const {mode,set,m,active,choose,editing,edit,undo,copy,open,openSource,history,tab,changeTab,phase,doc}=useChat()
 const last=history.at(-1),defer=last?.code===2
 const ask=editing||(!defer&&active==null)
 return <>
 {ask?<Clarify/>:<div className="tools">
 <button onClick={edit}><PencilLine size={16}/>{defer?'继续选择':'修改要求'}</button>
 {!!last?.stack?.length&&<button onClick={undo}><Undo2 size={16}/>撤销</button>}
 <button onClick={copy}><Copy size={15}/>复制大纲</button></div>}
 {active===1&&<div className="segments compare" role="group" aria-label="对比大纲">{['修改前','修改后'].map((t,i)=><button key={t} aria-pressed={tab===i} onClick={()=>changeTab(i)}>{t}</button>)}</div>}
 {active===1&&tab===0&&<small className="oldNote">正在对照最初的四页，当前版本没有改变。</small>}
 <Outline set={set} mode={mode} active={active} openSource={openSource} old={tab===0&&active===1}/>
 <div className="tools bottomTools"><button onClick={()=>open('gallery')}><Images size={17}/>回看灵感集</button><button onClick={()=>open('sources')}><Files size={17}/>核对资料</button></div>
 </>
}
function Human(){return <MessagePrimitive.Root className="myMsg"><MessagePrimitive.Parts/></MessagePrimitive.Root>}
function Assistant(){
 const {latest,phase,history,mode,active,typing,skip,extra}=useChat(),id=useMessage(s=>s.id),idea=id==='ideas'
 const live=latest===id
 return <MessagePrimitive.Root className="answer" data-id={id}>
 <div className="said">{live&&typing?<button className="type" onClick={skip} aria-label="显示完整回复">{typing}</button>:<MessagePrimitive.Parts/>}</div>
 {idea&&<Ideas/>}
 {id==='initial'&&live&&<div className="brief"><Bookmark size={16}/><p>{rule}</p></div>}
 {id==='initial'&&!live&&<div className="muted">初稿里有一件入围方案。汇报里也可以用吗？</div>}
 {!idea&&live&&<Work/>}
 </MessagePrimitive.Root>
}
const msgComponents={UserMessage:Human,AssistantMessage:Assistant}
const convert=m=>({id:m.id,role:m.role,content:[{type:'text',text:m.text}]})
function feedback(mode,set,h){
 const d=output(set,h.active),m=materials[set]
 if(h.code===8&&h.active===null)return '已撤销。现在显示的是最初的四页，要用哪些作品还可以再选。'
 if(h.code===2)return '好，先不改。我把每页怎么讲、能借鉴什么都写在下面了，等你想好了再换。'
 if(h.code===4)return '《'+d.name+'》的资料里只有入围通知和效果图。它可能展出过，但光看这份材料还不能确定。备选的《'+d.alt+'》有展览现场记录。'
 if(h.code===5)return '开场可以直接问大家：“'+m.title+'” 停一拍，让大家先猜一猜。'+m.lead+' 最后留十秒说说你最想尝试的做法。'
 if(h.active===0)return (h.prev===1?'已换回《'+d.name+'》，也恢复了原来的设计建议。':'好，入围方案也可以用。我保留了最初的四件作品。')+' 讲到方案时，我会用“设计师设想”来介绍它，避免把效果图当成展览现场。'
 if(h.prev===1)return '我又核对了一遍，目前四件都有展出记录。原来的作品还在灵感集里。'
 return (mode==='A'?'按你说的，只用有展出记录的作品。第 '+d.slot+' 页的《'+d.name+'》只有入围方案，我换成了《'+d.alt+'》，设计建议也跟着改了。':'我按展出记录核对了四件作品，具体改动标在对应页了。')+' 另外三页没动，原来的作品也留在灵感集里。'
}
function Thread(){
 const c=useChat(),{phase,view,send,history,mode,set,m,busy,open}=c
 const messages=useMemo(()=>{
  if(phase==='start')return []
  const ms=[{id:'ask',role:'user',text:c.first}]
  if(phase==='finding')return ms
  ms.push({id:'ideas',role:'assistant',text:set==='X'?'我挑了四件不用看说明就能玩的作品。有的靠影子，有的会主动凑过来，路过的人做一个小动作就有回应。':'我挑了四件不用先开口邀请对方的作品。有的让人隔着一扇窗遇见，有的需要两个人一起动手。'})
  if(phase==='ideas')return ms
  ms.push({id:'brief',role:'user',text:c.brief})
  if(phase==='outlining')return ms
  ms.push({id:'initial',role:'assistant',text:m.lead})
  history.forEach((h,i)=>{
   ms.push({id:'choice'+i,role:'user',text:h.text})
   if(i<history.length-1||!busy)ms.push({id:'update'+i,role:'assistant',text:feedback(mode,set,h)})
  })
  return ms
 },[phase,history,mode,set,c.first,c.brief])
 const runtime=useExternalStoreRuntime({messages,convertMessage:convert,isRunning:false,onNew:async m=>send(m.content?.[0]?.text||''),onCancel:async()=>c.stop()})
 const [jump,show]=useState(false),last=messages.at(-1),latest=last?.id,[n,write]=useState(0)
 const typing=!busy&&last?.role==='assistant'&&n>=0&&n<last.text.length?last.text.slice(0,Math.max(1,n)):''
 useLayoutEffect(()=>{
  if(busy||phase==='start')return
  const max=last.text.length
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){write(-1);return}
  write(2)
  let i=2,t=setInterval(()=>{i+=3;write(x=>x===-1?-1:i);if(i>=max)clearInterval(t)},32)
  return ()=>clearInterval(t)
 },[latest])
 const check=()=>{const sc=view.current;if(sc)show(sc.scrollHeight-sc.clientHeight-sc.scrollTop>220)}
 useEffect(()=>{const sc=view.current;if(!sc)return;sc.addEventListener('scroll',check,{passive:true});const ro=new ResizeObserver(check);ro.observe(sc);if(sc.firstElementChild)ro.observe(sc.firstElementChild);check();return()=>{ro.disconnect();sc.removeEventListener('scroll',check)}},[phase==='start'])
 useEffect(()=>{
  const sc=view.current;if(!sc||phase==='start')return
  const id=setTimeout(()=>{
   const el=c.editing?sc.querySelector('.clarify'):busy?sc.querySelector('.waiting'):sc.querySelector('[data-id="'+latest+'"]')
   if(el)sc.scrollTop=Math.max(0,sc.scrollTop+el.getBoundingClientRect().top-sc.getBoundingClientRect().top-(c.editing?12:busy?110:latest==='initial'?14:76))
   check()
  },40)
  return ()=>clearTimeout(id)
 },[latest,c.editing,mode])
 const v={...c,latest,typing,skip:()=>write(-1)}
 return <cx.Provider value={v}><AssistantRuntimeProvider runtime={runtime}><ThreadPrimitive.Root className="thread">
 <ThreadPrimitive.Viewport className="scroll" ref={view} autoScroll={false} scrollToBottomOnRunStart={false} scrollToBottomOnInitialize={false} scrollToBottomOnThreadSwitch={false}>
 {phase==='start'?<Starter/>:<div className="flow"><ThreadPrimitive.Messages components={msgComponents}/>{busy&&<div role="status" className="waiting">{c.paused?<button className="textButton" onClick={c.resume}>继续生成</button>:<>{phase==='finding'?'在看作品资料':phase==='outlining'?'在整理四页大纲':'在核对作品和建议'}<span>…</span></>}</div>}</div>}
 </ThreadPrimitive.Viewport>
 <div className="dock">
 {phase==='ready'&&!c.keyboard&&<div className="dockNote anchorNav"><button onClick={()=>{const el=view.current.querySelector('.clarify,.tools');if(el)view.current.scrollTop+=el.getBoundingClientRect().top-view.current.getBoundingClientRect().top-68}}>查看要求</button><span>·</span><button onClick={()=>open('gallery')}>灵感集</button><span>·</span><button onClick={()=>{view.current.querySelector('.document')?.scrollIntoView({block:'start'})}}>四页大纲</button></div>}
 {phase==='ideas'&&<div className="dockNote">下一步 · 把选好的四件作品整理成大纲</div>}
 {phase==='outlining'&&<div className="dockNote">整理时也可以补充要求</div>}
 <MobileComposer actions={[]} keyboardOpen={c.keyboard} running={busy&&!c.paused&&!c.draft.trim()} value={c.draft} onValueChange={c.setDraft} onAttach={()=>open('sources')} onSend={()=>send(c.draft)} onStop={c.stop} onFocus={()=>c.focus(true)} onBlur={()=>c.focus(false)}/>
 </div>
 </ThreadPrimitive.Root></AssistantRuntimeProvider></cx.Provider>
}
function Sheet({name,close,children}){
 const ref=useRef(null);
 useEffect(()=>{let el=ref.current;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} className="sheet" aria-label={name} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}><div className="inside"><div className="sheetTitle"><h2>{name}</h2><IconButton label="关闭" onClick={close}><X size={20}/></IconButton></div>{children}</div></dialog>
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
function Chat({mode,set,study,round,exit,swap,complete}){
 const m=materials[set]
 const [phase,step]=useState('start'),[draft,setDraft]=useState(m.initial),[history,update]=useState([]),[editing,editFlag]=useState(false),[tab,setTab]=useState(1),[sheet,openSheet]=useState(null),[keyboard,focus]=useState(false),[paused,pause]=useState(false),[toast,notice]=useToast(),[first,saveFirst]=useState(m.initial),[brief,saveBrief]=useState(m.prompt)
 const parentSheet=useRef(null),view=useRef(null),events=useRef([]),start=useRef(0),begun=useRef(Date.now()),pending=useRef(null),finishAt=useRef(0)
 const log=(type,value)=>{if(study)events.current.push({ms:Date.now()-begun.current,type,value})}
 const open=s=>{if(s==='gallery'||s==='task'||s==='sources')log('view',s);openSheet(s)}
 const last=history.at(-1),active=last?.active??null,doc=output(set,active),busy=['finding','outlining','changing'].includes(phase)
 function stop(){pause(true);log('pause')}
 function resume(){pause(false);log('resume')}
 useEffect(()=>{
  if(!busy||paused)return
  const t=setTimeout(()=>{
   if(phase==='finding'){step('ideas');setDraft(s=>s||m.prompt);log('ideas');return}
   if(phase==='outlining'){
    start.current=Date.now();log('ready')
    if(pending.current){const {code,text}=pending.current;pending.current=null;choose(code,text,true);return}
   }
   step('ready');log('result',active)
  },phase==='outlining'?1050:phase==='finding'?720:560)
  return ()=>clearTimeout(t)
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
   if(phase==='outlining'&&[0,1,2].includes(code)){pending.current={code,text};setDraft('');pause(false);toast('收到，整理时会一起考虑。');log('queued',code)}
   else toast('这条消息还在输入框里，等当前回复完成后可以再发。')
   return
  }
  if(phase==='start'||phase==='ideas'){
   const firstTurn=phase==='start',expected=firstTurn?m.initial:m.prompt
   if(text!==expected){
    if(!firstTurn&&code===3){open('gallery');return}
    if(!firstTurn&&[0,1,2].includes(code)){pending.current={code,text};log('queued',code)}
    else if(!(firstTurn?/毕业展|灵感|互动|装置|艺术节/.test(text):/四页|4页|大纲|汇报|三分钟|PPT/i.test(text))){
      open('prompt');return
    }
   }
   if(firstTurn)saveFirst(text);else saveBrief(pending.current?expected:text)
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
  const t=Date.now(),ev=events.current,changes=ev.filter(e=>e.type==='choose'),snapshot=ev.slice()
  complete({set,mode,round,events:snapshot,lastFeedback:last?feedback(mode,set,last):m.lead,chosen:active,correctCondition:active===1,firstChoice:changes[0]?.value.code??null,numberOfChanges:changes.filter(e=>e.value.changed).length,openEdit:ev.filter(e=>e.type==='edit').length,cancelEdit:ev.filter(e=>e.type==='cancel').length,deferrals:ev.filter(e=>e.type==='defer').length,undoCount:ev.filter(e=>e.type==='undo').length,sourceViews:ev.filter(e=>e.type==='open-source').length,initial:output(set,null).paras.map(p=>p.id),pages:doc.paras.map(p=>p.id),finalWorks:doc.ids,remaining:doc.ids.length,keptFromOriginal:doc.ids.filter(i=>i!==4).length,durationMs:finishAt.current-start.current,totalTaskMs:finishAt.current-begun.current,confirmationMs:t-finishAt.current})
 }
 const name=typeof sheet==='number'?m.data[sheet][0]:({menu:'设置',task:'这次要做的事',sources:'作品资料',gallery:'灵感集',restart:'重新开始？',exit:'退出这次体验？',save:'保存到设备',finish:'这份大纲整理好了吗？',full:'全屏使用',prompt:'要继续这次任务吗？',help:'可以这样补充',join:'进入双轮体验？'})[sheet]
 const c={mode,set,m,first,brief,phase,draft,setDraft,history,editing,tab,open,keyboard,focus,view,active,doc,stop,send,openSource,changeTab,choose,edit,cancel,undo,copy,busy,paused,resume}
 return <cx.Provider value={c}>
 <header><IconButton label="菜单" onClick={()=>open('menu')}><Menu size={23}/></IconButton>
 <button className="title" onClick={()=>open('task')}>{phase==='start'?'新对话':m.name}<ChevronDown size={14}/></button>
 {phase==='ready'&&!editing?<button className="finish" onClick={()=>{finishAt.current=Date.now();log('finish-open');open('finish')}}>完成</button>:study?<IconButton label="退出本次体验" onClick={()=>open('exit')}><X size={20}/></IconButton>:<IconButton label="新对话" onClick={()=>open('restart')}><SquarePen size={20}/></IconButton>}</header>
 <Thread/>
 {sheet!==null&&<Sheet key={String(sheet)} name={name} close={()=>open(typeof sheet==='number'?parentSheet.current:null)}>
 {sheet==='menu'&&<>
 <button className="menuRow" onClick={()=>open('task')}><Bookmark size={18}/>查看任务</button>
 <button className="menuRow" onClick={()=>open('gallery')}><Images size={18}/>灵感集</button>
 <button className="menuRow" onClick={()=>open('sources')}><Files size={18}/>查看作品资料</button>
 <button className="menuRow" onClick={()=>open('full')}><Maximize size={18}/>全屏使用</button>
 {study?<button className="menuRow" onClick={()=>open('exit')}>退出本次体验</button>:<>
 <div className="lab">反馈方式 · 保留对话</div>
 <div className="segments">{['A','B'].map((t,i)=><button key={t} aria-pressed={mode===t} onClick={()=>{open(null);swap(t,set)}}>{i?'B　标在对应页':'A　写在对话里'}</button>)}</div>
 <div className="lab">换个主题 · 重新开始</div>
 <div className="segments">{['X','Y'].map((t,i)=><button key={t} aria-pressed={set===t} onClick={()=>{open(null);swap(mode,t)}}>{i?'校园艺术节':'毕业展'}</button>)}</div>
 <p className="fine">作品和资料均为虚构，回复按预设规则变化。自由体验不记录答案。</p>
 <button className="menuRow" onClick={()=>open('join')}><SlidersHorizontal size={18}/>双轮体验</button>
 <button className="menuRow" onClick={()=>open('restart')}><RotateCcw size={18}/>重新开始</button>
 <button className="menuRow" onClick={()=>open('save')}><Download size={18}/>保存独立网页</button></>}
 </>}
 {sheet==='join'&&<><p>将从头开始两次任务，清空当前演示。两轮都做完后，可以进入调研问卷。</p><button className="dark full" onClick={()=>exit(true)}>开始双轮体验</button></>}
 {sheet==='full'&&<ScreenHelp/>}
 {sheet==='task'&&<><p>{m.about}</p><p className="detail">{rule}</p><p className="fine">先发消息找灵感，再发下一条消息做大纲。确认好后点右上角「完成」。</p></>}
 {sheet==='gallery'&&<Gallery set={set} open={openSource}/>}
 {sheet==='sources'&&<Sources defaultOpen><SourcesTrigger count={5}>初选 4 件 · 备选 1 件<ChevronDown className="rotate" size={16}/></SourcesTrigger><SourcesContent>{m.data.map(([t,f],i)=><Source key={i} onClick={()=>openSource(i)}><Thumb set={set} id={i}/><span>{t}{i===4?' · 备选':''}<small>{f}</small></span><ChevronRight size={16}/></Source>)}</SourcesContent></Sources>}
 {typeof sheet==='number'&&<><small>{m.data[sheet][1]}</small><p className="detail">{m.data[sheet][2]}</p><button className="ghost" onClick={()=>open('sources')}>查看全部资料</button>{parentSheet.current==='gallery'&&<button className="textButton full" onClick={()=>open('gallery')}>回到灵感集</button>}</>}
 {sheet==='prompt'&&<><p>这个原型只支持找互动装置和整理大纲。可以继续编辑，或把预设消息放回输入框。</p><button className="dark full" onClick={()=>{setDraft(phase==='start'?m.initial:m.prompt);open(null)}}>使用预设消息</button></>}
 {sheet==='help'&&<><p>这句话我没听懂。可以选择下面的说法，也可以关掉这里继续编辑。</p>{[...choices,'为什么这样选？','开场怎么讲？'].map(s=><button className="menuRow" key={s} onClick={()=>{setDraft(s);open(null)}}>{s}</button>)}</>}
 {sheet==='finish'&&<><p>{tab===0?'你正在看修改前的大纲。最终记录以修改后的版本为准。':active===null?'你还没选作品要求。可以回去继续，也可以保留现在的状态。':study?'确认后将保留这次结果，不再修改。':'这是自由体验，没有问卷。你可以切换反馈方式，对照同一份大纲。'}</p>
 {study?<button className="dark full" onClick={done}>{round===1?'完成第一轮':'完成第二轮'}</button>:<><button className="dark full" onClick={()=>{open(null);swap(mode==='A'?'B':'A',set)}}>换一种反馈看同一份大纲</button><button className="ghost" onClick={()=>open('join')}>进入双轮体验</button></>}<button className="textButton full" onClick={()=>open(null)}>返回对话</button></>}
 {sheet==='restart'&&<><p>这次的对话会清空。</p><button className="dark full" onClick={()=>exit(false)}>重新开始</button></>}
 {sheet==='exit'&&<><p>这两轮的选择和打分都会清空。</p><button className="dark full" onClick={()=>exit(false)}>退出并清空</button></>}
 {sheet==='save'&&<><p>只保存完整网页，不带对话和答题记录。请用支持运行本地网页的浏览器打开。</p><button className="dark full" onClick={()=>exportFile('shiye.html',window.cleanHTML,'text/html;charset=utf-8')}>下载单文件</button></>}
 </Sheet>}{notice}
 </cx.Provider>
}

function emptyForm(){return {i:0,notes:['',''],forms:[0,1].map(()=>({picks:[null,null,null],ratings:Array(9).fill(null),reviewMs:0,surveyMs:0,views:[]}))}}
function App(){
 const [mode,setMode]=useState(params.get('v')==='B'?'B':'A'),[set,pickSet]=useState(params.get('set')==='Y'?'Y':'X')
 const [stage,go]=useState(params.get('study')==='1'?'consent':'demo'),[num,number]=useState(''),[records,bank]=useState([]),[toast,notice]=useToast(),[nonce,reset]=useState(0),[progress,setProgress]=useState(emptyForm),[notes,note]=useState([]),[sheet,open]=useState(null),[started,start]=useState(false)
 const study=stage==='pair',id=Number(num),sequence=schedules[(id-1)%4]||schedules[0],round=records.length+1
 const url=q=>{if(location.protocol==='https:')try{window.history.replaceState(null,'',location.pathname+'?'+q)}catch{}}
 const swap=(v,m)=>{setMode(v);pickSet(m);url('v='+v+'&set='+m)}
 const exit=join=>{bank([]);number('');note([]);start(false);reset(k=>k+1);setProgress(emptyForm());open(null);go(join?'consent':'demo');url(join?'study=1':'v='+mode+'&set='+set)}
 const complete=r=>{bank([...records,r]);go(round===1?'between':'gate')}
 const json=JSON.stringify({version:'exhibit-pilot-2',kind:'pilot',participant:num,sequence,records,notes,questionnaire:stage==='export'?'finished':'not started',itemLabels:survey,works:Object.fromEntries(['X','Y'].map(key=>[key,materials[key].data.map(r=>r[0])]))},null,2)
 const clear=<button className="textButton" onClick={()=>open('clear')}>退出并清空</button>
 useEffect(()=>{if(!study&&stage!=='demo')document.querySelector('.stage')?.scrollTo(0,0)},[stage])
 if(study||stage==='demo'){
  const [v,m]=study?sequence[round-1]:[mode,set]
  return <Chat key={[m,round,stage,nonce].join('-')} mode={v} set={m} study={study} round={round} exit={exit} swap={swap} complete={complete}/>
 }
 if(stage==='survey')return <Questions records={records} progress={progress} setProgress={setProgress} leave={()=>go('gate')} finish={(data,answers)=>{bank(data);note(answers);go('export')}} Sheet={Sheet} Outline={Outline}/>
 return <div className="stage solo">
 {stage==='consent'&&<>
  <small>自愿参加 · 两轮体验</small><h1>帮小组准备两次汇报</h1><p>你会用助手找灵感、整理四页大纲，再根据新要求检查内容。每轮点右上角「完成」。两轮都结束后，再一起填问卷。</p>
  <p className="fine">这是一次交互设计预测试，作品和资料均为虚构。助手按预设规则回复，可以直接发送准备好的消息。你可以随时退出或跳题。</p>
  <p className="fine">研究会记录操作、用时和问卷回答，用于了解大家怎么核对修改。记录只在本页，刷新或关闭会丢失。是否导出交给研究者由你决定。</p>
  <label>研究者给你的编号<input inputMode="numeric" type="text" placeholder="不需要姓名" value={num} onChange={e=>number(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>
  <button className="dark full" disabled={!id} onClick={()=>go('pair')}>同意并开始</button><div className="line"><button className="textButton" onClick={()=>exit(false)}>先不参加</button><button className="textButton" onClick={()=>open('full')}><Maximize size={16}/>全屏使用</button></div></>}
 {stage==='between'&&<><small>已完成 1 / 2</small><h1>接下来换个主题</h1><p>第一份大纲已经保留。接下来请用另一组作品，再准备一次三分钟汇报。</p><button className="dark full" onClick={()=>go('pair')}>开始第二轮</button>{clear}</>}
 {stage==='gate'&&<><CheckCircle2 size={30}/><h1>两轮任务都完成了</h1><p>接下来可以分别回看两份大纲，回答几个核对问题，再说说每次使用的感受。</p><p className="fine">共 13 页，可以跳题。进度只保留在当前页面，请先别刷新或关闭。</p>
 <button className="dark full" onClick={()=>{start(true);go('survey')}}>{started?'继续调研问卷':'进入调研问卷'}</button>
 {!started&&<button className="textButton" onClick={()=>open('skip')}>不填问卷，只保留操作记录</button>}{clear}</>}
 {(stage==='export'||stage==='skip')&&<><h1>{stage==='export'?'谢谢你的反馈':'两份大纲已保留'}</h1><p>记录还在本页，没有自动上传。愿意交给研究者的话，请在关闭前保存或复制。</p>
 <button className="dark full" onClick={()=>exportFile('pilot-'+num+'.json',json,'application/json')}>保存本次记录</button>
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
