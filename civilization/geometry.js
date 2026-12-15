/* One monotone coordinate per historical year. BCE 1 and CE 1 are neighbours. */
const Atlas=(()=>{
 const T=5025, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), tau=Math.PI, toT=y=>y<0?3000+y:2999+y, toY=t=>Math.round(t)-3000+(Math.round(t)>=3000?1:0)
 const turns=[0,1510,1690,3210,3390,T]
 const row=t=>t<1510?0:t<1690?1:t<3210?2:t<3390?3:4
 function frame(w,h,z,dx=0,dy=0){
  const mobile=w<740, top=h<430?62:mobile?60:65, low=8
  const u=Math.max(32,Math.min(155,(h-top-low)/6))
  const R=Math.min(Math.max(82,(h-178)/1.14),u*(z<1?z:Math.min(3.4,1+(z-1)*.70)))
  const rx=Math.min(u,w*.087)*(z<1?z:Math.min(3.4,1+(z-1)*.7))
  const b=Math.min(R,rx*2.10,179)
  const half=w/2, sx=Math.min(u,w*.087)+Math.min(54,u*.48,w*.075)+Math.min(18,w*.03)
  const X=(half-sx)*z
  const cx=half+dx,cy=top+(h-top-low)*.5+dy
  return {w,h,top,mobile,z,R,rx,b,X,cx,cy,dx,dy,half,sx}
 }
// An explicit interval unfurls one strand. Cell centres are years, including BCE 1 and CE 1.
 function lens(w,h,mid,count,dy=0){
  count=clamp(count,1,T+1)
  const span=count-1,lo=clamp(mid-span/2,0,T-span),hi=lo+span
  const pad=Math.min(55,w*.095),px=(w-2*pad)/count
  const z=1.26+Math.log2((T+1)/count)*.54
  const m=frame(w,h,z,0,dy)
  return {...m,readout:(1-smooth(3,15,count))*smooth(500,658,h),lens:true,lo,hi,count,px,mid:(lo+hi)/2,cy:h*.5+(w<760?36:23)+dy,b:clamp((h-105)*.33,45,190),R:Math.max(68,(h-66)*.48),X:805*px}
 }
 function edgeTicks(m){
   const out=[],step=[1,2,5,10,20,25,50,100,200,250,500,1000,2000,5000].find(v=>v*m.px>=(m.mobile?79:111))||5000
   const start=Math.round(m.lo),end=Math.round(m.hi)
   for(let t of [start,end,...Array.from({length:Math.ceil(m.count)},(_,i)=>i+start)]){
    const year=toY(t),p=point(m,t)
    if(t>end||t!==start&&t!==end&&year%step!==0||out.some(a=>Math.abs(a.x-p.x)<(m.mobile?71:93)))continue
    out.push({...p,t,year})
   }
   return out
 }


 function point(m,t){
  if(m.lens)return {x:m.w/2+(t-m.mid)*m.px,y:m.cy,nx:0,ny:-1,j:0}
  const {R,rx,X,cx,cy}=m,j=row(t),u=(t-turns[j])/(turns[j+1]-turns[j])
  if(j%2){
   const a=tau*u,d=j===1?1:-1
   return {x:cx+d*(X+rx*Math.sin(a)),y:cy-R*(d+Math.cos(a)),nx:Math.sin(a)*Math.min(1,rx/m.b),ny:-d*Math.cos(a),j}
  }
  const d=j===2?-1:1
  return {x:cx+X*(2*u-1)*d,y:cy+(j-2)*R,nx:0,ny:-d,j}
 }
 function nearest(m,x,y){
  if(m.lens)return {t:clamp(m.mid+(x-m.w/2)/m.px,0,T),dist:Math.abs(y-m.cy)}
  let best=0,dist=Infinity
  const test=t=>{const p=point(m,t),d=(p.x-x)**2+(p.y-y)**2;if(d<dist){dist=d;best=t}}
  for(let j=0;j<5;j+=2){
    let u=clamp(.5+(x-m.cx)/(2*m.X)*(j===2?-1:1),0,1)
    test(turns[j]+u*(turns[j+1]-turns[j]))
  }
  for(let j of [1,3]){
    const sign=j===1?1:-1
    const f=Math.atan2(Math.max(0,((x-m.cx)*sign-m.X)/m.rx),-((y-m.cy)+sign*m.R)/m.R)
    test(turns[j]+f/tau*(turns[j+1]-turns[j]))
  }
  return {t:clamp(best,0,T),dist:Math.sqrt(dist)}
 }
 const smooth=(a,b,n)=>{const f=clamp((n-a)/(b-a),0,1);return f*f*(3-2*f)}
 const mix=(a,b,f)=>a+(b-a)*f
 function band(m,t,k,p=point(m,t)){
  const j=p.j,edge=Math.min(t-turns[j],turns[j+1]-t)
  const q=(j%2?0:smooth(0,130,edge))*(1-.73*smooth(1,3.5,m.z))
  const a=t*.0085
  // Reserve two outer lanes only around an actual regional interval.
  const overlay=(a,b)=>smooth(a-38,a,t)*(1-smooth(b,b+38,t))
  const crowded=Math.max(overlay(toT(762),toT(1258)),overlay(toT(1776),T))
  const delta=mix(.265,.216,crowded)
  const extra=k>=4,center=extra?(k%2?-1:1)*.54:(1.5-k)*delta
  const mid=center+q*(extra?.35:1)*(.05*Math.cos(a*1.22+k*2)+.046*Math.sin(a*.68+k*.58))
  const width=(mix(.149,.121,crowded)+q*(extra?.4:1)*(.019*Math.sin(a*1.83+k*2)+.012*Math.cos(a*.83+k)))*m.b
  const offset=mid*m.b
  return {mid:offset,width,x:p.x+p.nx*offset,y:p.y+p.ny*offset}
 }
 function segments(m){
   if(m.lens)return [[m.lo-.5,m.hi+.5,Math.max(30,Math.round(m.w/5))]]
   const r=[],margin=m.b*.72+6
   for(let j=0;j<5;j++){
    let start=turns[j],end=turns[j+1],l=end-start
    if(j%2){
     const x=m.cx+(j===1?m.X:-m.X)
     if(x<-m.rx-margin||x>m.w+m.rx+margin)continue
     r.push([start,end,Math.max(46,Math.ceil(m.R*.65))])
    }else{
     const y=m.cy+(j-2)*m.R
     if(y< -margin||y>m.h+margin)continue
     const d=j===2?-1:1,at=x=>start+l*(.5+(x-m.cx)*d/(2*m.X))
     const from=Math.max(start,at(d===1?-margin:m.w+margin)),to=Math.min(end,at(d===1?m.w+margin:-margin))
     if(from<to)r.push([from,to,Math.max(2,Math.ceil((to-from)*m.X*2/l/5))])
    }
   }
   return r
 }
 const rect=(x,y,w,h)=>({x:x-w/2,y:y-h/2,w,h})
 const overlap=(a,b,g=0)=>a.x<b.x+b.w+g&&a.x+a.w+g>b.x&&a.y<b.y+b.h+g&&a.y+a.h+g>b.y
 function places(m,enabled){
  if(m.lens)return []
  const {z,b,w,h,X}=m,arts=[]
  const reveal=smooth(.66,1,z),alpha=1-smooth(1.04,1.84,z)
  if(!alpha)return arts
  const fs=clamp(.2*b,14,24),iw=Math.min(b*1.22,w*.15,168)*reveal
  const entries=[[0,2786,'秦'],[1,2599,'古典希腊'],[2,4631,'莫卧儿'],[3,457,'古王国']]
  for(const [k,t,title] of entries){
   if(!enabled.has(k))continue
   const p=point(m,t),left=k===0,sign=left?-1:1
   const lw=fs*mix(2.3,title.length*1.02,reveal),ww=iw+lw+7
   const x0=clamp(p.x,m.cx-X+lw*.5,m.cx+X-lw*.5)
   const xx=k===0?Math.min(x0,m.cx-.12*X-lw/2):k===1?Math.max(x0,m.cx-.11*X+lw/2+6):x0
   const x=xx+sign*(iw+7)/2,y=p.y-b*.54*reveal
   const hh=Math.max(fs*1.4,iw*(k===2?.63:.54))
   const box=rect(x,y-hh*.5+fs*.65*(1-reveal),ww,hh)
   if(box.x+box.w<0||box.x>w||box.y>h||box.y+box.h<0)continue
   arts.push({k,t,title,box,xx,ix:xx+sign*(iw/2+lw/2+7),y,fs,iw,reveal,alpha})
  }
  return arts
 }
 function ticks(m){
  if(m.lens)return edgeTicks(m)
  const {z,w,X}=m,r=[],px=X/805
  let step=[1,2,5,10,20,25,50,100,200,250,500,1000,1500].find(v=>px*v>(w<700?100:128))||1500
  if(z<=.66)return r
  if(z<1.2)step=Math.max(500,step)
  for(let y=-3000;y<=2026;y++){
   if(y===0)continue
   let t=toT(y)
   if(y!==2026&&y!==-3000&&(y===1?step===1:y%step!==0))continue
   const p=point(m,t)
   if(p.x< -60||p.x>w+60||p.y<-50||p.y>m.h+30)continue
   if(p.j%2&&Math.abs(p.ny)<.88)continue
   if(y!==2026&&2026-y<step*.60&&px*(2026-y)<110)continue
   if(y!==1&&Math.abs(y)<step)continue
   if(r.some(a=>Math.abs(a.x-p.x)<76&&Math.abs(a.y-p.y)<38))continue
   r.push({...p,t,year:y})
  }
  return r
 }
 function jamsBend(m,p,s,b){
  if(s>0&&p.j===0||s<0&&p.j===2)return b.x+b.w>m.cx+m.X+m.rx*.37
  if(s>0&&p.j===2||s<0&&p.j===4)return b.x<m.cx-m.X-m.rx*.37
  return false
 }
 // A record always has an anchor. Label prominence is continuous, with
 // a stagger within each priority so neighbouring annotations grow separately.
 function weight(e,z,filtered){
   const offset=e.order/163,first=e.priority===1
   const start=(first||filtered) ? .64+offset*.12 : e.priority===2 ? .96+offset*.57 : 1.28+offset*1.05
   return smooth(start,start+((first||filtered) ? .26 : e.priority===2 ? .46 : .68),z)
 }
 function arrange(m,events,blocked,measure,chosen,locks=null){
  const {w,h,z,mobile,R,b}=m,balls=[],dots=[],groups=[],seen=new Set()
  const compact=mobile&&h>340
  const level=h<340?0:smooth(1.25,2.32,z)
  const height=mix(h<340||compact?31:36,51,level)+62*(m.readout||0)
  const radius=mix(Math.max(.78*R,b*.56+height*.5),Math.min(Math.max(54,h*.5-height*.5-35),Math.max(b*.66+height*.5+11,R*.56)),smooth(1,2,z))
  const layers=m.lens?Math.max(1,Math.floor((h/2-radius-10)/(height+8))+1):Math.max(1,Math.floor((R-radius-height*.5-2)/(height+8))+1)
  const candidates=[]
  for(let e of events){
   const exposure=m.lens?smooth(-1,0,Math.min(e.t-m.lo,m.hi-e.t)):1
   if(!exposure)continue
   const p=point(m,e.t),g=band(m,e.t,e.k,p)
   // The dot track runs along the inner side of its own era, at the exact year.
   const shift=Math.sign(g.mid)*Math.min(m.b*.077,g.width*.66)
   g.x-=p.nx*shift;g.y-=p.ny*shift
   if(g.x< -85||g.y< -85||g.x>w+85||g.y>h+85)continue
   const emphasis=(e.id===chosen||locks?.has(e.id))?1:weight(e,z+(m.lens?.38:0),events.length<170)
   const seed=weight(e,z+(m.lens?.83:.43),events.length<170)*(m.lens?1:smooth(.7,mobile?1.24:1.12,z))
   const dot={e,p,g,emphasis,seed,exposure,side:g.y>p.y?1:-1}
   dots.push(dot)
   if(emphasis>.002&&g.x>=-7&&g.x<=w+7&&g.y>=-10&&g.y<=h+8)candidates.push(dot)
  }
  candidates.sort((a,b)=>(b.e.id===chosen)-(a.e.id===chosen)||a.e.rank-b.e.rank||a.e.order-b.e.order)
  const avoid=blocked.slice()
  function safe(box,gap){
   return box.x>=7&&box.x+box.w<w-7&&box.y>=7&&box.y+box.h<h-6&&!avoid.some(r=>overlap(r,box,gap))
  }

  // Place rearranged cards first. Offsets refer to the physical year marker,
  // never to the viewport. Project onto nearby obstacle boundaries on resize.
  if(locks?.size){
    const byPin=new Map(candidates.filter(c=>locks.has(c.e.id)).map(c=>[c.e.id,c]))
    for(const [id,lock] of [...locks].reverse()){
      const c=byPin.get(id)
      if(!c)continue
      const {e,g}=c,width=measure(e),gap=mobile?5:8
      const x0=g.x+lock.dx,y0=g.y+lock.dy
      const X=x=>clamp(x,width*.5+9,w-width*.5-9)
      const Y=y=>clamp(y,height*.5+9,h-height*.5-9)
      let best=null,score=Infinity
      function offer(x,y){
        x=X(x);y=Y(y)
        const dist=(x-x0)**2+(y-y0)**2
        if(dist>=score)return
        const box=rect(x,y,width,height)
        if(!safe(box,gap)||Math.abs(x-g.x)<width*.5+5&&Math.abs(y-g.y)<height*.5+10)return
        score=dist;best={...c,x,y,box,s:y<g.y?-1:1,level,locked:true}
      }
      offer(x0,y0)
      if(!best){
        offer(x0,g.y-height/2-11);offer(x0,g.y+height/2+11)
        offer(g.x-width/2-6,y0);offer(g.x+width/2+6,y0)
        for(const b of avoid){
          const u=b.x-gap-width*.5-1,v=b.x+b.w+gap+width*.5+1
          const t=b.y-gap-height*.5-1,r=b.y+b.h+gap+height*.5+1
          offer(u,y0);offer(v,y0);offer(x0,t);offer(x0,r)
          if(!best){offer(u,t);offer(v,t);offer(u,r);offer(v,r)}
        }
      }
      if(best){
        balls.push(best);avoid.push(best.box);seen.add(id)
      }
    }
  }
  for(let c of candidates){
   if(seen.has(c.e.id))continue
   const {e,p,g,side}=c
   const width=measure(e),dy=height+8
   const isBend=p.j%2===1
   if(isBend&&e.id!==chosen&&events.length>120){
    c.emphasis*=smooth(1.02,1.82,z)
    if(!c.emphasis)continue
   }
   let placed=false
   const dense=m.lens?Math.min(32,6+m.count*.055):mix(Math.min(164,w*.133),61,smooth(1,2.5,z))
   if(balls.some(a=>a.p.j===p.j&&Math.abs(a.g.x-g.x)<dense&&Math.abs(a.g.y-g.y)<100)&&e.id!==chosen)continue
   for(let l=0;l<layers&&!placed;l++){
    for(let s of [side,-side]){
      let y=p.y+s*(radius+l*dy)
      if(isBend&&Math.abs(p.ny)<.82)y=p.y+s*(height*.6+b*.32+l*dy)
      if(y<height*.5+8||y>h-height*.5-6)continue
      const offsets=m.lens?[0,-.3,.3,-.58,.58,-.84,.84]:isBend?[0,-.43,.43,-.76,.76]:[0,-.24,.24,-.47,.47]
      for(let f of offsets){
       const x=clamp(g.x+f*width,width/2+9,w-width/2-9)
       const box=rect(x,y,width,height)
       if(!safe(box,mobile?5:8))continue
       if(z<1.45&&e.id!==chosen&&events.length>100&&jamsBend(m,p,s,box))continue
       if(Math.abs(x-g.x)>width*.84)continue
       if(balls.some(a=>a.p.j===p.j&&a.s===s&&(a.g.x-g.x)*(a.x-x)<0))continue
       balls.push({...c,x,y,s,box,level})
       avoid.push(box);seen.add(e.id);placed=true;break
      }
      if(placed)break
    }
   }
  }
  // Even on a short display the selected record has priority over descriptive labels.
  const focus=candidates.find(c=>c.e.id===chosen)
  if(focus&&!seen.has(chosen)){
   const width=measure(focus.e)
   for(const y of [h-height*.5-8,height*.5+8, h-height*.5-30, height*.5+66]){
    const x=clamp(focus.g.x,width*.5+9,w-width*.5-9),box=rect(x,y,width,height)
    if(blocked.some(a=>overlap(a,box,3)))continue
    for(let j=balls.length-1;j>=0;j--)if(overlap(balls[j].box,box,5)){seen.delete(balls[j].e.id);balls.splice(j,1)}
    balls.push({...focus,x,y,box,level,s:y>focus.g.y?1:-1})
    seen.add(chosen);avoid.push(box);break
   }
  }
  return {balls,dots,groups}
 }
 return {smooth,mix,lens,weight,T,clamp,toT,toY,frame,point,nearest,band,segments,row,turns,places,ticks,arrange,overlap,rect}
})()
if(typeof module!=='undefined')module.exports=Atlas
