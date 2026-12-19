// Shared touch surface for the initiative strip and live sword techniques.
// Only the action's commit step touches MP, health or the battle clock.
const Live=(()=>{
 const F=FieldLab,D=Disciplines
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const clock={
  dial:'Delay one action by 20–75%. Nell waits 45–85% of a turn. No damage.',
  drag:'The pending attack stays put. The next two gaps grow by 60%.',
  quickstep:'Advance only the next action. The following turn stays put.',
  stall:'Pull to the gold mark to cancel a charge. A short pull delays it.',
  deadhour:'Heavy hit. Push the whole schedule back up to 85%.',
  haste:'Shorten three gaps by 40%. The pending action stays put.',
  overclock:'Haste and +25% attack for three turns.',
  relay:'Move an ally’s entire schedule forward and restore 6 MP. On Nell, gain Haste.',
  rewind:'Restore the last hit, up to half the target’s HP.',
  unwind:'Remove ailments and restore 12% HP.',
  temporalanchor:'Let an ally survive one lethal hit.',
  age:'Break one enemy’s armor for three turns.',
  flashpoint:'Strike a foe and hasten Nell.',
  backlash:'Strike a foe and return the damage of Nell’s last hit.'
 }
 const blade={
  duel:['edge','Match three strokes. Two delay, three interrupt.'],
  pierce:['point','Hit the opening to pierce armor.'],
  disarm:['edge','Match two strokes to weaken attacks.'],
  expose:['point','Hit three openings to break armor.'],
  challenge:['ring','Parry once to provoke two attacks.'],
  reversal:['ring','Return the HP lost since your last action.'],
  bladecatch:['ring','Parry twice to turn a physical charge against its user.'],
  rush:['chain','Alternate sides twice for +2 Momentum.'],
  flurry:['chain','Alternate four times. A miss ends the chain.'],
  pursuit:['chain','Alternate three times. Chain kills into new targets.'],
  recklesscharge:['mash','Ten taps in two seconds. Leaves you exposed.']
 }
 const info=k=>k==='transpose'?'Timeline · '+D.skills.transpose.text:clock[k]?'Timeline · '+clock[k]:blade[k]?'Live · '+blade[k][1]:null
 const active=(u,k)=>F.current()&&!Battle.B.fast&&!Battle.B.auto&&!Game.auto&&!Game.opts?.assist&&D.owns(u,k)&&!D.blocked(u,D.skills[k])
 const icon=t=>({quake:'◆',hunt:'◎',rushline:'▲'})[t.charge?.sk]||''
 const short=t=>t.name.replace('Commander','Cmdr').replace('Brine Regent','Regent').replace('Scavenger','Claw')
 function plate(u,k){
  const b=Battle.B,f=F.current()||{},cmd=document.getElementById('bcmd')
  const el=document.createElement('div'),root=el.attachShadow({mode:'open'})
  cmd.replaceChildren(el);cmd.scrollTop=0
  el.style.cssText='display:block;height:100%;touch-action:none'
  root.innerHTML='<style>*{box-sizing:border-box}main{height:100%;display:flex;flex-direction:column;gap:4px;color:#f7ecca;font:14px system-ui;user-select:none;-webkit-user-select:none}header,nav,section{display:flex;align-items:stretch;gap:4px}header{align-items:center}strong{font:18px Georgia;color:#ffde9a}button{cursor:pointer;min-width:0;flex:1;border-radius:6px;background:#192f43;border:1px solid #59768b;color:inherit;min-height:44px;font:600 clamp(11px,3vw,14px) system-ui;touch-action:none;padding:2px}button[aria-pressed=true]{border-color:#ffda74;background:#654625}button:disabled{opacity:.4}button b,button small{display:block}button small{font-size:11px;color:#b5e6e3}header button{margin-left:auto;flex:none;padding:0 12px;background:#201e2f;color:#ffc596}section{flex:1}nav{min-height:44px;gap:2px}nav button{font-size:11px;overflow:hidden;padding:0;line-height:1.15}nav button[aria-disabled=true]{opacity:.68}em{font:600 13px system-ui;color:#97eddd}output{text-align:center;font:13px/1.15 system-ui;min-height:17px}i{height:5px;border-radius:4px;background:#30445d;display:block}i b{height:100%;display:block;background:#84e3da;border-radius:4px}button.hot{background:#72502b;border-color:#fbc872}button.foe{background:#452938;border-color:#a16771}button.chosen{background:#79522b;border-color:#ffdc89}</style><main><header><strong></strong><em></em><button>Cancel</button></header><nav></nav><output></output><i><b></b></i><section></section></main>'
  const q=s=>root.querySelector(s),title=q('strong'),out=q('output'),gauge=q('i b'),status=q('em'),bar=q('nav'),keys=q('section'),cancel=q('header button')
  title.textContent=D.skills[k].name
  const surface=document.createElement('div')
  surface.style.cssText='position:fixed;touch-action:none;z-index:212;cursor:crosshair;user-select:none;-webkit-user-select:none'
  const size=()=>{
   const r=Battle.canvasRect()
   Object.assign(surface.style,{left:r.left+'px',top:r.top+'px',width:b.W+'px',height:b.H+'px'})
  }
  size();document.body.append(surface)
  const abort=new AbortController()
  let resolve,closed=false
  const promise=new Promise(ok=>resolve=ok)
  function finish(v){
   if(closed)return
   closed=true;abort.abort();surface.remove();el.remove();delete f.live
   resolve(v)
  }
  cancel.onclick=()=>{if(!cancel.disabled)finish(null)}
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!cancel.disabled)finish(null)},{signal:abort.signal})
  window.addEventListener('resize',size,{signal:abort.signal})
  function button(row,label){
   const btn=document.createElement('button');btn.textContent=label;row.append(btn);return btn
  }
  const pos=e=>{const r=surface.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  function pick(e,list){
   const p=pos(e),d=t=>Math.hypot(F.center(t).x-p.x,F.center(t).y-p.y)
   const t=list.slice().sort((a,b)=>d(a)-d(b))[0]
   return t&&d(t)<Math.max(42,t.radius*1.65)?t:null
  }
  return {q,f,title,out,gauge,status,bar,keys,cancel,surface,button,pos,pick,finish,promise,get closed(){return closed}}
 }
 // The ordering is the engine's stable sort with the acting unit rescheduled.
 function project(u,t,k,q){
  const skill=D.skills[k],change=shift(u,t,k,q)
  const rate=k==='dial'?Initiative.dial(u,t,q).rate:skill.drill?.3+1.15*q:1
  const fast=k!=='dial'&&skill.drill&&q>=.9?.25:0
  const patches=new Map(),unit={next:change.next,st:{}}
  patches.set(t,unit)
  const self=t===u?unit:{st:{}}
  patches.set(u,self)
  const haste=(p,v,n)=>p.st.haste=Math.max(v.st.haste||0,n+Number(D.owns(u,'lasting'))+Number(v!==u))
  if(change.haste)haste(unit,t,k==='relay'?2:3)
  if(change.slow)unit.st.slow=Math.max(t.st.slow||0,3+Number(D.owns(u,'winter')))
  if(k==='unwind')unit.st.slow=0
  if(change.interrupt)unit.charge=null
  if(k==='flashpoint')haste(self,u,2)
  if(k==='quickstep'&&t===u)self.borrow=q*.5
  else if(k==='quickstep'||k==='dial')unit.correction=(t.correction||0)+t.next-change.next
  const recovery=rate*(1-fast)
  const events=Initiative.queue(u,recovery,8,patches).map(e=>({...e,tag:icon({charge:{sk:e.sk}})}))
  const prior=Initiative.forecast(t,u,1,3)
  const later=Initiative.forecast(t,u,recovery,3,unit)
  return {events,change,rate,recovery,q,t,k,u,prior,later}
 }
 const strength=distance=>.35+.65*clamp(distance/84)
 async function timeline(u,k){
  const a=D.skills[k],list=D.targets(a,u),ui=plate(u,k)
  const {bar,keys,out,gauge,status,surface,f,finish,button}=ui
  ui.q('nav').setAttribute('aria-label','Upcoming actions after casting')
  const start=Battle.alive().filter(v=>v!==u).sort((l,r)=>l.next-r.next)
  const first=list.find(t=>t.charge)||start.find(t=>list.includes(t))||list[0]
  let grab,view
  const controls=[]
  let lastOrder=''
  const detail=t=>{
   if(k==='rewind')return '+'+Math.min(t.mhp-t.hp,Math.round(Math.min(t.mhp*.5,Math.max(t.mhp*.08,t.lastLoss||0))))+' HP'
   if(k==='unwind')return '+'+Math.min(t.mhp-t.hp,Math.round(t.mhp*.12))+' HP'
   if(k==='temporalanchor')return t.lifeGuard?'Anchored':'Save at 1 HP'
   if(t.charge)return icon(t)+' '+DB.ESKILL[t.charge.sk].name
   return t.side==='e'?t.hp+' HP':t.hp+'/'+t.mhp
  }
  const cards=Array.from({length:6},()=>button(bar,''))
  function show(t,q){
   view=project(u,t,k,q)
   f.live={type:'clock',...view}
   const strip=document.getElementById('tl')
   const order=view.events.map(e=>e.v.side+(e.v.slot??e.v.id)+e.tag).join('/')+t.name
   if(strip&&grab&&order!==lastOrder){
    lastOrder=order
    const icons=new Map()
    for(const row of Battle.alive())if(row.side==='e')icons.set(row,row.icon??(row.icon=GFX.monster(row.E.tpl,row.E.pal,56).toDataURL()))
    for(const [i,node] of Array.from(strip.children).entries()){
     if(!i)continue // Slot zero is the current cast, never a forecast.
     const e=view.events[i-1];if(!e)continue
     const v=e.v
     node.className='turn'+(v.side==='e'?' enemy':'')
     node.title=v.name
     const img=node.querySelector('img')
     if(img)img.src=icons.get(v)||CombatLab.face(D.state(v).hero)
     node.querySelector('b')?.remove()
     if(e.tag){const mark=document.createElement('b');mark.textContent=e.tag;node.append(mark)}
     node.style.boxShadow=v===t?'inset 0 0 0 2px #ffca60':'none'
    }
   }
   const c=view.change
   status.textContent=a.drill?'Nell · '+Math.round(view.recovery*100)+'% turn':a.mp+' MP'
   gauge.style.width=q*100+'%';gauge.style.background=q>=.9?'#ffcd68':'#83e1da'
   if(k==='stall')ui.q('i').style.background='linear-gradient(to right,#30445d 70%,#ffc567 70%)'
   const steps=(c.next-t.next)/Battle.wait(t)
   const text=c.interrupt?'Interrupt':c.quick?'−'+Math.round(c.quick*100)+'% wait':Math.abs(steps)>.001?(steps>0?'+':'−')+Math.round(100*Math.abs(steps))+'% wait':detail(t)
   out.textContent=grab?short(t)+' · '+text+(a.drill?' · '+Math.round(100*q)+'% power':''):a.drill?'Tap for speed · Drag farther for power':'Hold to preview · Release to cast'
   if(k==='dial'){
    out.textContent=short(t)+' · Next only +'+Math.round(steps*100)+'%'+(grab?'':' · Drag for more')
   }else if(k==='quickstep')out.textContent='Next only · '+short(t)+' −'+Math.round((u===t?q*.5:-steps)*100)+'%'
   else if(k==='drag')out.textContent='After this attack · +60% wait × '+(2+Number(D.owns(u,'winter')))
   else if(c.haste)out.textContent='−40% between actions · '+(Number(D.owns(u,'lasting'))+(k==='relay'?2:3))+' gaps'
   else if(k==='relay'||k==='deadhour')out.textContent='Whole schedule · '+short(t)+' '+text
   cards.forEach((btn,i)=>{
    const e=view.events[i]
    btn.className=e.v===t?'chosen':e.v.side==='e'?'foe':''
    btn.textContent=''
    const index=document.createElement('small');index.textContent=(i+1)+' '+e.tag
    btn.append(index,e.v===u?'Nell ↻':short(e.v))
    btn.unit=e.v;btn.setAttribute('aria-disabled',String(!list.includes(e.v)))
   })
   controls.forEach(btn=>btn.setAttribute('aria-pressed',btn.unit===t))
  }
  const move=e=>{
   if(!grab||e.pointerId!==grab.id)return
   const d=Math.hypot(e.clientX-grab.x,e.clientY-grab.y)
   show(grab.t,a.drill?strength(d):1)
  }
  function bind(el){
   el.onpointerdown=e=>{
    if(grab||e.button!==0)return
    let t=el===surface?ui.pick(e,list):el.unit
    if(el===surface){
     const strip=document.getElementById('tl')
     const i=strip?Array.from(strip.children).findIndex(cell=>{
      const r=cell.getBoundingClientRect()
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
     }):-1
     if(i>=0)t=Warnings.queue()[i]?.u
    }
    if(!t||!list.includes(t))return
    e.preventDefault();el.setPointerCapture(e.pointerId)
    ui.cancel.disabled=true;ui.cancel.textContent='Casting'
    grab={id:e.pointerId,t,x:e.clientX,y:e.clientY};move(e)
   }
   el.onpointermove=move
   el.onpointerup=e=>{
    if(!grab||e.pointerId!==grab.id)return
    move(e);grab=null;finish(view)
   }
   el.onpointercancel=el.onlostpointercapture=e=>{if(grab?.id===e.pointerId){grab=null;finish(view)}}
   if(el!==surface)el.onclick=e=>{if(!e.detail&&list.includes(el.unit))finish(project(u,el.unit,k,1))}
  }
  for(const t of list){
   const btn=button(keys,short(t)),desc=document.createElement('small')
   desc.textContent=detail(t);btn.append(desc);btn.unit=t;controls.push(btn);bind(btn)
  }
  for(const btn of cards)bind(btn)
  bind(surface);show(first,a.drill?.35:1)
  const plan=await ui.promise
  if(!plan){Battle.renderTL();return null}
  return commit(plan)
 }
 async function commit({u,t,k,q,rate}){
  const a=D.skills[k]
  if(!D.owns(u,k)||D.blocked(u,a)||!D.targets(a,u).includes(t))return null
  Battle.clearCmd()
  u.mp-=D.cost(u,a)
  if(!Battle.B.fast){AUD.sfx('react');Battle.castFx(u,'holy');Battle.setPose(u,'cast',340)}
  const before=Feedback.order(u)
  await a.use(u,t,q)
  D.emit('after',u,t,a,q,'live')
  await Feedback.timeline(u,t,a,before,rate*(1-(u.quick||0)))
  return rate
 }
 function shift(u,t,k,q){
  const w=Battle.wait(t),now=u.next
  const result={next:t.next}
  if(k==='haste'||k==='overclock'||(k==='relay'&&t===u))result.haste=true
  if(k==='drag')result.slow=true
  if(k==='dial')result.next=Initiative.dial(u,t,q).next
  if(k==='quickstep'&&u!==t)result.next=Math.max(now,t.next-.8*q*w)
  if(k==='relay'&&u!==t)result.next=now
  if(k==='stall'&&q>=.7)result.interrupt=!!t.charge
  const lag=k==='deadhour'?.85*q:k==='stall'&&q<.7?.3:0
  if(lag)result.next=Math.min(t.next+w*lag*(t.E.boss?.55:1),Math.max(t.next,now+w*1.6))
  return result
 }
 // The two rows are a single strip in reading order. Each button refers
 // to a specific occurrence, not just the fighter whose portrait it shows.
 async function transpose(u){
  const a=D.skills.transpose,ui=plate(u,'transpose')
  const {bar,keys,out,status,button,surface,f}=ui
  const rows=Initiative.queue(u,1,12),cards=[]
  const strip=document.getElementById('tl')
  let first=null,locked=false
  ui.q('i').style.display='none'
  Object.assign(ui.q('main').style,{gap:'2px'})
  out.style.order='3'
  bar.style.flex=keys.style.flex='1'
  status.textContent='5 MP'
  const allowed=(x,y)=>Initiative.compatible(u,x,y)
  const fee=(x,y)=>Math.round((Initiative.transposeRate(u,x,y)-1)*100)
  const position=events=>events.findIndex(e=>e.v===u&&!e.n)
  const slot=i=>i<0?'12+':'#'+(i+1)
  const origin=position(rows)
  const portraitFor=v=>v.side==='p'?CombatLab.face(D.state(v).hero):v.icon??(v.icon=GFX.monster(v.E.tpl,v.E.pal,56).toDataURL())
  function caption(r){
   const plan=Initiative.previewSwap(u,first,r)
   const dest=position(plan.rows),extra=fee(first,r)
   f.live.wait={rate:plan.rate,extra}
   status.textContent='Nell +'+extra+'% wait'
   const where=dest===origin?'still '+slot(dest):slot(origin)+' → '+slot(dest)
   out.textContent='Nell’s next turn · '+where+' · '+(100+extra)+'% of normal wait'
   return plan
  }
  function hint(){
   if(f.live)delete f.live.wait
   status.textContent=first?'Nell’s extra wait':'5 MP'
   out.textContent=first?'Hold to preview Nell’s turn · Tap to swap':'Swap two turns · Nell waits half the gap longer'
  }
  const upper=()=>Array.from(strip?.children||[]).slice(1)
  const title=r=>short(r.v)+(r.sk?' · '+DB.ESKILL[r.sk].name:'')
  function refresh(){
   f.live={type:'swap',u,t:first?.v||u}
   hint()
   rows.forEach((r,i)=>{
    const b=cards[i],chosen=first===r
    const valid=first?allowed(first,r):rows.some(y=>allowed(r,y))
    b.disabled=!chosen&&!valid
    if(i===origin){
     b.style.opacity='1';b.style.borderColor='#74eee2';b.style.background='#114344'
    }
    b.className=chosen?'chosen':r.v.side==='e'?'foe':''
    b.setAttribute('aria-pressed',String(chosen))
    b.setAttribute('aria-label','Turn '+(i+1)+' '+title(r)+(first&&valid?' plus '+fee(first,r)+' percent wait':''))
    b.tag.textContent=i===origin?'Nell '+slot(i):chosen?'✓':first&&valid?'+'+fee(first,r)+'%':(i+1)+' '+(r.sk?icon(r)||'!':'')
    b.tag.style.color=chosen?'#ffdb82':first&&valid?'#87ffdf':'#fbe5b2'
   })
   upper().forEach((node,i)=>{
    node.style.opacity=cards[i]?.disabled?'.48':'1'
    if(rows[i]===first)node.style.boxShadow='inset 0 0 0 3px #ffda74'
    else if(!rows[i]?.sk)node.style.boxShadow='none'
   })
  }
  async function choose(r){
   if(locked||ui.closed||!r||cards[rows.indexOf(r)]?.disabled)return
   if(!first||first===r){first=first?null:r;refresh();return}
   if(!allowed(first,r))return
   locked=true;ui.cancel.disabled=true
   const plan=caption(r)
   f.live.other=r.v
   const motion=!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
   const ms=motion?620:0
   // Match each occurrence, including repeated actions by one fighter.
   // A swap can move Nell past several turns, or add time within one slot.
   const same=(a,b)=>a.v===b.v&&a.n===b.n
   const frames=cards.map(b=>{
    const {left,top}=b.getBoundingClientRect()
    return {left,top,src:b.face.src}
   })
   plan.rows.forEach((event,i)=>{
    const b=cards[i],j=rows.findIndex(e=>same(e,event)),v=event.v
    const nell=v===u&&!event.n,selected=same(event,first)||same(event,r)
    b.disabled=true;b.style.opacity='1'
    b.className=selected?'chosen':v.side==='e'?'foe':''
    b.style.background=nell?'#683927':''
    b.style.borderColor=nell?'#ffc474':''
    b.tag.textContent=slot(i)+' '+(event.sk?icon(v):'')
    b.tag.style.color=nell?'#ffc474':'#fff1cb'
    b.label.textContent=short(v)
    if(b.face.cloneNode)b.face.src=j<0?portraitFor(v):frames[j].src
    b.unit=v
    if(!b.animate)return
    const dx=j<0?56:frames[j].left-frames[i].left,dy=j<0?0:frames[j].top-frames[i].top
    b.style.position='relative';b.style.zIndex=nell?'5':selected?'3':'1'
    b.animate([{transform:'translate('+dx+'px,'+dy+'px)',opacity:j<0?0:1},
     {transform:'translate('+dx*.5+'px,'+(dy*.5+(nell||selected?-8:3))+'px) scale('+(nell?1.16:1)+')',filter:nell?'brightness(1.9)':'none'},
     {transform:'none',opacity:1}],{duration:ms,easing:'ease-in-out'})
   })
   f.live.wait.start=performance.now()
   f.live.wait.ms=ms
   if(!Battle.B.fast&&cards[0].animate)await Battle.sleep(ms+680)
   ui.finish([first,r])
  }
  rows.forEach((r,i)=>{
   const b=button(i<6?bar:keys,''),v=r.v
   b.style.cssText='display:grid;grid-template-rows:13px minmax(0,1fr) 13px;justify-items:center;overflow:hidden;min-height:44px;padding:0;line-height:1;font-size:11px'
   const tag=b.tag=document.createElement('b'),img=document.createElement('img'),name=document.createElement('span')
   img.style.cssText='height:100%;max-width:100%;object-fit:contain;image-rendering:pixelated'
   b.face=img;b.label=name
   if(!Battle.B.fast&&img.cloneNode)img.src=portraitFor(v)
   name.textContent=short(v);name.style.cssText='max-width:100%;white-space:nowrap;text-overflow:ellipsis;overflow:hidden'
   b.append(tag,img,name)
   b.onpointerdown=b.onpointerenter=()=>{
    if(!locked&&first&&allowed(first,r))caption(r)
   }
   b.onpointerleave=b.onpointercancel=()=>{if(!locked)hint()}
   b.unit=v;b.onclick=()=>choose(r);cards.push(b)
  })
  surface.onpointerdown=e=>{
   if(e.button!==0)return
   const i=upper().findIndex(node=>{
    const b=node.getBoundingClientRect()
    return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom
   })
   if(i>=0){e.preventDefault();choose(rows[i])}
  }
  refresh()
  const pair=await ui.promise
  Battle.renderTL()
  if(!pair)return null
  const [x,y]=pair
  u.mp-=D.cost(u,a)
  Battle.clearCmd()
  const rate=Initiative.transpose(u,x,y)
  D.emit('after',u,x.v,a,1,'live')
  if(!Battle.B.fast){AUD.sfx('react');Battle.castFx(u,'holy')}
  return rate
 }

 const symbols=['╱','━','╲']
 const slash=(dx,dy)=>Math.abs(dy)<Math.abs(dx)*.48?1:dx*dy<0?0:2
 const charged=t=>t.charge&&DB.ESKILL[t.charge.sk]?.phys
 function opening(t,i){
  const p=F.center(t)
  return {x:clamp(p.x+[-24,24,0][i],25,Battle.B.W-25),y:clamp(p.y+(i===2?19:-14),74,Battle.B.H-26)}
 }
 function bladeUI(u,k,fixed){
  const list=D.enemy().filter(v=>k!=='bladecatch'||charged(v))
  if(!list.length)return Promise.resolve(null)
  const ui=plate(u,k),{button,keys,bar,status,out,surface,finish,f}=ui
  const [type]=blade[k],total=D.skills[k].pattern.length
  if(k==='bladecatch')list.sort((x,y)=>x.next-y.next)
  const t=fixed||list.find(charged)||list.slice().sort((a,b)=>a.hp-b.hp)[0]
  const a=f.live={type,t,u,k,hits:0,index:0,total,phase:0,trail:null,seq:[]}
  const n=type==='edge'||type==='point'?3:type==='chain'?2:1
  for(let i=0;i<total;i++){
   let value=Math.floor(Math.random()*3)
   if(type==='point'&&i&&value===a.seq[i-1])value=(value+1)%3
   a.seq.push(value)
  }
  const duration=(type==='ring'?1180:type==='mash'?2000:type==='chain'?880:1300)*(D.owns(u,'steadyhand')?1.25:1)
  let at=0,locked=false,last=-1,held=null
  const btns=[],targets=[]
  const now=()=>performance.now()
  function refresh(){
   a.cue=type==='chain'?(last<0?-1:1-last):a.seq[a.index]
   status.textContent=a.hits+' / '+total
   out.textContent=type==='ring'?'◎':type==='mash'?'✦':type==='chain'?(a.cue<0?'◀　▶':a.cue?'▶':'◀'):type==='point'?['↖','↗','↓'][a.cue]:symbols[a.cue]
   if(type==='ring'){
    const target=a.t.charge?.zone?Warnings.shape(a.t)?.targets.map(v=>v.name).join(' + '):''
    const move=DB.ESKILL[a.t.charge?.sk]?.name
    out.textContent=a.feedback||(move?move+' → '+(target||'clear'):'Tap when the rings meet')
   }
   btns.forEach((b,i)=>b.className=(type==='chain'&&(a.cue<0||i===a.cue))||type==='point'&&a.cue===i?'hot':'')
   for(const b of targets){b.className=b.unit===a.t?'chosen':'foe';b.disabled=locked||!!fixed}
  }
  function lock(){
   if(locked)return
   locked=true;ui.cancel.disabled=true
   if(!at)at=now()
   refresh()
  }
  const end=()=>finish({t:a.t,hits:a.hits,total})
  function answer(v,miss=false){
   if(ui.closed)return
   lock()
   const stamp=now(),phase=(stamp-at)/duration
   const ok=!miss&&phase<=1&&(type==='ring'?Math.abs(phase-.76)<=.155:type==='mash'||(type==='chain'?v!==last:v===a.cue))
   a.flash=stamp;a.good=ok
   if(type==='ring')a.feedback=ok?'✓  Parried':phase<.605?'Too early':'Too late'
   if(ok){a.hits++;last=v}
   AUD.sfx(ok?'cursor':'cancel')
   if(type==='mash'){if(a.hits===total||phase>=1)end();return}
   if(!ok&&k==='flurry'){end();return}
   if(++a.index>=total){end();return}
   at=stamp;a.phase=0;refresh()
  }
  function select(v){
   if(locked||fixed)return
   a.t=v;at=type==='ring'?now():0;a.phase=0;refresh()
  }
  for(const v of list){
   const b=button(bar,short(v)),sub=document.createElement('small')
   sub.textContent=k==='bladecatch'?icon(v)+' '+DB.ESKILL[v.charge.sk].name:icon(v)+' '+v.hp+' HP';b.append(sub);b.unit=v
   b.onclick=()=>select(v);targets.push(b)
  }
  const caps=type==='edge'?symbols:type==='point'?['↖','↗','↓']:type==='chain'?['◀','▶']:type==='ring'?['◎']:['✦']
  for(let i=0;i<n;i++){
   const btn=button(keys,caps[i]);btn.style.font='bold 29px/1 system-ui'
   btn.setAttribute('aria-label',type==='ring'?'Parry':type==='mash'?'Strike':caps[i])
   btn.onpointerdown=e=>{if(e.button===0){e.preventDefault();answer(i)}}
   btn.onclick=e=>{if(!e.detail)answer(i)}
   btns.push(btn)
  }
  surface.onpointerdown=e=>{
   if(held||e.button!==0)return
   e.preventDefault()
   const p=ui.pos(e),v=ui.pick(e,list)
   if(type==='point'){
    const mark=opening(a.t,a.cue)
    if(Math.hypot(p.x-mark.x,p.y-mark.y)<=27)return answer(a.cue)
   }
   if(!locked&&!fixed&&v&&v!==a.t&&type!=='edge'){select(v);return}
   if(type==='edge'){
    surface.setPointerCapture(e.pointerId)
    held={id:e.pointerId,p};a.trail=[p,p];return
   }
   if(type==='chain')answer(p.x<F.center(a.t).x?0:1)
   else answer(0,type==='point')
  }
  surface.onpointermove=e=>{
   if(e.pointerId!==held?.id)return
   const p=ui.pos(e)
   if(Math.hypot(p.x-held.p.x,p.y-held.p.y)>15){held.swipe=true;lock()}
   a.trail=[held.p,p]
  }
  surface.onpointerup=e=>{
   if(e.pointerId!==held?.id)return
   const p=ui.pos(e),dx=p.x-held.p.x,dy=p.y-held.p.y
   const swipe=held.swipe
   held=null;a.trail=null
   if(Math.hypot(dx,dy)>15)answer(slash(dx,dy))
   else if(swipe)answer(-1,true)
   else{const v=ui.pick(e,list);if(v)select(v)}
  }
  surface.onpointercancel=surface.onlostpointercapture=e=>{if(e.pointerId===held?.id){const swipe=held.swipe;held=null;a.trail=null;if(swipe)answer(-1,true)}}
  function tick(){
   if(ui.closed)return
   if(at){
    a.phase=clamp((now()-at)/duration)
    if(a.phase>=1){
     if(type==='mash')return end()
     if(!locked&&type==='ring'){at=now();a.phase=0}
     else answer(-1,true)
    }
   }
   ui.gauge.style.width=(type==='mash'?a.hits/total:1-a.phase)*100+'%'
   if(type==='ring'){
    const cue=Math.abs(a.phase-.76)<=.155
    btns[0].className=cue?'hot':''
    btns[0].textContent=cue?'PARRY':'◎'
    if(a.feedback&&now()-a.flash>370){a.feedback=null;refresh()}
   }
   requestAnimationFrame(tick)
  }
  if(type==='ring')at=now()
  refresh();tick()
  return ui.promise
 }
 function draw(g){
  const a=F.current()?.live
  if(!a)return
  const p=F.center(a.t),gold='#ffcf70',mint='#72f2ce',red='#ff967d',ink='#0b1425'
  g.save();g.lineCap='round'
  const line=(v,w,color,width)=>{
   g.beginPath();g.moveTo(v.x,v.y);g.lineTo(w.x,w.y);g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  const ring=(v,r,color,width,fill)=>{
   g.beginPath();g.arc(v.x,v.y,r,0,Math.PI*2)
   if(fill){g.fillStyle=fill;g.fill()}
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  const glow=a.flash&&performance.now()-a.flash<140?(a.good?mint:red):gold
  const r=a.t.radius+7
  ring(p,r,ink,5);ring(p,r,glow,2)
  if(a.type==='swap'){
   // Portrait order alone cannot show a longer wait within the same slot.
   if(a.wait){
    const {rate,extra,start,ms}=a.wait
    const q=ms?clamp((performance.now()-start)/ms):1
    const x=24,y=Battle.B.H-35,w=Battle.B.W-2*x
    const normal=w/rate,added=(w-normal)*(1-(1-q)**3)
    g.save()
    g.fillStyle='#061224f5';g.fillRect(x-12,y-31,w+24,56)
    g.font='bold 14px system-ui';g.textAlign='left'
    g.fillStyle=mint;g.fillText('Nell · normal wait',x,y-10)
    g.textAlign='right';g.fillStyle=gold;g.fillText('+'+extra+'% extra',x+w,y-10)
    g.fillStyle='#354258';g.fillRect(x,y,w,10)
    g.fillStyle=mint;g.fillRect(x,y,normal,10)
    g.fillStyle=gold;g.fillRect(x+normal,y,added,10)
    g.fillStyle='#fff';g.fillRect(x+normal-1,y-3,2,16)
    ring({x:x+normal+added,y:y+5},6,gold,ink)
    g.restore()
   }
   if(a.other){
    const end=F.center(a.other)
    line(p,end,ink,6);line(p,end,mint,2);ring(end,a.other.radius+7,mint,3)
   }
  }else if(a.type==='clock'){
   if(['dial','quickstep','drag','haste','relay','deadhour','overclock'].includes(a.k)){
    // Three actions, evenly scaled in time. Hollow marks show the
    // original schedule. Colored marks show the proposed schedule.
    const left=18,y=Battle.B.H-30,w=Battle.B.W-36
    const span=Math.max(1,...a.later,...a.prior)-a.u.next
    const x=time=>left+12+(w-24)*(time-a.u.next)/span
    g.fillStyle='#061224ee';g.fillRect(left-6,y-18,w+12,36)
    for(const dy of [-7,7])line({x:left,y:y+dy},{x:left+w,y:y+dy},'#476177',1)
    a.prior.forEach((time,i)=>{
     const from={x:x(time),y:y-7},to={x:x(a.later[i]),y:y+7}
     line(from,to,'#a6bbce',1.5)
     ring(from,4,'#adc0cd',1.5,ink)
     const color=to.x===from.x?'#b6c8d9':to.x>from.x?red:mint
     ring(to,5,ink,1,color)
    })
   }
   const color=a.t.side==='e'?red:mint,sign=a.t.side==='e'?1:-1
   const v=F.center(a.u)
   line(v,p,color+'66',2)
   for(let i=0;i<24;i++){
    const angle=i*Math.PI/12,x=Math.cos(angle),y=Math.sin(angle)
    line({x:p.x+x*(r+2),y:p.y+y*(r+2)},{x:p.x+x*(r+(i%3?5:9)),y:p.y+y*(r+(i%3?5:9))},i/24<a.q?color:'#6d7c8c',2)
   }
   const theta=sign*a.q*5.3
   line(p,{x:p.x+Math.sin(theta)*r*.85,y:p.y-Math.cos(theta)*r*.85},color,3)
   ring(p,3,ink,1,gold)
  }else if(a.type==='point'){
   const v=opening(a.t,a.cue)
   ring(v,17,ink,5,'#091628ce');ring(v,17,mint,2);ring(v,8,gold,2);ring(v,3,gold,2,gold)
  }else if(a.type==='edge'){
   const v={x:p.x,y:Math.max(70,p.y-r-24)}
   ring(v,20,glow,2,ink)
   const dy=[14,0,-14][a.cue],dx=dy?11:15
   line({x:v.x-dx,y:v.y+dy},{x:v.x+dx,y:v.y-dy},glow,4)
   if(a.trail){line(...a.trail,ink,7);line(...a.trail,mint,4)}
  }else if(a.type==='ring'){
   const ok=Math.abs(a.phase-.76)<=.155
   const victim=a.t.charge?.zone&&Warnings.shape(a.t)?.targets[0]
   if(victim){
    const dest=F.center(victim)
    g.setLineDash([4,7]);line(p,dest,'#ffbf80',2);g.setLineDash([])
   }
   ring(p,r+(.76-a.phase)*55,ok?gold:'#abdce9',ok?5:2)
   if(a.flash&&performance.now()-a.flash<320){
    const progress=(performance.now()-a.flash)/320
    g.globalAlpha=1-progress
    ring(p,r+progress*28,a.good?mint:red,5)
   }
  }else if(a.type==='chain'){
   for(const d of [-1,1])if(a.cue<0||a.cue===(d+1)/2){
    const x=clamp(p.x+(r+8)*d,10,Battle.B.W-10)
    for(const yy of [-8,8])line({x:x-d*7,y:p.y+yy},{x,y:p.y},gold,4)
   }
  }else if(a.type==='mash'){
   for(let i=0;i<a.total;i++){
    const th=i*Math.PI*2/a.total
    ring({x:p.x+Math.sin(th)*r,y:p.y-Math.cos(th)*r},4,ink,1,i<a.hits?mint:'#636878')
   }
  }
  g.restore()
 }
 return {transpose,clock,blade,active,info,shift,strength,project,commit,timeline,bladeUI,slash,draw}
})()
