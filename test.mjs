import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {study} from './public/engine.js'
import {shortlist} from './public/agents.js'
const x=JSON.parse(gunzipSync(readFileSync('public/archive.bin')))
const s=study(x),r=x.m['S&P 500 price'],ids=s.windowIds('50Y','2026-12-18')
assert.equal(ids.length,12604)
assert.equal(Object.keys(x.g).length,245)
for(const a of Object.values(x.m))assert.equal(a.length,ids.length)
for(const set of Object.values(s.flags))for(const i of set)assert.ok(i>=0&&i<ids.length)
assert.equal(s.compare(ids,'Mars direct',r).on.n,11433)
assert.equal(s.stats(ids,r).gain.toFixed(2),'6903.00')
for(const [key,end] of [['Accuracy top 10','339.66'],['Combined top 10','113.13']]){
 const a=s.sample(ids,key)
 assert.equal(a.length,6282)
 assert.equal((100+s.compare(a,key,r).on.gain).toFixed(2),end)
}
assert.equal(s.sample(ids,'Full Moon','AAPL').length,82)
assert.equal(s.compare(s.sample(ids,'Full Moon','Tariff window'),'Venus trine Mars',r).on.n,8)
const mock={architecture:{input_modalities:['text'],output_modalities:['text']},pricing:{prompt:'0',completion:'0'},id:'a:free'}
assert.deepEqual(shortlist([mock,{...mock,id:'paid'},{...mock,pricing:{prompt:'0',completion:1}},{...mock,pricing:{...mock.pricing,request:'0.01'}},{...mock,pricing:{}}],new Set()),[mock])
assert.equal(shortlist([mock],new Set([mock.id])).length,0)
console.log('Archive, study replay, event alignment and model filters passed.')
import {maps,splitCycles,diagram} from './public/symbols.js'
import {score} from './public/forward.js'
for(const map of maps){
 const n=map.names.length
 const bins=splitCycles(ids,r,n)
 assert.equal(bins.reduce((a,b)=>a+b.count,0),ids.length)
 assert.equal(splitCycles([n+1],r,n)[1].count,1)
 assert.equal(splitCycles([n+1],r,n)[1].verdict,'Sparse')
 assert.equal(diagram(map,0).match(/data-node=/g).length,n)
}
const ledger=JSON.parse(readFileSync('public/forward.json'))
for(const basket of Object.values(ledger.rules)){
 assert.equal(basket.length,10)
 assert.ok(basket.every(k=>x.g[k]))
}
const a={date:'2027-01-08',issued:'2027-01-06T21:00Z',prior:'2027-01-07T21:00Z',close:'2027-01-08T21:00Z',active:['Full Moon'],events:['CPI'],results:{m:{up:true,large:false}}}
const fake={rows:[a,{...a,issued:a.prior},{...a,results:{}},{...a,active:[],events:[],results:{m:{up:false,large:true}}}]}
const result=score(fake,'m','Full Moon')
assert.equal(result.on.n,1)
assert.equal(result.pending.length,1)
assert.equal(result.all.rate,50)
assert.equal(score(fake,'m','Full Moon','CPI').all.n,1)
console.log('Cycle mapping and forward scoring passed.')
import {fib,golden,lagStudy,positionKey} from './public/symbols.js'
assert.deepEqual(fib.slice(0,6),[2,3,5,8,13,21])
assert.deepEqual(golden.slice(0,5),[3,4,7,11,18])
assert.equal(lagStudy([0,1,2,3],[1,-1,1,-1],[2])[0].hit,100)
assert.equal(lagStudy([0,1,2,3],[1,-1,1,-1],[2])[0].base,50)
assert.deepEqual(maps[3].order,[1,4,2,8,5,7])
assert.deepEqual(maps[4].order,[9,3,6])
assert.deepEqual(splitCycles(ids.slice(0,12),r,7,maps[5].position).map(a=>a.count),[2,2,1,2,2,2,1])
for(const map of maps){
 const counts=splitCycles(ids,r,map.names.length,map.position)
 assert.equal(counts.reduce((sum,a)=>sum+a.count,0),12604)
 assert.ok(positionKey(map,0).endsWith('-0'))
}
console.log('Enneagram paths, octave, golden phase and directional lag tests passed.')
import {yearlyStudy,replay} from './public/interest.js'
const historic=yearlyStudy(x,s.flags)
const model=historic.top('2025',r,'mix')
assert.equal(model.picks.length,10)
assert.ok(model.picks.some(p=>p.name.includes(' AND ')))
const yearIds=historic.years['2025']
assert.equal(replay(yearIds,model.any.set,r).n,yearIds.filter(i=>model.picks.some(p=>p.set.has(i))).length)
const altered=r.map((v,i)=>i<yearIds[0]?v:-v)
const changed=yearlyStudy(x,s.flags).top('2025',altered,'mix')
assert.deepEqual(model.picks.map(a=>a.name),changed.picks.map(a=>a.name))
assert.equal(replay([0,1,2],new Set([0,2]),[10,80,-10]).balance.toFixed(2),'99.00')
console.log('Top-ten look-ahead, paired rules and overlap tests passed.')
import {periods} from './public/interest.js'
for(const range of ['30D','90D','1Y','3Y','5Y','10Y','20Y','30Y','50Y']){
 const days=s.windowIds(range,x.dates.at(-1))
 const groups=periods(days,x.dates,range)
 assert.deepEqual(groups.flatMap(g=>g[1]),days)
 const list=historic.top('2026',r,'mix',days)
 assert.equal(list.picks.length,10)
 for(const rule of list.picks)assert.equal(rule.n,replay(days,rule.set,r).n)
 const compounded=groups.reduce((v,[,group])=>v*replay(group,list.any.set,r).balance/100,100)
 assert.ok(Math.abs(compounded/replay(days,list.any.set,r).balance-1)<1e-10)
 console.log(range,days.length,groups.length)
}
import {monthStudy,calendar} from './public/monthly.js'
const jan=Array.from({length:25},(_,i)=>[[''+(2000+i)+'-01-02',['A','D']],[''+(2000+i)+'-01-03',['B','D']]])
const values=new Map(jan.flatMap(([a,b])=>[[a[0],1],[b[0],-1]]))
const trial=monthStudy(jan,jan[0],values,false)
assert.equal(trial.n,15)
assert.equal(trial.pass,true)
assert.deepEqual(trial.picks.map(p=>p.name),['A','B'])
for(const [a,b] of jan.slice(10)){values.set(a[0],-4);values.set(b[0],3)}
const changedTest=monthStudy(jan,jan[0],values,false)
assert.equal(changedTest.test[0].name,trial.test[0].name)
assert.ok(changedTest.test[0].result<0)
assert.equal(changedTest.pass,false)
if((await import('node:fs')).existsSync('public/sky.bin')){
 const sky=JSON.parse(gunzipSync(readFileSync('public/sky.bin')))
 for(const [body,rows] of Object.entries(sky.positions))rows.forEach(([name],i)=>(x.g[body+' · '+name]??=[]).push(i))
 const result=calendar(x,sky.upcoming,'S&P 500 price',50,true)
 for(const [i,item] of result.entries()){
  assert.equal(item.history.length,i===11?49:50)
  assert.ok(item.picks.length>0)
  assert.ok(item.picks.every(p=>p.dates.every(d=>d.startsWith('2027-')&&+d.slice(5,7)===i+1)))
  console.log('Monthly check',item.name,item.n,item.hits,item.beats,item.pass)
 }
}
