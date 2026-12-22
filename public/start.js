// Take control of restoration before the archive loads or the browser resolves old anchors.
history.scrollRestoration='manual'
const entry=new URL(location.href)
const viewNames=['interest','home','patterns','events','symbols','forward','study']
if(entry.hash){
 const legacy=entry.hash.slice(1)
 entry.hash=''
 if(viewNames.includes(legacy))entry.searchParams.set('view',legacy)
 else entry.searchParams.delete('view')
 history.replaceState(null,'',entry)
}
document.documentElement.dataset.view=viewNames.includes(entry.searchParams.get('view'))?entry.searchParams.get('view'):'top'

const artKey='marketspace.background'
try {
 const saved=localStorage.getItem(artKey)
 if(saved==='soft'||saved==='off')document.documentElement.dataset.art=saved
}catch{}
document.addEventListener('DOMContentLoaded',()=>{
 const choice=document.getElementById('artLevel')
 choice.value=document.documentElement.dataset.art||'full'
 choice.addEventListener('change',()=>{
  document.documentElement.dataset.art=choice.value
  try{localStorage.setItem(artKey,choice.value)}catch{}
 })
})
