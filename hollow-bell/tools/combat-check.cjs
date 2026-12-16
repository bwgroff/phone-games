// Exercise the real combat logic and timed inputs without a display.
const fs=require('node:fs'),path=require('node:path')
const id=process.argv[2]||'years'
if(!/^[a-z0-9-]+$/.test(id))throw Error('campaign')
const read=file=>fs.readFileSync(path.join(__dirname,'../..',file+'.js'),'utf8')
global.window=global;global.addEventListener=()=>{}
global.document={addEventListener(){},getElementById(){},querySelector(){},querySelectorAll(){return []}}
const saves=new Map()
global.localStorage={getItem:k=>saves.get(k),setItem:(k,v)=>saves.set(k,v)}
global.location={search:'?campaign='+id}
const files=['gfx','sprite3d','people','pixels','data','mini','battle','menu'].map(k=>'rpg/'+k)
files.push('hollow-bell/scenes','hollow-bell/quarters','hollow-bell/vale','hollow-bell/campaigns/'+id,'hollow-bell/reach','hollow-bell/campaign')
const src=files.map(read).join('\n;\n')
new Function('require',src+'\n;('+check.toString()+')()')(require)
async function check(){
 const assert=require('node:assert/strict')
 Game.auto=true
 prepare()
 const l=still()
 assert.equal(l.stock.cinder,3)
 l.stock.cinder=0;l.focus='cinder'
 const walk=n=>{while(n--)brewStep()}
 walk(107);assert.equal(l.stock.cinder,0)
 l.focus='balm';walk(2);assert.equal(l.stock.balm,1)
 l.focus='cinder';walk(1);assert.equal(l.stock.cinder,1)
 l.path='ember';walk(72);assert.equal(l.stock.cinder,2)
 l.master='quick';walk(48);assert.equal(l.stock.cinder,3)
 l.stock.tea=1
 UI.toast=AUD.sfx=()=>{}
 const c=Game.s.roster.sera
 UI.choose=async()=>c.id
 await Menu.drink('balm');assert.equal(l.stock.balm,1)
 c.hp=1;await Menu.drink('balm');assert.equal(c.hp,91)
 await Menu.drink('tea');assert(c.ironTea);assert.equal(l.stock.tea,0)
 assert(saveGame());assert(loadGame())
 Battle.loop=()=>{}
 const fight=()=>Battle.start(['ironmaw'],{sim:true,boss:true})
 await fight()
 const team=Battle.B.party,orin=team.find(p=>p.id==='brann'),linn=team.find(p=>p.id==='sera'),foe=Battle.B.foes[0]
 assert.equal(linn.st.ward,3)
 Math.random=()=>.5
 for(const mag of [1,25,100]){
  orin.mag=mag
  const hp=foe.hp
  await brewCommand(orin,{key:'cinder',target:foe})
  assert.equal(hp-foe.hp,153)
 }
 assert.equal(await brewCommand(orin,{key:'cinder',target:foe}),null)
 assert.equal(still().stock.cinder,0)
 foe.st.ward=3;foe.mdef=100
 const hit=await Battle.strike(linn,foe,trialAttack('prism',6,linn))
 assert.equal(hit.dmg,Math.round(77*(linn.mag+10)/10))
 await fight();assert(!Battle.B.party.find(p=>p.id==='sera').st.ward)
 // Check the actual level gate and the level-up message for every skill.
 joinChar('mira')
 for(const id of Game.s.party){
  const c=Game.s.roster[id]
  for(const [name,,,key,req] of lessons[id]){
   while(c.lv<req-1)levelUp(c,true)
   assert(!learnedArts(id).some(a=>a[3]===key))
   const messages=gainXP(c,DB.xpNext(c.lv)-c.xp)
   assert(messages.some(m=>m.endsWith('learned '+name+'!')))
   assert(learnedArts(id).some(a=>a[3]===key))
  }
 }
 assert(saveGame());assert(loadGame())
 assert.deepEqual(skillList('kael').map(r=>r[3]),['signature','duel','guard','point','cross','feint'])
 assert(formulas(still()).includes('storm'))
 healAll();await fight()
 const b=Battle.B,enemy=b.foes[0],get=id=>b.party.find(p=>p.id===id)
 b.notes=0
 enemy.hp=5000
 for(let mode=1;mode<4;mode++)await resolveTrial(get('kael'),enemy,'duel',{hits:2,mode})
 assert(enemy.st.rend&&get('kael').st.riposte&&b.notes===1)
 assert.equal(await perform(get('sera'),'halo',true),1)
 assert(b.party.every(p=>p.st.ward))
 assert.equal(await perform(get('sera'),'sun',true),1)
 get('kael').mp=0
 assert.equal(await perform(get('mira'),'windup',get('kael')),1)
 assert.equal(get('kael').mp,6)
 assert.equal(await perform(get('mira'),'hour',true),1)
 still().stock.moon=1;still().stock.storm=1
 await brewCommand(get('brann'),{key:'moon',target:get('kael')})
 assert.equal(get('kael').mp,18)
 await brewCommand(get('brann'),{key:'storm',target:enemy})
 assert.equal(still().stock.storm,0)
 // Deterministic clock, hit targets and input controls for timed techniques.
 let now=0,tick,arena
 global.performance={now:()=>now}
 global.setTimeout=fn=>fn()
 global.requestAnimationFrame=fn=>{tick=fn}
 global.cancelAnimationFrame=()=>{}
 GFX.monster=()=>({toDataURL:()=>''})
 UI.el=(tag,cls,html,parent)=>{
  const el={tag,cls,html,children:[],style:{setProperty(k,v){this[k]=v}},classList:{add(){}},
   setAttribute(){},firstChild:{style:{}},remove(){},replaceChildren(){this.children=[]}}
  if(parent)parent.children.push(el)
  if(cls==='arena25')arena=el
  return el
 }
 const tap=i=>arena.children[i].onclick()
 let p=trial(linn,foe,'prism')
 tap(1);for(let i=0;i<8;i++)tap(4)
 tap(0);assert.equal(await p,8)
 p=trial(linn,foe,'prism');tap(1);tap(4);now+=5000;tick(now);assert.equal(await p,1)
 p=trial(linn,foe,'prism');tap(2);assert.equal(await p,null)
 Game.s.roster.kael.lv=7;for(let mode=0;mode<4;mode++){
  p=trial(team.find(p=>p.id==='kael'),foe,'duel',mode);tap(0)
  for(let round=0;round<3;round++){
   const pads=arena.children[1].children
   for(const pad of pads)if(!pad.children[0].disabled)pad.children[pad.cls==='linePad'?1:4].onclick()
  }
  assert.deepEqual(await p,{hits:3,mode})
 }
 p=trial(linn,foe,'duel');tap(0)
 for(let i=0;i<3;i++){now+=2000;tick(now)}
 assert.deepEqual(await p,{hits:0,mode:0})
 console.log('Passed brewing, field items, save/load, ward, burst, piercing, Prism and Duel.')
}
