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
