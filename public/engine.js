export function study(data){
 const {dates,events,m,g}=data, flags=Object.fromEntries(Object.entries(g).map(([k,v])=>[k,new Set(v)]))
 for(const [name,key] of [['Accuracy top 10','accuracy_flag'],['Combined top 10','combined_flag']])
  flags[name]=new Set(dates.flatMap((d,i)=>events[d]?.includes(key)?[i]:[]))
 const tickers=data.companies.slice(0,6).map(c=>c.ticker)
 const macro=['CPI','Jobs','Fed'],micro=tickers
 const layers={'All releases':macro.concat(micro),Macro:macro,'Company filings':micro}
 const tags=i=>(events[dates[i]]||[]).filter(t=>!t.endsWith('_flag')&&t!=='GPR missing')
 const matches=(i,layer)=>tags(i).some(t=>(layers[layer]||[layer]).includes(t))
 function windowIds(epoch,end){
  const start=new Date(end)
  if(epoch.endsWith('D'))start.setUTCDate(start.getUTCDate()-parseInt(epoch))
  else start.setUTCFullYear(start.getUTCFullYear()-parseInt(epoch))
  const from=start.toISOString().slice(0,10)
  return dates.flatMap((d,i)=>d>from&&d<=end?[i]:[])
 }
 function sample(ids,key,layer){
  return ids.filter(i=>(key.endsWith('top 10')?dates[i]>='2002-01-02':true)&&(!layer||matches(i,layer)))
 }
 function stats(ids,r){
  let sum=0,up=0,growth=1
  for(const i of ids){sum+=r[i];up+=r[i]>0;growth*=1+r[i]/100}
  return {n:ids.length,mean:sum/ids.length,up:100*up/ids.length,gain:(growth-1)*100}
 }
 function compare(ids,key,r){
  const a=[],b=[]
  for(const i of ids)(flags[key].has(i)?a:b).push(i)
  const on=stats(a,r),off=stats(b,r)
  return {key,on,off,gap:on.mean-off.mean}
 }
 function rank(ids,key,r){
  const row=compare(ids,key,r)
  row.parts=Array.from({length:4},(_,j)=>{
   const q=compare(ids.slice(j*ids.length/4,(j+1)*ids.length/4),key,r)
   return Math.min(q.on.n,q.off.n)>=3?q.gap:NaN
  })
  row.score=Math.max(...[1,-1].map(s=>row.parts.filter(x=>x*s>0).length))
  return row
 }
 return {flags,tickers,tags,matches,windowIds,sample,stats,compare,rank}
}
