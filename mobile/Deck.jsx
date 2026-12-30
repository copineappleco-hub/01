import React,{useState,useRef} from 'react'
import {ChevronLeft,ChevronRight,Download,Copy,FileText} from 'lucide-react'
import {slidesFor} from './content'
import {materials} from './logic'
import {Thumb} from './Gallery'
async function png(svg){
 const clone=svg.cloneNode(true)
 clone.setAttribute('width','600');clone.setAttribute('height','600')
 const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(clone))
 const img=new Image()
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url})
 const c=document.createElement('canvas')
 c.width=c.height=600
 const ctx=c.getContext('2d')
 ctx.fillStyle=svg.style.backgroundColor||'#f0f0f0';ctx.fillRect(0,0,600,600);ctx.drawImage(img,0,0)
 return c.toDataURL('image/png')
}
async function presentation(set,items,figures){
 const doc=new PptxGenJS()
 doc.layout='LAYOUT_WIDE';doc.author='拾页';doc.title=items[0].project;doc.subject='交互原型 · 作品为虚构示例'
 const art=await Promise.all(Array.from(figures).map(png))
 items.forEach(({source,title,project,action,fact,note},i)=>{
  const s=doc.addSlide()
  s.background={color:'FCFCFB'}
  const put=(t,x,y,w,h,size,bold=false,color='181818',align='left')=>s.addText(t,{x,y,w,h,margin:0,fontSize:size,bold,color,align,valign:'middle',fontFace:'Microsoft YaHei',lang:'zh-CN',breakLine:false,paraSpaceAfter:0,fit:'shrink'})
  put(materials[set].short+'     /     '+project,.72,.4,10,.53,15,false,'565656')
  put('0'+(i+1)+'  /  04',10.6,.4,2,.53,15,false,'505050','right')
  s.addImage({data:art[i],x:8.74,y:1.56,w:3.86,h:3.86})
  put(title,.7,1.58,7.8,1.0,35,true)
  put(action,.73,2.91,7.47,1.72,23)
  put('参考  '+source,.73,5.06,7.65,.5,16,true,'434343')
  put(fact,.73,5.64,7.76,.8,16,false,'555555')
  put('作品为虚构示例',9.05,6.6,3.55,.41,11,false,'747474','right')
  s.addNotes(note)
 })
 const blob=await doc.write({outputType:'blob'})
 const link=document.createElement('a'),href=URL.createObjectURL(blob)
 link.href=href;link.download=items[0].project+'.pptx';document.body.appendChild(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(href),60000)
}
export function Deck({set,active,start=0,log,toast,copyText,openSource}){
 const [index,page]=useState(start),[writing,write]=useState(false),art=useRef(null)
 const all=slidesFor(set,active),s=all[index]
 const turn=i=>{if(i>=0&&i<4&&index!==i){page(i);log('slide',i+1)}}
 async function save(){
  if(writing)return
  write(true)
  try{await presentation(set,all,art.current.querySelectorAll('svg'));log('pptx-created');toast('PPT 已生成，讲稿在每页备注里')}
  catch(err){console.error('PPTX error',err);toast('没有下载成功，可先复制讲稿再试。')}
  finally{write(false)}
 }
 async function copy(){
  const text=all.map((p,i)=>'第 '+(i+1)+' 页　'+p.title+'\n'+p.note).join('\n\n')
  toast(await copyText(s.project+'\n\n'+text)?'已复制四页讲稿':'请长按讲稿复制');log('copy-script')
 }
 return <article className="deck" aria-label="汇报成品">
 <div className="deckTitle"><FileText size={17}/><span>{s.project}.pptx</span></div>
 <div className="deckNav"><small>4 页 · 约 3 分钟</small><div>
 <button aria-label="上一张" disabled={index===0} onClick={()=>turn(index-1)}><ChevronLeft size={19}/></button>
 <span>{index+1} / 4</span><button aria-label="下一张" disabled={index===3} onClick={()=>turn(index+1)}><ChevronRight size={19}/></button></div></div>
 <div className="deckPage" aria-live="polite">
 <h3>{s.title}</h3><p>{s.action}</p>
 <button className="deckRef" onClick={()=>openSource(s.id)}><Thumb set={set} id={s.id}/><span>参考{s.source}<small>{s.fact}</small></span><ChevronRight size={16}/></button>
 <small className="spokenLabel">第 {index+1} 页讲稿</small><p className="speech">{s.note}</p>
 </div>
 <div className="deckActions"><button onClick={copy}><Copy size={16}/>复制讲稿</button><button className="ppt" onClick={save} disabled={writing}><Download size={17}/>{writing?'正在生成':'下载 PPT'}</button></div>
 <div hidden ref={art}>{all.map(t=><Thumb set={set} id={t.id} key={t.id}/>)}</div>
 </article>
}
