import React,{useState} from 'react'
import {ChevronRight} from 'lucide-react'
import {materials} from './logic'
const more={
X:`一地蒲公英|身体|踩进花丛，脚边的蒲公英就散开，落在几步外重新开花。
会呼吸的门帘|身体|走近时，细长的布条向两边卷起，留出一道刚好够你穿过的门。
把风装进口袋|触摸|捏一下墙上的布口袋，头顶就有一串小风车依次转起来。
路过的星星|光影|从一排小灯前走过，灯光沿着你的步子连成一条星轨。
纸船过街|身体|在地面的河流旁停下来，就有一只小纸船靠岸等你。
踩碎月亮|光影|碰到地上的月亮，它会碎成一圈圈波纹，过一会儿再慢慢合起来。
口袋收音机|声音|凑近不同的小喇叭，能听见雨落在铁皮、树叶和水面上的声音。
摸摸云朵|触摸|手指在软绵绵的云上划过，底下就落下一小阵彩色的雨。
脚步采样机|声音|走完一小段路，身后的音箱会把刚才的脚步声编成一段节奏。
会害羞的花|身体|人一靠近，花朵就缩回花盆，退后一步又悄悄探出来。
走廊里的潮汐|光影|沿着灯带往前走，蓝色的浪花就从脚边一路涌向走廊尽头。
今天吹什么风|声音|朝小孔轻轻吹气，玻璃管会响起来，吹得越久，声音越丰富。
按下一场日落|触摸|按住桌边的圆钮，远处的小太阳就一点点沉下去，松手后停在你选的位置。
手心里的萤火虫|光影|把手掌摊在灯下，几颗小光点会聚过来，握拳再张开时又飞散。
拐角的回声|声音|在弯管一头说句话，声音会绕过拐角，从身后的几个出口依次传回来。
会长大的脚印|身体|站在原地越久，脚印就长出越多枝叶，走开后留下一棵小树。
翻一片海|触摸|翻动墙上的小鳞片，周围的鳞片也会跟着翻过去，像浪扫过海面。
借我一点颜色|光影|走到取色框前，衣服上的颜色就会落进旁边的画面，变成一颗小行星。
两端的风筝|协作|两边都有人拉绳时，风筝就飞到天花板下。`,
Y:`隔空接球|协作|一个人朝桌面推一下光球，对面的人用手掌挡住它，就能把球弹回去。
两把小雨伞|光影|两个人把伞面靠在一起，投影里的雨水就会沿着伞边汇成一条瀑布。
左右声道|声音|一边转动把手能听见旋律，另一边跟着转，耳边就多了一段伴奏。
磁力小剧场|触摸|两个人各自在桌下移动一块磁铁，桌上的小人碰面时会互相鞠躬。
合力过山车|身体|踩下轨道两端的踏板，轮流抬高一端，就能让小车滑完全程。
一人一半的怪兽|协作|两个人分别给怪兽选脑袋和身体，拉开小帘子，看它怎么走路。
声音跷跷板|声音|一边哼歌会让小船往左漂，两人音量接近时小船就能停进港湾。
彩色交集|光影|两个人各自移动一束彩光，光斑重叠的地方会显出藏起来的图案。
长长的面条|身体|各握住面条的一端，慢慢往后退，屏幕里的面条就越拉越长。
隔墙挠痒痒|触摸|按下软墙的小圆点，另一边同样的位置会轻轻鼓起来，对方可以按回来。
你画我吹|协作|一个人用手指画出一片叶子，另一个人朝风口吹气，把它送到树梢。
接住一句话|声音|一人对着话筒说半句话，另一端的人接着说，两段声音会合成一句唱出来。
小岛搬家|协作|各拉一根绳子，分别控制吊钩往前和往旁边走，把小房子搬到岛上。
同频散步|身体|沿平行的小路往前走，步子合上时，两侧的小旗就会一起升起来。
交换一朵花|触摸|按住花盆旁的叶片，另一边就冒出花苞。对方摸一下，花会在两边一起开。
双人调色铺|光影|两个人各转动一只彩色圆盘，两种颜色叠在一起，染亮中间的小屋。
默契晾衣绳|身体|两个人分别抬起绳子的一头，让挂在上面的小鸟滑到中间的鸟窝里。
一问一答的风铃|声音|拨动面前的铃片，对面的铃片就亮起来，对方拨一下便能回你另一个音。
一起放晴|协作|各推开一扇小窗。打开一扇能看见半边天空，两扇都打开时彩虹才会出现。`
}
const cats={X:['光影','身体','身体','光影','声音'],Y:['协作','光影','声音','触摸','身体']}
export function Gallery({set,open}){
 const [kind,pick]=useState('全部'),a=materials[set]
 const all=a.data.map((d,i)=>[d[0],cats[set][i],d[4]]).concat(more[set].split('\n').map(x=>x.split('|')))
 return <div className="gallery"><p className="fine">这里保留了全部 24 个灵感。前四件是初选，第五件是备选。这五件可以点开看资料。</p><div className="rail">{['全部','身体','声音','光影','触摸','协作'].map(c=><button key={c} aria-pressed={c===kind} onClick={()=>pick(c)}>{c}</button>)}</div>{all.map(([name,cat,body],i)=>{if(kind!=='全部'&&cat!==kind)return null
 const line=<span>{name}<small>{body}</small></span>
 return i<5?<button className="srcLine" key={i} onClick={()=>open(i)}><Thumb set={set} id={i}/>{line}<ChevronRight size={16}/></button>:<div className="srcLine plain" key={i}>{line}</div>})}</div>
}
export function Thumb({set,id}){
 const pal=[['#c1e2f0','#236180','#fdc65f'],['#e2efcc','#406b55','#f2b04e'],['#ffe3bd','#aa6736','#fcf8ea'],['#dae2f6','#535c92','#fffbd6'],['#fdeabb','#a8593d','#fb9553']]
 const [bg,ink,light]=pal[id]
 const lines=[
  <><path fill={ink} d="M0 30Q10 23 23 31T52 26V50H0Z"/><path d="M8 19Q18 7 30 19Q18 31 8 19M29 19L38 12V26Z" fill={light}/><circle cx="14" cy="18" r="1.3" fill={ink}/></>,
  <><circle cx="24" cy="20" r="15" fill={ink}/><path d="M24 44V18M24 30L14 21M24 24L33 15" stroke={light} strokeWidth="2.6"/><circle cx="15" cy="17" r="3" fill={light}/><circle cx="31" cy="23" r="2" fill="white"/></>,
  <><path d="M17 24Q8 5 15 5Q20 5 22 22M25 23Q27 2 33 6Q37 9 30 24" fill={light}/><ellipse cx="24" cy="30" rx="14" ry="12" fill={light}/><circle cx="19" cy="29" r="1.4" fill={ink}/><circle cx="29" cy="29" r="1.4" fill={ink}/><path d="M22 33h4l-2 2Z" fill={ink}/></>,
  <><path d="M24 12L3 48H45Z" fill={light}/><path d="M35 45V10H24V14M17 32L11 25M17 32L24 26M17 32V39L13 46M17 39L21 46" stroke={ink} strokeWidth="2.5" strokeLinecap="round"/><circle cx="17" cy="26" r="3" fill={ink}/></>,
  <><path d="M7 8H41M14 8V36H32V8M10 36H36" stroke={ink} strokeWidth="2.4" strokeLinecap="round"/><path d="M23 27V16l5 2" stroke={light} strokeWidth="2.4"/><circle cx="20" cy="27" r="4" fill={light}/></>,
  ...['M9 40L14 26 33 7 41 15 22 34Z M14 26L22 34M28 12L36 20','M9 8H39V40H9ZM24 8V40M9 22H39','M9 23H39V39H9ZM10 8L22 18M38 8L26 18M10 24L17 37 24 24 31 37 38 24','M6 11H42V37H6ZM6 11L24 26 42 11','M6 8V40M42 8V40M6 13Q24 35 42 13M6 23Q24 45 42 23M14 21V30M24 24V34M34 21V30'].map(d=><path key={d} d={d} stroke={ink} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"/>)
 ]
 return <svg aria-hidden="true" className="thumb" viewBox="0 0 48 48" style={{background:bg}} fill="none">{lines[id+(set==='Y'?5:0)]}</svg>
}
