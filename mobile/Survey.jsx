import React,{useState,useRef,useLayoutEffect,useEffect} from 'react'
import {materials,output,score,survey,metrics} from './logic'
import {ChevronLeft,BookOpen} from 'lucide-react'
export function Questions({records,progress,setProgress,leave,finish,Sheet,Outline}){
 const {i,forms,notes}=progress
 const patch=data=>setProgress(prev=>({...prev,...data}))
 const [sheet,show]=useState(null),view=useRef(),start=useRef(Date.now())
 const round=i<6?Math.floor(i/3):i<12?Math.floor((i-6)/3):1
 const r=records[round],m=materials[r.set],j=i%3,form=forms[round],a=form.picks
 const stateAnswer=Array.isArray(a[2])?a[2]:[]
 const toggle=k=>{if(k===5){mark("picks",2,5);return}
 const id=order[k],v=stateAnswer.includes(id)?stateAnswer.filter(x=>x!==id):stateAnswer.concat(id)
 mark("picks",2,v.length?v:null)}
 const order=round===0?[1,3,0,4,2]:[4,2,1,0,3],opts=[
 [...m.data.slice(0,4).map(d=>d[0]),'都能用','不确定'],
 [...m.topics.map((t,n)=>'第 '+(n+1)+' 页 · '+t),'都不用改','不确定'],
 [...order.map(id=>m.data[id][0]),'不确定']]
 const questions=['按照老师的要求，最初的四件作品里，哪件不能用？','最初的大纲里，哪一页需要换作品？','这轮结束时，大纲里是哪四件作品？']
 const update=data=>patch({forms:forms.map((f,k)=>k===round?{...f,...data}:f)})
 const mark=(key,n,v)=>{const values=form[key].slice();values[n]=v;update({[key]:values})}
 useLayoutEffect(()=>{view.current.scrollTop=0;start.current=Date.now()},[i])
 const log=(kind,detail)=>update({views:form.views.concat([{question:i+1,kind,detail}])})
 function change(next,close=false){
  const ms=Date.now()-start.current
  const updated=forms.map((f,k)=>k!==round?f:{...f,reviewMs:f.reviewMs+(i<6?ms:0),surveyMs:f.surveyMs+(i>=6&&i<12?ms:0)})
  patch({i:next,forms:updated})
  if(close){leave();return}
  if(next===13)finish(records.map((rec,k)=>{
   const f=updated[k],v=f.picks[2],correct=Array.isArray(v)&&v.length===4&&rec.pages.every(x=>v.includes(x))
   return {...rec,reviewMs:f.reviewMs,surveyMs:f.surveyMs,reviewViews:f.views,picks:f.picks.slice(0,2),score:score(rec.set,f.picks),recognition:{shown:rec.pages,answer:v===5?'unsure':v,point:v==null?null:Number(correct)},ratings:f.ratings,...metrics(f.ratings)}
  }),notes)
 }
 const chooseTitle=i<6?'核对大纲':i<12?'使用感受':'最后两个问题'
 return <><header><button className="textButton" onClick={()=>change(i,true)}>暂离</button><b>调研问卷</b><small>{i+1} / 13</small></header><progress max="13" value={i+1} aria-label="问卷进度"/>
 <section className="stage survey" ref={view}>
 <div className="line"><small>{i<12?'第 '+(round+1)+' 轮 · '+m.short+' · ':''}{chooseTitle}</small>
 {i<12&&<button className="textButton" onClick={()=>{log('open');show('index')}}><BookOpen size={16}/>回看这轮</button>}</div>
 {i<6?<><h2>{questions[j]}</h2>
 {j===2&&<small>可多选，已选 {stateAnswer.length} / 4 件。可以回看最后的大纲。</small>}<div className="answers" key={i}>{opts[j].map((s,k)=><button key={s} aria-pressed={j===2&&k!==5?stateAnswer.includes(order[k]):a[j]===k} disabled={j===2&&stateAnswer.length===4&&k!==5&&!stateAnswer.includes(order[k])} onClick={()=>j===2?toggle(k):mark('picks',j,k)}>{s}</button>)}</div>
 <div className="navActions"><button className="dark" disabled={a[j]==null||(j===2&&a[j]!==5&&stateAnswer.length!==4)} onClick={()=>change(i+1)}>下一题</button>
 <div className="line"><button className="textButton" onClick={()=>i?change(i-1):change(0,true)}>{i?'上一题':'返回'}</button><button className="textButton" onClick={()=>a[j]!=null?mark('picks',j,null):change(i+1)}>{a[j]!=null?'取消选择':'跳过此题'}</button></div></div></>:i<12?<><p className="fine">回想「{m.name}」这次对话。点数字打分，再点一次可取消。不适用的题可以留空。</p>
 <div className="line scaleKey"><small>1 非常不同意</small><small>4 中立</small><small>7 非常同意</small></div>
 {survey.slice(j*3,j*3+3).map((q,k)=>{const n=j*3+k;return <section key={n} className="rating"><p>{q}</p><div className="scale" role="group" aria-label={q}>{[1,2,3,4,5,6,7].map(v=><button key={v} aria-pressed={form.ratings[n]===v} onClick={()=>mark('ratings',n,form.ratings[n]===v?null:v)}>{v}</button>)}</div></section>})}</>:<>
 <p className="fine">两轮都可以说。选填，请不要留下姓名或联系方式。</p>
 {['选一轮说说，你怎么看出作品和设计建议有没有一起改？','哪一步最顺手？哪一步让你犹豫了？'].map((q,n)=><label className="response" key={q}>{q}<textarea value={notes[n]} maxLength={500} onChange={e=>patch({notes:notes.map((s,k)=>k===n?e.target.value:s)})} placeholder="可以写一两句"/></label>)}</>}
 {i>=6&&<div className="navActions"><button className="dark" onClick={()=>change(i+1)}>{i===12?'完成问卷':'下一页'}</button><button className="textButton" onClick={()=>change(i-1)}>上一页</button></div>}
 </section>
 {sheet!==null&&<Sheet key={String(sheet)} name={typeof sheet==='number'?m.data[sheet][0]:sheet==='index'?m.name:sheet==='old'?'最初的大纲':'最后的大纲'} close={()=>show(null)}>
 {sheet==='index'?<><p className="fine">当时的要求是每件作品都要有公开展出的记录。这里只能回看，不能改内容。</p>
 {['old','new'].map((s,k)=><button className="menuRow" key={s} onClick={()=>{log('outline',s);show(s)}}>{k?'最后的大纲':'最初的大纲'}</button>)}
 <div className="lab">助手找到的参考作品</div>{m.data.map(([t],idx)=><button className="menuRow" key={t} onClick={()=>{log('source',idx);show(idx)}}>{t}</button>)}</>:<>
 <button className="textButton" onClick={()=>show('index')}><ChevronLeft size={16}/>回到这轮资料</button>
 {typeof sheet==='number'?<><div className="lab">{m.data[sheet][1]}</div><p>{m.data[sheet][2]}</p></>:<><Outline mode={r.mode} set={r.set} active={r.chosen} old={sheet==='old'} onList={v=>log("list",v)} openSource={idx=>{log('source',idx);show(idx)}}/></>}
 </>}
 </Sheet>}</>
}
