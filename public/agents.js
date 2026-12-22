const order=['nvidia/nemotron-3.5-super-vl:free','prime-intellect/intellect-4:free','langchain/raven-1:free']
const api='https://openrouter.ai/api/v1/'
const zero=v=>typeof v==='number'?v===0:typeof v==='string'&&/^0(\.0+)?$/.test(v)
export function shortlist(data,blocked){
 const priority=id=>order.includes(id)?order.indexOf(id):3
 return data.filter(m=>m.id?.endsWith(':free')&&!blocked.has(m.id)&&
  m.architecture?.output_modalities?.includes('text')&&m.architecture?.input_modalities?.includes('text')&&
  zero(m.pricing?.prompt)&&zero(m.pricing.completion)&&Object.values(m.pricing).every(zero))
 .sort((a,b)=>priority(a.id)-priority(b.id)||b.context_length-a.context_length).slice(0,5)
}
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
export async function setup(summary){
 const $=id=>document.getElementById(id),session=sessionStorage
 const status=s=>$('status').textContent=s
 const models=$('model'),blocked=new Set()
 let key=session.getItem('router'),busy=false
 const update=()=>{
  $('connect').textContent=key?'Disconnect':'Connect OpenRouter ↗'
  $('run').disabled=busy||!key||!models.value
  for(const id of ['connect','model','refresh','role'])$(id).disabled=busy
 }
 async function refresh(){
  const selected=models.value
  models.replaceChildren();update()
  status('Checking free models…')
  try{
   const res=await fetch(api+'models',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(!res.ok)throw Error()
   const list=shortlist((await res.json()).data,blocked)
   for(const m of list)models.add(new Option(m.name||m.id,m.id))
   if(list.some(m=>m.id===selected))models.value=selected
   status(list.length?list.length+' free options · Preferred models first, then context size.':'No verified free model. Analysis paused.')
  }catch{status('Cannot verify free pricing. Analysis paused.')}
  update()
 }
 function open(){
  $('ai').showModal()
  if(!busy)refresh()
 }
 $('agents').onclick=$('analyze').onclick=open
 $('refresh').onclick=()=>{blocked.clear();refresh()}
 $('connect').onclick=async()=>{
  if(key){key=null;session.removeItem('router');update();status('Key cleared from this tab. You can revoke it in OpenRouter.');return}
  const verifier=encode(crypto.getRandomValues(new Uint8Array(48)))
  session.setItem('verifier',verifier)
  session.setItem('view',JSON.stringify(['market','condition','filter','scope','end'].map(id=>$(id).value).concat(document.querySelector('#epochs .on').textContent)))
  const challenge=encode(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)))
  location.assign('https://openrouter.ai/auth?'+new URLSearchParams({callback_url:location.origin+'/',code_challenge:challenge,code_challenge_method:'S256'}))
 }
 $('run').onclick=async()=>{
  if(busy||!key)return
  busy=true;update();$('answer').textContent=''
  try{
   await refresh()
   const queue=Array.from(models.options,o=>o.value).sort((a,b)=>Number(b===models.value)-Number(a===models.value))
   for(const id of queue){
    status('Consulting '+id+'…')
    try{
     const res=await fetch(api+'chat/completions',{method:'POST',signal:AbortSignal.timeout(45000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({model:id,provider:{max_price:{prompt:0,completion:0,request:0},allow_fallbacks:false},
       max_tokens:1000,messages:[{role:'system',content:'As a '+$('role').value+', interpret the supplied historical index statistics in under 140 words. Explain the sample and controls. Do not invent figures, infer causation, forecast or give trading advice.'},{role:'user',content:summary()}]})})
     if([401,402,403].includes(res.status)){status('Account or access restriction. Check OpenRouter. No paid retry.');return}
     if(!res.ok)throw Error()
     const answer=(await res.json()).choices?.[0]?.message?.content
     if(!answer?.trim())throw Error()
     models.value=id;$('answer').textContent=answer;status('Answered by '+id);return
    }catch{
     blocked.add(id)
     Array.from(models.options).find(o=>o.value===id)?.remove()
    }
   }
   status('No free response available. Refresh later to retry.')
  }finally{busy=false;update()}
 }
 update()
 const code=new URL(location.href).searchParams.get('code')
 if(!code)return
 history.replaceState(null,'','/')
 const verifier=session.getItem('verifier');session.removeItem('verifier')
 if(!verifier)return
 const view=JSON.parse(session.getItem('view')||'[]')
 ;['market','condition','filter','scope','end'].forEach((id,i)=>{if(view[i]&&view[i]!=='Local events')$(id).value=view[i]})
 Array.from($('epochs').children).find(b=>b.textContent===view[5])?.click()
 $('ai').showModal();status('Connecting…')
 try{
  const res=await fetch(api+'auth/keys',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,code_verifier:verifier,code_challenge_method:'S256'}),signal:AbortSignal.timeout(15000)})
  const result=await res.json()
  if(!res.ok||!result.key)throw Error()
  key=result.key;session.setItem('router',key);await refresh()
  if(view[2]==='Local events')status('Connected. Reimport local events after leaving this page.')
 }catch{status('Connection failed. Try connecting again.')}
 update()
}
