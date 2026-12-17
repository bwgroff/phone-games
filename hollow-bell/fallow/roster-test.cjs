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
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})
