// The editorial plan is keyed to the original event order. One event may belong
// to several regional accounts, but has just one identity on the world map.
const EraLibrary=(()=>{
 const entries=new Map(),keys=['china','europe','india','egypt','baghdad','meiji','us','ussr']
 const keyOf=(k,i)=>keys[k]+'-'+i
 const forEvent=(e,k=e.k)=>entries.get(e.eras?.[k])||[...entries.values()].find(p=>p.k===k&&p.from<=e.year&&p.to>=e.year)
 const sorted=(a,b)=>a.year-b.year||a.id-b.id
 function init(){
  const base=records.slice(),majorIDs=new Set()
  for(const [k,editions] of eraPlan.entries()){
   for(const [i,plan] of editions.entries()){
    const a=periods[k][i],key=keyOf(k,i),to=toY(periods[k][i+1]?periods[k][i+1].ta-1:regionStop(k))
    const row=base.filter(e=>belongs(e,k)&&e.year>=a.yr&&e.year<=to)
    const threads=plan.tracks,byID=new Map()
    if(row.length!==plan.codes.length)throw Error('Update the edition for '+key)
    for(const id of plan.major)majorIDs.add(id)
    row.forEach((e,j)=>byID.set(e.id,+plan.codes[j]))
    for(const [m,x] of (plan.extras||[]).entries()){
     const code='local-'+key+'-'+(m+1)
     const e={...x,k,id:records.length,code,uid:code,theme:a.label,ref:x.note,approx:Number(/约|世纪|至|—/.test(x.date)),priority:2,rank:200,t:toT(x.year),order:m,extra:true}
     e.full=[names[k],a.label,e.date,e.title,e.detail,e.cat,e.src,x.note,fmt(e.year)].join(' ').toLowerCase()
     byID.set(e.id,x.track);records.push(e);row.push(e)
     if(x.major)majorIDs.add(e.id)
    }
    for(const e of row){
     ;(e.eras??={})[k]=key
     e.full+=' '+threads[byID.get(e.id)]
    }
    const p={key,k,i,from:a.yr,to,region:names[k],label:a.label,url:a.url,threads,intro:plan.intro,row:row.sort(sorted),byID,archiveCount:0}
    entries.set(key,p)
   }
  }
  // Append only after the original edition has assigned all stable record IDs.
  for(const x of window.ModernPeriods||[]){
   const p=entries.get(x.period),k=p.k
   if(x.year<p.from||x.year>p.to)throw Error('Period mismatch '+x.title)
   if(!p.threads.includes(x.lane))p.threads.push(x.lane)
   const e={...x,id:records.length,uid:x.code,k,theme:p.label,t:toT(x.year),priority:2,rank:200,
    order:p.row.length,ref:'',approx:0,extra:true,eras:{[k]:p.key}}
   e.full=[p.region,p.label,x.lane,x.date,x.title,x.detail,x.cat,x.src,fmt(x.year)].join(' ').toLowerCase()
   p.byID.set(e.id,p.threads.indexOf(x.lane))
   records.push(e);p.row.push(e);p.row.sort(sorted)
   if(e.major)majorIDs.add(e.id)
  }
  const newIntros={
   'us-0':'共和国初建时，联邦纸币凭什么流通？从费城的钱币和银行，再到新英格兰的纺织厂，看看制宪者、工人和原住民面对的不同选择。',
   'us-1':'从横贯大陆的铁路到联邦储备体系，美国各地的市场如何连在一起？当信贷收紧，股市下跌，危机又怎样传到普通家庭？',
   'us-2':'从社会保障和最低工资读起，再看布雷顿森林会议和战后援欧。一个家庭的生计和国际货币的安排，怎样进入同一份政府议程？',
   'us-3':'争取选票、飞向月球、排队买油、上网购物。沿着不同的线索，看街头、实验室和市场怎样改变美国人的日常。',
   'us-4':'一笔房贷如何引发跨国冲击？疫情中的餐馆、学校和家庭又经历了什么？沿经济与社会的线索，也可以转向基因组和深空探索。',
   'europe-18':'从欧元进入钱包，到美国房贷波及欧洲银行，再到疫情下的就业和跨境出行，欧洲如何一起应对冲击？'
  }
  for(const [key,text] of Object.entries(newIntros))entries.get(key).intro=text
  for(const id of majorIDs){const e=records[id];e.major=true;e.priority=1;e.rank=Math.min(e.rank,60)}
  for(const batch of yearly.values())for(const e of batch){const p=forEvent(e);if(p)p.archiveCount+=e.batchCount}
  return records.filter(e=>e.major).sort(sorted)
 }
 const inks=['#21665b','#974a2d','#4e6192','#8f455d','#846326','#497576']
 const brief={
  '良渚古城兴盛':'良渚古城','马家窑彩陶流行':'马家窑彩陶','龙山薄胎陶兴起':'龙山薄胎陶','石峁筑起石城':'石峁石城',
  '秦始皇统一六国':'秦统一六国','中华人民共和国成立':'新中国成立','第十三修正案废除奴隶制':'废除奴隶制'
 }
 function read(p){
  const {key:id,k,i,label,region,threads,intro,from,to}=p
  const nodes={},steps=[],years={},people={}
  for(const e of p.row){
   const x=perspective(e,k),v=e.regions?.find(t=>t.r.k===k)?.a
   const ref=e.extra?e.code:'e'+e.id,state=threads[p.byID.get(e.id)]
   const date=v?.date||e.date||short(e.year,e.approx)
   const n=nodes[ref]={id:ref,worldID:e.id,state,also:[],cat:x.cat,title:x.title,year:e.year,date,
    people:v?.people||[],text:x.detail,quote:'',groups:[id],note:v?.note||x.ref||'',
    sources:v?.sources||x.sources||[[x.src,x.url]],evidence:'史料与出处',phase:state,small:v?.small||brief[x.title]||'',
    major:!!e.major,priority:e.priority,theme:e.theme,order:e.order,provisional:!!e.approx}
   ;(years[n.year]??=[]).push(ref)
   for(const who of n.people)(people[who]??=[]).push(ref)
   steps.push([ref,short(n.year)])
  }
  const title=label,art=k>=4?keys[k]:k===0&&i===0?'neolithic':k===0?'mountains':'landmarks'
  return {id,title,seal:region,art,era:p,tracks:threads,scope:[from,to],palette:inks,nodes,years,people,aliases:{},
   groups:{[id]:{title:region+' · '+title,intro,steps}},first:steps[0][0],equal:false}
 }
 function launch(key,ref=''){
  if(!entries.has(key))return
  const h='#era/'+key+(ref?'/'+ref:'')
  if(location.hash===h)window.resumeEra?.()
  else location.hash=h
 }
 function links(k=0,i=-1,term=''){
  const nav=names.map((n,j)=>'<button data-region-index="'+j+'" aria-pressed="'+(!term&&j===k)+'">'+n+'</button>').join('')
  const list=Array.from(entries.values()).filter(p=>term?[p.region,p.label,...p.threads].join(' ').includes(term):p.k===k)
  const items=list.map(p=>'<button class="periodEntry" data-period="'+p.key+'" style="--accent-ink:'+colors[p.k]+'" aria-current="'+(k===p.k&&p.i===i)+'"><span>'+short(p.from)+' — '+short(p.to)+'</span><strong>'+(term?p.region+' · ':'')+p.label+'</strong><small>'+p.threads.join(' · ')+'</small><em>'+p.row.length+' 个节点'+(p.events?.length?' · '+p.events.length+' 篇详读':'')+'</em></button>').join('')
  return '<div class="eraTabs">'+nav+'</div><div class="eraGrid">'+(items||'<p>没有匹配的时期。</p>')+'</div>'
 }
 function directory(k=0){
  showPanel('eraIndex','时期目录','<div class="eraBar"><input type="search" id="eraQuery" placeholder="搜地区、时期或线索" aria-label="搜索时期"><button class="wquiet" data-action="list">全部事件</button></div><div id="eraChapters">'+links(k)+'</div>')
  const q=$('#eraQuery'),container=$('#eraChapters')
  q.oninput=()=>{container.innerHTML=links(k,-1,q.value.trim())}
  container.onclick=e=>{
   const b=e.target.closest('[data-region-index]')
   if(b){k=+b.dataset.regionIndex;q.value='';container.innerHTML=links(k)}
  }
 }
 return {entries,forEvent,keyOf,init,read,launch,links,directory,sorted}
})()
