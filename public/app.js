import {explain,showGuide} from './guide.js'
import {initInterest} from './interest.js'
import {feature} from './feature.js'
import {maps,diagram,splitCycles,lagStudy,fib,golden,positionKey} from './symbols.js'
import {score} from './forward.js'
import {study} from './engine.js'
import {setup} from './agents.js'
const $=id=>document.getElementById(id)
const data=await fetch('archive.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()).catch(e=>{$('loading').textContent='Archive unavailable. Reload in a current browser.';throw e})
const {dates,m,events}=data
const sky=await fetch('sky.bin').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()).catch(e=>{$('loading').textContent='Position archive unavailable. Reload to retry.';throw e})
if(sky.days.length!==dates.length||sky.days.some((d,i)=>d!==dates[i]))throw Error('Misaligned sky dates')
const legacy=Object.keys(data.g).filter(k=>k.includes(' in '))
for(const [body,rows] of Object.entries(sky.positions))rows.forEach(([name],i)=>{
 const label=body+' · '+name
 ;(data.g[label]??=[]).push(i)
})
const researchKeys=Object.keys(data.g).filter(k=>!legacy.includes(k))
let interestReady=false
const {flags,tickers,tags,matches,windowIds,sample,stats,compare,rank}=study(data)
const epochs=['30D','90D','1Y','3Y','5Y','10Y','20Y','30Y','50Y']
const pct=(v,unit='%',sign=true)=>Number.isFinite(v)?(sign&&v>0?'+':'')+v.toFixed(2)+unit:'—'
const rate=v=>pct(v,'%',false),gap=v=>pct(v,' pp'),color=v=>v>0?'pos':v<0?'neg':''
const add=(id,list)=>list.forEach(k=>$(id).add(new Option(k,k)))
for(const [label,keys] of [['IAU constellations',researchKeys.filter(k=>k.includes(' · '))],['Phases, motion and aspects',researchKeys.filter(k=>!k.includes(' · '))],['Original study · tropical sectors',[...legacy,'Accuracy top 10','Combined top 10']]]){
 const group=document.createElement('optgroup');group.label=label
 for(const k of keys.sort())group.append(new Option(label.startsWith('Original')?'Original · '+k:k,k))
 $('condition').append(group)
}
add('filter',['All releases','Macro','CPI','Jobs','Fed','High geopolitical risk','Tariff window','Company filings',...tickers])
$('condition').value='Full Moon'
let epoch='1Y',ids,r,key,layer,marked,rankings,limit,summary,custom=new Map()
const local=i=>custom.has(dates[i])
const isEvent=i=>layer==='Local events'?local(i):matches(i,layer)
const subset=(list,k,only)=>sample(list,k).filter(i=>!only||isEvent(i))
const labels=i=>layer==='Local events'?custom.get(dates[i])||'':tags(i).join(' · ')
const stat=(s,v)=>'<div class="flex stat">'+s+'<b>'+v+'</b></div>'
const card=(title,a)=>'<div>'+title+'<b class="'+color(a.mean)+'">'+pct(a.mean)+'</b><span>'+a.n+' days · '+rate(a.up)+' up</span></div>'
function render(){
 key=$('condition').value;layer=$('filter').value;r=m[$('market').value]
 const end=$('end').value,only=$('scope').selectedIndex===1
 const raw=windowIds(epoch,end)
 ids=sample(raw,key);marked=ids.filter(isEvent)
 const group=only?marked:ids
 const {on,off,gap:delta}=compare(group,key,r),base=stats(ids,r)
 $('epochs').innerHTML=epochs.map(e=>'<button class="'+(epoch===e?'on':'')+'">'+e+'</button>').join('')
 $('gain').innerHTML='<b class="'+color(base.gain)+'">'+(ids.length?pct(base.gain):'—')+'</b> <span>'+(ids.length?dates[ids[0]]+' — '+dates[ids.at(-1)]:'No covered sessions')+'</span>'
 $('label').textContent='▥  '+key
 $('count').textContent=marked.length+' event days ↘'
 const name=$('market').value.replace(' price','')
 $('selection').textContent=name+'  /  '+epoch+'  /  '+key+(only?'  /  '+layer+' only':'')
 $('finding').textContent=on.n&&off.n?'With '+key+', the '+name+' rose on '+rate(on.up)+' of '+on.n+(only?' event':'')+' days. Without it, the index rose on '+rate(off.up)+' of '+off.n+' days.':'There are too few matching or comparison days. Try a longer period.'
 const where=name+' · '+epoch+' through '+end+(only?' · '+layer:'')
 const few=Math.min(on.n,off.n)<10
 explain('home',where,few?'Widen the window before judging '+key+'.':on.up>off.up&&delta>0?'Check whether the advantage lasted.':on.up>off.up?'Check why more up days didn’t lift the average.':'Check the odds with and without '+key+'.',
  few?key+' appeared on '+on.n+' of '+group.length+' days. We need more days on both sides for a useful comparison.':
  'The index rose on '+rate(on.up)+' of days with '+key+' and '+rate(off.up)+' without it. Average daily returns were '+pct(on.mean)+' and '+pct(off.mean)+', respectively.',
  few?'Change the time period':on.up>off.up&&delta>0?'Compare four periods':'Check the daily returns',few?'settings':on.up>off.up&&delta>0?'chartQuarters':'numbers')
 const a=rank(group,key,r)
 const usable=a.parts.filter(Number.isFinite)
 $('patternBrief').textContent=usable.length===4?'The average return was higher with '+key+' in '+usable.filter(v=>v>0).length+' of 4 periods.':'There aren’t enough observations to compare all four periods. Try a longer window.'
 const better=usable.filter(v=>v>0).length
 explain('patterns',where+' · '+key,usable.length<4?'Try a longer window.':better===4?'Check this pattern against new data.':better===0?'Set aside the case for higher returns.':'Check when the pattern broke down.',
 usable.length<4?'Only '+usable.length+' of four periods had enough days with and without this pattern to compare.':'Average daily returns were higher with '+key+' in '+better+' of four periods. '+(better===4?'The result repeated within this sample. It still needs a test on later dates.':better?'The advantage did not hold throughout the sample.':'No period showed an advantage.'),
 usable.length<4?'Change the time period':'See all four comparisons',usable.length<4?'settings':'segments')
 $('quarters').replaceChildren(...a.parts.map((v,j)=>{
  const slice=group.slice(j*group.length/4,(j+1)*group.length/4)
  const line=document.createElement('p')
  line.textContent=(slice.length?dates[slice[0]]+' to '+dates[slice.at(-1)]:'Period '+(j+1))+' · '+(Number.isFinite(v)?gap(v):'Too few days')
  return line
 }))
 $('chartQuarterRows').replaceChildren(...[...$('quarters').children].map(row=>row.cloneNode(true)))
 $('stats').innerHTML=stat(only?'Active event days':'Active days',on.n+' / '+group.length)+stat('Exposure',rate(on.n/group.length*100))+stat('Mean daily return',pct(on.mean))+stat('Compounded on active days',on.n?pct(on.gain):'—')+stat('Active − inactive',gap(delta))+
 (Math.min(on.n,off.n)<10?'<small>LIMITED SAMPLE</small>':'')
 const context=$('market').value+' · '+epoch+' through '+end+' · '+(only?layer:'All sessions')+' · '+key
 $('context').textContent=context+'. Each window shows the mean return gap and active count. Annual baskets start in 2002.'
 $('strips').innerHTML=epochs.map(e=>{
  const a=compare(subset(windowIds(e,end),key,only),key,r)
  return '<button data-period="'+e+'">'+e+'<b class="'+color(a.gap)+'">'+gap(a.gap)+'</b><span>'+a.on.n+' active</span></button>'
 }).join('')
 rankings=researchKeys.map(k=>rank(group,k,r)).filter(a=>a.on.n&&a.off.n)
 limit=8;table()
 const event=compare(marked,key,r)
 const start=tickers.includes(layer)?(layer==='GOOGL'?'2016':'2007'):layer==='Company filings'?'2007':layer==='Tariff window'?'2025-04':layer==='Local events'?'local file':'2002'
 $('eventBrief').textContent=marked.length?name+' rose on '+marked.filter(i=>r[i]>0).length+' of '+marked.length+' event days. '+event.on.n+' coincided with '+key+'.':'No events in this window. Choose another event or a longer period.'
 const thin=Math.min(event.on.n,event.off.n)<10
 explain('events',name+' · '+layer+' · '+epoch, !marked.length?'Choose a different event or period.':thin?'Check more event dates before drawing a conclusion.':'Compare the announcement days side by side.',
 !marked.length?'There were no matching dates in this window. Coverage starts in '+start+'.':key+' coincided with '+event.on.n+' of '+marked.length+' event days. '+(event.on.n&&event.off.n?'The index averaged '+pct(event.on.mean)+' with the pattern and '+pct(event.off.mean)+' without it.':'There is no second group to compare.'),
 marked.length?'See the event dates':'Change event filters',marked.length?'eventDates':'settings')
 $('summary').textContent=layer+' · '+marked.length+' matching sessions · Coverage from '+start+'. Average daily index return by '+key+' status. Each date counts once.'
 $('cross').innerHTML=card('Event + active',event.on)+card('Event + inactive',event.off)+card('All selected events',stats(marked,r))
 const stock=data.companies.find(c=>c.ticker===layer)
 $('stock').textContent=stock?'For context, '+layer+' itself averaged '+pct(+stock.arithmetic_bp/100)+' on all '+stock.n+' filing dates in the full study. The table shows the selected index.':''
 $('rows').replaceChildren()
 for(const i of marked.slice().reverse()){
  const tr=$('rows').insertRow()
  for(const v of [dates[i],labels(i),flags[key].has(i)?'Active':'Inactive',pct(r[i])])tr.insertCell().textContent=v
  tr.lastChild.className=color(r[i])
 }
 if(!marked.length)$('rows').insertRow().insertCell().textContent='No matching dates. Try a longer period or another overlay.'
 summary=context+'. Active '+on.n+' sessions, '+rate(on.up)+' up, mean '+pct(on.mean)+'. Inactive '+off.n+' sessions, mean '+pct(off.mean)+'. '+layer+' within window: active '+event.on.n+' mean '+pct(event.on.mean)+', inactive '+event.off.n+' mean '+pct(event.off.mean)+'.'
 $('brief').textContent=summary
 $('answer').textContent=''
 renderLab()
 draw()
}
function table(){
 const score=a=>[a.score,a.on.up,a.on.mean,a.on.n][$('sort').selectedIndex]
 rankings.sort((a,b)=>score(b)-score(a)||Math.abs(b.gap)-Math.abs(a.gap))
 $('ranks').innerHTML=rankings.slice(0,limit).map(a=>'<tr><td><button>'+a.key+'</button></td><td>'+a.on.n+'</td><td>'+rate(a.on.up)+'</td><td>'+pct(a.on.mean)+'</td><td class="'+color(a.gap)+'">'+gap(a.gap)+'</td><td>'+a.parts.map(v=>'<em title="'+gap(v)+'" class="'+color(v)+'"></em>').join('')+'</td></tr>').join('')||'<tr><td colspan="6">No active/inactive pair. Widen the period.</td></tr>'
 $('more').hidden=rankings.length<=limit
}
const canvas=$('chart'),tip=$('tip'),cursor=$('cursor')
let selectedDay=null
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio,c=canvas.getContext('2d')
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d);tip.hidden=true
 cursor.max=Math.max(0,ids.length-1);cursor.disabled=!ids.length
 $('comparison').hidden=!$('previous').checked
 $('comparison').textContent='An equal number of earlier sessions is unavailable.'
 $('reading').textContent='No sessions in this period.'
 canvas.onpointermove=canvas.onclick=cursor.oninput=null
 if(!ids.length||!w)return
 function growth(start){
  let balance=100
  return [0,...ids.map((_,j)=>(balance*=1+r[start+j]/100)-100)]
 }
 const start=ids[0]-ids.length
 const prior=$('previous').checked&&start>=0?growth(start):[]
 if(prior.length)$('comparison').textContent='Dashed line · '+dates[start]+' – '+dates[ids[0]-1]+'   /   '+pct(prior.at(-1))+' across '+ids.length+' sessions'
 const values=growth(ids[0])
 const lo=Math.min(...values,...prior),hi=Math.max(...values,...prior),dx=(w-72)/ids.length
 const x=j=>4+j*dx,y=v=>15+(hi-v)/(hi-lo||1)*(h-62)
 c.fillStyle='#dbb67e28'
 if($('bands').checked)ids.forEach((i,j)=>{if(flags[key].has(i))c.fillRect(x(j),5,dx,h-43)})
 c.font='13px Arial';c.fillStyle='#b4bec9';c.strokeStyle='#ffffff1b'
 for(let j=0;j<5;j++){
  const v=lo+(hi-lo)*j/4
  c.beginPath();c.moveTo(0,y(v));c.lineTo(w-63,y(v));c.stroke();c.fillText(v.toFixed(hi-lo>50?0:1)+'%',w-59,y(v)+4)
 }
 const ticks=Math.min(ids.length,w<480?3:7)
 for(let j=0;j<ticks;j++){
  const k=Math.round((ids.length-1)*j/Math.max(1,ticks-1))
  c.textAlign=j===0?'left':j===ticks-1?'right':'center'
  c.fillText(dates[ids[k]].slice(ids.length<220?5:0,ids.length<220?10:7),x(k),h-5)
 }
 if(prior.length){
  c.beginPath();prior.forEach((v,j)=>c.lineTo(x(j),y(v)));c.strokeStyle='#d4dbe4';c.lineWidth=1.6;c.setLineDash([5,5]);c.stroke();c.setLineDash([])
 }
 const fade=c.createLinearGradient(0,0,0,h);fade.addColorStop(0,'#8cd1c347');fade.addColorStop(1,'#8cd1c300')
 c.beginPath();values.forEach((v,j)=>c.lineTo(x(j),y(v)));c.strokeStyle='#96d8c9';c.lineWidth=2;c.stroke()
 c.lineTo(x(ids.length),h-39);c.lineTo(4,h-39);c.fillStyle=fade;c.fill()
 c.fillStyle='#acc6fb'
 if($('dots').checked)ids.forEach((i,j)=>{if(isEvent(i)){c.beginPath();c.arc(x(j+1),y(values[j+1]),ids.length>800?1.8:3.6,0,Math.PI*2);c.fill()}})
 $('label').hidden=!$('bands').checked
 document.querySelector('.legend span:last-child').hidden=!$('dots').checked
 const inspect=(j,hover=false)=>{
  const i=ids[j]
  if(i===undefined)return
  const message=dates[i]+'   '+pct(r[i])+'   ·   Period '+pct(values[j+1])+(prior.length?'   ·   Prior '+pct(prior[j+1]):'')
  const detail=key+' · '+(flags[key].has(i)?'Active':'Inactive')+(labels(i)?'   /   '+labels(i):'')
  if(hover){
   tip.hidden=false;tip.style.left=x(j+1)>w/2?'0':'auto';tip.style.right=x(j+1)>w/2?'auto':'0'
   tip.textContent=message+'\n'+detail
   return
  }
  $('skyTime').textContent=dates[i]+' · '+sky.utc[i]+' UTC · New York exchange close'
  $('skyRows').replaceChildren()
  for(const [body,rows] of Object.entries(sky.positions)){
   const [name,ra,dec]=rows[i],row=$('skyRows').insertRow()
   for(const v of [body,name,ra.toFixed(4),dec.toFixed(4)])row.insertCell().textContent=v
  }
  selectedDay=dates[i];cursor.value=j;cursor.setAttribute('aria-valuetext',message+' '+detail)
  $('reading').textContent=message+'\n'+detail
  canvas.parentElement.style.setProperty('--marker',x(j+1)+'px')
 }
 const locate=e=>Math.min(ids.length-1,Math.max(0,Math.round((e.offsetX-4)/dx)-1))
 canvas.onpointermove=e=>inspect(locate(e),true)
 canvas.onclick=e=>{tip.hidden=true;inspect(locate(e))}
 canvas.onpointerleave=()=>tip.hidden=true
 cursor.oninput=()=>inspect(+cursor.value)
 const pos=ids.indexOf(dates.indexOf(selectedDay))
 inspect(pos<0?ids.length-1:pos)
}
for(const id of ['dots','bands','previous'])$(id).onchange=draw
function setEpoch(e){epoch=e;render()}
$('epochs').onclick=e=>{if(e.target.matches('button'))setEpoch(e.target.textContent)}
$('strips').onclick=e=>{const b=e.target.closest('button');if(b){setEpoch(b.dataset.period);go('home')}}
$('ranks').onclick=e=>{if(e.target.matches('button')){$('condition').value=e.target.textContent;render();go('home')}}
$('more').onclick=()=>{limit+=25;table()}
$('sort').onchange=table
for(const id of ['market','condition','filter','scope','end'])$(id).onchange=()=>{
 if(!$('end').value||!$('end').validity.valid)$('end').value='2026-12-18'
 render()
}
$('tariff').onclick=()=>replay('2025-04-09')
function replay(date){
 selectedDay=date
 $('bands').checked=$('dots').checked=true
 $('previous').checked=false
 $('market').selectedIndex=0;$('condition').value='Venus trine Mars';$('end').value='2025-04-11';$('filter').value='Tariff window';$('scope').selectedIndex=0;setEpoch('30D');go('home')
}
$('download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([['date,'+$('market').value+' return pct,'+key+','+layer,...ids.map(i=>[dates[i],r[i],+flags[key].has(i),+isEvent(i)].join(','))].join('\n')],{type:'text/csv'}))
 a.download='MarketSpace-'+epoch+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('method').onclick=()=>$('guide').showModal()
$('import').onclick=()=>$('local').showModal()
$('file').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 const next=new Map()
 try{
  if(f.size>1000000)throw Error('Maximum 1 MB')
  const lines=(await f.text()).trim().split(/\r?\n/)
  if(lines.shift()!=='date,event')throw Error('Expected date,event')
  const known=new Set(dates)
  for(const row of lines){
   const [d,v,...rest]=row.split(',')
   if(!known.has(d)||!v?.trim()||rest.length||v.length>120||next.has(d))throw Error('Invalid or duplicate session: '+row.slice(0,60))
   next.set(d,v)
  }
  if(!next.size)throw Error('No events found')
  if(!custom.size)add('filter',['Local events'])
  custom=next;$('filter').value='Local events';$('local').close();$('feedback').textContent='';render()
 }catch(err){$('feedback').textContent=err.message}
 e.target.value=''
}
let ledger=null,nodeIndex=0
const sections={
 top:['Home'], study:['April study'],
 interest:['Of Interest','interest','Athena beneath the zodiac','Find recurring patterns and see how they held up in later years.','Open the market chart'],
 home:['Market chart','chart','Saturn and its rings','Explore daily market moves alongside planetary alignments.','Compare patterns'],
 patterns:['Patterns','apollo','Apollo and the zodiac','See if a pattern held up across different time periods.','Check world events'],
 events:['Events','events','Earth and the golden armillary sphere','Compare the market on announcement days with and without the selected alignment.','Explore cycles'],
 symbols:['Cycles','cycles','Selene beneath the zodiac','Select a point on the diagram to see how returns changed over time.','Check forward test results'],
 forward:['Results','atlas','Moon and Earth beneath the zodiac','Track how often advance predictions matched the market.','See the top 10 patterns']
}
const research=Object.keys(sections).slice(2)
function sectionHeader(view){
 const [name,art,caption,purpose,next]=sections[view]
 document.title='MarketSpace · '+name
 if(!art)return
 const index=research.indexOf(view)
 $('sectionNumber').textContent='0'+(index+1)+'  /  06'
 $('sectionTitle').textContent=name
 showGuide(view)
 $('cover').style.setProperty('--banner','url('+art+'.webp)')
 $('artOpen').onclick=()=>{
  $('artImage').src=art+'.webp'
  $('artImage').alt=caption
  $('artName').textContent=caption
  $('artDialog').showModal()
 }
 const previous=history.state?.previous
 const back=Object.hasOwn(sections,previous)?previous:'top'
 $('priorView').href='#'+back
 $('priorView').textContent='← '+sections[back][0]
 $('nextLink').href='#'+research[(index+1)%research.length]
 $('nextLink').textContent=next+'  →'
}
$('artDialog').onclick=e=>{if(e.target===$('artDialog'))$('artDialog').close()}
function currentView(){
 const v=new URL(location.href).searchParams.get('view')
 return ['interest','home','study','events','patterns','symbols','forward'].includes(v)?v:'top'
}
function showView(moveFocus=false){
 const view=currentView()
 document.documentElement.dataset.view=view
 sectionHeader(view)
 if(view==='interest'&&!interestReady){initInterest(data,flags,epochs,windowIds,sky.upcoming);interestReady=true}
 $('settings').open=false
 document.querySelectorAll('nav a').forEach(a=>{
  if(a.hash==='#'+view)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 if(moveFocus)document.querySelector('main').focus({preventScroll:true})
 window.scrollTo({top:0,left:0,behavior:'instant'})
 if(view==='home')draw()
}
function go(view){
 const u=new URL(location.href)
 u.hash=''
 if(view==='top')u.searchParams.delete('view')
 else u.searchParams.set('view',view)
 if(u.href!==location.href)history.pushState({previous:currentView()},'',u)
 showView(true)
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 if(a.id==='priorView'&&history.state?.previous===a.hash.slice(1))history.back()
 else go(a.hash.slice(1))
})
$('done').onclick=()=>{$('settings').open=false;$('settingsLabel').focus({preventScroll:true})}
window.addEventListener('popstate',()=>showView(true))
window.addEventListener('pageshow',()=>showView())
feature(data,replay)
$('loading').hidden=true;$('desk').hidden=false;render()
showView()
new ResizeObserver(draw).observe(canvas)
setup(()=>summary)

function renderLab(){
 renderForward()
 const map=maps[$('system').selectedIndex],mode=$('intersect').selectedIndex
 const subsetIds=ids.filter(i=>(!(mode&1)||flags[key].has(i))&&(!(mode&2)||isEvent(i)))
 const rows=splitCycles(subsetIds,r,map.names.length,map.position),focus=rows[nodeIndex]
 $('mapping').textContent=map.note||'One position per trading session, starting December 20, 1976.'
 const isGolden=$('lags').selectedIndex===1
 const pairs=lagStudy(subsetIds,r,isGolden?golden:fib).filter(row=>row.n)
 $('lagDetail').textContent=(isGolden?'Rounded powers of φ from φ². ':'Successive Fibonacci numbers from 2. ')+'Compare each selected day with an earlier trading day inside the archive, even outside this window. Expected agreement uses the two samples’ direction frequencies assuming independence. Flat prior days are skipped. Fewer than 20 pairs per half hides its gap.'
 $('lagRows').innerHTML=pairs.map(a=>'<tr><td>'+a.lag+' sessions</td><td>'+a.n+'</td><td>'+rate(a.hit)+'</td><td>'+rate(a.base)+'</td>'+[a.early,a.late].map(b=>'<td class="'+(b.n>=20?color(b.gap):'')+'">'+(b.n>=20?gap(b.gap):'Sparse')+'</td>').join('')+'</tr>').join('')||'<tr><td colspan="6">No eligible pairs.</td></tr>'
 $('wheel').innerHTML=diagram(map,nodeIndex)
 $('symbolContext').textContent=[$('market').value,epoch+' through '+$('end').value,mode&1?key:'',mode&2?layer:'',subsetIds.length+' sessions',map.names.length+' positions'].filter(Boolean).join(' · ')
 $('focusName').textContent=map.name+' · '+map.names[nodeIndex]
 explain('symbols',map.name+' · '+map.names[nodeIndex]+' · '+epoch,focus.verdict==='Sparse'?'Collect more observations for this position.':focus.verdict==='Reversal'?'Treat this reversal as a warning.':'Compare the two halves of the sample.',
 focus.verdict==='Sparse'?'This position had '+focus.early.count+' observations in the first half and '+focus.late.count+' in the second. A comparison needs at least ten in each half and other positions to measure against.':'Compared with the other positions, the daily return gap was '+gap(focus.early.gap)+' in the first half and '+gap(focus.late.gap)+' in the second.'+(focus.verdict==='Reversal'?' The direction changed.':''),
 'See the other positions','positionTable')
 const pivot=dates[subsetIds[Math.floor(subsetIds.length/2)]]
 $('readout').textContent=focus.count?focus.count+' sessions here. Mean return gap '+gap(focus.gap)+' across both halves. Later half starts '+pivot+'.':'No matching sessions here. Try a longer period.'
 $('cycles').innerHTML=rows.map((row,i)=>'<tr class="'+(i===nodeIndex?'selected':'')+'"><td><button data-node="'+i+'">'+map.names[i]+'</button></td><td>'+row.count+'</td><td>'+rate(row.up)+'</td><td class="'+color(row.early.gap)+'">'+gap(row.early.gap)+'</td><td class="'+color(row.late.gap)+'">'+gap(row.late.gap)+'</td><td>'+row.verdict+'</td></tr>').join('')
}
$('system').onchange=()=>{nodeIndex=0;renderLab()}
$('lags').onchange=$('intersect').onchange=renderLab
$('cycles').onclick=$('wheel').onclick=e=>{
 const target=e.target.closest('[data-node]')
 if(target){nodeIndex=Number(target.dataset.node);renderLab()}
}
$('wheel').onkeydown=e=>{
 if(['Enter',' '].includes(e.key)){
  e.preventDefault();$('wheel').onclick(e)
  $('wheel').querySelector('[aria-pressed="true"]').focus()
 }
}
function renderForward(){
 const market=$('market').value
 const map=maps[$('system').selectedIndex],target=$('target').selectedIndex
 const symbol=positionKey(map,nodeIndex)
 const selected=target===0?[key]:target===1?[symbol]:[key,symbol]
 $('forwardTitle').textContent=market+' · '+selected.map(k=>k===symbol?map.name+' / '+map.names[nodeIndex]:k).join(' + ')
 if(!ledger)return
 const result=score(ledger,market,selected,$('release').value)
 const {on,off,all,pending,settled}=result
 $('check').textContent=ledger.checked?'Last refresh '+ledger.checked.slice(0,16).replace('T',' ')+' UTC · '+pending.length+' awaiting results · '+(on.n?'Up-rate difference versus all eligible sessions '+gap(on.rate-all.rate):'No settled calls in this selection.'):'Collection is paused. No calls have been issued. The first refresh will record future sessions only.'
 explain('forward',$('forwardTitle').textContent,!on.n?'Wait for a completed prediction.':on.n<10?'Wait for more predictions to settle.':'Compare the calls with days without a call.',
 !on.n?'No up calls have a recorded outcome for this selection. Historical replays cannot confirm live accuracy.':on.hits+' of '+on.n+' up calls were correct.'+(off.n?' On days without a call, the index rose '+off.hits+' times in '+off.n+' sessions.':' No days without a call are available for comparison.'),
 'Inspect the prediction log','records')
 $('scores').innerHTML=[['Active calls',on],['Inactive days',off],['All eligible days',all]].map(([label,a])=>'<div>'+label+'<b>'+rate(a.rate)+' up</b><span>'+a.hits+' of '+a.n+' up · '+rate(a.large)+' large moves</span></div>').join('')
 $('calls').replaceChildren()
 for(const row of [...settled,...pending].sort((a,b)=>b.date.localeCompare(a.date))){
  const tr=$('calls').insertRow(),out=row.results[market]
  for(const v of [row.date,row.issued.slice(0,16).replace('T',' '),selected.every(k=>row.active.includes(k))?'Up':'No call',row.events.join(', ')||'—',out?(out.up?'Up':'Flat or down'):'Pending'])tr.insertCell().textContent=v
 }
 $('sources').textContent=Object.entries(ledger.sources).map(([name,state])=>name+' '+state).join(' · ')
}
$('target').onchange=$('release').onchange=renderForward
fetch('forward.json',{cache:'no-store'}).then(res=>res.json()).then(value=>{
 ledger=value;renderForward()
}).catch(()=>{explain('forward','Results','Wait for the prediction log.','The log could not be loaded. Live accuracy is unavailable.','Check the record status','check');$('check').textContent='Forecast records unavailable. Historical results remain accessible.'})
