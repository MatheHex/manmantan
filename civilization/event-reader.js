// Event windows have their own navigation, zoom and focus. The period canvas
// stays mounted under the dialog, including its pan position and pinned labels.
window.Episodes=(()=>{
'use strict'
const room=$('#eventRoom'),view=$('#evScroll'),chart=$('#evTracks'),keys=$('#evKeys'),article=$('#evArticle')
const hues=['#20665b','#ab502d','#495e96','#90445f','#836322']
const byId=new Map(),ref=e=>e.extra?e.code:'e'+e.id
const concise=n=>{
 const d=n.date.replace(/公元/g,'')
 if(d.length<=8)return d
 const main=d.split(/[，,]/)[0]
 return main.length<=8?main:d
}
const state={entry:null,trail:[],under:'',i:0,focus:-1,zoom:1}
const openNow=()=>room.open
const at=(p,id)=>p?.eventById?.get(id)
const all=[]
for(const raw of window.EventChapters){
 const book=raw.book?window.StoryShelf.books[raw.book]:null
 const tracks=book?.tracks||raw.tracks
 const nodes=book?Object.values(book.nodes).map(n=>({year:n.year,date:n.date,track:tracks.indexOf(n.state),title:n.title,text:n.text,note:n.note,sources:n.sources,provisional:n.provisional})):
  raw.nodes.map(([year,date,track,title,text,s])=>({year,date,track,title,text,sources:[].concat(s).map(id=>raw.sources[id])}))
 const e={id:raw.id,children:raw.children||{},folded:raw.id==='economy',title:book?.title||raw.title,tracks,nodes,intro:book?.groups[book.id].intro||raw.intro,places:[],book}
 if(byId.has(e.id))throw Error('Duplicate story '+e.id)
 for(const [period,a] of raw.period?[[raw.period,raw.anchor],...(raw.ties||[])]:[]){

  const p=EraLibrary.entries.get(period),anchor=p?.row.find(x=>x.id===a||x.code===a)
  if(!anchor)throw Error('Unlinked event '+raw.id+' / '+period+' / '+a)
  if(!e.home){e.home=p;e.ref=ref(anchor);e.year=anchor.year}
  e.places.push({p,anchor})
  p.eventById??=new Map()
  if(p.eventById.has(anchor.id))throw Error('Duplicate anchor '+period+' '+a)
  p.eventById.set(anchor.id,e)
  if(!(p.events??=[]).includes(e))p.events.push(e)
 }
 for(const key of raw.views||[]){
  const p=EraLibrary.entries.get(key)
  if(!p)throw Error('Unknown view '+key)
  if(!e.home){e.home=p;e.ref=ref(p.row[0]);e.year=nodes[0].year}
  if(!(p.events??=[]).includes(e))p.events.push(e)
 }
 e.hit=[e.title,...(raw.aliases||[]),...e.tracks].join(' ').toLowerCase()
 e.words=nodes.map(n=>[n.title,n.text,n.date,n.note].join(' ').toLowerCase())
 byId.set(e.id,e);all.push(e)
}
// A child can belong to more than one story. Its first parent supplies a
// landing page for direct URLs. The actual path is kept in browser history.
for(const e of all)for(const [i,id] of Object.entries(e.children)){
 const child=byId.get(id)
 if(!e.nodes[i]||!child)throw Error('Invalid story link '+e.id+' + '+i+' to '+id)
 ;(child.parents??=[]).push(e)
}
function resolve(e,path=[]){
 if(path.includes(e))throw Error('Story cycle '+e.id)
 if(e.ready)return
 for(const parent of e.parents||[])resolve(parent,[...path,e])
 if(!e.home){
  e.home=e.parents[0].home
  e.ref=e.parents[0].ref
  e.year=e.nodes[0].year
 }
 e.ready=true
}
all.forEach(e=>resolve(e))
const branchList=e=>[...new Set(Object.values(e.children))].map(id=>byId.get(id))
const family=roots=>{
 const result=new Set()
 function visit(e){if(result.has(e))return;result.add(e);branchList(e).forEach(visit)}
 roots.forEach(visit)
 return [...result]
}
all.sort((a,b)=>a.year-b.year)
for(const p of EraLibrary.entries.values())p.events?.sort((a,b)=>a.year-b.year)
const info=e=>e.tracks.length+' 条线索 · '+e.nodes.length+' 节'
const button=(e,inner,cls,i=0)=>'<button class="'+cls+'" data-eventstory="'+e.id+'" data-beat="'+i+'" aria-haspopup="dialog">'+inner+'</button>'
const captions={
 'fanshan-jade':'反山玉器','liangzhu-dams':'良渚水网','shimao-gates':'石峁城门','unas-offering-ritual':'开口礼','giza-royal-sculptors':'吉萨王像',
 'augustus-two-faces':'奥古斯都','suez-unef':'蓝盔部队','sinai-peace':'西奈和谈','british-womens-franchise':'女性选票','petrograd-and-peace':'单独媾和','ussr-pact-partition':'苏德密约','ussr-invasion-and-occupation':'苏德战事','european-common-market':'共同市场',
 'baghdad-completing-squares':'配方法','baghdad-bridge-and-books':'观星译书','baghdad-sinan-physicians':'医生考试','ueno-machines-and-medals':'上野博览会','meiji-public-telephone':'公用电话',
 'five-dynasties-calendars':'五代年历','harappa-marked-pots':'陶片符号','harappa-red-beads':'红珠作坊','harappa-bricks-and-water':'方砖与水','maurya-greek-embassy':'希腊来客','palatine-huts':'罗马屋舍','eratosthenes-solstice':'测量地球','avaris-trade':'海外来客','nectanebo-horus':'猎鹰与王朝','ammon-coin-portraits':'钱币肖像','hypatia-classroom':'希帕蒂娅','amr-mosque-aisles':'柱廊变迁','shaarawi-womens-press':'妇女办刊','fibonacci-abacus':'斐波那契','erlitou-workshops':'绿松石龙','fuhao-inscriptions':'甲骨与妇好','euclid-in-latin':'几何译本','rigveda-frogs':'蛙鸣颂','aryabhata-sky':'印度星历',

 'economy':'美国经济图','khufu':'胡夫金字塔','hamilton-bank':'第一银行','fed-founding':'美联储诞生','new-deal':'罗斯福新政','bretton-woods':'布雷顿森林','oil-shocks':'石油冲击','subprime-lending':'房贷扩张','subprime-pool':'房贷打包','subprime-world':'危机外溢','subprime-panic':'雷曼倒下','subprime-funds':'基金挤兑','subprime-reform':'银行救助','subprime-homes':'衰退后家庭','covid-us-jobs':'就业与复工','covid-schools':'停课与返校','covid-europe':'欧洲稳岗','covid-covax':'疫苗跨境','euro-debt':'欧债危机','focus-late-changping':'长平之战','nine-classics-print':'雕印九经','three-thrones':'三国称帝','song-problem-books':'田亩与雨量','union-constitution':'苏联宪法','moscow-to-un':'安理会诞生','humayun-first-reign':'失去德里','rome-two-capitals':'两座罗马'
}
const caption=e=>captions[e.id]||e.title
function ribbons(p,book){
 return p?.events||(book==='us'?['economy','subprime','covid'].map(k=>byId.get(k)).filter(Boolean):[])
}
function link(p,id){
 const e=at(p,id)
 return e?button(e,'<i>'+icon('threads')+'</i><span>展开大事 · '+esc(e.title)+'<small>'+info(e)+'</small></span><b>↗</b>','evRead'):''
}
function directory(p){
 const list=p?p.events:all
 return !list?.length?'':'<section class="evDirectory"><h3>大事详读 · '+list.length+' 篇</h3><div>'+list.map(e=>button(e,'<span>'+esc(p?p.label:e.home.region+' · '+e.home.label)+'</span><strong>'+esc(e.title)+' ↗</strong><small>'+info(e)+'</small>','evIndex')).join('')+'</div></section>'
}
function results(q,p){
 const list=p?family(p.events||[]):all,term=q.trim().toLowerCase()
 if(!term)return ''
 const matches=[]
 for(const e of list){
  const direct=e.hit.includes(term),j=direct?0:e.words.findIndex(t=>t.includes(term))
  if(j>=0)matches.push({direct,e,j})
 }
 return matches.sort((a,b)=>Number(b.direct)-Number(a.direct)).slice(0,p?6:4).map(({e,j,direct})=>button(e,'<span>大事详读</span><strong>'+esc(e.title)+(direct?'':' · '+esc(e.nodes[j].title))+'</strong><small>↗</small>','evMatch',j)).join('')
}
function launch(id,i=0){
 const e=byId.get(id)
 if(!e)return
 const h=location.hash,path='#event/'+id+'/'+(i+1)
 if(h.startsWith('#era/')||h.startsWith('#story/')){
  history.pushState({fromEra:h,trail:[]},'',path)
  window.resumeEra()
 }else location.hash=path
}
function descend(id,index=state.i){
 const parent=state.entry
 if(!parent||!byId.has(id)||!Object.values(parent.children).includes(id))return
 if(index!==state.i)select(index,true,false)
 const resume={id:parent.id,i:state.i,focus:state.focus,zoom:state.zoom,left:view.scrollLeft,top:view.scrollTop,article:article.scrollTop}
 history.replaceState({...history.state,resume},'',location.hash)
 const trail=[...state.trail,{id:parent.id,i:state.i}]
 history.pushState({fromEra:state.under,trail},'','#event/'+id+'/1')
 window.resumeEra()
}
function parentPage(entry){
 const origin=history.state?.fromEra
 if(origin?.startsWith('#era/'))return EraLibrary.entries.get(origin.split('/')[1])||entry.home
 return entry.home
}
const nav=q=>room.querySelector('[data-ev="'+q+'"]')
const trackList=()=>state.entry.nodes.map((n,i)=>state.focus<0||n.track===state.focus?i:-1).filter(i=>i>=0)
function close(){
 if(!room.open)return
 if((state.trail.length||history.state?.fromEra===state.under)&&history.length>1){history.back();return}
 const back=state.under
 dismiss()
 history.replaceState(null,'',back)
}
function dismiss(){
 if(room.open)room.close()
 gestures.clear();gesture=null;dragged=false;state.entry=null
 return state.under
}
function open(e,i,p,under){
 const from=history.state?.fromEra,resume=history.state?.resume
 state.under=from||under
 state.trail=history.state?.trail||[]
 state.entry=e;state.i=Number.isInteger(i)&&e.nodes[i]?i:0;state.focus=-1;state.zoom=1
 gestures.clear();gesture=null;dragged=false
 const prev=byId.get(state.trail.at(-1)?.id)
 const trail=state.trail.map(({id},j)=>'<button data-hop="'+(state.trail.length-j)+'">'+esc(byId.get(id)?.title||'')+'</button>').join('<i>›</i>')
 const origin=state.under.startsWith('#story/us')?'美国史':p.label
 const parent=!trail&&e.parents?.find(a=>a.home===p)
 const shortcut=parent?'<i>›</i><button data-up="'+parent.id+'">'+esc(parent.title)+(parent.folded?'图':'')+'</button>':''
 $('#eventOrigin').innerHTML='<span>'+esc(p.region)+' · '+esc(origin)+'</span>'+(trail?'<i>›</i>'+trail:shortcut)
 $('#eventTitle').textContent=e.title
 $('#evIntro').textContent=e.intro
 $('#evReturn span').textContent='返回'+(prev?.title||origin)
 $('#evReturn i').innerHTML=prev?'‹':icon('x')
 room.dataset.folded=e.folded?'yes':'no'
 room.style.setProperty('--lines',e.tracks.length)
 const count=t=>e.nodes.filter(n=>n.track===t).length
 keys.innerHTML=e.tracks.map((t,j)=>'<button style="--hue:'+hues[j]+'" data-lane="'+j+'" aria-pressed="false"><strong>'+esc(t)+'</strong><small>'+count(j)+' 节</small></button>').join('')
 const marker=(n,k)=>{
  const child=byId.get(e.children[k]),label=n.date+' · '+n.title+(child?' · 展开'+child.title:'')
  const fold=child?'<button type="button" data-seq="'+k+'" class="evFold" style="--hue:'+hues[n.track]+'" aria-label="展开'+esc(child.title)+'" title="'+esc(child.title)+' · '+info(child)+'"><b>'+esc(caption(child))+'</b> ↗</button>':''
  return '<button type="button" data-seq="'+k+'" class="evMark'+(child?' hasChild':'')+'" style="--hue:'+hues[n.track]+'" aria-label="'+esc(label)+'" title="'+esc(label)+'"><span>'+esc(concise(n))+'</span><b>'+esc(n.title)+'</b></button>'+fold
 }
 chart.innerHTML=e.folded?'<div class="evRiver"></div><img class="evCity" alt="" src="'+Plates.url('liberty')+'">'+e.nodes.map(marker).join(''):e.tracks.map((t,j)=>'<div class="evLane" style="--hue:'+hues[j]+'"><div class="evBand"></div>'+e.nodes.map((n,k)=>n.track===j?marker(n,k):'').join('')+'</div>').join('')
 if(!room.open)room.showModal()
 else $('#evReturn').focus({preventScroll:true})
 $('#eventOrigin').scrollLeft=$('#eventOrigin').scrollWidth
 keys.scrollLeft=0
 const back=resume?.id===e.id&&resume.i===state.i
 if(back){state.focus=resume.focus;state.zoom=resume.zoom}
 view.scrollLeft=0;view.scrollTop=0
 redraw()
 select(state.i,false,false)
 if(back){
  view.scrollLeft=resume.left;view.scrollTop=resume.top;article.scrollTop=resume.article
 }
}
// Three time bands turn together. Dates remain in chronological reading order
// even when the second row runs from right to left.
function folds(count,width,height,zoom){
 const cols=Math.ceil(count/3),pad=34
 const step=Math.max(115,(width-2*pad)/cols)*zoom
 const W=Math.round(2*pad+step*cols),H=Math.max(height,318),dy=H/3,r=dy/2
 const x0=pad+step/2,x1=W-x0,y0=dy*.62+19
 const locs=Array.from({length:count},(_,i)=>{
  const row=Math.floor(i/cols),col=i%cols
  return {x:Math.round(row===1?x1-col*step:x0+col*step),y:Math.round(y0+row*dy)}
 })
 const path='M'+(x0-24)+' '+y0+'H'+x1+' a'+(x0-18)+' '+r+' 0 0 1 0 '+dy+'H'+x0+' a'+(x0-18)+' '+r+' 0 0 0 0 '+dy+'H'+(locs.at(-1).x+24)
 return {width:W,height:H,locs,path,w:Math.min(step-13,151)}
}
function drawMap(e){
 const d=folds(e.nodes.length,view.clientWidth,view.clientHeight,state.zoom)
 chart.style.width=d.width+'px';chart.style.height=d.height+'px'
 chart.style.setProperty('--item',d.w+'px')
 const city=chart.querySelector('.evCity'),available=d.width-d.locs.at(-1).x-d.w/2-28
 city.style.width=Math.round(Math.min(available,243))+'px'
 city.style.height=Math.round(d.height*.29)+'px'
 city.style.bottom=Math.round(d.height*.03)+'px'
 const lines=e.tracks.map((t,j)=>'<path d="'+d.path+'" stroke="'+hues[j]+'" stroke-width="8.5" stroke-linecap="round" opacity=".5" transform="translate(0 '+((j-(e.tracks.length-1)/2)*5.55)+')"/>').join('')
 const arrows=d.locs.map((p,i)=>{
  const next=d.locs[i+1]
  if(!next||next.y!==p.y)return ''
  return '<path d="M-3 -3L2 0L-3 3" transform="translate('+((p.x+next.x)/2)+' '+p.y+') scale('+(next.x>p.x?1:-1)+' 1)" stroke="#605543" stroke-linecap="round" stroke-width="1.45"/>'
 }).join('')
 chart.querySelector('.evRiver').innerHTML='<svg viewBox="0 0 '+d.width+' '+d.height+'" fill="none" preserveAspectRatio="none">'+lines+'<path d="'+d.path+'" stroke="#594c39" stroke-dasharray="2 4"/>'+arrows+'</svg>'
 for(const b of chart.querySelectorAll('[data-seq]')){
  const p=d.locs[+b.dataset.seq];b.style.left=p.x+'px';b.style.top=p.y+'px'
 }
 $('#evMethod').textContent='按年代折返 · 节点等距'
 nav('out').disabled=state.zoom<=1
 nav('in').disabled=state.zoom>=3.5
}
// Ordered spacing prevents collisions even when several scenes share one year.
// Each track reserves a card-width only for its own next label.
function positions(nodes,width,zoom=1){
 const max=width<450?112:146,min=width<450?96:103
 const build=w=>{
  const last=[],xs=[]
  let cursor=0
  for(const n of nodes){
   const x=Math.max(cursor,(last[n.track]??(-w-10))+w+10)
   xs.push(x);last[n.track]=x;cursor=x+Math.max(25,Math.round(.32*w))
  }
  return {xs,w,end:xs.at(-1)+w+16}
 }
 let result=build(max)
 for(let w=max-1;result.end>width&&w>=min;w--)result=build(w)
 const span=Math.max(result.end,width)*zoom
 const dx=(span-result.w-16)/(result.end-result.w-16||1)
 return {width:span,w:result.w,x:result.xs.map(v=>8+v*dx)}
}
function redraw(){
 if(!room.open||!view.clientWidth)return
 if(state.entry.folded)return drawMap(state.entry)
 chart.style.height=''
 const e=state.entry,d=positions(e.nodes,view.clientWidth,state.zoom)
 chart.style.width=d.width+'px'
 chart.style.setProperty('--item',d.w+'px')
 for(const b of chart.querySelectorAll('[data-seq]'))b.style.left=d.x[+b.dataset.seq]+'px'
 $('#evMethod').textContent=d.width>view.clientWidth+2?'依序排列 · 左右拖动':'按叙事顺序排列'
 nav('out').disabled=state.zoom<=1
 nav('in').disabled=state.zoom>=3.5
}
function ensureVisible(smooth){
 const b=chart.querySelector('[data-seq="'+state.i+'"]')
 if(!b)return
 const x=b.offsetLeft,w=b.offsetWidth,r=view.scrollLeft
 const left=state.entry.folded?x-w/2:x
 if(left-6<r||left+w+6>r+view.clientWidth)view.scrollTo({left:left+w/2-view.clientWidth/2,behavior:smooth&&motionOK?'smooth':'instant'})
 if(state.entry.folded){
  const top=b.offsetTop
  if(top-66<view.scrollTop)view.scrollTop=top-66
  else if(top+12>view.scrollTop+view.clientHeight)view.scrollTop=top+12-view.clientHeight
 }
}
function select(i,write=true,smooth=true){
 const e=state.entry,n=e?.nodes[i]
 if(!n)return
 state.i=i
 if(state.focus>=0&&state.focus!==n.track)state.focus=-1
 const list=trackList(),at=list.indexOf(i)
 for(const b of keys.querySelectorAll('button'))b.setAttribute('aria-pressed',+b.dataset.lane===state.focus)
 if(e.folded){
  for(const b of chart.querySelectorAll('[data-seq]'))b.classList.toggle('mutedLine',state.focus>=0&&e.nodes[+b.dataset.seq].track!==state.focus)
 }else for(const [k,row] of [...chart.children].entries())row.classList.toggle('mutedLine',state.focus>=0&&k!==state.focus)
 for(const b of chart.querySelectorAll('button'))b.setAttribute('aria-current',+b.dataset.seq===i)
 nav('all').setAttribute('aria-pressed',state.focus<0)
 nav('prev').disabled=!at
 nav('next').textContent=at===list.length-1?(state.focus>=0?'全部线索':'读完返回'):'下一节'
 $('#evCount').textContent=(state.focus>=0?'本线 ':'')+(at+1)+' / '+list.length
 const child=byId.get(e.children[i])
 article.style.setProperty('--hue',hues[n.track])
 article.innerHTML='<div class="evStamp"><span>'+esc(e.tracks[n.track])+'</span><time>'+esc(n.date)+'</time></div><h3>'+esc(n.title)+'</h3>'+
  (child?'<button class="evEnter" data-child="'+child.id+'">展开 · '+esc(child.title)+' ↗</button>':'')+
  '<p>'+esc(n.text)+'</p>'+
  '<p class="evCompactIntro">'+esc(e.intro)+'</p>'+
  (n.note?'<p class="evNote">'+esc(n.note)+'</p>':'')+
  '<div class="evSources"><span>史料出处</span>'+n.sources.map(([t,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(t)+' ↗</a>').join('')+'</div>'+
  (at+1<list.length?'<button class="evOnward" data-ev="more">接着读　'+esc(e.nodes[list[at+1]].title)+' →</button>':'')
 article.scrollTop=0
 ensureVisible(smooth)
 if(write)history.replaceState({...history.state,resume:null},'','#event/'+e.id+'/'+(i+1))
}
function focusLane(lane){
 state.focus=state.focus===lane?-1:lane
 const indices=trackList()
 select(indices.includes(state.i)?state.i:indices[0])
}
function step(d){
 const list=trackList(),i=list.indexOf(state.i)+d
 if(list[i]!=null)select(list[i])
 else if(d>0)state.focus>=0?focusLane(-1):close()
}
function zoom(f,x=view.clientWidth/2){
 const at=(view.scrollLeft+x)/(chart.offsetWidth||1)
 state.zoom=Math.min(3.5,Math.max(1,state.zoom*f))
 redraw();view.scrollLeft=at*chart.offsetWidth-x
}
const gestures=new Map()
let gesture=null,dragged=false
function begin(){
 const [a,b]=[...gestures.values()]
 gesture=a?{x:a.x,y:a.y,top:view.scrollTop,left:view.scrollLeft,dist:b?Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)):0,scale:state.zoom}:null
}
view.onpointerdown=ev=>{
 if(ev.button>0)return
 if(!gestures.size)dragged=false
 else dragged=true
 gestures.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
 begin()
}
view.onpointermove=ev=>{
 if(!gestures.has(ev.pointerId)||!gesture)return
 gestures.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
 const [a,b]=[...gestures.values()]
 if(!dragged&&!b&&Math.hypot(a.x-gesture.x,a.y-gesture.y)<5)return
 dragged=true
 if(!view.hasPointerCapture(ev.pointerId))view.setPointerCapture(ev.pointerId)
 if(b){
  const mid=(a.x+b.x)/2-view.getBoundingClientRect().left
  zoom(Math.hypot(a.x-b.x,a.y-b.y)/gesture.dist*gesture.scale/state.zoom,mid)
 }else{view.scrollLeft=gesture.left+gesture.x-a.x;view.scrollTop=gesture.top+gesture.y-a.y}
}
view.onpointerup=view.onpointercancel=ev=>{if(gestures.delete(ev.pointerId))begin()}
view.onlostpointercapture=ev=>{if(ev.target===view&&gestures.delete(ev.pointerId))begin()}
view.onpointerleave=ev=>{if(!view.hasPointerCapture(ev.pointerId)&&gestures.delete(ev.pointerId))begin()}
view.addEventListener('wheel',ev=>{
 if(ev.ctrlKey||ev.metaKey)zoom(Math.exp(-ev.deltaY*.007),ev.clientX-view.getBoundingClientRect().left)
 else if(state.entry?.folded&&view.scrollHeight>view.clientHeight&&Math.abs(ev.deltaY)>Math.abs(ev.deltaX))view.scrollTop+=ev.deltaY
 else view.scrollLeft+=Math.abs(ev.deltaY)>Math.abs(ev.deltaX)?ev.deltaY:ev.deltaX
 ev.preventDefault()
},{passive:false})
room.onclick=ev=>{
 ev.stopPropagation()
 const b=ev.target.closest('button')
 if(!b){if(ev.target===room)close();return}
 if(b.id==='evReturn'){close();return}
 const d=b.dataset
 if(d.up){
  const parent=byId.get(d.up),i=+Object.keys(parent.children).find(k=>parent.children[k]===state.entry.id)
  history.replaceState({...history.state,resume:null},'','#event/'+d.up+'/'+(i+1))
  window.resumeEra();return
 }
 if(d.hop){history.go(-Number(d.hop));return}
 if(d.child){descend(d.child,+Object.keys(state.entry.children).find(k=>state.entry.children[k]===d.child));return}
 if(d.seq!=null){
  if(!dragged||!ev.detail){
   const child=state.entry.children[d.seq]
   if(child)descend(child,+d.seq)
   else select(+d.seq)
  }
  return
 }
 if(d.lane!=null){focusLane(+d.lane);return}
 switch(d.ev){
  case 'prev':step(-1);break
  case 'more':case 'next':step(1);break
  case 'all':focusLane(-1);break
  case 'in':zoom(1.35);ensureVisible(false);break
  case 'out':zoom(1/1.35);ensureVisible(false);break
  case 'fit':state.zoom=1;redraw();ensureVisible(false);break
 }
}
room.oncancel=ev=>{ev.preventDefault();close()}
room.onkeydown=ev=>{
 ev.stopPropagation()
 if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){ev.preventDefault();const d=ev.key==='ArrowLeft'?-1:1,list=trackList();if(list.includes(state.i)&&list[list.indexOf(state.i)+d]!=null)step(d)}
}
new ResizeObserver(()=>{if(room.open){redraw();ensureVisible(false)}}).observe(view)
return {byId,folds,parentPage,openNow,open,dismiss,at,ribbons,caption,link,directory,results,launch,positions}
})()
