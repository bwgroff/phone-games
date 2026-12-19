// Run with Node. Load the same classic scripts as the arcade build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'../../games')
const scripts=[...fs.readFileSync(path.join(root,'fallow.html'),'utf8').matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]).filter(x=>!x.endsWith('harbor.js'))
global.window=global
global.addEventListener=()=>{}
global.document={addEventListener(){},getElementById(){},querySelector(){},querySelectorAll(){return []}}
global.localStorage={getItem(){},setItem(){}}
const code=scripts.map(f=>{
 const p=path.join(root,f)
 if(fs.existsSync(p))return fs.readFileSync(p,'utf8')
 // The local unbundled source tree stages the three summer scripts separately.
 const file=path.basename(p)
 if(!f.includes('/summer/'))throw Error(f)
 return fs.readFileSync(file==='reach.js'?path.join(__dirname,'../reach.js'):path.join(root,'../rpg',file),'utf8')
}).join('\n;\n')
async function test(assert){
 const L=CombatLab,F=FieldLab,D=Disciplines,X=Expedition
 let seed=12231;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const native={document,performance,requestAnimationFrame:global.requestAnimationFrame}
 const methods={partyTurn:Battle.partyTurn,canvasRect:Battle.canvasRect}
 let overlay,dom,tick,now=1000
 global.requestAnimationFrame=fn=>{tick=fn}
 global.performance={now:()=>now}
 function node(){
  return {style:{},children:[],setAttribute(k,v){this[k]=v},append(...items){this.children.push(...items)},
   setPointerCapture(){},remove(){this.gone=true},replaceChildren(...items){this.children=items},
   getBoundingClientRect:()=>({left:0,top:0,width:390,height:470}),
   attachShadow(){
    dom={}
    return {querySelector:s=>dom[s]??=node()}
   }}
 }
 const cmd=node()
 global.document={...document,body:{append(el){overlay=el}},getElementById:id=>id==='bcmd'?cmd:undefined,createElement:node}
 Battle.canvasRect=()=>({left:0,top:0})
 const event=(x=90,y=300)=>({clientX:x,clientY:y,pointerId:7,button:0,preventDefault(){}})
 const gesture=(el,travel,cancel=false)=>{
  el.onpointerdown(event())
  el.onpointermove(event(90+travel))
  if(cancel)el.onpointercancel(event())
  else el.onpointerup(event(90+travel))
 }
 // Identical speed gives exact schedules [10,20,30,...].
 const unit=(side,next)=>({side,next,spd:88,st:{}})
 const actor=unit('p',0)
 const tied=[unit('p',4),unit('e',4),unit('e',4),unit('e',4.05)]
 Battle.spaceTurns(tied,4)
 assert.deepEqual(tied.map(v=>TurnChart.stamp(v.next)),['4.1','4.2','4.3','4.4'])
 const times=v=>Initiative.forecast(v,actor,1,5)
 const foe=unit('e',10)
 Initiative.once(foe,16)
 assert.deepEqual(times(foe),[16,20,30,40,50])
 assert.deepEqual(times(unit('e',16)),[16,26,36,46,56])
 assert.deepEqual(times({...unit('e',10),st:{slow:3}}),[10,26,42,52,62])
 assert.deepEqual(times({...unit('p',10),st:{haste:4}}),[10,16,22,28,38])
 for(const sides of ['pe','ep','pp','ee']){
  for(const n of [0,1,2]){
   const x=unit(sides[0],2),y=unit(sides[1],7)
   const a={v:x,n,at:2+n*10},b={v:y,n,at:7+n*10}
   assert.equal(Initiative.transpose(actor,a,b),1.25)
   const xt=[2,12,22,32,42],yt=[7,17,27,37,47]
   ;[xt[n],yt[n]]=[yt[n],xt[n]]
   assert.deepEqual(times(x),xt);assert.deepEqual(times(y),yt)
   for(let i=0;i<5;i++){
    assert.equal(x.next,xt[i]);assert.equal(y.next,yt[i])
    Battle.advance(x,1);Battle.advance(y,1)
   }
  }
 }
 console.log('Single action, entire schedule, timed speed and all Transpose pairings passed')

 const base=L.config(),all=[]
 for(const id of Object.keys(base.builds)){
  const s=base.builds[id]
  for(const k of [...D.heroes[id].free,...D.branches(s).flatMap(r=>D.trees[r].flat())]){
   if(Trials.playable(k)){
    const c=Trials.settings(id+'/'+k)
    assert.ok(D.has(c.builds[id],k))
    assert.ok(D.spent(c.builds[id])<=12)
    all.push(c)
   }
  }
 }
 assert.ok(all.length>=45)
 let attacks=0,previews=0
 Battle.partyTurn=async function(u){
  const b=this.B,l=D.lab(),k=l.first
  assert.equal(u,b.party[0]);assert.ok(D.owns(u,k))
  if(Live.clock[k]){
   if(k==='dial'){
    const t=b.foes[0]
    const plans=Array.from({length:85},(_,i)=>Live.project(u,t,k,Live.strength(i)))
    assert.equal(plans[0].rate,.45);assert.ok(Math.abs(plans.at(-1).rate-.85)<1e-8)
    assert.ok(plans.slice(1).every((p,i)=>p.rate>plans[i].rate&&p.change.next>=plans[i].change.next))
    for(const p of plans)assert.ok(Math.abs(p.prior[1]-p.later[1])<1e-6)
   }
   for(const t of D.targets(D.skills[k],u)){
    const mp=u.mp,next=t.next
    const cancel=Live.timeline(u,k)
    dom['header button'].onclick()
    assert.equal(await cancel,null);assert.equal(u.mp,mp);assert.equal(t.next,next)
    assert.ok(!l.field.live&&overlay.gone)
   }
   const promise=Live.timeline(u,k),button=dom.section.children[1]||dom.section.children[0]
   const v=button.unit,mp=u.mp
   button.onpointerdown(event());button.onpointermove(event(190))
   const preview=l.field.live
   assert.equal(preview.t,v);assert.equal(preview.q,1)
   assert.equal(dom.nav.children.length,6)
   dom["header button"].onclick();assert.ok(l.field.live)
   button.onpointercancel(event(190))
   const rank=await promise
   assert.equal(u.mp,mp-D.cost(u,D.skills[k])+(D.owns(u,'memory')&&D.skills[k].healing?2:0))
   const predicted=Feedback.order(u,rank*(1-(u.quick||0)))
   Battle.advance(u,rank*(1-(u.quick||0)))
   assert.deepEqual(predicted.map(r=>r.v.name),Warnings.queue(7).map(r=>r.u.name))
   if(!v.ko){
    assert.ok(Math.abs(v.next-preview.change.next)<1e-6)
    assert.deepEqual(Warnings.queue().map(r=>r.u.name),preview.events.slice(0,6).map(r=>r.v.name))
   }
   previews++
  }else if(Live.blade[k]){
   if(k==='bladecatch'){
    const t=b.foes[0]
    assert.ok(Warnings.arm(t,'hunt',u))
    t.next=b.foes.at(-1).next+10
    const test=Live.bladeUI(u,k)
    assert.equal(l.field.live.t,b.foes.at(-1))
    dom.nav.children[1].onclick()
    assert.equal(l.field.live.t,t)
    dom.section.children[0].onpointerdown(event())
    dom['header button'].onclick()
    assert.ok(l.field.live)
    dom.section.children[0].onpointerdown(event())
    assert.equal((await test).hits,0)
    t.charge=null
   }
   const cancel=Live.bladeUI(u,k)
   dom['header button'].onclick();assert.equal(await cancel,null)
   const p=Live.bladeUI(u,k)
   const a=l.field.live
   for(let j=0;j<a.total;j++){
    if(a.type==='ring'){now+=1180*.76;tick()}
    if(a.type==='edge'){
     overlay.onpointerdown(event(310));overlay.onpointerup(event(360,300+[-50,0,50][a.cue]))
    }else dom.section.children[dom.section.children.length===1?0:Math.max(0,a.cue||0)].onpointerdown(event())
   }
   const r=await p
   assert.equal(r.hits,a.total,k)
   assert.ok(!l.field.live);attacks++
  }
  b.result='win';return 1
 }
 for(const c of all)await L.run(c)
 console.log(all.length,'live skill loadouts,',previews,'time forecasts,',attacks,'sword sequences passed')
 // Go through actual command dispatch with the simulated mode flag off.
 // Keep rendering, damage and audio out of this test of input routing.
 const hooks=Object.fromEntries(['renderTL','say','lunge','strike','setPose','castFx','clearCmd'].map(k=>[k,Battle[k]]))
 for(const k in hooks)Battle[k]=()=>({dmg:0})
 Battle.partyTurn=async function(u){
  const b=this.B,l=D.lab(),k=l.first
  b.fast=false;b.auto=false
  const before=u.mp
  assert.ok(Live.active(u,k),k)
  const cancel=Battle.doCmd(u,k)
  assert.ok(l.field.live,k)
  if(k==='transpose')overlay.children[0].children.slice(1).find(c=>!c.disabled).onclick()
  dom['header button'].onclick()
  assert.equal(await cancel,null)
  assert.equal(u.mp,before)
  const result=Battle.doCmd(u,k)
  const a=l.field.live
  if(k==='transpose'){
   const cards=overlay.children[0].children.slice(1)
   assert.equal(cards.length,12)
   const ally=cards.find(c=>c.unit!==u&&c.unit.side==='p'&&!c.disabled)
   ally.onclick()
   const enemy=cards.find(c=>c.unit.side==='e'&&!c.disabled)
   assert.ok(enemy)
   const x=ally.unit.next,y=enemy.unit.next
   const rows=Initiative.queue(u,1,12)
   const chart=TurnChart.model(u,rows)
   const {x:timeX}=TurnChart.layout(chart,b.W,b.H)
   assert.ok(rows.slice(1).every((e,i)=>e.at>rows[i].at))
   if(l.scenario==='switchback'){
    const original=b.units
    let swaps=0
    for(let i=0;i<12;i++)for(let j=i+1;j<12;j++){
     const x=rows[i],y=rows[j]
     const check=Initiative.previewSwap(u,x,y)
     assert.ok(check)
     const copies=new Map(original.map(v=>[v,{...v}]))
     b.units=original.map(v=>copies.get(v))
     const caster=copies.get(u)
     const cost=Initiative.transpose(caster,{...x,v:copies.get(x.v)},{...y,v:copies.get(y.v)})
     const actual=Initiative.queue(caster,cost,12)
     b.units=original
     assert.deepEqual(actual.map(e=>[e.v.name,e.at,e.sk]),check.rows.map(e=>[e.v.name,e.at,e.sk]))
     for(const [a,b] of [[x,y],[y,x]]){
      const moved=check.extended.find(e=>e.v===a.v&&e.original===a.n)
      const expected=b.at+(a.v===u?Math.abs(x.at-y.at)/2:0)
      assert.ok(Math.abs(moved.at-expected)<.101,[i,j,moved.at,expected].join(' '))
      if(a.sk)assert.equal(moved.sk,a.sk)
     }
     swaps++
    }
    assert.equal(swaps,66)
    console.log('All 66 timeline swaps matched their forecasts')
    for(const [other,slot] of [[1,7],[6,8]]){
     const moved=Initiative.previewSwap(u,rows[0],rows[other])
     const next=moved.rows.find(e=>e.v===u)
     assert.equal(moved.rows.indexOf(next),slot)
     assert.ok(timeX(next.at)>timeX(chart.nell))
     assert.ok(Math.abs(next.at-chart.nell-(rows[other].at-rows[0].at)/2)<1e-8)
    }
   }
   const plan=Initiative.previewSwap(u,rows[cards.indexOf(ally)],rows[cards.indexOf(enemy)])
   enemy.onpointerdown()
   assert.ok(dom.output.textContent.includes('ticks'))
   assert.equal(ally.unit.next,x);assert.equal(enemy.unit.next,y)
   enemy.onclick()
   const rank=await result
   assert.equal(rank,1+Math.abs(y-x)*.5/Battle.wait(u))
   assert.equal(rows[cards.indexOf(ally)].v.next,y);assert.equal(rows[cards.indexOf(enemy)].v.next,x)
   assert.deepEqual(plan.rows.map(e=>e.v.name),Initiative.queue(u,rank,12).map(e=>e.v.name))
   assert.deepEqual(plan.rows.map(e=>e.at),Initiative.queue(u,rank,12).map(e=>e.at))
  }else if(Live.clock[k])gesture(dom.section.children[0],100)
  else for(let i=0;i<a.total;i++){
   if(a.type==='ring'){now+=1180*.76;tick()}
   dom.section.children[dom.section.children.length===1?0:Math.max(0,a.cue)].onpointerdown(event())
  }
  assert.ok(await result>0,k)
  if(k==='bladecatch')assert.equal(a.t.charge,null)
  assert.ok(!l.field.live)
  b.fast=true;b.result='win'
  return 1
 }
 for(const c of all.filter(c=>Live.info(c.first)))await L.run(c)
 await L.run(Trials.settings('switchback'))
 // Let Battle.loop reschedule the actor itself. A preview must never
 // spend the active turn early, or insert another turn at release.
 for(const travel of [0,42,100]){
  let calls=0,due
  Battle.partyTurn=async function(u){
   const b=this.B,[nell,second]=b.party
   if(++calls===2){
    assert.equal(u,second)
    assert.ok(Math.abs(nell.next-due)<1e-8)
    b.result='win'
    return 1
   }
   assert.equal(u,nell)
   const stamp=nell.next
   const rate=.45+.4* Math.min(1,travel/84)
   due=stamp+Battle.wait(nell,rate)
   b.fast=false;b.auto=false
   const result=Battle.doCmd(u,'dial')
   const btn=dom.section.children[0]
   btn.onpointerdown(event());btn.onpointermove(event(90+travel))
   assert.equal(nell.next,stamp)
   btn.onpointerup(event(90+travel))
   const rank=await result
   assert.equal(nell.next,stamp)
   assert.ok(Math.abs(rank-rate)<1e-8)
   b.fast=true
   return rank
  }
  await L.run(Trials.settings('chronomancer/dial'))
  assert.equal(calls,2)
 }
 console.log('Dial tap, half and full pulls each scheduled one scaled recovery in Battle.loop')
 Object.assign(Battle,hooks)
 console.log('Live command routing, cancellation and release passed')
 Object.assign(Battle,methods);Object.assign(global,native)
 // Play the tactical objectives through the battle loop, with deterministic inputs.
 const old=Battle.autoAct
 Battle.autoAct=async function(u){
  const f=F.current(),l=D.lab(),b=Battle.B
  const action=l.scenario==='bell'&&l.actionCount?'duel':l.first
  if(Live.clock[action])return Live.commit(Live.project(u,D.enemy().find(e=>e.charge),action,1))
  if(action==='transpose')return Battle.doCmd(u,action,b.foes[0])
  if(action==='duel'||action==='bladecatch')return Battle.doCmd(u,action,D.enemy().find(e=>e.charge))
  if(action==='cleave'){
   const p=F.center(b.foes[0]);return F.resolve(F.plan('cleave',u,p,F.center(b.foes[3]),action))
  }
  if(action==='falsesun')return F.resolve(F.plan('sun',u,{x:45,y:150},null,action))
  if(action==='tonic'){
   const held={}
   Tactics.pour(u,F.center(u),held,b.party[0],0)
   Tactics.pour(u,F.center(u),held,b.party[1],1200)
   return F.resolve(Tactics.pour(u,F.center(u),held,b.party[1],2400))
  }
  throw Error(action)
 }
 for(const id of Object.keys(Trials.names)){
  const c=Trials.settings(id);c.grade=1
  const l=await L.run(c)
  assert.equal(l.history[0].result,'win',id+' '+l.message)
  console.log(id,l.message)
 }
 Battle.autoAct=old
 for(const mode of ['new','clock']){
  let wins=0,boss=0
  for(let i=0;i<30;i++){
   const l=await L.run(X.settings(mode))
   const last=l.history.at(-1)
   if(last.wave===7)boss++
   if(last.result==='win')wins++
  }
  console.log(mode,{runs:30,boss,wins})
 }
}
const timeout=setTimeout(()=>{throw Error('Live interaction did not resolve')},15000)
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearTimeout(timeout))
