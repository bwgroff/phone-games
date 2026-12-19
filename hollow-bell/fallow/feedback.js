// Battle-only feedback. The turn strip compares the same future actions
// before and after a cast. Repeated appearances have separate identities.
const Feedback=(()=>{
 const F=FieldLab,D=Disciplines
 function order(u,rate=1){
  const rows=Battle.alive().map((v,i)=>({v,i,n:0,sk:v.charge?.sk,
   next:v.next+(u===v?Battle.wait(v)*rate:0)}))
  const out=[]
  while(rows.length&&out.length<7){
   rows.sort((a,b)=>a.next-b.next||a.i-b.i)
   const r=rows[0]
   out.push({v:r.v,n:r.n++,sk:r.sk})
   r.sk=null;r.next+=Battle.wait(r.v)
  }
  return out
 }
 function movement(before,after){
  const same=(a,b)=>a.v===b.v&&a.n===b.n
  const rows=before.concat(after.filter(a=>!before.some(b=>same(a,b))))
  return rows.map(r=>{
   const start=before.findIndex(b=>same(r,b)),end=after.findIndex(b=>same(r,b))
   return {...r,start,end,broken:!!r.sk&&!after[end]?.sk}
  })
 }
 // Keep the original cue short, but let the player back out before
 // a timed exercise starts revealing prompts.
 function cue(root,start,abort){
  const b=document.createElement('button')
  b.textContent='Cancel'
  b.style.cssText='position:absolute;right:0;top:0;z-index:20;padding:0 16px;height:44px;background:#172235;color:#ffcfab;border:1px solid #ca9d75;border-radius:6px;font:600 14px system-ui'
  const container=root.querySelector("main")
  if(!container?.append)return setTimeout(start,850)
  container.style.position="relative"
  container.append(b)
  const handle=setTimeout(()=>finish(start),850)
  const key=e=>{if(e.key==='Escape')finish(abort)}
  function finish(fn){
   clearTimeout(handle);b.remove();window.removeEventListener('keydown',key)
   root.removeEventListener('pointerdown',skip,true)
   fn()
  }
  function skip(e){if(e.target!==b)finish(start)}
  b.onclick=()=>finish(abort)
  window.addEventListener('keydown',key)
  root.addEventListener('pointerdown',skip,true)
 }
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 async function timeline(u,t,a,before,rate){
  if(Battle.B.fast)return
  const cmd=document.getElementById('bcmd')
  if(!cmd?.getBoundingClientRect||!document.createElement('div').animate)return
  const after=order(u,rate),rows=movement(before,after)
  const marked=rows.find(r=>r.v===t&&!r.n)
  const delta=marked?marked.end-marked.start:0
  const who=t.name
  const result=t.ko?'Defeated':marked?.broken?'Interrupted':marked?.end===-1?'Delayed past the strip':marked?.start===-1?'Moved into view':
   delta?('#'+(marked.start+1)+' → #'+(marked.end+1)):a.name
  const panel=document.createElement('div')
  panel.style.cssText='overflow:hidden;padding:4px 0;font:600 15px system-ui;text-align:center;color:#ffdf8f'
  panel.textContent=who+' · '+result
  const track=document.createElement('div')
  track.style.cssText='position:relative;height:92px;margin:4px 0;background:linear-gradient(transparent 48%,#83d9d977 49%,transparent 52%)'
  panel.append(track)
  const tail=document.createElement('div')
  tail.style.cssText='color:#a8f8e9;font-size:14px'
  tail.textContent='Nell · '+Math.round(100*rate)+'% turn cost'
  panel.append(tail);cmd.replaceChildren(panel);cmd.scrollTop=0
  const width=track.clientWidth/6,ms=reduced()?1:640
  const strip=document.getElementById('tl')
  const slots=Array.from(strip?.children||[])
  const step=slots.length>1?slots[1].offsetLeft-slots[0].offsetLeft:0
  const position=i=>i<0?7:i
  for(const r of rows){
   const hot=r.v===t||r.v===u
   const card=document.createElement('div'),img=document.createElement('img')
   card.style.cssText='position:absolute;top:17px;box-sizing:border-box;height:65px;border:2px solid;border-radius:7px;overflow:hidden;font:bold 11px system-ui;width:'+(width-3)+'px;left:'+position(r.end)*width+'px;background:'+(r.v.side==='p'?'#15394b':'#492436')+';border-color:'+(r.v===t?'#ffce61':r.v===u?'#7ef1eb':'#51647b')+';z-index:'+(hot?2:1)
   img.style.cssText='display:block;width:100%;height:42px;object-fit:contain'
   img.src=r.v.side==='p'?CombatLab.face(D.state(r.v).hero):r.v.icon??(r.v.icon=GFX.monster(r.v.E.tpl,r.v.E.pal,56).toDataURL())
   card.append(img,(r.broken?'✕ ':r.sk?'◆ ':'')+r.v.name.replace('Commander','Cmdr').slice(0,7))
   track.append(card)
   const slot=slots[r.end]
   if(slot&&r.end<6){
    slot.title=r.v.name
    slot.className='turn'+(r.v.side==='e'?' enemy':'')
    const icon=img.cloneNode();icon.removeAttribute('style');slot.replaceChildren(icon)
    if(r.sk){
     const badge=document.createElement('b')
     badge.textContent=r.broken?'✕':'!'
     slot.append(badge)
    }
    slot.style.boxShadow=hot?'inset 0 0 0 2px '+(r.v===t?'#ffce61':'#7ef1eb'):'none'
    slot.animate([{transform:'translateX('+(position(r.start)-r.end)*step+'px)',opacity:r.start<0?0:1},
     {transform:'translateX('+(position(r.start)-r.end)*step*.5+'px) scale('+(hot?1.32:.85)+')'},
     {transform:'none',opacity:1}],{duration:ms,delay:70,fill:'backwards',easing:'ease-in-out'})
   }
   const dx=(position(r.start)-position(r.end))*width
   card.animate([{transform:'translateX('+dx+'px)',opacity:r.start<0?0:1},
    {transform:'translate('+dx*.5+'px,'+(hot?-12:10)+'px) scale('+(hot?1.12:.92)+')',offset:.52},
    {transform:'none',opacity:r.end<0?0:1}],{duration:ms,delay:70,fill:'both',easing:'ease-in-out'})
  }
  await Battle.sleep(ms+300)
 }
 async function parry(u,t,ok,name){
  if(Battle.B.fast)return
  const f=F.current(),cmd=document.getElementById('bcmd')
  if(!cmd?.getBoundingClientRect||!document.createElement('div').animate)return
  const stamp=performance.now(),duration=reduced()?1:620
  f.parry={u,t,ok,stamp,duration}
  const el=document.createElement('div')
  el.style.cssText='padding:24px 5px;text-align:center;font:22px Georgia;color:'+(ok?'#98ffe4':'#ffb593')
  el.textContent=t.name+' · '+name
  const sub=document.createElement('div')
  sub.style.cssText='font:bold 17px system-ui;margin-top:12px'
  sub.textContent=ok?'Caught!  ↶  Returned to '+t.name:'Missed · '+name+' still incoming'
  el.append(sub);cmd.replaceChildren(el)
  try{await Battle.sleep(duration+220)}finally{delete f.parry}
 }
 function draw(g){
  const a=F.current()?.parry
  if(!a)return
  const q=Math.min(1,(performance.now()-a.stamp)/a.duration)
  const p=F.center(a.t),v=F.center(a.u),t=q<.5?q*2:a.ok?2-2*q:1
  g.save()
  g.strokeStyle=a.ok?'#8effdf':'#ff8358';g.lineWidth=3
  for(let i=0;i<14;i++){
   const k=Math.max(0,Math.min(1,t+(q>.5&&a.ok?1:-1)*i*.02))
   g.globalAlpha=1-i/14;g.fillStyle=i?'#f6b545':'#fffacd'
   g.beginPath();g.arc(p.x+(v.x-p.x)*k,p.y+(v.y-p.y)*k,10-i*.6,0,Math.PI*2);g.fill()
  }
  if(q>.45){
   g.globalAlpha=1-q*.7
   for(let i=0;i<12;i++){
    const x=Math.cos(i*Math.PI/6),y=Math.sin(i*Math.PI/6),r=18+75*(q-.45)
    g.beginPath();g.moveTo(v.x+x*r,v.y+y*r);g.lineTo(v.x+x*(r+10),v.y+y*(r+10));g.stroke()
   }
  }
  g.restore()
 }
 return {cue,order,movement,timeline,parry,draw}
})()
