import {explain} from './guide.js'
import {initMonthly} from './monthly.js'
const pct=v=>(v>0?'+':'')+v.toFixed(2)+'%'
const money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD'})
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
export function replay(days,rule,r){
 let balance=100,peak=100,dd=0,up=0,n=0
 for(const i of days){
  if(!rule.has(i))continue
  balance*=1+r[i]/100;n++;up+=r[i]>0
  peak=Math.max(peak,balance);dd=Math.min(dd,(balance/peak-1)*100)
 }
 return {gain:balance-100,dd,up,n,balance}
}
export function yearlyStudy(data,flags){
 const {dates}=data,years={}
 dates.forEach((d,i)=>(years[d.slice(0,4)]??=[]).push(i))
 const singles=Object.keys(data.g).filter(k=>!k.includes(' in ')).map(name=>({name,set:flags[name]}))
 const cache=new Map()
 function top(year,r,mode,window=null){
  if(!years[year])throw Error('Missing year')
  const first=window?.[0]??0, cutoff=window?window.at(-1)+1:years[year][0]
  const id=first+'-'+cutoff+'-'+Object.keys(data.m).find(k=>data.m[k]===r)+'-'+year+'-'+mode
  if(cache.has(id))return cache.get(id)
  const included=i=>i>=first&&i<cutoff
  function rank(list,min){
   const pool=[]
   for(const item of list){
    let n=0,up=0,log=0
    for(const i of item.set)if(included(i)){n++;up+=r[i]>0;log+=Math.log1p(r[i]/100)}
    if(n>=min)pool.push({...item,n,rate:up/n,log,score:0})
   }
   for(const key of ['rate','log']){
    pool.sort((a,b)=>a[key]-b[key])
    for(let i=0;i<pool.length;){
     let j=i+1
     while(j<pool.length&&pool[j][key]===pool[i][key])j++
     for(let k=i;k<j;k++)pool[k].score+=(i+j-1)/2
     i=j
    }
   }
   return pool.sort((a,b)=>b.score-a.score||b.log-a.log||a.name.localeCompare(b.name))
  }
  const ranked=rank(singles,window?Math.min(100,Math.ceil(window.length/5)):100),pairs=[]
  for(const [i,a] of ranked.slice(0,20).entries())for(const b of ranked.slice(i+1,20)){
   const set=new Set([...a.set].filter(d=>b.set.has(d)))
   const n=[...set].filter(included).length
   if(n<Math.min(a.n,b.n))pairs.push({name:a.name+' AND '+b.name,set})
  }
  const best=rank(pairs,window?Math.min(40,Math.ceil(window.length/10)):40).slice(0,mode==='single'?0:mode==='pair'?10:2)
  const picks=mode==='pair'?best:[...ranked.slice(0,10-best.length),...best]
  const any={name:'Any of the ten',set:new Set(picks.flatMap(p=>[...p.set]))}
  const result={picks,any}
  cache.set(id,result)
  return result
 }
 return {years,top}
}

export function periods(days,dates,range){
 const groups=new Map()
 for(const i of days){
  const d=dates[i],month=months[+d.slice(5,7)-1]
  let label=d.slice(0,4)
  if(range==='calendar')label=month
  else if(range.endsWith('D')){
   const monday=new Date(d)
   monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7)
   label=months[monday.getUTCMonth()]+' '+monday.getUTCDate()
  }else if(range==='1Y')label=month+' ’'+d.slice(2,4)
  if(!groups.has(label))groups.set(label,[])
  groups.get(label).push(i)
 }
 return [...groups]
}

