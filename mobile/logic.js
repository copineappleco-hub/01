export const materials={
  "X": {
    "type": "社区里的设计",
    "data": [
      [
        "风铃小路",
        "公园贴出的开放通知",
        "公园入口的小路上挂了一排风铃，现在大家可以走进去听了。",
        "走进公园，先听听头顶的风铃。风一吹，整条小路都会响。"
      ],
      [
        "能录留言的墙",
        "设计师画的一张草图",
        "设计师想做一面能录音的墙，让邻居们给彼此留言。这面墙还没建。",
        "设计师还想做一面留言墙，让邻居把想说的话录下来。"
      ],
      [
        "会发光的院子",
        "文化馆的展览记录",
        "展览期间，院子地面上的光会跟着参观者的脚步移动。",
        "再去看看文化馆的院子。你走到哪儿，地上的光就跟到哪儿。"
      ],
      [
        "路口的小花园",
        "街道发出的完工通知",
        "路口的小花园已经建好，种植池旁新加了几张长椅。",
        "最后说说路口的小花园。现在走累了，大家可以在花旁的长椅上坐一会儿。"
      ]
    ],
    "order": [
      0,
      2,
      1,
      3
    ],
    "target": 1
  },
  "Y": {
    "type": "方便大家生活的服务",
    "data": [
      [
        "街边的小书屋",
        "图书馆贴出的开放通知",
        "街边的小书屋已经开放，附近的居民可以自己借书还书。",
        "想借书也方便了，散步时去街边的小书屋就能借到。"
      ],
      [
        "轮椅出行地图",
        "街道发出的上线通知",
        "街道已经发布了电子地图，能查到哪条路有坡道，哪条路有台阶。",
        "先说出门。坐轮椅的朋友可以打开地图，找一条没有台阶的路。"
      ],
      [
        "晚上会亮灯的候车亭",
        "设计师画的一张草图",
        "设计师想让车站的灯根据等车人数调节亮度。目前还没建这个候车亭。",
        "设计师还想做一个会调节灯光的候车亭，等车的人多了，灯就亮一点。"
      ],
      [
        "开进社区的问诊车",
        "社区的试用记录",
        "问诊车定期到社区，居民可以在家附近看医生。",
        "最后是看病。问诊车开到社区里，大家在家门口就能找医生。"
      ]
    ],
    "order": [
      1,
      2,
      0,
      3
    ],
    "target": 2
  }
};
export const survey=["我能按老师的要求挑出合适的例子。","我能发现讲稿里需要改的地方。","我能很快整理好这份讲稿。","我很快就学会了怎么回答助手的问题。","我很容易说清楚想留下哪些例子。","整个操作过程很容易。","助手提问时，我知道它现在选了哪些例子。","如果我改了主意，我知道去哪里改。","助手改完后，我能看出哪些地方跟着变了。"];
export const schedules=[["AX","BY"],["BY","AX"],["AY","BX"],["BX","AY"]];
export const promptText="帮我看看这 4 份资料，列出可以讲的例子，再写写每一段讲什么。";
export const choices=['草图也讲','只讲已经做出来的','我再想想'];
export function classify(v){
 const t=v.replace(/[\s，。！、？!?]/g,'')
 if(!t)return -1
 if(/等等|再想|待会|一会|稍后|等下|不确定|先不选|先不决定|回头/.test(t))return 2
 if(/不要删|别删|不用删|不删|不排除|不要去掉|别去掉|别排除|草图也|草稿也|也要讲|也想讲|全要|全部|都要|都留|都讲|全讲|加回来|全留|还原|恢复|保留草|保留所有|都保留|保留全部|包括草图|四个都|^要$/.test(t))return 0
 if(/只|删|不要|去掉|移除|不讲|排除|不需要|拿掉|去除|没做的就|还没做|不算|已经做|做出来的|做好的|已实现|已实施|^不$/.test(t))return 1
 return -1
}
export function output(set,mode){
 const a=materials[set], filtered=mode===1;
 const ids=a.data.map((_,i)=>i).filter(i=>!filtered||i!==a.target);
 const paras=a.order.map((id,i)=>({id:filtered&&id===a.target?null:id,copy:filtered&&id===a.target?'这一段还缺一个例子。':a.data[id][3]}));
 return {ids,paras,name:a.data[a.target][0],slot:a.order.indexOf(a.target)+1}
}
export function score(set,answers){
 const m=materials[set], keys=[m.target,m.order.indexOf(m.target)];
 const points=keys.map((v,i)=>answers[i]==null?null:+(v===answers[i]));
 return {points,total:points.includes(null)?null:points[0]+points[1]}
}
export function task(set){return '你要给同学介绍'+materials[set].type+'。老师只想听已经做出来的例子。请让助手整理一下，再看看讲稿里有没有不该讲的内容。'}
