import React,{useRef,useState,useLayoutEffect} from 'react'
import {materials,score,survey,metrics} from './logic'
import {ChevronLeft,BookOpen,ArrowUp} from 'lucide-react'
const query=new URLSearchParams(location.search)
export const levels=query.get('survey')==='preview'&&query.get('points')==='5'&&!query.has('study')&&!query.has('try')?5:7
export const prompts=['看到助手的回复时，你以为它会改什么？最后做出来的和你想的一样吗？','哪一步最顺手？有没有让你犹豫的地方？']
const questions=['按老师的要求，最初选的哪件作品不能用？','按这个要求，最初的大纲里哪一页需要换作品？','最后做好的汇报用了哪四件作品？']
const complete=(v,n)=>n===2?v===5||Array.isArray(v)&&v.length===4:v!=null
export function Questions({records,progress,setProgress,leave,finish,Sheet,Outline,previewOnly=false}){
 const {forms,notes}=progress
 const patch=data=>setProgress(prev=>({...prev,...data}))
 const [overlay,show]=useState(null),view=useRef(null),start=useRef(Date.now()),nodes=useRef(new Map())
 const round=overlay?.round??0,r=records[round],m=materials[r.set],sheet=overlay?.sheet
 const elapsed=()=> (progress.elapsed??0)+Date.now()-start.current
 useLayoutEffect(()=>{view.current.scrollTop=progress.scroll??0},[])
 const update=(idx,fn)=>setProgress(prev=>({...prev,forms:prev.forms.map((f,k)=>k===idx?fn(f):f)}))
 const mark=(idx,key,n,v)=>update(idx,f=>({...f,[key]:f[key].map((x,k)=>k===n?v:x)}))
 const log=(idx,kind,detail)=>update(idx,f=>({...f,views:f.views.concat([{atMs:elapsed(),kind,detail}])}))
 function open(idx,s,from){log(idx,typeof s==='number'?'source':s==='index'?'open':'outline',from??s);show({round:idx,sheet:s})}
 const keys=Array.from({length:2},(_,k)=>k)
 const blocks=['picks','ratings']
 const missing=blocks.flatMap(key=>keys.flatMap(idx=>forms[idx][key].map((v,n)=>!(key==='picks'?complete(v,n):v!=null)?[idx,key,n].join('-'):null).filter(Boolean)))
 const total=(3+survey.length)*2
 const jump=()=>{const el=nodes.current.get(missing[0]);if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'center'})}}
 function submit(){
  const ms=elapsed()
  finish(records.map((rec,k)=>{
   const f=forms[k],v=f.picks[2],ok=complete(v,2),correct=ok&&Array.isArray(v)&&rec.pages.every(x=>v.includes(x))
   return {...rec,reviewViews:f.views,picks:f.picks.slice(0,2),score:score(rec.set,f.picks),recognition:{shown:rec.pages,answer:v===5?'unsure':ok?v:null,partial:!ok?v:null,point:ok?Number(correct):null},ratings:f.ratings,...metrics(f.ratings)}
  }),notes,ms)
 }
 return <><header className="surveyTop"><button className="textButton" onClick={()=>{patch({scroll:view.current.scrollTop,elapsed:elapsed()});leave()}}>{previewOnly?'退出预览':'暂离'}</button><b>调研问卷</b><small>{total-missing.length} / {total}</small></header><progress max={total} value={total-missing.length} aria-label="已回答的选择题和评分题"/>
 <section className="stage survey single" ref={view}>
 {previewOnly&&<p className="demoOnly">示例问卷 · 试填内容不会计入研究。</p>}
 <p className="fine">先回想两次汇报，再分别打分。可以回看，也可以跳题。</p>
 {blocks.map(key=>keys.map(idx=>{
 const rec=records[idx],a=materials[rec.set],form=forms[idx],p=form.picks,check=key==='picks'
 const order=idx===0?[1,3,0,4,2]:[4,2,1,0,3],picked=Array.isArray(p[2])?p[2]:[]
 const opts=[[...a.data.slice(0,4).map(d=>d[0]),'都能用','不确定'],[...a.topics.map((t,n)=>'第 '+(n+1)+' 页 · '+t),'都不用改','不确定'],[...order.map(id=>a.data[id][0]),'不确定']]
 function pick(n,k){
  if(n!==2||k===5){mark(idx,'picks',n,p[n]===k?null:k);return}
  const id=order[k],v=picked.includes(id)?picked.filter(x=>x!==id):picked.concat(id)
  mark(idx,'picks',n,v.length?v:null)
 }
 return <section className="qBlock" key={idx+key} data-round={idx+1}>
 <div className="stick">
 <div className="line"><div><small>第 {idx+1} 轮 · {check?'核对汇报':'使用感受'}</small><h2>{a.name}</h2></div>
 <button className="textButton" onClick={()=>open(idx,'index',key)} aria-label={'回看第 '+(idx+1)+' 轮'}><BookOpen size={16}/>回看</button></div>
 {!check&&<div className="line scaleKey"><small>1 非常不同意</small><small>{(levels+1)/2} 中立</small><small>{levels} 非常同意</small></div>}
 </div>
 {(check?questions:survey).map((q,n)=>{
 const id=[idx,key,n].join('-')
 return <section key={id} ref={el=>{if(el)nodes.current.set(id,el);else nodes.current.delete(id)}} tabIndex={-1} className={check?'pickQuestion':'rating'}>
 <p id={id}>{q}</p>
 {check?<>{n===2&&<small>{p[2]===5?'已选不确定':'多选 · 已选 '+picked.length+' / 4 件'}{picked.length===4?'，再点一次可取消':''}</small>}
 <div className={'answers'+(n===1?' fullRows':'')} role="group" aria-labelledby={id}>{opts[n].map((s,k)=><button key={s} aria-pressed={n===2&&k!==5?picked.includes(order[k]):p[n]===k} disabled={n===2&&picked.length===4&&k!==5&&!picked.includes(order[k])} onClick={()=>pick(n,k)}>{s}</button>)}</div></>:<div className="scale" role="group" aria-labelledby={id} style={{'--levels':levels}}>{Array.from({length:levels},(_,i)=>i+1).map(v=><button key={v} aria-pressed={form.ratings[n]===v} onClick={()=>mark(idx,'ratings',n,form.ratings[n]===v?null:v)}>{v}</button>)}</div>}
 </section>
 })}
 </section>
 }))}
 <section className="endSurvey"><h2>还有想说的吗？</h2><small>选填，不用写姓名或联系方式。</small>
 {prompts.map((q,n)=><label className="response" key={q}>{q}<textarea value={notes[n]} maxLength={500} onChange={e=>patch({notes:notes.map((s,k)=>k===n?e.target.value:s)})} placeholder="写一两句就好"/></label>)}
 {missing.length>0&&<button className="textButton firstMissing" onClick={jump}><ArrowUp size={16}/>还有 {missing.length} 题没答，回去看看</button>}
 <button className="dark full" onClick={submit}>{previewOnly?'结束预览':missing.length?'跳过未答题并完成':'完成问卷'}</button></section>
 </section>
 {overlay&&<Sheet key={String(sheet)} name={typeof sheet==='number'?m.data[sheet][0]:sheet==='index'?m.name:sheet==='old'?'最初的大纲':'最后的大纲'} close={()=>show(null)}>
 {sheet==='index'?<><p className="fine">老师希望汇报只用有公开展出记录的作品。这里可以回看，不能修改。</p>
 {['old','new'].map((s,k)=><button className="menuRow" key={s} onClick={()=>open(round,s)}>{k?'最后的大纲':'最初的大纲'}</button>)}
 <div className="lab">助手找到的参考作品</div>{m.data.map(([t],idx)=><button className="menuRow" key={t} onClick={()=>open(round,idx)}>{t}</button>)}</>:<>
 <button className="textButton" onClick={()=>show({round,sheet:'index'})}><ChevronLeft size={16}/>回到这轮资料</button>
 {typeof sheet==='number'?<><div className="lab">{m.data[sheet][1]}</div><p>{m.data[sheet][2]}</p></>:<Outline mode={r.mode} set={r.set} active={r.chosen} old={sheet==='old'} onList={v=>log(round,"list",v)} openSource={idx=>open(round,idx)}/>}
 </>}
 </Sheet>}</>
}
