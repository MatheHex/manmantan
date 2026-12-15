let table
async function read(blob){
 const raw=blob==='remote'?new Uint8Array(await (await fetch(new URL('sources.dat',self.location.href))).arrayBuffer()):Uint8Array.fromBase64?Uint8Array.fromBase64(blob):(()=>{const b=atob(blob),buf=new Uint8Array(b.length);for(let i=0;i<b.length;i++)buf[i]=b.charCodeAt(i);return buf})()
 const s=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
 return s.split('\n')
}
onmessage=async({data:d})=>{
 if(d.init){table=read(d.init);return}
 try{
 const lines=await table,start=performance.now(),words=d.q.toLowerCase().trim().split(/\s+/).filter(Boolean),set=[],counts=[0,0,0,0]
 let count=0,skip=d.page*40
 for(let j=0;j<lines.length;j++){
   const l=lines[j],i=l.indexOf('\t'),k=+l[i+1],y=+l.slice(0,i)
   if(y<d.lo)continue
   if(y>d.hi)break
   if(d.allow&&!d.allow.includes(k)||d.groups&&!d.groups.includes(l.slice(i+3,l.indexOf('\t',i+3))))continue
   if(d.k!==''&&k!=d.k||d.topic&&!l.startsWith(d.topic+'\t',i+3))continue
   if(words.length){const text=l.toLowerCase();if(!words.every(t=>text.includes(t)))continue}
   counts[k]++;if(count>=skip&&count<skip+40)set.push([j,...l.split('\t')]);count++
 }
 postMessage({id:d.id,count,set,counts,ms:performance.now()-start})
 }catch(e){postMessage({error:String(e),id:d.id})}
}
