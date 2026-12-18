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
 const r=CampaignRoster
 UI.toast=()=>{}
 Watch.start({},()=>{})
 assert.equal(DB.CHARS.mira.role,'Guardian')
 assert.equal(stats(Game.s.roster.mira).mhp,680)
 assert.equal(r.choosePassive('mira','resolve'),true)
 assert.equal(r.choosePassive('mira','bastion'),false)
 const saved=JSON.parse(JSON.stringify(Game.s))
 Watch.start({partyData:saved,veteran:true},()=>{})
 assert.equal(r.passiveName('mira'),'Resolve')
 const unit=id=>({id,side:'p',c:Game.s.roster[id],name:cname(id),hp:200,mhp:200,mp:15,mmp:30,atk:32,mag:19,def:12,mdef:10,spd:15,next:0,tr:{},st:{}})
 function setup(){
  const party=Game.s.party.map(unit),enemy={...unit('kael'),side:'e',c:null,E:DB.ENEMIES.crab,hp:5000,mhp:5000}
  Battle.B={fast:true,party,foes:[enemy],units:[...party,enemy],notes:0,turns:1,opts:{},reactions:0}
  return [party,enemy]
 }
 let [[g,t],e]=setup()
 await Battle.doCmd(g,'interpose',true)
 await Battle.strike(e,t,{phys:1})
 assert.equal(t.hp,200);assert.ok(g.hp<200);assert.equal(g.mp,16)
 await Battle.strike(e,t,{phys:1});assert.equal(g.mp,16)
 await Battle.turnStart(g);assert.ok(!g.st.cover)
 await Battle.strike(e,t,{phys:1});assert.ok(t.hp<200)
 Watch.start({},()=>{})
 assert.ok(r.choosePassive('mira','bastion'))
 const [[captain,lieutenant]]=setup()
 await perform(captain,'holdfast',true)
 assert.ok(captain.st.cover);assert.equal(lieutenant.st.ward,2)
 for(const i of [0,1,2,3]){healAll();assert.equal(await Watch.fight(i,true),'win')}
 Watch.start({pine:true},()=>{})
 newGame();joinChar('kael');Watch.bind(true)
 const [[linn,rook]]=setup()
 for(const p of [linn,rook]){
  assert.deepEqual(r.commands(p).map(c=>c[2]),['attack','defend','bag'])
  for(const cmd of ['signature','hush','group','prism','duel','sweep','bind'])assert.equal(await Battle.doCmd(p,cmd,true),null)
 }
 assert.ok(!r.unlockPassive('kael'))
 assert.ok(!r.teach('kael','point'))
 assert.ok(r.teach('kael','duel'))
 assert.ok(!r.teachPair('mirage'))
 assert.ok(r.unlockPassive('kael'));assert.ok(r.choosePassive('kael','sanctuary'))
 assert.equal(talent('kael'),1)
 assert.ok(r.teach('sera','prism'))
 joinChar('mira');joinChar('brann')
 assert.notEqual(stats(Game.s.roster.mira).mhp,680)
 assert.ok(r.teach('mira','haste'))
 for(const key of Object.keys(r.pairs)){
  assert.ok(r.teachPair(key));assert.ok(!r.teachPair(key))
  const [team,foe]=setup()
  const initiator=team.find(p=>r.cooperative(p).some(c=>c.key===key))
  const pair=r.cooperative(initiator).find(c=>c.key===key)
  const partner=pair.members.find(p=>p!==initiator)
  partner.ko=true;assert.equal(await r.together(initiator,key,foe),null);partner.ko=false
  assert.equal(await r.together(initiator,key,foe),1)
  assert.equal(partner.mp,12);assert.equal(initiator.mp,12)
 }
 Watch.start({pine:true,partyData:JSON.parse(JSON.stringify(Game.s))},()=>{})
 assert.deepEqual(skillList('kael').map(row=>row[3]),['duel'])
 assert.equal(r.passiveName('kael'),'Sanctuary')
 assert.equal(r.passiveName('mira'),undefined)
 assert.equal(r.cooperative(setup()[0][0]).length,3)
 const [advanced,target]=setup()
 assert.ok(!r.teach('kael','feint'))
 for(const cmd of ['point','cross','feint']){
  assert.ok(r.teach('kael',cmd))
  advanced[1].mp=30
  assert.equal(await perform(advanced[1],cmd,target),1)
 }
 const lab=still()
 assert.ok(r.unlockPassive('brann'))
 assert.ok(r.choosePassive('brann','catalyst'))
 assert.equal(brewCost('cinder',lab),87)
 const band={...r.cast,mira:{key:'minstrel',role:'musician',name:'Test musician',start:['tempo'],trained:true}}
 r.bind(band)
 assert.ok(r.choosePassive('mira','harmony'))
 assert.ok(!r.knows('mira','dial'))
 const [party]=setup()
 party[0].hp=100
 assert.equal(await perform(party[2],'tempo',true),1)
 assert.equal(party[0].hp,112)
 const practice=BattleLab,builds=practice.initial()
 practice.toggle('duelist',builds.duelist,'point')
 assert.deepEqual(builds.duelist.active,['duel','cross'])
 practice.prepareParty('duelist',builds)
 assert.deepEqual(skillList('kael').map(row=>row[3]),['duel','cross'])
 practice.toggle('duelist',builds.duelist,'feint')
 assert.deepEqual(builds.duelist.active,r.classes.duelist.order)
 for(const [role,[slot]] of Object.entries(practice.people)){
  const branch=builds[role]
  for(const [passive] of r.passives[role]){
   branch.passive=passive
   practice.prepareParty(role,builds)
   assert.equal(Game.s.party[0],slot)
   assert.ok(r.has({id:slot},passive))
   for(const key of branch.active)assert.ok(r.knows(slot,key))
   const result=await Battle.start(practice.foes,{...practice.encounter(),sim:true})
   assert.ok(['win','lose'].includes(result))
   assert.equal(Game.s.battles,0)
   assert.ok(Battle.B.turns<600)
  }
 }
 console.log('Guardian, skills, passives, saves, pairs and 16 practice builds passed.')
 const S=SwordLab,build=S.initial()
 // Drive prompt handlers with a virtual clock and fixed bottom-right strokes.
 {
  const native={document,performance,requestAnimationFrame:global.requestAnimationFrame,cancelAnimationFrame:global.cancelAnimationFrame,setTimeout,clearTimeout}
  const random=Math.random
  let now=0,next,frame
  const element=()=>({style:{setProperty(){}},dataset:{},setAttribute(){},setPointerCapture(){},children:[{},{},{}],click(){this.onclick()}})
  const nodes={},cells=Array.from({length:9},element),buttons=Array.from({length:3},element),pads=[element(),element()],notes=Array.from({length:8},element)
  const root={querySelector:x=>nodes[x]??=element(),querySelectorAll:x=>x.startsWith('article')?cells:x==='#cuts button'?pads:x==='#lane span'?notes:buttons}
  try{
   const cmd={replaceChildren(child){this.child=child}}
   global.document={getElementById:id=>id==='bcmd'?cmd:null,body:{append(){}},createElement:()=>({style:{},attachShadow:()=>root,remove(){}})}
   global.performance={now:()=>now}
   global.requestAnimationFrame=cb=>{frame=cb}
   global.cancelAnimationFrame=()=>{}
   global.setTimeout=cb=>{next=cb}
   global.clearTimeout=()=>{}
   Math.random=()=>.99
   for(const a of Object.values(S.skills).filter(a=>a.pattern)){
    const promise=S.drill(S.initial(),a.id,5,true)
    nodes['#go'].click()
    if(a.id==='deathblow')for(let i=0;i<6;i++)next()
    for(let i=0;i<a.pattern.length;i++){
     const mode=a.pattern[i]
     if(mode==='f'){
      now+=(i?960-i*24:1300)/1.5;frame()
      assert.equal(notes[i].className,'now')
      nodes['#lane'].onpointerdown({pointerId:1,clientX:50,clientY:50})
      nodes['#lane'].onpointerup({pointerId:1,clientX:20,clientY:20})
      continue
     }
     if(mode==='r'){now+=160;nodes['#power'].onpointerdown({isPrimary:true,preventDefault(){}});continue}
     if(mode==='p'){
      now+=({challenge:1450,reversal:1300,bladecatch:1150,perfectcounter:1400}[a.id]+178)*.84
      frame();assert.equal(nodes['#ring'].dataset.ready,'yes');nodes['#ring'].click();if(i<a.pattern.length-1)next();continue
     }
     if(mode==='a'){pads[i%2].onclick({detail:0});continue}
     if(mode==='c'||mode==='b')cells[8].click()
     if(mode==='t'||mode==='?'){now+=950;frame()}
     if(mode!=='c')buttons[2].click()
     if(i<a.pattern.length-1)next()
    }
    nodes['#back'].click()
    assert.equal((await promise).hits,a.pattern.length,a.id)
   }
   const miss=S.drill(S.initial(),'flurry',0,true)
   nodes['#go'].click();pads[0].onclick({detail:0});pads[0].onclick({detail:0})
   assert.equal(nodes.strong.textContent,'1 / 4')
   nodes['#back'].click();assert.equal((await miss).hits,1)
   const swipe=S.drill(S.initial(),'flurry',0,true)
   nodes['#go'].click()
   const cuts=nodes['#cuts']
   cuts.onpointerdown({pointerId:1,clientX:80,target:pads[0]})
   for(const x of [150,160,95,161,83])cuts.onpointermove({pointerId:1,clientX:x})
   cuts.onpointerup({pointerId:1});nodes['#back'].click()
   assert.equal((await swipe).hits,4)
   for(const wrong of [false,true]){
    const rng=[0,0,.45,0,.9,0]
    Math.random=()=>rng.shift()??.99
    const run=S.drill(S.initial(),'thousandcuts',0,true)
    nodes['#go'].click()
    for(let i=0;i<3;i++){
     now+=[980,1256,1232][i]/1.5;frame()
     assert.equal(buttons[i].className,'now')
     buttons[wrong&&i===1?0:i].onpointerdown({isPrimary:true,preventDefault(){}})
    }
    nodes['#back'].click();assert.equal((await run).hits,wrong?2:3)
   }
   Math.random=()=>.99
   for(const [time,dy] of [[1300,0],[500,30],[1660,30]]){
    const run=S.drill(S.initial(),'thousandcuts',0,true)
    nodes['#go'].click();now+=time/1.5;frame()
    nodes['#lane'].onpointerdown({pointerId:1,clientX:0,clientY:0})
    nodes['#lane'].onpointerup({pointerId:1,clientX:30,clientY:dy})
    now+=4000;frame();assert.equal(nodes.strong.textContent,'0 / 3')
    nodes['#back'].click();assert.equal((await run).hits,0)
   }
   const power=S.drill(S.initial(),'recklesscharge',0,true)
   nodes['#go'].click();now+=2001;frame()
   assert.equal(nodes.strong.textContent,'0 / 10')
   nodes['#back'].click();await power
   for(const jitter of [0,.5,.999]){
    let rolls=0
    Math.random=()=>rolls++<2?0:jitter
    const fake=S.drill(S.initial(),'perfectcounter',0,true)
    const duration=1400+jitter*180
    nodes['#go'].click();now+=duration*.65-351;frame()
    assert.equal(nodes['#ring'].dataset.ready,'no')
    now+=1;frame()
    assert.equal(nodes['#ring'].dataset.ready,'feint')
    now+=350;frame()
    assert.equal(nodes['#ring'].dataset.ready,'feint')
    now+=duration*.35+1;frame();next()
    for(let i=0;i<2;i++){now+=duration*(i ? .99 : .66);frame();assert.equal(nodes['#ring'].dataset.ready,'yes');nodes['#ring'].click();if(!i)next()}
    nodes['#back'].click();assert.equal((await fake).hits,3)
   }
   Math.random=()=>.99
   const previous=Battle.B
   Battle.B={fast:false,auto:false}
   const live=S.drill(S.initial(),'pierce',0)
   assert.equal(cmd.child.className,'inBattle')
   assert.ok(nodes['#go'].hidden&&nodes['#back'].hidden)
   cells[0].click()
   now+=320;next()
   assert.equal(cells[8].disabled,false)
   cells[8].click();next()
   assert.equal((await live).hits,1)
   Battle.B=previous
  }finally{Object.assign(global,native);Math.random=random}
 }
 S.choose(build,2,0,0)
 assert.equal(build.ranks[2],0)
 S.choose(build,0,2,1)
 assert.ok(S.has(build,'steadyhand')&&!S.has(build,'keeneye'))
 S.choose(build,0,4,0)
 assert.deepEqual(build.ranks,[4,4,0])
 assert.deepEqual(Array.from({length:9},(_,i)=>S.cap({ranks:[0,0,i]})),[0,1,1,2,2,3,3,4,5])
 builds.duelist={active:['duel'],passive:null}
 practice.prepareParty('duelist',builds)
 function spar(i=0,alt=0){
  const [[u,p],f]=setup()
  u.mp=u.mmp=100
  const s=S.initial()
  s.ranks=[0,0,0];s.ranks[i]=8
  for(const j of [2,4,6])s.forks[i+'-'+j]=alt
  Battle.B.opts.sword=s
  return [u,f,p]
 }
 for(const i of [0,1,2])for(const alt of [0,1]){
  spar(i,alt)
  for(const k of S.known(Battle.B.opts.sword,i)){
   if(!S.skills[k].mp)continue
   const [u,f]=spar(i,alt)
   f.charge={sk:'drill',t:2}
   assert.equal(await Battle.doCmd(u,k,f),1,k)
   if(k==='bladecatch'||k==='duel')assert.equal(f.charge,null)
   if(k==='perfectcounter'){
    await Battle.strike(f,u,{phys:1})
    assert.equal(u.hp,200);assert.ok(f.hp<5000)
   }
  }
 }
 {
  const [u,f,p]=spar(1,1)
  await Battle.doCmd(u,'challenge',f)
  await Battle.doCmd(u,'riposte',f)
  const before=u.mp
  await Battle.strike(f,p,{phys:1})
  assert.equal(p.hp,200);assert.ok(u.hp<200);assert.equal(u.mp,before+4)
  assert.equal(f.draw,1)
  await Battle.turnStart(u);assert.equal(u.stance,null)
 }
 {
  const [u,f]=spar(2)
  await Battle.doCmd(u,'rush',f);assert.equal(u.mom,2)
  await Battle.doCmd(u,'flurry',f);assert.equal(u.mom,3)
  await Battle.doCmd(u,'thousandcuts',f);assert.equal(u.mom,0)
 }
 for(const ranks of [[8,4,0],[0,8,4],[4,0,8],[4,4,4]])for(const solo of [true,false])for(const form of [0,1,2,3]){
  practice.prepareParty('duelist',builds)
  const result=await S.fight({...S.initial(),ranks,solo,form},{...practice.encounter(),sim:true})
  assert.ok(['win','lose'].includes(result))
  assert.ok(Battle.B.turns<600)
  assert.equal(Game.s.battles,0)
 }
 console.log('Sword drills, forks, counters, Momentum and 32 sparring sessions passed.')
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})
