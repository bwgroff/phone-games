// Run with Node. Load the same classic scripts as the arcade build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'../../games')
const scripts=[...fs.readFileSync(path.join(root,'fallow.html'),'utf8').matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]).filter(x=>!x.endsWith('harbor.js'))
global.window=global
global.location={search:"?watch=1"}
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
 const L=CombatLab,D=Disciplines,F=FieldLab
 const normal=Battle.autoAct
 const panel=NightWatch.panel()
 let seed=1
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(const id of Object.keys(NightWatch.fights)){
  assert.ok(panel.includes('data-scene="'+id+'"'))
  const c=Trials.settings(id)
  assert.ok(!c.road&&D.has(c.builds.chronomancer,'transpose'))
  let results=[]
  for(const timed of [false,true]){
   let won=0,hp=0,actions=0,heals=0,powered=0,open=0,potions=0
   for(let i=0;i<40;i++){
    seed=1007+i
    let first=true,observed=false
    Battle.autoAct=async function(u){
     const b=this.B,[nell,rook,linn,orin]=b.party,[a,h,boss,lancer]=b.foes
     const n=F.current().night
     assert.ok(n)
     const strike=t=>F.resolve(F.plan('strike',u,F.center(t),null,'attack'))
     if(first){
      first=false
      assert.equal(u,nell)
      assert.ok(NightWatch.label())
      if(id==='molt')assert.equal(NightWatch.damage(boss,100),25)
      if(!timed)return strike(a)
      if(id==='molt')return Live.commit(Live.project(u,boss,'drag',1))
      const target=id==='lantern'?orin:rook
      const rows=Initiative.queue(u,1,12)
      const skill=D.skills.transpose
      assert.ok(!D.blocked(u,skill))
      u.mp-=D.cost(u,skill)
      return Initiative.transpose(u,rows.find(e=>e.v===a),rows.find(e=>e.v===target))
     }
     if(!observed){
      if(id==='lantern'){
       if(timed)assert.equal(u,orin)
       assert.equal(n.restored,timed?0:360)
      }
      if(id==='drums'){
       if(timed)assert.equal(u,rook)
       assert.equal(n.powered,timed?0:1)
      }
      if(id==='molt'){
       assert.ok(n.open)
       assert.equal(NightWatch.damage(boss,100),150)
       assert.ok(Math.abs(boss.next-(9+1000/(boss.spd+12)*(timed?1.6:1)))<.01)
      }
      observed=true
     }
     if(u===nell){
      const weak=D.ally().sort((x,y)=>x.hp/x.mhp-y.hp/y.mhp)[0]
      if(weak.hp<weak.mhp*.4&&Game.s.inv.potion)return this.useItem(u,'potion',weak)
      return strike(D.enemy().sort((x,y)=>x.hp-y.hp)[0])
     }
     if(u===orin&&id==='lantern'&&!h.ko&&u.stock.cinderbomb)
      return F.resolve(F.plan('bomb',u,F.center(h),null,'cinderbomb'))
     return normal.call(this,u)
    }
    c.grade=.65
    const l=await L.run(c),r=l.history[0],n=l.field.night
    assert.ok(observed&&r.turns<600&&r.actions>1)
    assert.ok(Trials.summary(c,l).includes('Retry'))
    won+=+(r.result==='win');hp+=r.hp;actions+=r.actions;heals+=n.restored;powered+=n.powered;open+=n.openDamage;potions+=r.potions
   }
   const averages=Object.fromEntries(Object.entries({hp,actions,heals,powered,open,potions}).map(([k,v])=>[k,v/40]))
   results.push({timed,won,...averages})
   console.log(id,JSON.stringify(results.at(-1)))
  }
  const [baseline,changed]=results
  if(id==='lantern')assert.ok(changed.heals<baseline.heals)
  if(id==='drums')assert.ok(changed.powered<baseline.powered)
  if(id==='molt')assert.ok(changed.open>baseline.open)
  Battle.autoAct=normal
 }
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})
