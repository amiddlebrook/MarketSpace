export const maps=[
 {name:'Enneagram',names:Array.from({length:9},(_,i)=>'Point '+(i+1)),
 points:Array.from({length:9},(_,i)=>{const a=2*Math.PI*(i+1)/9;return [160+125*Math.sin(a),170-125*Math.cos(a)]}),
 paths:[[9,3,6,9],[1,4,2,8,5,7,1]]},
 {name:'Tree of Life',names:['Keter','Chokhmah','Binah','Chesed','Gevurah','Tiferet','Netzach','Hod','Yesod','Malkhut'],
 points:[[160,24],[242,65],[78,65],[242,138],[78,138],[160,169],[242,219],[78,219],[160,263],[160,319]],
 paths:[[1,2,3,1,6,2,4,5,3,6,4,7,8,5,6,7,9,8,6,9,10,7],[8,10]]},
 {name:'Seven chakras',names:['Root','Sacral','Solar plexus','Heart','Throat','Third eye','Crown'],
 points:Array.from({length:7},(_,i)=>[160,310-i*46]),paths:[[1,2,3,4,5,6,7]],
 colors:['#ff7b7b','#ff9954','#ffe779','#67e5ac','#70cfff','#999bff','#d4a1ff']}
]
export function splitCycles(list,returns,size,position=i=>i%size){
 const mid=Math.floor(list.length/2)
 function calc(ids,k){
  let count=0,total=0,up=0,rest=0
  for(const i of ids){
   if(position(i)===k){count++;total+=returns[i];up+=returns[i]>0}
   else rest+=returns[i]
  }
  return {count,up:100*up/count,gap:total/count-rest/(ids.length-count)}
 }
 return Array.from({length:size},(_,k)=>{
  const early=calc(list.slice(0,mid),k),late=calc(list.slice(mid),k)
  const verdict=Math.min(early.count,late.count)<10||!Number.isFinite(early.gap+late.gap)?'Sparse':early.gap*late.gap>0?'Same sign':early.gap*late.gap<0?'Reversal':'Flat'
  return {...calc(list,k),early,late,verdict}
 })
}
export function diagram(map,selected){
 const stroke='#b49363'
 const line=map.paths.map(p=>'<polyline stroke="'+stroke+'" fill="none" stroke-width="1.6" points="'+p.map(i=>map.points[i-1].join(',')).join(' ')+'"/>').join('')
 const rings=[105,125,145].map(r=>'<circle cx="160" cy="170" r="'+r+'" fill="none" stroke="'+stroke+'" opacity=".5" stroke-dasharray="'+(r===125?'none':'2 5')+'"/>').join('')
 return '<svg viewBox="0 0 320 345" aria-label="'+map.name+'">'+rings+line+map.points.map(([x,y],k)=>{
  const c=map.colors?.[k]||'#edcb94'
  return '<g role="button" tabindex="0" aria-label="'+map.names[k]+'" aria-pressed="'+(k===selected)+'" data-node="'+k+'" transform="translate('+x+' '+y+')"><title>'+map.names[k]+'</title><circle r="18" fill="'+(k===selected?c:'#0c111a')+'" stroke="'+c+'" stroke-width="2"/><text y="6" text-anchor="middle" fill="'+(k===selected?'#0c111a':c)+'">'+(map.order?.[k]??k+1)+'</text></g>'
 }).join('')+'</svg>'
}

// The two paths advance one directed edge per session.
function pathMap(name,order,id){
 const points=order.map(n=>maps[0].points[n-1])
 return {name,id,points,order,paths:[order.map((_,i)=>i).concat(0).map(i=>i+1)],
 names:order.map((n,i)=>n+' → '+order[(i+1)%order.length]),
 note:'Each session advances one edge. The highlighted point starts the selected edge.'}
}
const orbit=n=>Array.from({length:n},(_,i)=>[160+125*Math.sin(i*2*Math.PI/n),170-125*Math.cos(i*2*Math.PI/n)])
export const phi=(1+Math.sqrt(5))/2
export const fib=[2,3,5,8,13,21,34,55,89,144,233,377,610,987,1597,2584,4181,6765]
export const golden=Array.from({length:17},(_,i)=>Math.round(phi**(i+2)))
maps.push(pathMap('Law of Seven · inner path',[1,4,2,8,5,7],'inner'),
 pathMap('Law of Three · triangle',[9,3,6],'triad'),
 {name:'Law of Seven · octave',id:'octave',names:['Do → Re','Re → Mi','Mi → Fa','Fa → Sol','Sol → La','La → Si','Si → Do'],
 points:[0,2,4,5,7,9,11].map(i=>orbit(12)[i]),paths:[[1,2,3,4,5,6,7,1]],
 position:i=>[0,0,1,1,2,3,3,4,4,5,5,6][i%12],
 note:'A 12-session octave uses the major scale. Mi → Fa and Si → Do take one session each. Other intervals take two.'},
 {name:'Golden ratio · phase',id:'phi',names:Array.from({length:8},(_,i)=>'Sector '+(i+1)),points:orbit(8),paths:[[1,6,3,8,5,2,7,4,1]],
 position:i=>Math.floor((i/phi%1)*8),note:'Advance by 1/φ of a turn per session and group the fractional angle into eight sectors. The star is a visual guide.'})
export const positionKey=(map,k)=>map.id?map.id+'-'+k:'cycle-'+map.names.length+'-'+k
export function lagStudy(list,returns,lags){
 return lags.map(lag=>{
  const sample=list.filter(i=>i>=lag && returns[i-lag]!==0)
  function calculate(ids){
   let up=0,prev=0,same=0
   for(const i of ids){
    const a=returns[i-lag]>0,b=returns[i]>0
    prev+=a;up+=b;same+=returns[i]!==0&&a===b
   }
   const n=ids.length,flat=ids.filter(i=>returns[i]===0).length
   const expected=(prev*up+(n-prev)*(n-up-flat))/(n*n)
   return {n,hit:100*same/n,base:100*expected,gap:100*(same/n-expected)}
  }
  const mid=Math.floor(sample.length/2)
  return {lag,...calculate(sample),early:calculate(sample.slice(0,mid)),late:calculate(sample.slice(mid))}
 })
}
