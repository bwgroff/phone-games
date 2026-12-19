// A turn has a due time, a one-use correction and a recovery interval.
// Changing next alone moves the chain. For a single action, pay back the
// displacement once, when the actor schedules its following turn.
const Initiative=(()=>{
 function once(v,at){
  if(!Number.isFinite(at)||!Number.isFinite(v.next))return
  v.correction=(v.correction||0)+v.next-at
  v.next=at
 }
 function dial(u,t,q){
  const w=Battle.wait(t)
  const fraction=Math.max(0,Math.min(1,(q-.35)/.65))
  const lag=(.2+.55*fraction)*(t.E?.boss?.55:1)
  const cap=Math.min(u.next+1.6*w,t.next+(t.correction||0)+.8*w)
  return {next:Math.max(t.next,Math.min(t.next+lag*w,cap)),rate:.45+.4*fraction}
 }
 function choices(u){
  return Battle.alive().filter(v=>v!==u&&Number.isFinite(v.next)).sort((a,b)=>a.next-b.next)
 }
 function swap(u,a,b){
  const [x,y]=[a.next,b.next]
  once(a,y);once(b,x)
  return 1+Math.abs(y-x)*.5/Battle.wait(u)
 }
 // Adjust the gaps directly before and after the selected occurrence.
 // Arrays are replaced rather than mutated so forecasting stays pure.
 function move(r,delta){
  const {v,n}=r
  if(!n){once(v,r.at+delta);return}
  const future=(v.futureCorrections||[]).slice()
  if(n===1)v.correction=(v.correction||0)+delta
  else future[n-2]=(future[n-2]||0)+delta
  future[n-1]=(future[n-1]||0)-delta
  v.futureCorrections=future
 }
 function compatible(u,x,y){
  return !!x&&!!y&&(x.v!==y.v||x.n!==y.n)&&Number.isFinite(x.at+y.at)
 }
 function transposeRate(u,x,y){
  return 1+Math.abs(y.at-x.at)*.5/Battle.wait(u)
 }
 // Move identities first, then encode the newly sorted gaps. A charge
 // stays attached to its original action even when its owner acts earlier.
 function arrange(u,x,y,preview){
  const patches=new Map(),order=new Map()
  for(const v of new Set([x.v,y.v])){
   const copy=preview?{...v}:v
   const times=forecast(v,u,1,Math.max(13,x.n+2,y.n+2))
   const sorted=times.map((at,n)=>({n,at:v===x.v&&n===x.n?y.at:v===y.v&&n===y.n?x.at:at}))
   sorted.sort((a,b)=>a.at-b.at||a.n-b.n)
   sorted.forEach((r,i)=>{
    const delta=r.at-times[i]
    if(delta)move({v:copy,n:i+Number(v===u),at:times[i]},delta)
   })
   if(v.charge){
    const charged=sorted.findIndex(r=>r.n===(v.charge.t||1)-1)
    if(charged>=0)copy.charge={...v.charge,t:charged+1}
   }
   patches.set(v,copy);order.set(v,sorted.map(r=>r.n))
  }
  return {patches,order}
 }
 function previewSwap(u,x,y,count=12){
  if(!compatible(u,x,y))return null
  const {patches,order}=arrange(u,x,y,true)
  const rate=transposeRate(u,x,y)
  const rows=queue(u,rate,count+12,patches)
  for(const e of rows)e.original=order.get(e.v)?.[e.n]??e.n
  return {rate,rows:rows.slice(0,count),extended:rows}
 }
 function transpose(u,x,y){
  if(!compatible(u,x,y))return null
  arrange(u,x,y,false)
  return transposeRate(u,x,y)
 }
 function chargeAt(v){
  const n=Math.max(0,(v.charge?.t||1)-1)
  return n?forecast(v,null,1,n+1)[n]:v.next
 }
 // This is the same progression used by Battle.loop. Future choices
 // are unknown, so forecasts assume ordinary actions after the current one.
 function advanceForecast(p){
  for(const k of ['haste','slow'])if(p.st[k]&&--p.st[k]<=0)delete p.st[k]
  if(p.aura&&--p.aura.t<=0)p.aura=null
  Battle.advance(p,1)
 }
 function forecast(v,actor,rate=1,count=7,patch={}){
  const p={...v,...patch,st:{...v.st,...patch.st},aura:v.aura&&{...v.aura}}
  const times=[]
  if(v===actor)Battle.advance(p,rate)
  for(let i=0;i<count;i++){
   times.push(p.next)
   advanceForecast(p)
  }
  return times
 }
 // No two actions share a displayed tick. Resolve ties in stable
 // unit order, with a tenth of a tick (the smallest displayed step).
 function spaceTurns(ordered,previous=-Infinity){
  for(const v of ordered){
   if(!Number.isFinite(v.next))continue
   v.next=Math.max(v.next,previous+.1)
   previous=v.next
  }
 }
 Battle.spaceTurns=spaceTurns
 function queue(actor,rate=1,count=7,patches=new Map()){
  const pending=Battle.alive().map((v,i)=>{
   const patch=patches.get(v)||{}
   const p={...v,...patch,st:{...v.st,...patch.st},aura:v.aura&&{...v.aura}}
   if(v===actor)Battle.advance(p,rate)
   return {p,v,i,n:0}
  })
  const rows=[]
  let previous=actor?.next??-Infinity
  while(pending.length&&rows.length<count){
   pending.sort((a,b)=>a.p.next-b.p.next||a.i-b.i)
   spaceTurns(pending.map(e=>e.p),previous)
   const entry=pending[0],{p,v,i,n}=entry
   if(!Number.isFinite(p.next))break
   rows.push({v,i,n,at:p.next,sk:n===(p.charge?.t||1)-1?p.charge?.sk:null})
   previous=p.next
   entry.n++
   advanceForecast(p)
  }
  return rows
 }
 return {once,dial,choices,swap,forecast,queue,compatible,transpose,transposeRate,previewSwap,chargeAt}
})()

