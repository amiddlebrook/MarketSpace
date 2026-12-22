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
export function splitCycles(list,returns,size){
 const mid=Math.floor(list.length/2)
 function calc(ids,k){
  let count=0,total=0,up=0,rest=0
  for(const i of ids){
   if(i%size===k){count++;total+=returns[i];up+=returns[i]>0}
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
  return '<g role="button" tabindex="0" aria-label="'+map.names[k]+'" aria-pressed="'+(k===selected)+'" data-node="'+k+'" transform="translate('+x+' '+y+')"><title>'+map.names[k]+'</title><circle r="18" fill="'+(k===selected?c:'#0c111a')+'" stroke="'+c+'" stroke-width="2"/><text y="6" text-anchor="middle" fill="'+(k===selected?'#0c111a':c)+'">'+(k+1)+'</text></g>'
 }).join('')+'</svg>'
}
