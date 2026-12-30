import React,{useState,useRef,useEffect,useLayoutEffect,createContext,useContext,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {AssistantRuntimeProvider,useExternalStoreRuntime,ThreadPrimitive,MessagePrimitive} from '@assistant-ui/react'
import {Menu,SquarePen,Bookmark,ChevronRight,ChevronDown,Check,Plus,X,Files,Clipboard,ChevronLeft,PencilLine,Undo2,Copy,FileText,Ellipsis,SlidersHorizontal,Download,RotateCcw} from 'lucide-react'
import {Sources,SourcesContent,SourcesTrigger,Source} from './Sources'
import {MobileComposer} from './MobileComposer'
import {materials,survey,schedules,choices,promptText,output,task,score,classify} from './logic'
const params=new URLSearchParams(location.search),cx=createContext(null)
function useChat(){return useContext(cx)}
function IconButton({label,children,onClick}){return <button className="icon" onClick={onClick} aria-label={label}>{children}</button>}
function Bookmarks({set,onOpen}){return <Sources><SourcesTrigger count={4}><Files size={17}/><span>查看 4 份资料</span><ChevronDown className="rotate" size={15}/></SourcesTrigger><SourcesContent>{materials[set].data.map(([name,file],i)=><Source key={i} onClick={()=>onOpen(i)}><span>{name}<small>{file}</small></span><ChevronRight size={15}/></Source>)}</SourcesContent></Sources>}
function Starter(){
 const {set,openSource}=useChat()
 return <section className="start">
  <div className="intro">
    <div className="eyebrow"><Bookmark size={16}/>这次要做的事</div>
    <h1>准备一段班会发言</h1>
    <p>{task(set)}</p>
    <Bookmarks set={set} onOpen={openSource}/>
  </div>
 </section>
}
function Result(){
 const {doc,set,tab,changeTab,openSource,history}=useChat(),m=materials[set]
 return <section className="document" aria-label="现在的发言稿">
  <div className="docTitle"><FileText size={18}/><strong>班会发言稿</strong><small>{doc.ids.length} 个例子</small></div>
  <div className="tabs" role="group" aria-label="看发言稿">{['讲哪些例子','每段怎么讲'].map((s,i)=><button key={s} aria-pressed={tab===i} onClick={()=>changeTab(i)}>{s}</button>)}</div>
  {tab===0?<div className="docRows">{doc.ids.map((id,n)=><button className="fileRow" key={id} onClick={()=>openSource(id)}><span className="order">{n+1}</span><span>{m.data[id][0]}</span><ChevronRight size={16}/></button>)}</div>:
  <div className="paras">{doc.paras.map((p,i)=><div className={'para '+(p.id==null?'gapPara':'')} key={i}><div className="line"><small>第 {i+1} 段</small>{p.id!=null&&<button onClick={()=>openSource(p.id)}>{m.data[p.id][0]}<ChevronRight size={13}/></button>}</div><p>{p.copy}</p></div>)}</div>}
 </section>
}
function Clarify(){
 const {mode,handle,choose,pending,editing,cancel,active,history}=useChat(),B=mode==='B';
 return <section className={'clarify '+(B?'structured':'instant')} aria-label="确认要讲哪些例子">
   <p className="question">{editing?'你现在想讲哪些例子？':'有一个例子只画了草图，还没做出来。你想把它也讲进去吗？'}</p>
   {B&&<div className="ruleHint">{active==null?'现在，四个例子都在讲稿里。':'现在的要求是“'+choices[active]+'”。'}</div>}
   <div className="choices">{choices.map((c,i)=><button key={c} className="option" aria-pressed={B?pending===i:undefined} onClick={()=>handle(i)}>{B&&<span className="radio">{pending===i&&<Check size={14} strokeWidth={2.5}/>}</span>}{c}{!B&&<ChevronRight size={16}/>}</button>)}</div>
   <div className="row">{editing&&<button className="textButton" onClick={cancel}>取消修改</button>}{B&&<button className="dark smallDark" disabled={pending===null} onClick={()=>choose(pending)}>确认</button>}</div>
 </section>
}
function Controls(){
 const c=useChat(),{mode,edit,undo,copy,active,history,defer,editing,beginReview}=c;
 if(editing||(!defer&&active===null))return <Clarify/>
 return <div className="below">
  {defer&&<button className="continue" onClick={edit}>继续选择</button>}
  <div className="line toolbar">
   {!defer&&<button onClick={edit}><PencilLine size={15}/>修改要求</button>}
   {history.length>0&&<button onClick={undo}><Undo2 size={16}/>撤销</button>}
   <button onClick={copy}><Copy size={15}/>复制讲稿</button>
  </div>
  {active!==null&&!defer&&<div className="reviewAction"><button onClick={beginReview} className="dark">整理好了</button></div>}
 </div>
}
function User(){return <MessagePrimitive.Root className="myMsg"><MessagePrimitive.Parts/></MessagePrimitive.Root>}
function Assistant(){
 const {mode,active,defer,history,editing}=useChat()
 return <MessagePrimitive.Root className="answer">
  {mode==='B'&&active!==null&&<div className="requirement"><span>你的要求</span><b>{choices[active]}</b></div>}
  <div className="said"><MessagePrimitive.Parts/></div><Result/><Controls/>
 </MessagePrimitive.Root>
}
const msgComponents={UserMessage:User,AssistantMessage:Assistant}
const convert=m=>({id:m.id,role:m.role,content:[{type:'text',text:m.text}]})
function Thread(){
 const c=useChat()
 const {mode,set,phase,history,active,defer,doc,send,stop}=c
 const busy=phase==='wait'
 const messages=useMemo(()=>{
  if(phase==='start')return []
  let ms=[{id:'task',role:'user',text:promptText}]
  if(busy)return ms
  const last=history[history.length-1]
  const words=last?.code
  let answer='我先把这四个例子都写进去了。'
  if(last){
   if(mode==='A')ms.push({id:'reply-'+last.t,role:'user',text:choices[words]})
   if(defer)answer='好，我先不改。想好了随时告诉我。'
   else if(active===1)answer='我把“'+doc.name+'”删了。第 '+doc.slot+' 段也不再讲它了。'
   else answer=last.prev===1?'我把“'+doc.name+'”放回了第 '+doc.slot+' 段。':'好，这四个例子都留下了。'
  }
  ms.push({id:'answer-'+(last?.t||'first'),role:'assistant',text:answer})
  return ms
 },[phase,history,set,mode])
 const runtime=useExternalStoreRuntime({messages,convertMessage:convert,isRunning:false,onNew:async m=>send(m.content?.[0]?.text||''),onCancel:async()=>stop()})
 return <AssistantRuntimeProvider runtime={runtime}><ThreadPrimitive.Root className="thread">
   <ThreadPrimitive.Viewport className="scroll" ref={c.view} autoScroll={false} scrollToBottomOnRunStart={false} scrollToBottomOnInitialize={false} scrollToBottomOnThreadSwitch={false}>
    {phase==='start'?<Starter/>:<div className="flow"><ThreadPrimitive.Messages components={msgComponents}/>{busy&&<div className="waiting" role="status">正在看资料<span>…</span></div>}</div>}
   </ThreadPrimitive.Viewport>
   <div className="dock">
    <MobileComposer actions={[]} keyboardOpen={c.keyboard} running={busy} value={c.draft} onValueChange={c.setDraft} onAttach={()=>c.open('sources')} onSend={()=>send(c.draft)} onStop={stop} onFocus={()=>c.focus(true)} onBlur={()=>c.focus(false)}/>
   </div>
 </ThreadPrimitive.Root></AssistantRuntimeProvider>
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
function StudyReview({set,finish,back}){
 const a=materials[set], [i,at]=useState(0),[ans,put]=useState(Array(11).fill(null)),[skip,ask]=useState(false)
 let q=i===0?'按老师的要求，哪个例子不该讲？':i===1?'要是删掉那个例子，哪一段也得改？':survey[i-2]
 let options=i===0?[...a.data.map(row=>row[0]),'都可以讲','不确定']:i===1?['第 1 段','第 2 段','第 3 段','第 4 段','都不用改','不确定']:[1,2,3,4,5,6,7]
 const forward=()=>{if(i<10){at(i+1);ask(false)}else finish(ans)}
 return <section className="stage"><div className="line"><span>{i<2?'回想刚才的讲稿':'刚才的使用感受'}</span><small>{i+1} / 11</small></div><h2>{q}</h2>
 <div className={i<2?'answers':'scale'}>{options.map((label,j)=><button key={j} aria-pressed={ans[i]===j} onClick={()=>{put(ans.map((v,k)=>k===i?j:v));ask(false)}}>{label}</button>)}</div>
 {i>=2&&<div className="line"><small>非常不同意</small><small>非常同意</small></div>}
 <div className="navActions"><button className="dark" disabled={ans[i]===null} onClick={forward}>{i===10?'完成':'下一题'}</button>
 <div className="line"><button className="textButton" onClick={()=>i?at(i-1):back()}>{i?'上一题':'返回讲稿'}</button>
 <button className="textButton" onClick={()=>{if(skip){const next=ans.slice();next[i]=null;put(next);if(i===10)finish(next);else forward()}else ask(true)}}>{skip?'确定跳过这题':'跳过'}</button></div></div></section>
}
function exportFile(filename,content,type){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([content],{type}));a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
async function copyText(s){
 try{await navigator.clipboard.writeText(s);return true}catch{}
 let a=document.createElement('textarea');a.value=s;a.setAttribute('readonly','');document.body.appendChild(a);a.select();a.setSelectionRange(0,s.length)
 try{return document.execCommand('copy')}catch{return false}finally{a.remove()}
}
function Chat({mode,set,study,round,exit,swap,complete}){
 const [phase,step]=useState('start'),[draft,setDraft]=useState(promptText),[history,update]=useState([]),[editing,editFlag]=useState(false),[pending,pick]=useState(null),[tab,setTab]=useState(0),[sheet,open]=useState(null),[keyboard,focus]=useState(false),[review,isReview]=useState(false),[toast,notice]=useToast()
 const view=useRef(null),timer=useRef(null),events=useRef([]),start=useRef(0),finish=useRef(0),pos=useRef(0)
 const log=(type,value)=>{if(study)events.current.push({at:Date.now(),type,value})}
 function stop(){clearTimeout(timer.current);setDraft(promptText);step('start');log('stop')}
 useEffect(()=>()=>clearTimeout(timer.current),[])
 const last=history.at(-1), active=last?.active??null,defer=last?.code===2
 const doc=output(set,active)
 useEffect(()=>{
  if(phase==='start'||review)return
  const sc=view.current
  let id=window.setTimeout(()=>{
   if(!sc)return
   if(pos.current){sc.scrollTop=pos.current;pos.current=0;return}
   if(editing){sc.scrollTop=sc.scrollHeight;return}
   const el=sc.querySelector('.answer')
   if(el&&history.length>0)sc.scrollTop=Math.max(0,el.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop-72)
   else sc.scrollTop=sc.scrollHeight
  },65)
  return ()=>clearTimeout(id)
 },[phase,history,editing,review])
 function openSource(i){log('open-source',i);open(i)}
 function changeTab(i){log('view-tab',i);setTab(i)}
 function choose(i){
  if(i==null||phase!=='ready')return
  const fresh=i===2?active:i
  update(h=>[...h,{code:i,active:fresh,prev:active,t:Date.now()}])
  log('choose',i);pick(null);editFlag(false);setDraft('')
  if(fresh===1&&i!==2)setTab(1)
 }
 function handle(i){if(mode==='B'){pick(i);log('pick',i)}else choose(i)}
 function edit(){editFlag(true);pick(active);log('edit')}
 function cancel(){editFlag(false);pick(null);log('cancel')}
 function undo(){update(h=>h.slice(0,-1));setTab(0);editFlag(false);pick(null);log('undo')}
 function send(raw){
  const text=String(raw||'').trim()
  if(!text||phase==='wait')return
  if(phase==='start'){
   if(text!==promptText){
    toast('这个演示只整理这四份资料，已放回原来的问题。');setDraft(promptText);return
   }
   document.activeElement?.blur();log('send');step('wait');setDraft('')
   timer.current=setTimeout(()=>{start.current=Date.now();log('ready');step('ready')},650)
  }else{
   const which=classify(text)
   if(which<0){toast('可以说「只讲做出来的」「都讲」或「再想想」。');return}
   document.activeElement?.blur();setDraft('')
   if(mode==='B'){
     if(!editing&&(defer||active!==null))editFlag(true)
     pick(which);log('typed-option',which)
     setTimeout(()=>{if(view.current)view.current.scrollTop=view.current.scrollHeight},85)
   }else choose(which)
  }
 }
 async function copy(){const s=doc.paras.map((p,i)=>'第 '+(i+1)+' 段　'+p.copy).join('\n\n');toast(await copyText(s)?'讲稿已复制':'复制受限，请长按讲稿文字复制')}
 function beginReview(){finish.current=Date.now();pos.current=view.current?.scrollTop||0;log('review');isReview(true)}
 function end(ans){const picks=ans.slice(0,2);complete({set,mode,round,events:events.current,chosen:active,remaining:doc.ids.length,paragraphs:doc.paras.map(p=>p.id),durationMs:finish.current-start.current,reviewMs:Date.now()-finish.current,picks,score:score(set,picks),ratings:ans.slice(2).map(v=>v==null?null:v+1)})}
 function restart(){open(null);stop();update([]);editFlag(false);pick(null);setTab(0);isReview(false);log('restart')}
 const name=typeof sheet==='number'?materials[set].data[sheet][0]:({menu:'菜单',task:'这次要做的事',sources:'4 份资料',restart:'重新开始？',exit:'退出这次体验？',save:'保存到设备'})[sheet]
 const c={mode,set,phase,draft,setDraft,history,editing,pending,tab,open,keyboard,focus,view,active,defer,doc,stop,send,openSource,changeTab,handle,choose,edit,cancel,undo,copy,beginReview}
 return <cx.Provider value={c}>
  <header><IconButton label="菜单" onClick={()=>open('menu')}><Menu size={23}/></IconButton><div className="title">{review?'核对讲稿':study?'拾页 · 第 '+round+' 轮':'拾页'}</div><IconButton label={study?'退出本次体验':'新对话'} onClick={()=>open(study?'exit':'restart')}>{study?<X size={21}/>:<SquarePen size={21}/>}</IconButton></header>
  {review?<StudyReview set={set} finish={end} back={()=>isReview(false)}/>:<Thread/>}
  {sheet!==null&&<Sheet key={String(sheet)} name={name} close={()=>open(null)}>
   {sheet==='menu'&&<>
    {!review&&<><button className="menuRow" onClick={()=>open('task')}><Bookmark size={18}/>这次要做的事</button><button className="menuRow" onClick={()=>open('sources')}><Files size={18}/>查看原资料</button></>}
    {phase==='ready'&&!review&&!editing&&<button className="menuRow" onClick={()=>{open(null);beginReview()}}><Clipboard size={18}/>核对讲稿</button>}
    {study?<button className="menuRow" onClick={()=>open('exit')}>退出本次体验</button>:<>
    <button className="menuRow" onClick={()=>open('restart')}><RotateCcw size={18}/>重新开始</button>
    <button className="menuRow" onClick={()=>open('save')}><Download size={18}/>保存独立网页</button>
    <div className="lab">体验另一种回答方式</div>
    <div className="segments">{['A','B'].map((t,i)=><button key={t} aria-pressed={mode===t} onClick={()=>mode===t?open(null):swap(t,set)}>{i?'B　先选再确认':'A　点一下就改'}</button>)}</div>
    <div className="lab">换一组资料</div><div className="segments">{['X','Y'].map((t,i)=><button key={t} aria-pressed={set===t} onClick={()=>set===t?open(null):swap(mode,t)}>{i?'生活服务':'社区设计'}</button>)}</div>
    <p className="fine">切换会重新开始。这里用虚构资料演示，回复按选项变化。</p>
    <button className="menuRow" onClick={()=>exit(true)}><SlidersHorizontal size={18}/>双轮体验</button></>}
   </>}
   {sheet==='task'&&<p>{task(set)}</p>}
   {sheet==='sources'&&materials[set].data.map(([t,f],i)=><button className="srcLine" key={i} onClick={()=>openSource(i)}><span>{t}<small>{f}</small></span><ChevronRight size={16}/></button>)}
   {typeof sheet==='number'&&<><small>{materials[set].data[sheet][1]}</small><p className="detail">{materials[set].data[sheet][2]}</p><button className="ghost" onClick={()=>open('sources')}>看另外几份资料</button></>}
   {sheet==='restart'&&<><p>这次的对话会清空。</p><button className="dark full" onClick={restart}>重新开始</button></>}
   {sheet==='exit'&&<><p>这两轮的选择和打分都会清空。</p><button className="dark full" onClick={()=>exit(false)}>退出并清空</button></>}
   {sheet==='save'&&<><p>只保存完整网页，不带对话和答题记录。在浏览器中打开就能离线体验。</p><button className="dark full" onClick={()=>exportFile('shiye.html',window.cleanHTML,'text/html;charset=utf-8')}>下载单文件</button></>}
  </Sheet>}{notice}
 </cx.Provider>
}
function App(){
 const [mode,setMode]=useState(params.get('v')==='B'?'B':'A'),[set,pickSet]=useState(params.get('set')==='Y'?'Y':'X')
 const [stage,go]=useState(params.get('study')==='1'?'consent':'demo'),[num,number]=useState(''),[records,bank]=useState([]),[toast,notice]=useToast()
 const study=stage==='pair',id=Number(num),sequence=schedules[(id-1)%4]||schedules[0],round=records.length+1
 const swap=(v,m)=>{setMode(v);pickSet(m);try{window.history.replaceState(null,'','?v='+v+'&set='+m)}catch{}}
 const exit=join=>{bank([]);number('');go(join?'consent':'demo')}
 const complete=r=>{if(!study)go('done');else{bank([...records,r]);go(round===1?'between':'export')}}
 const json=JSON.stringify({version:'plain-1',participant:id,sequence,records},null,2)
 if(study||stage==='demo'){
 const [v,m]=study?sequence[round-1]:[mode,set]
 return <Chat key={[v,m,round,stage].join('-')} mode={v} set={m} study={study} round={round} exit={exit} swap={swap} complete={complete}/>
 }
 return <div className="stage solo">
 {stage==='consent'&&<>
  <h1>两次班会发言</h1><p>你会用两组不同的资料，请助手整理讲稿。每次整理好后，点「整理好了」，再回答几个问题。</p>
  <p>内容是虚构的，助手按预设规则回复。参加完全自愿，随时可以退出。选择、用时和评价仅保留在本页，刷新会丢失。最后由你决定是否导出给研究者。</p>
  <label>请填研究者给你的编号<input inputMode="numeric" type="text" placeholder="不用填写姓名" value={num} onChange={e=>number(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>
  <button className="dark full" disabled={!id} onClick={()=>go('pair')}>同意并开始</button><button className="textButton" onClick={()=>exit(false)}>先不参加</button></>}
 {stage==='between'&&<><h1>第一轮完成了</h1><p>下一轮换一组资料，还是帮同学准备发言。</p><button className="dark full" onClick={()=>go('pair')}>开始第二轮</button><button className="textButton" onClick={()=>exit(false)}>退出并清空</button></>}
 {stage==='export'&&<><h1>两轮都完成了</h1><p>谢谢你。记录只在这个页面里，关闭前可以保存并交给研究者。</p><button className="dark full" onClick={()=>exportFile('study-'+id+'.json',json,'application/json')}>保存本次记录</button><button className="ghost" onClick={async()=>toast(await copyText(json)?'已复制':'请使用保存按钮')}>复制本次记录</button><button className="textButton" onClick={()=>exit(false)}>清空并退出</button></>}
 {stage==='done'&&<><h1>这次整理完成了</h1><p>这是自由体验，回答没有上传。</p><button className="dark full" onClick={()=>{swap(mode==='A'?'B':'A',set);go('demo')}}>换一种方式再试</button><button className="textButton" onClick={()=>exit(false)}>重新开始</button></>}
 {notice}</div>
}
function resize(){
 const vv=window.visualViewport
 if(vv&&vv.scale!==1)return
 document.documentElement.style.setProperty('--height',(vv?.height||window.innerHeight)+'px')
 document.documentElement.style.setProperty('--top',(vv?.offsetTop||0)+'px')
}
resize()
window.visualViewport?.addEventListener('resize',resize)
window.visualViewport?.addEventListener('scroll',resize)
window.addEventListener('resize',resize)
createRoot(document.getElementById('app')).render(<App/>)
