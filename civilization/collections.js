// Each story defines its own tracks. Their order is editorial, independent of the world-region indexes.
;(()=>{
'use strict'
const {additional,regional}=window.CollectionSources
const books=Object.create(null),w=window.WarringData
const labels=['diplomacy','geometry','zero','rosetta','pi','map']
const byWorld=Object.create(null)
const ink=['#25665d','#975630','#5263a0','#8e4156','#6c5822','#286790','#6a4b7b']
const regions=[
 ['baghdad','巴格达','阿拔斯时期',762,1258,'#29748e','巴格达的学术与权力','从底格里斯河畔的新都，沿译本、算书与政权变动，读到1258年。这里标出的是这座城市的一段历史。'],
 ['meiji','日本','明治时期',1868,1912,'#a34f72','明治日本','在政治制度发生变化的同时，一列火车、一间学校和一座工厂怎样改变日常生活？'],
 ['us','美国','美国史',1776,2026,'#395c9a','美国的两个半世纪','从独立宣言开始，沿着制度、公民权利、经济与科技和对外关系，观察同一时期里的不同变化。'],
 ['ussr','苏联','苏联史',1922,1991,'#96412a','苏联的兴衰','从联盟成立到解体，把政治与经济的变化放在科学研究和国际关系旁边读。']
].map(([id,name,period,from,to,color,heading,intro],i)=>({id,name,period,from,to,color,heading,intro,k:i+4}))
function assemble(id,title,subtitle,intro,lines,raw,art,seal,options={}){
 const nodes={},groups={},people={},steps=[],years={},aliases={}
 const tracks=typeof lines==='string'?lines.split(' '):lines
 for(const [i,r] of raw.entries()){
  const ref=r.id||id+'-'+String(i+1).padStart(2,'0'),state=tracks[r.track]||r.axis
  if(!tracks.includes(state))throw Error('Unknown track: '+id+' '+state)
  const persons=r.people||r.who.split(/[、／]/).filter(Boolean)
  const n=nodes[ref]={id:ref,state,also:r.also||[],cat:r.cat||'数学',title:r.title,year:r.year,date:r.date,people:persons,
   text:r.text,quote:r.quote||'',groups:[id],note:r.note||'',sources:r.sources||[[r.source,r.url]],evidence:r.evidence||'资料依据',
   phase:r.phase,original:r.original,small:r.small||'',unit:r.unit,provisional:r.provisional||false}
  ;(years[n.year]??=[]).push(ref)
  for(const p of persons)(people[p]??=[]).push(ref)
  steps.push([ref,r.step||String(i+1).padStart(2,'0')])
 }
 for(const p of Object.keys(people)){
  people[p].sort((a,b)=>nodes[a].year-nodes[b].year)
  for(const [a,b] of Object.entries(w.aliases))if(p===b)aliases[a]=b
 }
 groups[id]={title:subtitle,intro,steps}
 const yy=raw.map(r=>r.year)
 const scope=options.scope||[Math.min(...yy),Math.max(...yy)]
 books[id]={id,title,tracks,scope,art,seal,nodes,groups,years,aliases,people,first:steps[0][0],palette:ink,...options}
}
const legacy=[
 ['合纵连横','两位游士的不同选择','苏秦 张仪','','mountains','纵横','东行 同门 苦读 刺股 盘缠 入秦 失璧 说燕 归城 盟约 使楚 帝号 离秦 退兵 遇刺 帛书 异说'],
 ['从欧氏几何到非欧几何','平行线有几条？','公设与证明 翻译与传播 新的几何 几何模型','00010223','geometry','几何','城中 公设 四边形 中译 锐角 喀山 附录 模型'],
 ['零的故事','零是空位，还是一个数？','运算规则 记数与传播 实物考证','00111222','zero','算术','负数 除零 数码 碑文 传播 出土 测年 复测'],
 ['罗塞塔石碑之谜','从一串王名读出声音','石碑行踪 文字比对 读音推断 实地验证','00112223','rosetta','文字','刻碑 发现 词频 王名 狮子 发表 法老 考察'],
 ['圆周率的身世','从一个比值到一个常数','表达 计算 证明','022','pi','数学','命名 无理 超越'],
 ['地图要几种颜色','一张地图能难倒多少人？','提问 推演 检验 计算机','012','map','数学','猜想 证明 漏洞']
]
const extras={pi:['分数','百位','教材','平方','两百位','常数 e'],map:['伦敦','拼块','反例','机算','新证','验证']}
const summary=[
 ['东行求学','同门之说','闭门苦读','刺股异说','游说路费','秦王的回答','失璧故事','燕国的远近','归还蒲阳','合纵盟约','六百里与六里','帝号之争','离秦入魏','劝齐撤军','临终设局','帛书线索','年代争议'],
 ['亚历山大城','第五公设','海亚姆四边形','《原本》中译','萨凯里假设','喀山新几何','鲍耶的附录','贝尔特拉米模型'],
 ['零减负数','零除以零','十个符号','瓜廖尔碑文','斐波那契','手稿出土','首批测年','手稿复测'],
 ['三种文字','残碑出土','比对词频','试读王名','狮子的读音','发表释读','法老王名','埃及考察'],
 ['π 的命名','无理性','超越性'],['四色猜想','肯普的证明','希伍德纠错']
]
for(const [i,s] of stories.entries()){
 const id=labels[i], [title,sub,axes,tracks,art,seal,steps]=legacy[i]
 const list=s.sections.flatMap((g,sec)=>g.items.map(r=>({...r,phase:g.title,original:sec})))
 const raw=list.map((r,j)=>{
  let year=r.year||parseInt(r.date,10),provisional=false
  if(!i&&!r.year){
   const ids=['middle-su-learn','middle-zhang-learn','middle-su-learn','middle-su-learn','middle-zhang-learn','middle-su-learn','middle-zhang-learn','middle-su-yan','middle-zhang-pu','middle-su-alliance','','','middle-zhang-end','middle-zhang-end','middle-su-end','middle-su-silk','middle-su-silk']
   year=w.nodes[ids[j]].year;provisional=true
  }
  let note=provisional?'此节按叙事先后排列。切换到年距或同期对照时，借用相关人物的定位年，不能据此断定事情发生的确年。':''
  return {...r,year,provisional,note,small:summary[i][j],track:i===0?Number(r.who==='张仪'):+tracks[j],step:steps.split(' ')[j],cat:i===0?'人物':i===3?'文化':'数学',
    people:i===3&&j===7?['商博良','罗塞里尼']:undefined,id:id+'-'+(j+1)}
 })
 if(i===0)raw[4].also=['苏秦']
 if(i===1){raw[1].also=['新的几何'];raw[7].also=['新的几何']}
 if(i===2)raw[3].also=['实物考证']
 if(i===3)raw[4].also=['文字比对']
 if(i>=4){
  for(const [j,r] of additional[id].entries())raw.push({...r,id:id+'-x'+(j+1),step:extras[id][j],phase:r.axis})
  raw.sort((a,b)=>a.year-b.year)
 }
 assemble(id,title,sub,s.intro,axes,raw,art,seal,{equal:true,ordinal:i===0,legacy:i,scope:i===0?[-335,-286]:undefined})
 if(!books[id].scope)books[id].scope=[raw[0].year,raw.at(-1).year]
}
// A focused reading keeps the very same source IDs as the seven-state overview.
const views={
 'early-jin':['晋阳之围 周室与诸侯','0011'],
 'early-qi':['姜氏失势 田氏求封','0110'],
 'early-wei':['农政 领土扩展 边境防守','01112'],
 'early-sun':['魏军行动 齐国援军 韩赵交涉','01221'],
 'early-shang':['商鞅与秦廷 推行新法 标准与度量','0011200'],
 'middle-suqin':['列传叙事 盟约说辞 异说与帛书','011022'],
 'middle-zhangyi':['求学与入秦 魏国 楚国','001021'],
 'middle-zhaoyong':['服制之争 中山 王位交接','001212'],
 'middle-yanzhao':['燕国朝局 乐毅 齐国','001112'],
 'middle-shu':['秦廷决策 蜀地变动','011101'],
 'late-zhao':['外交场合 将相关系 领军经历','00122'],
 'late-fan':['入仕与去留 外交主张 秦国行动','01200'],
 'late-changping':['上党归属 长平战局 邯郸受困 诸国援赵','0111233'],
 'late-lu':['吕不韦 秦王室 著书','0012100'],
 'late-six':['三晋 燕与代 楚 齐','0010213'],
 'ideas-count':['度量衡 田地与算术','0110'],
 'ideas-water':['魏国水利 秦国水利','0011'],
 'ideas-teachers':['孟子问答 稷下学者 荀子去留','00122'],
 'ideas-paperwork':['商旅通行 官吏履历 法令文书','0112'],
 diplomacy:['诸侯结盟 秦楚交涉 张仪去留','001122']
}
for(const [key,[axes,codes]] of Object.entries(views)){
 const g=w.groups[key],id='focus-'+key
 const rr=g.steps.map(([ref,phase,alt],i)=>{
  const n=w.nodes[ref]
  return {...n,also:[],text:alt||n.text,step:phase,phase:n.state+' · '+phase,track:+codes[i],id:n.id}
 })
 assemble(id,g.title,'战国七雄 · '+rr.length+' 节',g.intro,axes,rr,'mountains','战国',{parent:key,equal:true})
}
// Short titles keep balloons readable when a whole chapter fits on a phone.
const regionalLabels={
 us:['独立 制宪 权利 购地 迁移 废奴 铁路 央行 选举 社保 联合国 援欧 民权 登月 对接 基因组 韦伯 纪念',
 '独立宣言 宪法签署 权利法案 购入路易斯安那 迁移法案 废除奴隶制 大陆铁路接轨 美联储法案 女性选举权 社会保障法 联合国宪章 马歇尔计划 民权法 阿波罗登月 美苏飞船对接 人类基因组计划 韦伯首批图谱 独立250周年'],
 ussr:['成立 宪法 计划 饥荒 清洗 条约 入侵 联合国 报告 卫星 载人 女航天 入捷 对接 改革 事故 解体',
 '苏联成立 首部宪法 首个五年计划 大饥荒 大清洗 苏德条约 德军侵苏 联合国创立 秘密报告 首颗人造卫星 加加林飞天 首位女航天员 入侵捷克斯洛伐克 美苏飞船对接 戈尔巴乔夫上任 切尔诺贝利事故 苏联解体'],
 meiji:['改元 废藩 学制 铁路 博览 立宪 选举 电话 义教 大正',
 '改元明治 废藩置县 颁布学制 新桥至横滨 劝业博览会 明治宪法 首次众院选举 电话交换 六年义务教育 改元大正'],
 baghdad:['建城 译书 代数 迁都 回迁 白益 月食 易主 学院 陷落',
 '营建巴格达 典籍翻译 花拉子米的代数 迁往萨迈拉 返回巴格达 白益掌权 两地观月食 塞尔柱人入城 学院建成 巴格达陷落']
}
for(const r of regions){
 const source=regional[r.id], tracks=[...new Set(source.map(n=>n.axis))]
 const [steps,brief]=regionalLabels[r.id].map(line=>line.split(' '))
 if(steps.length!==source.length||brief.length!==source.length)throw Error('Missing labels for '+r.id)
 const data=source.map((n,j)=>({...n,phase:n.axis,step:steps[j],small:brief[j],id:r.id+'-'+(j+1)}))
 assemble(r.id,r.heading,r.period+' · '+r.from+'—'+r.to,r.intro,tracks,data,r.id,r.name==='巴格达'?'西亚':r.name,{region:r,scope:[r.from,r.to],equal:false})
 const b=books[r.id]
 for(const n of Object.values(b.nodes))byWorld[n.title]=[r.id,n.id]
}
window.StoryShelf={books,regions,labels,byWorld}
})()
