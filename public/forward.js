export function score(ledger,market,condition,release='All'){
 const active=row=>[condition].flat().every(k=>row.active.includes(k))
 const eligible=ledger.rows.filter(row=>row.date>'2026-12-18'&&Date.parse(row.issued)<Date.parse(row.prior)&&Date.parse(row.prior)<Date.parse(row.close)&&row.date===row.close.slice(0,10))
 const settled=eligible.filter(row=>typeof row.results[market]?.up==='boolean'&&(release==='All'||row.events.includes(release)))
 function stats(list){
  const n=list.length,hits=list.filter(row=>row.results[market].up).length
  return {n,hits,rate:100*hits/n,large:100*list.filter(row=>row.results[market].large).length/n}
 }
 return {all:stats(settled),on:stats(settled.filter(row=>active(row))),off:stats(settled.filter(row=>!active(row))),pending:eligible.filter(row=>!row.results[market]),settled}
}
