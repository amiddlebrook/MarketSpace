// This feature always uses the S&P series, independently of archive controls.
export function feature(data, openStudy) {
 const el=id=>document.getElementById(id)
 const observations=data.dates.flatMap((date,i)=>data.events[date]?.includes('Tariff window')?[{date,change:data.m['S&P 500 price'][i]}]:[])
 if(!observations.length)return
 const max=Math.max(...observations.map(o=>Math.abs(o.change)))
 const format=n=>(n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%'
 const dates=observations.map(o=>Number(o.date.slice(-2)))
 let current=0
 const controls=observations.map(({change},j)=>{
  const button=document.createElement('button')
  button.setAttribute('aria-label','April '+dates[j]+', '+format(change))
  button.innerHTML='<span class="stick"><span class="'+(change>0?'rise':'fall')+'" style="height:'+Math.abs(change)*47/max+'%"></span></span>'+dates[j]
  button.onclick=()=>select(j)
  button.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return
   e.preventDefault();select(j+(e.key==='ArrowRight'?1:-1));controls[current].focus()
  }
  el('bars').append(button)
  return button
 })
 function select(j){
  current=(j+observations.length)%observations.length
  const {change}=observations[current]
  controls.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===current)))
  el('daily').textContent=format(change)
  el('daily').className=change>0?'pos':'neg'
  el('dayLabel').textContent='S&P 500   /   April '+dates[current]+', 2025'
  const other=observations.slice().sort((a,b)=>change>0?a.change-b.change:b.change-a.change)[0]
  el('storyNote').textContent='Under the same aspect, the index '+(other.change<0?'fell ':'rose ')+Math.abs(other.change).toFixed(2)+'% on April '+Number(other.date.slice(-2))+'.'
  el('step').textContent=(current+1)+' / '+observations.length
 }
 el('backDay').onclick=()=>select(current-1)
 el('nextDay').onclick=()=>select(current+1)
 el('replay').onclick=()=>openStudy(observations[current].date)
 select(observations.findIndex(o=>o.change===max))
}
