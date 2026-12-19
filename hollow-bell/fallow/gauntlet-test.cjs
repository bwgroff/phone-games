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
 const L=CombatLab,F=FieldLab,X=Expedition,D=Disciplines
 let seed=123
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const c=X.settings('new'),l=L.prepare(c)
 c.builds.alchemist.forks["0-6"]=1
 
 const {form,opts}=X.waveData(c,l,true,6,L.encounter)
 const player=Battle.partyTurn
 Battle.partyTurn=async function(){
  const b=this.B,[o,li,r,g]=b.party,[a,guard,h,caller]=b.foes
  const plan=(u,key,t,held)=>F.plan(F.moves[key][0],u,F.center(t),null,key,held)
  assert.equal(caller.charge.sk,'quake')
  assert.ok(Tactics.guarded(a))
  const hit=plan(o,'scatterbomb',a,{start:F.center(guard)})
  assert.equal(hit.points.length,3)
  assert.ok(hit.hits.length>=2)
  const stock=o.stock.scatterbomb
  await F.resolve(hit)
  assert.equal(o.stock.scatterbomb,stock-1)
  await F.resolve(plan(o,'thunderflask',caller))
  assert.equal(caller.charge,null)
  const p=F.center(li)
  const flash=F.plan('sun',li,F.center(h),null,'falsesun')
  assert.equal(flash.r,0)
  assert.equal(flash.hits[0].t,h)
  assert.ok(Warnings.arm(h,'hunt',r))
  assert.ok(Warnings.shape(h).targets.includes(r))
  const risky=F.plan('sun',li,F.center(g),null,'falsesun')
  assert.ok(risky.risk.includes(g))
  assert.ok(Warnings.shape(h,risky).targets.includes(g))
  assert.ok(Warnings.shape(h).targets.includes(r))
  const sun=F.plan('sun',li,{x:36,y:180},null,'falsesun')
  assert.equal(Warnings.shape(h,sun).targets.length,0)
  await F.resolve(sun)
  assert.deepEqual(F.center(li),p)
  assert.equal(Warnings.shape(h).targets.length,0)
  assert.ok(Warnings.shape(h).lured&&sun.hits[0].t.st.blind)
  const strong=F.plan('ward',g,{x:b.W*.944,y:p.y},null,'rampart')
  const wide=F.plan('ward',g,{x:b.W*.73,y:p.y},null,'rampart')
  assert.ok(strong.hits.length<wide.hits.length)
  await F.resolve(wide);assert.ok(r.barrier>0)
  li.hp-=120;g.hp-=220
  const held={}
  Tactics.pour(o,p,held,li,0)
  Tactics.pour(o,p,held,g,400)
  assert.equal(li.hp,li.mhp-57)
  Tactics.pour(o,p,held,li,800)
  Tactics.pour(o,p,held,g,1200)
  const heal=Tactics.pour(o,p,held,g,3000)
  assert.equal(g.hp,g.mhp-30)
  assert.deepEqual(heal.hits.map(h=>h.damage),[120,190])
  await F.resolve(heal)
  assert.equal(li.hp,li.mhp);assert.equal(g.hp,g.mhp-30)
  D.state(o).forks['0-4']=1
  o.stock.mine=1
  await F.resolve(plan(o,'mine',caller))
  const hp=caller.hp
  await Battle.turnStart(caller)
  assert.ok(caller.hp<hp);assert.equal(l.field.marks.length,0)
  b.result='win';return 1
 }
 await Battle.start(form,opts)
 Battle.partyTurn=player
 l.carry.kael={hp:20,mhp:400,mp:0,mmp:25,stock:{cinderbomb:2},progress:{cinderbomb:43}}
 const p=X.checkpoint(c,l,3)
 X.use(l,'kael','potion');assert.ok(l.carry.kael.hp>20)
 assert.equal(Game.s.inv.potion,2)
 l.carry.kael.stock.cinderbomb--
 X.restore(l,p);assert.equal(Game.s.inv.potion,3)
 assert.deepEqual(l.carry,p.carry)
 l.carry.kael.stock.cinderbomb--
 assert.equal(p.carry.kael.stock.cinderbomb,2)
 const counts={}
 for(const a of Object.values(D.skills))if(a.mp){
  const label=Tactics.description(a).split(' · ')[0]
  counts[label]=(counts[label]||0)+1
 }
 console.log('Active techniques',counts)
 let wins=0,reached=0,potions=0
 for(const grade of [.35,.7,1])for(let i=0;i<30;i++){
  const trial=await L.run({...X.settings("new"),grade})
  const final=trial.history.at(-1)
  assert.ok(trial.history.every(r=>r.turns<600))
  if(final.wave===7){reached++;potions+=trial.history[5].potions}
  if(final.result==='win'){assert.equal(final.wave,7);wins++}
 }
 assert.ok(wins>0&&reached>0)
 console.log({runs:90,reached,wins,potionsAtBoss:potions/reached})
 // Check the campaign adapter using story skills, stats and enemy definitions.
 Battle.B=null
 Watch.start({},()=>{})
 for(const [boss,form] of [[true,['breakshell']],[false,['crab','eel']]]){
  healAll()
  const result=await Battle.start(form,{sim:true,boss,spatial:{story:true,index:0},practice:true})
  assert.equal(result,'win')
 }
 Watch.start({pine:true},()=>{});newGame();joinChar('kael');Watch.bind(true)
 const rook=Game.s.roster.kael,before=stats(rook).atk
 rook.equip.relic='pinegrip';assert.equal(stats(rook).atk,before+4)
 assert.ok(!CampaignRoster.knows('sera','prism'))
 await Battle.start(['white','brown','grey'],{sim:true,boss:true,spatial:{story:true,index:2},practice:true})
 assert.ok(Battle.B.turns<600)
 console.log('Stock, retries, shared healing, wards, movement, mines, warnings and story fights passed.')
 // Exercise the interactive camp loop including a page reload and defeat.
 const native={document,localStorage},memory=new Map(),original=Battle.start
 global.localStorage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
 let firstExit=false,saved=false,failure=false,retry=false,visits=0
 global.document={...document,body:{append(){}},createElement(){
  return {style:{},remove(){},attachShadow(){
   const root=new EventTarget()
   queueMicrotask(()=>{
    // ShadowRoot is an EventTarget. Calling an expando onclick directly
    // would mask a missing event listener in the browser.
    const click=(id,dataset={})=>{
     const selector=dataset.gear?'data-gear="'+dataset.gear+'"':'id="'+id+'"'
     assert.ok(root.innerHTML.includes('<button '+selector))
     const e=new Event('click',{bubbles:true,composed:true})
     Object.defineProperty(e,'target',{value:{id,dataset}})
     root.dispatchEvent(e)
    }
    if(!firstExit){
     assert.match(root.innerHTML,/The tidal flats/)
     firstExit=true;click('leave');return
    }
    assert.ok(++visits<15)
    if(root.innerHTML.includes('Defeated at')){retry=true;click('go');return}
    if(root.innerHTML.includes('2 / 7')&&!saved){saved=true;click('leave');return}
    if(root.innerHTML.includes('4 / 7')){
     click('',{gear:'charm'})
     assert.match(root.innerHTML,/aria-pressed="true"/)
    }
    click('go')
   })
   return root
  }}
 }}
 Battle.start=async function(form,opts){
  const {wave,lab}=opts
  if(wave===2)assert.equal(lab.carry.kael.hp,377)
  if(wave===5&&!failure)failure=true
  if(wave>=4)assert.equal(lab.gear,'charm')
  this.B={opts,fast:true,result:failure&&!retry?'lose':'win',turns:8,party:Object.keys(lab.members).map(id=>({id,side:'p',hp:377,mhp:400,mp:19,mmp:32,ko:false}))}
  return this.B.result
 }
 const exit=await L.run(X.settings('new'),false)
 assert.equal(exit.history.length,0)
 const flats=X.settings('resume')
 assert.equal(flats.resume.wave,1)
 const stop=await L.run(flats,false)
 assert.equal(stop.history.length,1)
 firstExit=false
 const separate=await L.run(X.settings('clock'),false)
 assert.equal(separate.history.length,0)
 assert.equal(X.settings('resume-clock').resume.wave,1)
 const restart=X.settings('resume')
 assert.equal(restart.resume.wave,2)
 const end=await L.run(restart,false)
 assert.ok(retry)
 assert.equal(end.history.length,7)
 assert.equal(X.settings('resume'),null)
 assert.equal(X.settings('resume-clock').resume.wave,1)
 Object.assign(global,native);Battle.start=original
 console.log('Camp UI, exit, resume, equipment, defeat, retry and completion passed.')
}
const timeout=setTimeout(()=>{throw Error('Gauntlet event did not resolve')},15000)
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearTimeout(timeout))