export function initInterest(data,flags,epochs,windowIds,upcoming){
 const $=id=>document.getElementById(id)
 const {years,top}=yearlyStudy(data,flags),tested=Object.keys(years).filter(y=>+y>=2002).reverse()
 for(const y of tested)$('mapYear').add(new Option(y==='2026'?'2026 · partial':y,y))
 for(const name of Object.keys(data.m))$('mapMarket').add(new Option(name,name))
 let choice=-1,range='calendar',forecast=true
 const monthly=initMonthly(data,upcoming)
 function switchTab(on){
  forecast=on
  $('monthly').hidden=$('monthDepth').hidden=!on
  $('historicalReplay').hidden=$('mapRange').hidden=on
  $('calendarYear').hidden=on||range!=='calendar'
  $('showMonthly').setAttribute('aria-pressed',String(on))
  $('showReplay').setAttribute('aria-pressed',String(!on))
  render()
 }
 $('showMonthly').onclick=()=>switchTab(true)
 $('showReplay').onclick=()=>switchTab(false)
 $('forecastDepth').onchange=()=>render()
 for(const key of ['calendar',...epochs]){
  const b=document.createElement('button')
  b.textContent=key==='calendar'?'Calendar year':key
  b.dataset.range=key
  b.onclick=()=>{range=key;choice=-1;render()}
  $('mapRange').append(b)
 }
 function render(){
  $('quickMonth').hidden=!forecast
  if(forecast)return monthly()
  const year=$('mapYear').value, market=$('mapMarket').value,r=data.m[market],annual=range==='calendar',days=annual?years[year]:windowIds(range,data.dates.at(-1)),mode=$('mapMode').value
  for(const b of $('mapRange').children)b.setAttribute('aria-pressed',String(b.dataset.range===range))
  $('calendarYear').hidden=!annual
  $('annualHistory').hidden=!annual
  const {picks,any}=top(year,r,mode,annual?null:days)
  const span=dates(days[0])+' – '+dates(days.at(-1))
  const selected=picks[choice]||any
  const outcome=replay(days,selected.set,r),hold=replay(days,new Set(days),r)
  const diff=outcome.balance-hold.balance
  const verdict=!outcome.n?'Check a period when the pattern was active.':Math.abs(diff)<.005?'Check why the two outcomes matched.':diff<0?'Check where the pattern fell behind.':annual?'Check if the lead lasted in other years.':'Test this result on different dates.'
  explain('interest',market.replace(' price','')+' · '+selected.name+' · '+(annual?year:range),verdict,
   'Starting with $100, the pattern ended at '+money(outcome.balance)+' and the index at '+money(hold.balance)+'. '+(annual?'The list was chosen before '+year+'.':'These dates were also used to choose the winners, so the comparison favors them.'),
   annual&&diff>0?'Compare yearly outcomes':'Inspect the active dates',annual&&diff>0?'annualHistory':'yearMap')
  $('annualTitle').textContent=selected.name
  $('annualResult').textContent=money(outcome.balance)
  $('annualResult').className=outcome.gain>=0?'pos':'neg'
  $('annualNote').textContent='From $100 during '+span+'. Holding the index ended at '+money(hold.balance)+'.'
  $('annualDetail').textContent=outcome.n+' active days of '+days.length+' · '+outcome.up+' up · '+pct(outcome.dd)+' worst drawdown'
  $('rankYear').textContent=annual?'Ranked through '+(+year-1)+' · Outcomes in '+year:range+' · '+span+' · Ranked and measured on the same dates. Historical comparison only.'
  $('annualPicks').replaceChildren()
  for(const [i,p] of [any,...picks].entries()){
   const b=document.createElement('button'),a=replay(days,p.set,r)
   b.setAttribute('aria-pressed',String(choice===i-1))
   b.innerHTML='<span>'+(i||'All')+'</span><span>'+p.name+'</span><b class="'+(a.gain>=0?'pos':'neg')+'">'+pct(a.gain)+'</b>'
   b.onclick=()=>{choice=i-1;render();$('annualTitle').focus({preventScroll:true});if(innerWidth<=880)$('annualTitle').scrollIntoView({block:'start'})}
   $('annualPicks').append(b)
  }
  $('yearMap').replaceChildren()
  $('monthDays').replaceChildren()
  const unit=range.endsWith('D')?'week':annual||range==='1Y'?'month':'year'
  $('monthTitle').textContent='Select a '+unit+' to see the exact dates.'+(unit==='week'?' Weeks start Monday.':'')
  const groups=periods(days,data.dates,range)
  if(!annual)$('monthTitle').textContent+=' Edge periods include only dates in range.'
  groups.forEach(([label,sessions])=>{
   const a=replay(sessions,selected.set,r),b=document.createElement('button')
   b.title=dates(sessions[0])+' – '+dates(sessions.at(-1))
   b.className=!a.n?'idle':a.gain<0?'down':'up'
   b.innerHTML=label+'<b>'+(a.n?pct(a.gain):'—')+'</b><span>'+a.n+' days</span>'
   b.onclick=()=>{
    for(const item of $('yearMap').children)item.setAttribute('aria-pressed',String(item===b))
    $('monthTitle').textContent=dates(sessions[0])+' – '+dates(sessions.at(-1))+' · '+a.n+' active sessions'
    $('monthDays').replaceChildren()
    for(const i of sessions){
     const active=selected.set.has(i),row=document.createElement('div')
     row.className=active?'activeDate':'inactiveDate'
     row.textContent=dates(i)+(active?'  ·  Active  ·  '+pct(r[i])+(i?'  ·  From '+dates(i-1)+' close':'  ·  From prior close'):'  ·  Cash')
     $('monthDays').append(row)
    }
   }
   $('yearMap').append(b)
  })
  function dates(i){return data.dates[i]}
  if(!annual)return
  $('yearRows').replaceChildren()
  for(const y of tested){
   const rule=choice===-1?top(y,r,mode).any:selected
   const a=replay(years[y],rule.set,r),base=replay(years[y],new Set(years[y]),r)
   const row=$('yearRows').insertRow()
   for(const v of [y+(y==='2026'?'*':''),a.n,pct(a.gain),money(a.balance),pct(base.gain),pct(a.dd)])row.insertCell().textContent=v
  }
  $('yearInfo').textContent=(choice===-1?'Each year uses its own prior-year list.':'Same rule in every year. Years before '+year+' helped select it and are in-sample.')+' Each year resets to $100. *Through Dec 18.'
 }
 for(const id of ['mapYear','mapMarket','mapMode'])$(id).onchange=()=>{choice=-1;render()}
 render()
}
