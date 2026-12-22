// A candidate is known from the astronomical calendar before the month begins.
// The selection function never receives returns for the month being predicted.
const phases=new Set(['New Moon','Waxing crescent','First quarter','Waxing gibbous','Full Moon','Waning gibbous','Last quarter','Waning crescent'])
const months='January February March April May June July August September October November December'.split(' ')
const percent=v=>Number.isFinite(v)?(v>0?'+':'')+v.toFixed(2)+'%':'—'
function schedule(rows,mixed){
 const map=new Map()
 for(const [date,tags] of rows){
  const sorted=[...tags].sort()
  function add(name){
   if(!map.has(name))map.set(name,[])
   map.get(name).push(date)
  }
  sorted.forEach((a,i)=>{
   add(a)
   if(mixed)for(const b of sorted.slice(i+1))add(a+' AND '+b)
  })
 }
 return map
}
export function monthStudy(history,future,returns,mixed=true){
 const stats=new Map(),test=[]
 function rank(rows,n){
  if(n<10)return []
  const eligible=[]
  for(const [name,days] of schedule(rows,mixed)){
   const s=stats.get(name)
   if(!s||s.n<Math.ceil(.6*n)||days.length>.75*rows.length||s.days>.75*s.available)continue
   // Count successful months over all years, including absences in the denominator.
   eligible.push({...s,name,dates:days,score:(s.up+s.beats)/(2*n)})
  }
  return eligible.sort((a,b)=>b.score-a.score||b.beats-a.beats||b.n-a.n||a.name.localeCompare(b.name)).slice(0,10)
 }
 const gain=dates=>100*(dates.reduce((x,d)=>x*(1+returns.get(d)/100),1)-1)
 history.forEach((rows,i)=>{
  const best=rank(rows,i)[0]
  const base=gain(rows.map(row=>row[0]))
  const year=rows[0][0].slice(0,4)
  if(i>=10)test.push({year,name:best?.name,base,result:best?gain(best.dates):null})
  for(const [name,days] of schedule(rows,mixed)){
   if(!stats.has(name))stats.set(name,{n:0,up:0,beats:0,days:0,available:0,results:[]})
   const s=stats.get(name),result=gain(days)
   s.n++;s.days+=days.length;s.available+=rows.length
   s.up+=result>0;s.beats+=result>base
   s.results.push({year,result,base})
  }
 })
 const active=test.filter(t=>t.name),hits=active.filter(t=>t.result>0).length
 const beats=active.filter(t=>t.result>t.base).length
 const edge=active.length?active.reduce((v,t)=>v+t.result-t.base,0)/active.length:null
 const picks=rank(future,history.length),first=picks[0]
 const pass=!!first&&active.length>=10&&active.length>=.6*test.length&&hits>=.6*active.length&&beats>active.length/2&&edge>0&&first.up>=.6*first.n&&first.beats>first.n/2
 return {picks,test,hits,beats,edge,n:active.length,pass}
}
export function calendar(data,upcoming,market,depth,mixed){
 const tags=data.dates.map(()=>[])
 for(const [name,ids] of Object.entries(data.g))if(phases.has(name)||name.includes(' · '))for(const i of ids)tags[i].push(name)
 const groups=new Map(),returns=new Map()
 data.dates.forEach((date,i)=>{
  const key=date.slice(0,7)
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push([date,tags[i]])
  returns.set(date,data.m[market][i])
 })
 const full=[...groups.values()].slice(1,-1)
 return months.map((name,j)=>{
  const match=d=>Number(d.slice(5,7))===j+1
  const history=full.filter(rows=>match(rows[0][0])).slice(-depth)
  const future=upcoming.filter(([d])=>match(d))
  return {name,history,...monthStudy(history,future,returns,mixed)}
 })
}

export function initMonthly(data,upcoming){
 const $=id=>document.getElementById(id)
 let all,month=0,pick=0,key
 const rate=(hits,n)=>n?Math.round(100*hits/n)+'%':'—'
 function show(){
  const a=all[month],years=a.history.length
  $('forecastMonths').replaceChildren(...all.map((x,i)=>{
   const b=document.createElement('button')
   b.innerHTML=x.name.slice(0,3)+'<b>'+rate(x.hits,x.n)+'</b><small>'+x.hits+'/'+x.n+' up</small>'
   b.setAttribute('aria-pressed',String(i===month))
   b.onclick=()=>{month=i;pick=0;show()}
   return b
  }))
  const title=a.name+' 2027'
  const p=a.picks[pick]
  const report=$('monthlyReport')
  const rows=(values)=>values.slice().reverse().map(t=>'<tr><td>'+t.year+'</td><td>'+(t.name??'—')+'</td><td>'+percent(t.result)+'</td><td>'+percent(t.base)+'</td></tr>').join('')
  report.innerHTML='<h3>'+title+' · '+(a.pass?'Positive historical signal':'No clear signal')+'</h3>'+
   '<p>Re-selecting the leader each year, '+a.hits+' of '+a.n+' tests finished positive and '+a.beats+' beat the index. '+(a.n?'Average difference was '+a.edge.toFixed(2)+' percentage points.':'')+'</p>'+
   '<details><summary>See the '+a.test.length+' test years</summary><div class="scroll"><table><thead><tr><th>Year</th><th>Earlier pick</th><th>Pattern</th><th>Index</th></tr></thead><tbody>'+rows(a.test)+'</tbody></table></div></details>'+
   (p?'<label>Ranked patterns <select id="monthPick"></select></label>'+
    '<p>Appeared in <b>'+p.n+' of '+years+'</b> past '+a.name+'s. Of those, '+p.up+' finished positive and '+p.beats+' beat the index.</p>'+
    '<p class="futureDates">Projected '+a.name+' dates · '+p.dates.map(d=>+d.slice(-2)).join(', ')+'</p>'+
    '<details><summary>Compare this pattern across '+years+' years</summary><p>Selected using this history. These results include the years used to find the pattern.</p><div class="scroll"><table><thead><tr><th>Year</th><th>Pattern</th><th>Index</th></tr></thead><tbody>'+
    a.history.slice().reverse().map(group=>{
     const year=group[0][0].slice(0,4),record=p.results.find(t=>t.year===year)
     const base=100*(group.reduce((v,[d])=>v*(1+data.m[$('mapMarket').value][dateIndex.get(d)]/100),1)-1)
     return '<tr><td>'+year+'</td><td>'+(record?percent(record.result):'Inactive')+'</td><td>'+percent(base)+'</td></tr>'
    }).join('')+'</tbody></table></div></details>':'<p>No recurring pattern qualifies.</p>')
  if(p){
   a.picks.forEach((item,i)=>$('monthPick').add(new Option((i+1)+'. '+item.name,i)))
   $('monthPick').value=String(pick)
   $('monthPick').onchange=e=>{pick=+e.target.value;show();$('monthPick').focus({preventScroll:true})}
  }
 }
 const dateIndex=new Map(data.dates.map((d,i)=>[d,i]))
 return ()=>{
  const args=[$('mapMarket').value,+$('forecastDepth').value,$('mapMode').value==='mix']
  if(key!==args.join('|')){
   all=calendar(data,upcoming,...args)
   key=args.join('|');pick=0
  }
  show()
 }
}
