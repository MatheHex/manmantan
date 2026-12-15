;(()=>{
'use strict'
const main=window.WarringData,{books,regions,labels:classicIds}=window.StoryShelf
let D=main,{nodes:N,groups:G,people:P,aliases:A}=main
let states,palette,ends,start=-475,stop=-221,span=255,story=null,spaced=false
const ordinal=y=>y<0?y:y-1,calendar=t=>t<0?t:t+1
const yearsText=y=>(y<0?'前':'')+Math.abs(y)
const rangeText=(a,b)=>yearsText(a)+' — '+yearsText(b)+' 年'
let stamps=[]
const root=$('#ws'),bq=q=>root.querySelector(q),C=bq('#wt'),cx=C.getContext('2d'),modal=bq('#wmodal'),shade=bq('#wshade'),article=bq('#warticle'),mini=bq('#wmini')
const digits=n=>spaced?(story.ordinal?'第'+Math.round(n)+'节':yearsText(stamps[Math.round(n)-1]??0)):yearsText(calendar(Math.round(n))),color=s=>palette[states.indexOf(s)],cmp=(a,b)=>a.year-b.year
let all=[]
const personTags=p=>[p,...Object.keys(A).filter(k=>A[k]===p)]
const tags=n=>[n.title,n.state,...n.also,n.cat,n.text,n.date,n.note,...n.people.flatMap(personTags),...n.groups.map(g=>G[g].title),n.quote,n.id,n.small,yearsText(n.real)].join(' ').toLowerCase()
let cache
let selected='middle-zhang-chu',book='diplomacy',focus='',page='stories',lastBtn,tipTimer
let initialLayout=true,W,H,X,R,L,B,row,ww=255,mid=-348,goal=255,center=-348,rafID=0,stamp=0,hover='',preview='',oldHash=''
const pins=new Map(),points=new Map(),slots=[],gestures=new Map(),limit=(n,l,h)=>Math.min(h,Math.max(l,n))
const bound=(m,s)=>limit(m,start+(s-1)/2,stop-(s-1)/2)
const xOf=y=>L+X*(.5+(y-mid)/ww),at=x=>mid+((x-L)/X-.5)*ww,small=()=>matchMedia('(max-width:820px) and (min-height:476px),(max-width:550px) and (max-height:475px)').matches
const live=()=>!root.hidden
const active=()=>N[selected],steps=()=>G[book].steps
const dpr4=()=>Math.min(2,window.devicePixelRatio||1)
root.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
// The brush spans the actual local dates. Only captions move to find room.
// Spaced mode uses the same piecewise date projection as the event pins.
let ribbons=[],rangesNow=[]
function projection(y){
 if(!spaced)return ordinal(y)
 const j=stamps.findIndex(t=>t>=y)
 if(j<0)return stop
 return j===0?1:j+(ordinal(y)-ordinal(stamps[j-1]))/(ordinal(stamps[j])-ordinal(stamps[j-1]))
}
function makeRibbons(t){
 const holder=bq('#wRanges'),reader=window.Episodes
 rangesNow=[]
 ribbons=(reader?.ribbons(t?.era,t?.id)||[]).map(e=>{
  const ids=new Set(e.places.filter(a=>a.p===t.era).map(a=>a.anchor.id))
  const roots=all.filter(n=>ids.has(n.worldID))
  const main=roots.find(n=>n.worldID===e.places[0]?.anchor.id)||roots[0]
  const lane=main?states.indexOf(main.state):!t.era?(e.id==='covid'?2:3):Math.max(0,states.findIndex(s=>/货币|金融|市场|工资/.test(s)))
  const years=e.nodes.map(n=>n.year).filter(y=>y>=t.scope[0]&&y<=t.scope[1]).concat(roots.map(n=>n.real))
  const lo=Math.min(...years),hi=Math.max(...years)
  const left=projection(lo),right=projection(hi)
  return {e,lane,left,right,home:main?.year??(left+right)/2,roots,title:e.folded?reader.caption(e):e.title}
 }).sort((a,b)=>a.lane-b.lane||a.home-b.home)
 holder.innerHTML=ribbons.map(r=>'<button type="button" data-eventstory="'+r.e.id+'" aria-haspopup="dialog" aria-label="展开'+esc(r.e.title)+'" title="'+esc(r.e.title)+' · '+r.e.tracks.length+' 条线索 · '+r.e.nodes.length+' 节" style="--dye:'+palette[r.lane]+'"><b></b><span aria-hidden="true">↗</span></button>').join('')
 ribbons.forEach((r,i)=>r.button=holder.children[i])
}
function paintRanges(yy){
 rangesNow=[]
 if(!ribbons.length)return
 const edge=L+1,end=W-R-1,gap=W<530?3:6
 for(let j=0;j<states.length;j++){
  const lane=ribbons.filter(r=>r.lane===j)
  const items=[]
  for(const r of lane){
   const a=xOf(r.left),b=xOf(r.right)
   const opacity=limit(Math.min(end+12-a,b-edge+12)/12,0,1)
   if(r.button)r.button.hidden=!opacity
   if(!opacity)continue
   const l=limit(a,edge,end),u=limit(b,edge,end)
   items.push({...r,l,u,opacity,tip:limit(xOf(r.home),l,u)})
  }
  if(!items.length)continue
  const y=yy(j),col=palette[j],room=end-edge,depth=row*.4-3
  const levels=depth>=47&&items.length*85>room?2:1
  const h=limit(Math.floor(depth/levels)-2,14,32)
  const size=Math.min(h-2,W<530?12:row<83?13:15)
  const dim=focus&&focus!==states[j] ? .4 : 1
  for(let k=0;k<levels;k++){
   const group=items.filter((_,i)=>i%levels===k)
   const usable=room-gap*(group.length-1)
   let desired=0
   for(const a of group){
    a.w=Math.min(usable,Math.max(a.u-a.l,a.title.length*size+32))
    desired+=a.w
   }
   // A compact strip still needs two readable Chinese characters per topic.
   const floor=Math.min(46,usable/group.length)
   const scale=desired>usable?(usable-floor*group.length)/(desired-floor*group.length||1):1
   let wall=edge
   for(const a of group){
    a.w=floor+(a.w-floor)*scale
    a.x=Math.max(wall,Math.min(end-a.w,(a.l+a.u-a.w)/2))
    wall=a.x+a.w+gap
   }
   wall=end
   for(const a of group.slice().reverse()){
    a.x=Math.min(a.x,wall-a.w)
    wall=a.x-gap
    a.axis=y;a.y=y+Math.min(6,row*.055)+k*(h+2);a.h=h
    const {x,w,l,u,tip,button}=a
    const active=a.roots.some(n=>n.id===selected)
    const base=a.y,midX=limit(tip,x+5,x+w-5)
    cx.globalAlpha=dim*a.opacity
    // Brush edges meet the caption even when two reigns overlap.
    cx.beginPath();cx.moveTo(l,y-3);cx.lineTo(u,y-3)
    cx.lineTo(x+w,base+4);cx.lineTo(x,base+4);cx.closePath()
    cx.fillStyle=col+'48';cx.fill()
    line(l,y-1,u,y-1,col+'ab',5)
    line(l,y-5,l,y+3,col,1.5);line(u,y-5,u,y+3,col,1.5)
    line(tip,y,midX,base+3,col,1.4)
    if(button){
     const style=button.style,fs=w<82?Math.min(size,11.5):size
     style.transform='translate('+x+'px,'+base+'px)'
     style.width=w+'px';style.height=h+'px';style.fontSize=fs+'px'
     style.opacity=dim*a.opacity
     const tiny=w<55
     button.lastElementChild.hidden=tiny
     const short=nicknames[a.e.id]||window.Episodes.caption(a.e)
     const label=w>=fs*a.title.length+23?a.title:w>=fs*window.Episodes.caption(a.e).length+22?window.Episodes.caption(a.e):short
     if(button.firstElementChild.textContent!==label)button.firstElementChild.textContent=label
     button.classList.toggle('isHere',active)
    }
    rangesNow.push(a)
   }
  }
 }
 cx.globalAlpha=1
}
const nicknames={'shimao-gates':'石峁城门','fanshan-jade':'反山玉器','liangzhu-dams':'良渚水网','djoser-courts':'左塞尔','sneferu-pyramids':'斯尼夫鲁','giza-royal-sculptors':'吉萨王像','sahure-court':'萨胡拉','unas-written-rites':'金字塔文','harkhuf-yam':'哈库夫','liangzhu':'良渚古城','khufu':'胡夫','subprime-lending':'房贷','subprime':'次贷','subprime-reform':'救助','subprime-homes':'家庭','economy':'经济图','covid':'新冠','covid-us-jobs':'复工','covid-schools':'返校','painted-clay':'彩陶与黑陶'}

function activate(t,equal=t?.equal){
 story=t||null;spaced=!!equal
 const obj=story||main
 states=t?t.tracks:[...'秦魏韩赵齐燕楚']
 palette=t?t.palette:['#265d54','#92642a','#945447','#49658d','#346e78','#675584','#a33f2a']
 const raw=Object.values(obj.nodes)
 stamps=[...new Set(raw.map(n=>n.year))].sort((a,b)=>a-b)
 start=spaced?1:ordinal(obj.scope[0]);stop=spaced?(t.ordinal?raw.length:stamps.length):ordinal(obj.scope[1])
 span=stop-start+1
 ends=t?states.map(()=>stop):[-221,-225,-230,-228,-221,-222,-223]
 N={};const years={}
 raw.forEach((n,i)=>{
  const year=spaced?(t.ordinal?i+1:stamps.indexOf(n.year)+1):ordinal(n.year)
  N[n.id]={...n,real:n.year,year}
  ;(years[year]??=[]).push(n.id)
 })
 G=obj.groups;P=obj.people;A=obj.aliases
 D={...obj,nodes:N,years}
 all=Object.values(N).sort(cmp);cache=new Map(all.map(n=>[n,tags(n)]))
 book=t?t.id:'diplomacy';selected=t?t.first:'middle-zhang-chu'
 points.clear();pins.clear();slots.length=0;gestures.clear();focus=hover=''
 ww=goal=span;center=mid=(start+stop)/2
 const title=t?t.title:'战国七雄'
 const banner=bq('.wbanner')
 root.dataset.reader=t?'story':'warring'
 root.dataset.era=t?.era?'yes':'no'
 makeRibbons(t)
 bq('.editionChoose').hidden=!t?.era
 root.dataset.length=title.length>7?'long':'short'
 const plate=t?.era&&typeof Plates!=='undefined'?Plates.url(Plates.key(t.era)):''
 const art=t?.art||'mountains'
 if(plate)banner.style.setProperty('--period-art','url("'+plate+'")')
 banner.style.backgroundImage=plate||art==='landmarks'?'none':'url("'+(window.embeddedIllustrations?.[art]||art+'.svg')+'")'
 banner.dataset.ink=plate?'period':art==='landmarks'?'sprite':art==='mountains'?'mountains':'plate'
 banner.dataset.area=t?.era?.k??''
 bq('.wbanner h1').innerHTML=esc(title)+'<span class="wseal">'+esc(t?.seal||'东周')+'</span>'
 bq('.wmeta').innerHTML=(t?.ordinal&&spaced?'依故事顺序排列':rangeText(...obj.scope))+'<span id="wstats">'+(t?states.length+' 条线索':Object.keys(G).length+' 条脉络')+' · '+all.length+' 个节点'+(ribbons.length?' · '+ribbons.length+' 个专题 ↗':'')+'</span>'
 bq('.wnav [aria-current]').textContent=t?.era?'本期全景':t?'本卷全景':'战国七雄'
 bq('#wmodes').hidden=!t
 bq('#wmodes').textContent=spaced?(t?.ordinal?'叙事顺序':'节点等距'):'实际年距'
 bq('#wmodes').setAttribute('aria-label',spaced?'切换为实际年距':'切换为等距阅读')
 bq('#wmodes').title=spaced?'切换为实际年距':'切换为等距阅读'
 bq('#wruler').setAttribute('aria-valuemin',start);bq('#wruler').setAttribute('aria-valuemax',stop)
 C.setAttribute('aria-label',title+'时间轴。左右键平移，加减键缩放，点左侧线索聚焦。')
 const leg=bq('#wlegend')
 leg.style.gridTemplateRows='repeat('+states.length+', minmax(0,1fr))'
 leg.innerHTML=states.map((s,i)=>'<button data-state="'+s+'" style="--state:'+palette[i]+'" aria-pressed="false" title="聚焦'+s+'，再点显示全部">'+s+'</button>').join('')
}
activate(null)
function toggleScale(){
 const id=selected,track=story?.era?focus:''
 activate(story,!spaced);if(track)focusState(track)
 layout();choose(id,book,false,false)
 notice(spaced?(story.ordinal?'按故事顺序排布，间距不代表年数':'节点等距，年与年之间的间隔已压缩'):'按真实年份间隔排列')
}
function notice(str){
 const el=bq('#wtoast');el.textContent=str;el.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>el.hidden=true,2000)
}
function request(){if(!rafID&&live())rafID=requestAnimationFrame(paint)}
function fit(s,m,instant=false){
 goal=limit(s,1,span);center=bound(m,goal)
 if(instant||!motionOK){ww=goal;mid=center}
 request()
}
function zoomAt(x,f){const q=(x-L)/X-.5,s=limit(goal*f,1,span);fit(s,center+q*(goal-s))}
function layout(){
 if(!live())return
 W=C.clientWidth;H=C.clientHeight;if(!W||!H)return
 C.width=Math.round(W*dpr4());C.height=Math.round(H*dpr4());cx.setTransform(dpr4(),0,0,dpr4(),0,0)
 L=story?Math.min(W*.29,Math.max(...states.map(s=>s.length))*(W<530?14:16)+18):W<530?39:W<760?48:66;R=W<530?12:26;B=H<320?24:34;X=W-L-R;row=(H-B-6)/states.length
 Object.assign(bq('#wlegend').style,{width:L+'px',top:B+'px',bottom:'6px'})
 for(const o of points.values()){o.dx=0;o.dy=0;o.open=0}
 initialLayout=true;stamp=0;request()
}
new ResizeObserver(layout).observe(C)
function circle4(x,y,r,f,s,width=1){cx.beginPath();cx.arc(x,y,r,0,2*Math.PI);cx.fillStyle=f;cx.fill();if(s){cx.strokeStyle=s;cx.lineWidth=width;cx.stroke()}}
function box(x,y,w,h,r,f,s,width=1){cx.beginPath();cx.roundRect(x,y,w,h,r);cx.fillStyle=f;cx.fill();if(s){cx.strokeStyle=s;cx.lineWidth=width;cx.stroke()}}
function stroke(s,width=1){cx.strokeStyle=s;cx.lineWidth=width;cx.stroke()}
function line(x,y,u,v,s,width=1){cx.beginPath();cx.moveTo(x,y);cx.lineTo(u,v);stroke(s,width)}
const marked=['world-20','early-jin-lords','early-jin-turn','early-qi-title','early-sun-guiling','middle-zhang-chu','middle-yan-win','late-defeat','late-qi','late-endlu','middle-shu-take','late-jade','late-distance','ideas-table','ideas-du','late-han','late-chu','late-ji','late-wei','middle-zhao-coat']
const shortNames={'魏再出兵，韩向齐告急':'韩国告急','张仪离秦后卒于魏':'张仪卒于魏','苏秦向燕侯论远近':'苏秦说燕','卫鞅与甘龙、杜挚议法':'卫鞅议法','李悝向魏文侯论粮价':'李悝论粮价','乐毅率联军破齐':'乐毅破齐','魏国开凿鸿沟水道':'开凿鸿沟','齐王放弃帝号':'齐王去帝号','范雎提出远交近攻':'远交近攻','张仪受封武信君':'张仪封君','上党郡守请归赵':'上党请归赵','商鞅在秦变法':'商鞅变法','韩魏转向赵氏，智氏覆亡':'智氏覆亡','齐军在桂陵击败魏军':'桂陵之战','周王承认三家为诸侯':'三家列侯','周安王册命田和为诸侯':'田和列侯','长平赵军降而遭杀':'长平之战','蓟城失守，燕王东迁':'燕都失守','齐王建被俘，六国尽亡':'秦灭齐','公子成穿胡服上朝':'胡服上朝','竹简排成十进制乘法表':'竹简算表','秦灭蜀，开明氏失国':'秦灭蜀','李冰主持岷江分水工程':'李冰治水','韩王安被俘，秦置颍川郡':'秦灭韩','大梁陷落，魏王假降秦':'大梁陷落','文信侯吕不韦去世':'吕不韦卒','魏使乐毅转仕燕国':'乐毅入燕','张仪的同门与失璧故事':'张仪失璧传说','蔺相如完璧归赵':'完璧归赵','合纵盟书如何约束盟友':'合纵盟书','苏秦在齐遇刺的两种读法':'苏秦遇刺之谜','赵襄子退守晋阳':'退守晋阳'}
// Hover affects ink only. Keep placement, painting order and hit areas stable.
function rank(n){
 if(n.id===selected)return -300
 if(pins.has(n.id))return -200
 if(story?.era)return (focus&&n.state===focus?-60:0)+(n.major?-80:n.priority<=2?-45:0)+(n.order||0)/250
 if(n.groups.includes(book))return -100
 const pos=marked.indexOf(n.id)
 return pos<0?Math.abs((n.year*37+n.title.length*13)%101)+30:pos
}
function focusState(s){
 focus=focus===s?'':s
 root.querySelectorAll('[data-state]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.state===focus))
 request()
}
const fmt4=n=>n.date,related=n=>!focus||n.state===focus||n.also.includes(focus)
function paint(t){
 rafID=0;if(!live()||!W)return
 const dt=stamp?limit(t-stamp,1,84):16;stamp=t
 // Render a complete first view even when the browser throttles animation frames.
 const animate=motionOK&&!(story&&initialLayout)
 initialLayout=false
 const q=animate?1-Math.exp(-dt/82):1
 let dirty=false
 ww+=(goal-ww)*q;mid+=(center-mid)*q
 if(Math.abs(ww-goal)+Math.abs(center-mid)<.002){ww=goal;mid=center}else dirty=true
 const z=span/ww,zoom=limit(Math.log2(z)/4,0,1),compact=W<530,yy=i=>B+(i+(ribbons.length ? .58 : .71))*row
 const font=compact?12.5:row<45?13:14.5
 const margin=compact?2:5,hh=ribbons.length?Math.max(14,Math.min(row*.42,compact?27:32)+zoom*Math.min(7,row*.045)):Math.max(16,Math.min(row*.52,compact?28:32)+zoom*Math.min(12,row*.17))
 cx.clearRect(0,0,W,H)
 cx.textAlign='center';cx.textBaseline='middle'
 const lo=Math.max(start,Math.ceil(mid-ww/2)),hi=Math.min(stop,Math.floor(mid+ww/2)),ticks=[]
 const step=[1,2,5,10,20,25,50,100,200,500,1000,2000].find(s=>s*X/ww>=(compact?52:75))||2000
 for(let y=lo;y<=hi;y++)if((spaced||calendar(y)%step===0)&&y>lo&&y<hi)ticks.push(y)
 if(ticks.length&&ticks[0]-lo<step*.62)ticks.shift()
 if(ticks.length&&hi-ticks.at(-1)<step*.62)ticks.pop()
 ticks.unshift(lo);if(hi>lo)ticks.push(hi)
 cx.font=(compact?'12':'13')+'px '+sans;cx.fillStyle='#636b60'
 let last=-99
 for(const y of ticks){
  const x=xOf(y),u=limit(x,L+11,W-24)
  if(u-last<(compact?47:62))continue;last=u
  cx.fillText(digits(y),u,B*.48);cx.setLineDash([2,5]);line(x,B-3,x,H-5,'#76624132');cx.setLineDash([])
 }
 line(L,B-2,W-R,B-2,'#aa9c7c55')
 cx.save();cx.beginPath();cx.rect(L-4,B-2,X+10,H-B+1);cx.clip()
 for(let i=0;i<states.length;i++){
  const y=yy(i),col=palette[i],a=limit(xOf(start)-X/ww*.5,L,W),b=limit(xOf(ends[i])+X/ww*.5,L,W-R)
  if(b<=a)continue
  cx.globalAlpha=!focus||states[i]===focus?1:.32
  const ink=cx.createLinearGradient(a,0,b,0);ink.addColorStop(0,col+'2c');ink.addColorStop(.62,col+'58');ink.addColorStop(1,col+'32')
  const wave=(x,v)=>Math.min(108,row)*(.104+.016*Math.sin((x-L)*.022+4*i+v)+.014*Math.cos((x-L)*.034+v+i))
  cx.beginPath()
  for(let x=a;x<b;x+=3)cx.lineTo(x,y-wave(x,1))
  cx.lineTo(b,y-wave(b,1));for(let x=b;x>a;x-=3)cx.lineTo(x,y+wave(x,2))
  cx.lineTo(a,y+wave(a,2));cx.closePath();cx.fillStyle=ink;cx.fill()
  if(!story&&i>=1&&i<=3&&xOf(-403)>a){
   cx.fillStyle='#faf7ef85';cx.fillRect(a,y-row*.16,Math.min(b,xOf(-403))-a,row*.32)
   cx.setLineDash([4,4]);line(a,y,Math.min(b,xOf(-403)),y,col+'88');cx.setLineDash([])
   if(xOf(-403)<b)line(xOf(-403),y-row*.14,xOf(-403),y+row*.14,col,1.5)
  }
  line(Math.max(a,!story&&i>=1&&i<=3?Math.min(b,xOf(-403)):a),y,b,y,col+'50')
  if(b<W-R-.4)line(b,y-row*.13,b,y+row*.13,col,1.5)
 }
 cx.globalAlpha=1
 paintRanges(yy)
 const activeIds=new Set(story?.era?[]:steps().map(s=>s[0]))
 const visible=[],groups=new Map(),perLane=new Map()
 for(const n of all){
  const x=xOf(n.year)
  if(x<L-14||x>W-R+14){points.delete(n.id);continue}
  const j=states.indexOf(n.state),g=n.year+n.state
  const ofs=groups.get(g)||0;groups.set(g,ofs+1)
  perLane.set(j,1+(perLane.get(j)||0))
  const y=yy(j),o=points.get(n.id)||{open:0,dx:0,dy:0}
  Object.assign(o,{n,x,y,yy:y+([0,1,-1,2,-2][ofs]||0)*Math.min(row*.12,7),col:palette[j],rank:rank(n),em:story?.era?n.major||n.state===focus:activeIds.has(n.id),hi:n.id===selected,edge:limit(Math.min(x-L+10,W-R+10-x)/10,0,1)})
  points.set(n.id,o);visible.push(o)
 }
 const a=points.get(selected)
 if(a){
  cx.setLineDash([3,5])
  for(const s of a.n.also){
   const ay=yy(states.indexOf(s))
   line(a.x,a.y,a.x,ay,a.col+'90',1.5)
   circle4(a.x,ay,5,'#fffef4',color(s),1.5)
  }
  cx.setLineDash([])
 }
 visible.sort((a,b)=>a.rank-b.rank)
 const used=[]
 cx.font='500 '+font+'px '+sans
 for(const o of visible){
  const {x,y,n}=o
  let label=(zoom<.59&&(n.small||shortNames[n.title]))||n.title
  const cap=Math.min(X-10,compact?122+48*zoom:176+60*zoom)
  if(n.small&&cx.measureText(label).width>cap-22)label=n.small
  if(story?.era&&cx.measureText(label).width>cap-22){
   label=label.replace(/^(?:公元)?(?:前)?[0-9]+年/,'').replace(/启用“(.*?)”年号/,'改元$1').replace(/获诺贝尔.*?奖$/,'获奖').replace(/列入世界遗产名录$/,'入遗').replace(/在埃及执政$/,'即位')
  }
  if(cx.measureText(label).width>cap-22){
   while(label.length>1&&cx.measureText(label+'…').width>cap-22)label=label.slice(0,-1)
   label+='…'
  }
  const width=Math.min(cap,Math.max(hh*1.3,cx.measureText(label).width+(compact?18:24)))
  const lock=pins.get(n.id),cx0=lock?x+lock.x:x,cy0=lock?y+lock.y:y-Math.min(row,125)*(ribbons.length ? .31 : .4+.065*zoom)
  let aim=null
  if((related(n)||o.hi||lock)&&o.edge>.01&&row>19){
   // Try a second label above a crowded line when there is enough row height.
   place:for(const lift of story&&!lock&&row>=3.2*hh+18?[0,hh+6]:[0]){
    for(const offset of [0,-.22,.22,-.46,.46]){
     const xx=limit(cx0+width*offset,L+width/2+1,W-R-width/2-1),v=limit(cy0-lift,B+hh/2+1,H-hh/2-4)
     if(rangesNow.some(a=>xx+width/2>a.x-2&&xx-width/2<a.x+a.w+2&&v+hh/2>a.y-1&&v-hh/2<a.y+a.h+1))continue
     if((lock||o.hi||Math.abs(xx-x)<width*.59)&&!used.some(b=>Math.abs(xx-b[0])<(width+b[2])/2+margin&&Math.abs(v-b[1])<hh+3)){
      aim=[xx,v,width];used.push(aim);break place
     }
    }
   }
  }
  const level=aim?o.edge:0
  const f=animate?1-Math.exp(-dt/(level>o.open?88:56)):1
  const dx=aim?aim[0]-x:o.dx,dy=aim?aim[1]-y:o.dy
  const move=lock?1:q
  o.dx+=(dx-o.dx)*move;o.dy+=(dy-o.dy)*move;o.open+=(level-o.open)*f
  if(Math.abs(o.open-level)+Math.abs(dx-o.dx)+Math.abs(dy-o.dy)>.005)dirty=true
  else{o.open=level;o.dx=dx;o.dy=dy}
  o.label=label;o.width=width;o.lock=lock
  o.exposure=related(n)||o.hi?1:.22
 }
 slots.length=0
 for(const o of visible.slice().reverse()){
  const {n,x,y,col,open:p,edge,hi,em,exposure}=o
  const hot=n.id===hover,sp=1-(1-p)**2
  const u=x+o.dx*sp,v=o.yy+(o.dy+y-o.yy)*sp
  // Faint, narrow dots on crowded tracks preserve the time distribution.
  // Their clickable area and same-time chooser remain accessible.
  const density=story?.era&&!hi?limit((perLane.get(states.indexOf(n.state))*8/X-.5)*.64,0,1)*(1-sp):0
  const r=(2.6+zoom*1.6+(em?1:0)+(hi?1.6:0))*(1-.49*density)
  cx.globalAlpha=edge*exposure*(1-.40*density)
  if(p>.02){
   cx.beginPath();cx.moveTo(x,o.yy)
   cx.bezierCurveTo(x,o.yy+(v-o.yy)*.58,u+(x-u)*.12,v+(o.yy-v)*.25,u,v)
   stroke(col+'b9',hi?1.8:1.2)
  }
  if(hi||hot)circle4(x,o.yy,r+5,col+'25',col+'65')
  circle4(x,o.yy,r,col,'#fffdf3',1.3-.92*density)
  const hitSize=Math.max(5.2,2*r)
  slots.push({o,x,y:o.yy,w:hitSize,h:hitSize,card:false})
  if(p>.025){
   const w=2*r+(o.width-2*r)*sp,h=2*r+(hh-2*r)*sp
   cx.globalAlpha*=p
   if(hi||hot){cx.shadowColor=col+'33';cx.shadowBlur=9;cx.shadowOffsetY=2}
   box(u-w/2,v-h/2,w,h,h/2,hi?col:em||hot?'#fffef9':'#fffef9fa',hi?col:col+(em?'fc':'a8'),em?1.4:1)
   cx.shadowBlur=0;cx.shadowOffsetY=0
   if(p>.35){
    cx.globalAlpha*=limit((p-.35)/.56,0,1)
    cx.fillStyle=hi?'white':col
    cx.font=(hi?'700 ':'500 ')+font+'px '+sans
    cx.fillText(o.label,u,v+1,Math.max(1,w-12))
    if(o.lock)circle4(u+w/2-5,v,2.5,hi?'#fff7d4':col)
    if(p>.55)slots.push({o,x:u,y:v,w,h,card:true})
   }
  }
 }
 cx.restore()
 bq('#wthumb').style.left=100*(mid-ww/2-start+.5)/span+'%'
 bq('#wthumb').style.width=100*ww/span+'%';bq('#wruler').setAttribute('aria-valuenow',Math.round(mid))
 bq('#wruler').setAttribute('aria-valuetext',digits(lo)+'至'+digits(hi)+(spaced&&story.ordinal?'':'年'))
 bq('#wspan').textContent=Math.round(ww)+(spaced?(story.ordinal?' 节':' 刻度'):' 年')
 if(dirty)request()
}
function hit4(x,y,pad=0){
 let best=null,v=Infinity
 for(const b of slots){
  const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dy=Math.max(0,Math.abs(y-b.y)-b.h/2)
  const value=Math.hypot(dx,dy)
  if(value<=pad+2&&value<=v){best=b;v=value}
 }
 return best
}
const local=e=>{const a=C.getBoundingClientRect();return {x:e.clientX-a.left,y:e.clientY-a.top}}
const hint=bq('#whint')
function brushAt(x,y){
 let best=null
 for(const a of rangesNow){
  if(Math.abs(a.axis-y)>Math.min(11,row*.13)||x<a.l-3||x>a.u+3)continue
  if(!best||Math.abs(a.tip-x)<Math.abs(best.tip-x))best=a
 }
 return best
}
function hoverAt(x,y){
 const h=hit4(x,y,3)
 if(hover!==(h?.o.n.id||'')){hover=h?.o.n.id||'';request()}
 const ribbon=!h&&brushAt(x,y)
 C.style.cursor=h||ribbon?'pointer':'grab';hint.hidden=!h
 if(h){
  const n=h.o.n;hint.textContent=n.state+' · '+n.date+'　'+n.title
  hint.style.left=limit(h.x-hint.offsetWidth/2,4,W-hint.offsetWidth-4)+'px'
  hint.style.top=(h.y<80?h.y+22:h.y-hint.offsetHeight-23)+'px'
 }
}
let drag=null
function initDrag(ignore=false){
 const p=[...gestures.values()]
 if(!p.length){drag=null;return}
 const a=p[0],b=p[1],x=b?(a.x+b.x)/2:a.x
 drag={a,ignore,hit:ignore?null:hit4(a.x,a.y,a.touch?8:2),start:ww,anchor:at(x),dist:b?Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)):0,moved:false}
}
function startPoint(e){
 if(e.button>0)return
 e.preventDefault();hint.hidden=true;hover='';C.setPointerCapture(e.pointerId)
 goal=ww;center=mid;gestures.set(e.pointerId,{...local(e),touch:e.pointerType==='touch'});initDrag(gestures.size>1)
 const key=e.target?.closest?.('[data-eventstory]')?.dataset.eventstory||(!drag?.hit&&brushAt(drag.a.x,drag.a.y)?.e.id)
 if(key&&drag&&!drag.ignore){drag.ribbon=key;drag.hit=null}
}
C.addEventListener('pointerdown',startPoint)
const surface=bq('#wRanges')
surface.addEventListener('pointerdown',startPoint)
surface.addEventListener('click',e=>{if(e.detail)e.stopPropagation()})
C.addEventListener('pointermove',e=>{
 const p=local(e)
 if(!gestures.has(e.pointerId)){if(e.pointerType==='mouse'&&!gestures.size)hoverAt(p.x,p.y);return}
 gestures.set(e.pointerId,p)
 const [a,b]=gestures.values()
 if(b){
  const dist=Math.max(2,Math.hypot(b.x-a.x,b.y-a.y)),s=limit(drag.start*drag.dist/dist,1,span)
  fit(s,drag.anchor-((a.x+b.x)/2-L-X*.5)*s/X,true);return
 }
 const dx=a.x-drag.a.x,dy=a.y-drag.a.y
 if(!drag.moved&&Math.hypot(dx,dy)<5)return
 drag.moved=true
 if(drag.hit?.card&&!drag.ignore){
  const h=drag.hit
  pins.set(h.o.n.id,{x:h.x+dx-h.o.x,y:h.y+dy-h.o.y});request()
 }else fit(ww,drag.anchor-(a.x-L-X/2)*ww/X,true)
})
function lift(e){
 if(!gestures.has(e.pointerId))return
 const snap=drag.ignore||(drag.moved&&!drag.hit?.card)
 const tap=gestures.size===1&&!drag.ignore&&!drag.moved&&e.type==='pointerup'
 if(tap&&drag.ribbon)window.Episodes.launch(drag.ribbon)
 else if(tap&&drag.hit){
  const n=drag.hit.o.n
  const same=all.filter(m=>m.state===n.state&&(m.year===n.year||story&&Math.abs(xOf(m.year)-xOf(n.year))<(story.era&&drag.a.touch?15:8)&&points.has(m.id)))
  if(!drag.hit.card&&same.length>1)dialog(n.state+' · 相邻节点',same.map(nodeRow).join(''))
  else {
   const deep=story?.era&&window.Episodes?.at(story.era,n.worldID)
   if(deep)window.Episodes.launch(deep.id)
   else choose(n.id)
  }
 }else if(tap&&!drag.hit&&pins.size){pins.clear();notice('已解除固定');request()}
 gestures.delete(e.pointerId);initDrag(true)
 if(!gestures.size&&snap){const s=Math.round(goal);fit(s,Math.round(center-(s-1)/2)+(s-1)/2)}
}
for(const t of ['pointerup','pointercancel','lostpointercapture'])C.addEventListener(t,lift)
C.onpointerleave=()=>{hint.hidden=true;hover='';request()}
for(const el of [C,surface])el.addEventListener('wheel',e=>{
 e.preventDefault();hint.hidden=true;hover=''
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY))fit(goal,center+e.deltaX*goal/X)
 else zoomAt(local(e).x,Math.exp(limit(e.deltaY*(e.deltaMode?16:1)*(e.ctrlKey?.012:.0028),-.69,.69)))
},{passive:false})
const rail=bq('#wruler')
let offset=0
function seek(e){const b=rail.getBoundingClientRect();fit(goal,start-.5+span*(e.clientX-b.left)/b.width+offset,true)}
rail.onpointerdown=e=>{rail.setPointerCapture(e.pointerId);const b=rail.getBoundingClientRect();offset=e.target.id==='wthumb'?center-start+.5-span*(e.clientX-b.left)/b.width:0;seek(e)}
rail.onpointermove=e=>{if(rail.hasPointerCapture(e.pointerId))seek(e)}
rail.onpointerup=()=>fit(Math.round(goal),Math.round(center-(Math.round(goal)-1)/2)+(Math.round(goal)-1)/2)
function nodeRow(n){
 return '<button class="wrow" data-node="'+n.id+'"><span style="--ink2:'+color(n.state)+'">'+n.state+'</span><strong>'+esc(n.title)+'</strong><small>'+esc(n.date)+'</small></button>'
}
function groupRow(g){
 const s=G[g]
 return '<button class="wrow" data-book="'+g+'"><i>'+icon('threads')+'</i><strong>'+esc(s.title)+'</strong><small>'+s.steps.length+' 节</small></button>'
}
const personBtn=p=>'<button data-person4="'+esc(p)+'">'+esc(p)+'</button>'
function hidePop(){
 modal.hidden=true;shade.hidden=!root.classList.contains('reading')
 if(lastBtn?.isConnected)lastBtn.focus({preventScroll:true})
 lastBtn=null
}
function sheet(up){
 const show=small()&&up;root.classList.toggle('reading',show);shade.hidden=!show&&modal.hidden
 if(!N[selected])return
 mini.innerHTML=show?'<button data-do="fold">收起详情</button><button data-do="index" class="wquiet">浏览目录</button>':'<button data-do="open"><small>'+esc(active().date)+'　·　'+esc(G[book].title)+'</small>'+esc(active().title)+'</button><button class="wprimary" data-do="open">细读</button>'
}
function dialog(name,html){
 if(modal.hidden)lastBtn=document.activeElement
 modal.innerHTML='<div class="wsplit wmhead"><h2>'+esc(name)+'</h2><button data-do="close" class="wclose" aria-label="关闭">'+icon('x')+'</button></div>'+html
 modal.hidden=shade.hidden=false;modal.scrollTop=0
 ;(bq('#wmodal input')||bq('.wclose')).focus({preventScroll:true})
}
function relatedVolumes(t,n){
 const links={
  diplomacy:['focus-middle-suqin','focus-middle-zhangyi','warring'],geometry:['pi','map'],zero:['baghdad','pi'],rosetta:['geometry','zero'],pi:['geometry','map'],map:['pi','zero'],
  us:['ussr','meiji'],ussr:['us','meiji'],meiji:['us','ussr'],baghdad:['zero','geometry']}
 const ids=links[t.id]||['warring','diplomacy']
 const jump=t.id==='diplomacy'?'<button class="wquiet" data-read="focus-diplomacy">按诸侯与秦楚关系读</button>':''
 return '<div class="wsub">相关故事</div><div class="wline">'+jump+ids.map(id=>{
   const v=books[id],tie=v?.region&&t.region&&Object.values(v.nodes).find(x=>x.year===n.real)
   return '<button class="wquiet" data-read="'+id+'" data-ref="'+(tie?.id||'')+'">'+esc(v?.title||'战国七雄')+(tie?' · '+n.real:'')+'</button>'
 }).join('')+'</div>'
}
function periodSteps(){
 const allSteps=G[book].steps
 return focus?allSteps.filter(([id])=>N[id].state===focus):allSteps
}
function trackChoice(s){
 focusState(s)
 if(story?.era){
  const seq=periodSteps()
  if(!seq.some(([id])=>id===selected))choose(seq[0][0],book,root.classList.contains('reading'))
  else render()
 }
}
function periodRead(n){
 const p=story.era,seq=periodSteps(),idx=seq.findIndex(([id])=>id===selected)
 const list=p.row
 // Give each year a single stop. Previous/next still visits every incident.
 const dates=new Map()
 for(const step of seq){
  const year=N[step[0]].real
  if(!dates.has(year)||step[0]===selected)dates.set(year,step)
 }
 const seqHead=limit([...dates.keys()].indexOf(n.real)-2,0,Math.max(0,dates.size-5))
 const same=all.filter(m=>m.year===n.year&&m.id!==n.id)
 const items=[...dates.values()].slice(seqHead,seqHead+5)
 const position=states.indexOf(n.state)
 const threads=states.map((s,i)=>'<button data-state="'+esc(s)+'" style="--tag:'+palette[i]+'" aria-pressed="'+(focus===s)+'">'+esc(s)+'<small>'+all.filter(m=>m.state===s).length+'</small></button>').join('')
 const lane=all.filter(m=>m.state===n.state),j=lane.indexOf(n)
 const peers=lane.slice(Math.max(0,j-1),j+3).filter(m=>m!==n)
 const world=records[n.worldID],goal=world.regions?.find(v=>v.r.k===p.k)
 const library=[...new Set(list.map(e=>e.story).filter(id=>id!=null))].map(id=>classicIds[id])
 const reference=window.WarringData.baseLinks[world.uid]?.[0]
 const prior=EraLibrary.entries.get(EraLibrary.keyOf(p.k,p.i-1)),after=EraLibrary.entries.get(EraLibrary.keyOf(p.k,p.i+1))
 const adjacent=[prior,after].map((t,i)=>t?'<button class="wquiet" data-period="'+t.key+'">'+(i?'下期':'上期')+' · '+esc(t.label)+'</button>':'').join('')
 const nextPeriod=after&&idx===seq.length-1&&!focus
 const otherAreas=Object.entries(world.eras).filter(([k])=>+k!==p.k).map(([k,key])=>'<button class="wquiet" data-period="'+key+'" data-ref="'+n.id+'">'+names[k]+'视角</button>').join('')
 const editions=(reference?'<button class="wquiet" data-overview="'+main.nodes[reference].groups[0]+'" data-ref="'+reference+'">相关战国故事</button>':'')+
   (p.k>=4?'<button class="wquiet" data-read="'+regionFor(p.k).id+'" data-ref="'+(goal?.a.id||'')+'">'+esc(regionFor(p.k).heading)+'</button>':'')+
   library.map(id=>'<button class="wquiet" data-read="'+id+'">'+esc(books[id].title)+'</button>').join('')+otherAreas
 const sections=items.map(([id,step])=>'<button '+(id===selected&&same.length?'data-do="same" aria-haspopup="dialog"':'data-node="'+id+'"')+' title="'+esc(N[id].title)+'" aria-label="'+esc(step+' '+N[id].title+(id===selected&&same.length?'，查看同一刻度的全部事件':''))+'" aria-current="'+(id===selected)+'">'+esc(step.replace('年',''))+'</button>').join('')
 const heading='<div class="wsplit"><span class="wby">'+esc(p.region)+' · 时期导读</span><button class="wquiet" data-do="index">本期目录</button></div>'
 article.innerHTML=heading+'<h2>'+esc(p.label)+'</h2><p class="wintro">'+esc(p.intro)+'</p>'+
  '<div class="branchRow">'+threads+'</div>'+
  (p.key==='china-5'?'<button class="wquiet sevenLink" data-read="warring">战国七雄 · 七国对照　↗</button>':'')+
  '<div class="wsequence eraSequence">'+sections+'</div>'+
  '<div class="wsplit"><span class="wtag" style="--ink2:'+palette[position]+'"><b>'+esc(n.state)+'</b><span>'+esc(n.date)+'</span></span><span class="wsmall">'+(n.major?'总图大事':esc(n.cat))+'</span></div>'+
  '<h3>'+esc(n.title)+'</h3><p>'+esc(n.text)+'</p>'+
  (window.Episodes?.link(p,n.worldID)||'')+
  (n.people.length?'<div class="wpeople">'+n.people.map(personBtn).join('')+'</div>':'')+
  '<details class="wproof" open><summary>史料与出处</summary>'+(n.note?'<p>'+esc(n.note)+'</p>':'')+n.sources.map(([label,url])=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>').join('')+'</details>'+
  (same.length?'<div class="wsub">同一时间刻度 · '+same.length+' 条</div>'+same.slice(0,3).map(nodeRow).join('')+(same.length>3?'<button class="wquiet" data-do="same">查看全部</button>':''):'')+
  (peers.length?'<div class="wsub">沿着「'+esc(n.state)+'」读</div>'+peers.map(nodeRow).join(''):'')+
  (editions?'<div class="wsub">相关故事</div><div class="wline">'+editions+'</div>':'')+
  '<div class="wline">'+(p.archiveCount?'<button class="wquiet" data-do="eraArchive">本期档案 · '+p.archiveCount.toLocaleString()+'</button>':'')+'<button class="wquiet" data-do="compare">世界同期对照</button><button class="wquiet" data-do="rangeMap">总图看这段</button><button class="wquiet" data-do="share">复制节点链接</button></div>'+
  '<div class="wline">'+adjacent+'</div><p class="eraNote">同一时代可能有多个政权并存。按约年或考古分期定位的节点，年代以详情为准。 <a href="'+esc(p.url)+'" target="_blank" rel="noopener noreferrer">'+(p.k<4?'分期依据':'分期起点资料')+'</a></p>'
 article.scrollTop=0
 bq('#wstep').innerHTML='<button data-do="prev" '+(idx?'':'disabled')+'>上一节</button><span class="wsmall">'+(focus?'本线 ':'')+(idx+1)+' / '+seq.length+'</span><button class="wprimary" '+(nextPeriod?'data-period="'+after.key+'"':'data-do="'+(idx===seq.length-1?'index':'next')+'"')+'>'+(idx===seq.length-1?(nextPeriod?'下一时期':'本期目录'):'下一节')+'</button>'
}
function choosePeriod(k=story.era.k){
 dialog('时期目录','<div id="otherPeriods">'+EraLibrary.links(k,story.era.i)+'</div>')
}

function render(){
 if(story?.era){periodRead(active());return}
 const n=active(),s=G[book],idx=s.steps.findIndex(a=>a[0]===selected)
 const other=n.groups.filter(g=>g!==book&&(book!=='diplomacy'||!['middle-zhangyi','middle-suqin'].includes(g)))
 const links=new Set(n.people.flatMap(p=>P[p]).filter(id=>!N[id].groups.includes(book)))
 const same=D.years[n.year].filter(id=>id!==selected&&!N[id].groups.includes(book)&&N[id].date===n.date&&n.date===digits(n.year)+'年')
 const nexts=[...new Set([...same,...links])].slice(0,4)
 
 const scopeBtn=story?.parent?'<button class="wquiet" data-overview="'+story.parent+'" data-ref="'+n.id+'">七国对照</button>':story?'<button class="wquiet" data-do="index">本卷目录</button>':'<button class="wquiet" data-read="focus-'+book+'" data-ref="'+n.id+'">单读这条线</button>'
 const wtitle=story?.parent?story.title:s.title
 article.innerHTML='<div class="wsplit"><span class="wby">'+(story?esc(n.phase||'分节阅读'):'历史脉络')+'</span>'+scopeBtn+'</div><h2>'+esc(wtitle)+'</h2><p class="wintro">'+esc(s.intro)+'</p><div class="wsequence'+(s.steps.length>7?' wide':'')+'">'+s.steps.map(([id,p],i)=>'<button data-node="'+id+'" title="'+esc(N[id].title)+'" aria-current="'+(i===idx)+'">'+esc(p)+'</button>').join('')+'</div>'+
 '<div class="wsplit"><span class="wtag" style="--ink2:'+color(n.state)+'"><b>'+n.state+'</b>'+esc(n.date)+'</span><span class="wsmall">'+esc(n.cat)+'</span></div>'+
 '<h3>'+esc(n.title)+'</h3><p>'+esc(s.steps[idx][2]||n.text)+'</p>'+
 (n.people.length?'<div class="wpeople">'+n.people.map(personBtn).join('')+'</div>':'')+
 '<details class="wproof" open><summary>'+esc(n.evidence)+' · '+n.sources.length+' 项出处</summary>'+(n.quote?'<blockquote>“'+esc(n.quote)+'”</blockquote>':'')+(n.note?'<p>'+esc(n.note)+'</p>':'')+n.sources.map(([title,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>').join('')+'</details>'+
 (!story&&book==='diplomacy'?'<div class="wsub">从求学读到结局</div>'+['middle-suqin','middle-zhangyi'].map(groupRow).join(''):'')+
 (other.length?'<div class="wsub">同一节点的其他脉络</div>'+other.map(g=>groupRow(g).replace('data-book','data-at')).join(''):'')+
 (nexts.length?'<div class="wsub">同年或相关人物</div>'+nexts.map(id=>nodeRow(N[id])).join(''):'')+
 (story?relatedVolumes(story,n):'')+
 '<div class="wline">'+(story?'<button class="wquiet" data-do="rangeMap">总图看这段</button>':'')+'<button class="wquiet" data-do="compare">世界同期对照</button><button class="wquiet" data-do="share">复制节点链接</button></div>'
 article.scrollTop=0
 const seq=bq('.wsequence'),now=bq('.wsequence [aria-current=true]')
 if(now&&seq)seq.scrollLeft=now.offsetLeft+now.offsetWidth/2-seq.clientWidth/2
 bq('#wstep').innerHTML='<button data-do="prev" '+(idx?'':'disabled')+'>上一节</button><span class="wsmall">'+(idx+1)+' / '+s.steps.length+'</span><button class="wprimary" data-do="'+(idx===s.steps.length-1?'index':'next')+'">'+(idx===s.steps.length-1?'更多脉络':'下一节')+'</button>'
}
const fragment=(g,id)=>story?(story.era?'#era/':'#story/')+story.id+'/'+id:'#warring/'+g+'/'+id
function route4(){
 const [type,key,id]=location.hash.slice(1).split('/')
 const reader=window.Episodes
 if(type==='event'&&reader?.byId.has(key)){
  const entry=reader.byId.get(key),parent=reader.parentPage(entry)
  if(!live()||story?.era!==parent&&!(history.state?.fromEra?.startsWith("#story/")&&story?.id===history.state.fromEra.split("/")[1])){
   activate(EraLibrary.read(parent))
   enter(entry.ref,parent.key)
  }
  if(!modal.hidden)hidePop()
  reader.open(entry,Number(id||1)-1,story?.era||parent,fragment(book,selected))
  return
 }
 if(reader?.openNow()){
  const stay=reader.dismiss()
  if(location.hash===stay&&story?.id===key&&live())return
 }
 if(type==='era'&&EraLibrary.entries.has(key)){
  activate(EraLibrary.read(EraLibrary.entries.get(key)))
  enter(id,key)
  if(id&&N[id]&&small()&&!reader?.at(story.era,N[id].worldID))sheet(true)
  return
 }
 if(type==='periods'){leave();EraLibrary.directory();return}
 if(type==='shelf'){leave();storyList();return}
 if(type==='story'&&Object.hasOwn(books,key)){activate(books[key]);enter(id,key);return}
 if(type!=='warring'){leave();if((type==='world'||!type)&&!panel.hidden)closePanel();return}
 activate(null);enter(id,key)
}
function openStory(key,id=''){
 const h=key==='warring'?'#warring':'#story/'+key+(id?'/'+id:'')
 if(location.hash===h)route4();else location.hash=h
}
window.resumeEra=route4
window.readCollection=openStory
function choose(id,g,read=true,write=true){
 if(!Object.hasOwn(N,id))return
 if(!modal.hidden)hidePop()
 selected=id;const n=active()
 book=n.groups.includes(g)?g:n.groups.includes(book)?book:n.groups[0]
 if(!related(n))focusState(focus)
 if(Math.abs(n.year-center)>goal*.42)fit(goal,n.year)
 render();sheet(read);request()
 if(write&&location.hash!==fragment(book,id))history.replaceState(null,'',fragment(book,id))
}
function enter(id,g){
 if(!panel.hidden)closePanel()
 hideSearch();filters.hidden=true
 root.hidden=false
 for(const el of document.querySelectorAll('body>header,body>footer,body>main'))el.inert=true
 if(!Object.hasOwn(N,id)){id=selected;g=book}
 modal.hidden=true;shade.hidden=true;hint.hidden=true;layout();choose(id,g,false,false)
}
function leave(){
 if(!live())return
 modal.hidden=shade.hidden=root.hidden=true;root.classList.remove('reading');hint.hidden=true;gestures.clear();hover=''
 for(const el of document.querySelectorAll('body>header,body>footer,body>main'))el.inert=false
 resize()
}
function world(atDate=false){
 const y=active().real
 history.replaceState(null,'','#world')
 leave()
 if(atDate){
  const uncertain=active().provisional||/一说|不详|未详|约|争议|无确|世纪/.test(active().date)
  setRange(toT(y),uncertain?51:21);compare(toT(y),uncertain?25:10)
  if(uncertain)toast('按定位年对照 · '+active().date)
 }
}
function index(tab='stories',term=''){
 page=tab
 dialog(story?.era?'本期目录':story?'本卷目录':'战国目录','<div class="wseg">'+[['stories','脉络'],['people',story?'人物与机构':'人物'],['all','事件']].filter(([k])=>k!=='people'||Object.keys(P).length).map(([k,n])=>'<button data-tab="'+k+'" aria-current="'+(k===tab?'page':'false')+'">'+n+'</button>').join('')+'</div><div class="winput"><input id="wq" type="search" value="'+esc(term)+'" placeholder="搜人物、节点、线索或年份" aria-label="搜索专题"></div><div id="wfound"></div>')
 const input=bq('#wq')
 function search4(){
  const txt=input.value.trim().toLowerCase(),yr=txt.match(/^(?:公元)?([前-]?)(\d{1,4})年?$/)
  const q=txt.split(/\s+/)
  const ns=all.filter(n=>yr?n.real===(yr[1]||D.scope[1]<0?-1:1)*Number(yr[2]):q.every(t=>cache.get(n).includes(t)))
  const ps=Object.keys(P).filter(p=>personTags(p).some(a=>a.includes(txt))).sort((a,b)=>P[b].length-P[a].length||a.localeCompare(b,'zh'))
  let gs=Object.keys(G).filter(g=>G[g].title.includes(txt)||ns.some(n=>n.groups.includes(g)))
  if(story&&tab==='stories'&&!txt){bq('#wfound').innerHTML=(story.era?window.Episodes?.directory(story.era)||'':'')+states.map((s,i)=>'<div class="wsub" style="color:'+palette[i]+'">'+esc(s)+'</div>'+all.filter(n=>n.state===s).map(nodeRow).join('')).join('');return}
  gs.sort((a,b)=>Number(b==='diplomacy')-Number(a==='diplomacy')||N[G[a].steps[0][0]].year-N[G[b].steps[0][0]].year)
  const group=story?.era?'':gs.map(groupRow).join(''),nodes=ns.map(nodeRow).join(''),people='<div class="wpeople">'+ps.map(personBtn).join('')+'</div>'
  const head=s=>'<div class="wsub">'+s+'</div>'
  const nested=story?.era&&txt?window.Episodes?.results(txt,story.era)||'':''
  bq('#wfound').innerHTML=nested+(txt?(ps.length?head('人物')+people:'')+(ns.length?head((yr?'按定位年检索，实际年代见每条记载':'事件')+' · '+ns.length)+nodes:'')+(group?head('脉络')+group:''):tab==='people'?head(ps.length+(story?' 项关联索引':' 位人物，按关联节点数排列'))+people:tab==='stories'?group:head(ns.length+' 个节点，含约年与有争议的记载')+nodes)||'<p>没有对应的专题条目。</p>'
 }
 input.oninput=search4
 search4();if(!term&&tab!=='all'){input.blur();bq('.wclose').focus({preventScroll:true})}
}
function person(p){
 const tags=personTags(p)
 dialog(p,(tags.length>1?'<p>其他称谓　'+tags.slice(1).map(esc).join('、')+'</p>':'')+'<p class="wsmall">依展示年份排列。人物可能是事件参与者、传记中的关联者，或有争议的归属人选。</p>'+P[p].map(i=>nodeRow(N[i])).join('')+'<button class="wquiet" data-tab="people">全部人物</button>')
}
function interval(){
 const s=Math.round(goal),a=Math.round(center-(s-1)/2),end=a+s-1
 const bc=D.scope[1]<0,from=spaced?1:bc?Math.abs(D.scope[1]):D.scope[0],to=spaced?span:bc?Math.abs(D.scope[0]):D.scope[1]
 const value=v=>spaced?v:bc?Math.abs(calendar(v)):calendar(v)
 const unit=spaced?'格':'年'
 const options=[...new Set([1,3,10,25,50,100,span].filter(k=>k<=span))].slice(-7)
 const msg=spaced?'当前按'+(story.ordinal?'章节':'节点年份')+'等距排列。输入第 1 至第 '+span+' 格之间的序号。可在下方切换到实际年距。':bc?'输入公元前年份，从早到晚。':D.scope[0]<0?'公元前用负数表示，公元后用正数，不设 0 年。':'输入起止年份，从早到晚。'
 const input=(name,title,v)=>'<input aria-label="'+title+'" id="'+name+'" type="number" required min="'+from+'" max="'+to+'" value="'+value(v)+'">'
 dialog('同屏区间','<p>'+msg+'</p><form id="wform"><div class="winput">'+input('wfrom','起点',a)+'至'+input('wto','终点',end)+'</div><div class="wline">'+options.map(k=>'<button class="wquiet" type="button" data-interval="'+k+'">'+k+' '+unit+'</button>').join('')+'</div><p id="werr"></p><button type="submit" class="wprimary">应用区间</button></form>')
 bq('#wform').onsubmit=e=>{e.preventDefault()
 const coord=k=>{const v=Number(bq(k).value);return !v?NaN:spaced?v:ordinal(bc?-v:v)}
 const l=coord('#wfrom'),h=coord('#wto')
 if(!(l>=start&&l<=h&&h<=stop)){bq('#werr').textContent='请输入本卷范围内由早到晚的区间。';return}
 fit(h-l+1,(l+h)/2);hidePop();sheet(false)}
}
function jumpStep(dir){
 const s=story?.era?periodSteps():steps(),i=s.findIndex(a=>a[0]===selected)
 if(s[i+dir])choose(s[i+dir][0],book)
}
function reset(){fit(span,(start+stop)/2);pins.clear();if(focus)trackChoice(focus);sheet(false);request()}
function closeTop(){if(!modal.hidden)hidePop();else if(root.classList.contains('reading'))sheet(false);else world()}
shade.onclick=closeTop
root.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if(d.eventstory){if(!modal.hidden)hidePop();window.Episodes.launch(d.eventstory,+d.beat||0);return}
 if(d.period){EraLibrary.launch(d.period,d.ref);return}
 if(d.regionIndex!=null){choosePeriod(+d.regionIndex);return}
 if(d.read){openStory(d.read,d.ref||'');return}
 if(d.overview){gotoNode(d.ref,d.overview);return}
 if(d.node){choose(d.node);return}
 if(d.state){trackChoice(d.state);if(!root.classList.contains('reading'))notice(focus?'聚焦'+focus+' · 再点一次显示全部':'已显示全部线索');return}
 if(d.person4){person(d.person4);return}
 if(d.tab){index(d.tab);return}
 if(d.at){choose(selected,d.at);return}
 if(d.book){
  if(!story&&books['focus-'+d.book]){openStory('focus-'+d.book);return}
  const s=G[d.book],ys=s.steps.map(([i])=>N[i].year),l=Math.min(...ys),r=Math.max(...ys)
  choose(s.steps[0][0],d.book,true)
  fit(Math.max(18,(r-l+1)*1.4),(l+r)/2);return
 }
 if(d.interval){const k=+d.interval,y=Math.abs(active().year-mid)<ww/2?active().year:mid;fit(k,Math.round(y-(k-1)/2)+(k-1)/2);hidePop();sheet(false);return}
 switch(d.do){
  case 'world':world();break
  case 'periodList':choosePeriod();break
  case 'same':dialog('同一时间刻度',all.filter(m=>m.year===active().year).map(nodeRow).join(''));break
  case 'eraArchive':{
   const p=story.era,ref=selected
   world();archive('',String(p.k),'',p.from,p.to,0,0,{origin:p.key,ref});break
  }
  case 'shelf':dialog('故事集',window.shelfHTML()+(window.Episodes?.directory()||''));break
  case 'mode':toggleScale();break
  case 'rangeMap':{
    const [l,h]=D.scope.map(toT)
    world();if(story?.era||story?.region){civs.add((story.era||story.region).k);sync()}
    setRange((l+h)/2,h-l+1);break
  }
  case 'reset':reset();break
  case 'less':zoomAt(W/2,1.65);break
  case 'more':zoomAt(Math.abs(active().year-mid)<ww/2?xOf(active().year):L+X/2,.58);break
  case 'span':interval();break
  case 'open':sheet(true);break
  case 'fold':sheet(false);break
  case 'index':index();break
  case 'find':index('all');break
  case 'prev':jumpStep(-1);break
  case 'next':jumpStep(1);break
  case 'close':hidePop();break
  case 'compare':world(true);break
  case 'share':{
   const url=(location.protocol==='file:'?'https://civilization-scroll-5025.hexian.chatgpt.site/':location.href.split('#')[0])+fragment(book,selected)
   const fallback=()=>{dialog('节点链接','<div class="winput"><input readonly aria-label="节点链接" value="'+esc(url)+'"></div>');bq('#wmodal input').select()}
   if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>notice('已复制站内链接 · 仅限有权限的读者'),fallback);else fallback()
   break}
  case 'help':if(story){dialog('读这条故事','<p>本卷的 '+states.length+' 条色带分别代表'+states.join('、')+'。点左侧名称聚焦，点圆点或气泡读详情。'+(ribbons.length?'带 ↗ 的色带可展开专题。两端的刻线标出本期内的故事范围。窄处的标题会让开相邻专题。':'')+'一个节点涉及多条线索时会显示虚线。拖动标题可固定位置，点击空白处解除。</p><p>滚轮或双指缩放，拖动纸面平移。下方的读图方式可以切换。实际年距按年份比例绘制，节点等距将空白的年月压缩，叙事顺序则遵循原有章节。</p><p>说明中的日期和出处优先于排版用的年份。回到世界同期对照可查阅其他地区的同一时代。</p>');break}
  dialog('怎样读这张图','<p>七条色带共用一把年尺，向右越接近秦统一。点国名聚焦，点气泡读详情，连线指向涉及的国家。小圆点也可点选。</p><p>滚轮或双指缩放，拖动纸面平移。拖住标题可暂时固定，点空白解除。点下方年数精确设定区间。键盘可用加减号、方向键和斜线搜索。</p><p>前403年以前，韩、赵、魏的虚线指晋国卿族。色带末端取代表性政权转折，赵在前228年失都，代政权延至前222年。楚系文献按文化联系归类。色带不代表疆域。</p><p>叙事顺序不必然等于因果。年代未详的节点只借用时间轴位置，依据见各节说明。苏秦的两套年表应分别阅读。前475年是本图采用的一种分期。</p><button class="wprimary" data-do="index">浏览全部脉络</button>');break
 }
})
window.addEventListener('keydown',e=>{
 if(!live()||window.Episodes?.openNow())return
 if(e.key==='Escape'){closeTop();e.preventDefault();return}
 if(!modal.hidden){
  if(e.key==='Tab'){const v=[...modal.querySelectorAll('button,input,a')];if(e.shiftKey&&document.activeElement===v[0]){v.at(-1).focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===v.at(-1)){v[0].focus();e.preventDefault()}}
  return
 }
 if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key==='k')){e.preventDefault();index('all')}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){fit(goal,center+(e.key==='ArrowLeft'?-1:1)*Math.max(1,goal*.15));e.preventDefault()}
 if(e.key==='+'||e.key==='=')zoomAt(W/2,.65)
 if(e.key==='-')zoomAt(W/2,1.6)
 if(e.key==='0')reset()
})
function gotoNode(id,g){
 const fragment='#warring/'+(g||main.nodes[id]?.groups[0]||'diplomacy')+'/'+(id||'middle-zhang-chu')
 if(location.hash===fragment)route4();else location.hash=fragment
}
$('#chapterOpen').onclick=()=>storyList()
window.toWarring=gotoNode
window.addEventListener('hashchange',route4)
window.addEventListener('resize',()=>{if(live()){layout();if(!small())sheet(false)}})
route4()
})()
