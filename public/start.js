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
