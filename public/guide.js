// Store each view separately so asynchronous updates cannot replace another page's finding.
const guides=new Map()
const el=id=>document.getElementById(id)
export function explain(view,context,action,why,label,target){
 guides.set(view,{context,action,why,label,target})
 if(view===document.documentElement.dataset.view)showGuide(view)
}
export function showGuide(view){
 const item=guides.get(view)
 el('takeaway').hidden=!item
 if(!item)return
 el('question').textContent=item.context
 el('decision').textContent=item.action
 el('reason').textContent=item.why
 const b=el('evidence')
 b.textContent=item.label+'  ↓'
 b.onclick=()=>{
  const node=el(item.target)
  if(!node)return
  for(let p=node;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true
  const anchor=node.tagName==='DETAILS'?node.querySelector('summary'):node
  if(anchor.tabIndex<0)anchor.tabIndex=-1
  anchor.focus({preventScroll:true})
  anchor.scrollIntoView({block:'start',behavior:'instant'})
 }
}
