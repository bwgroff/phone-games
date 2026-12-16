// Use the real field, save, pathfinding, event and inventory code. Only UI and combat are stubbed by default.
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
 const sim=process.argv.includes('--combat')
 let random=Number(process.env.SEED||789)
 const express=process.argv.includes('--express')
 Math.random=()=>((random=(Math.imul(random,1664525)+1013904223)>>>0)/2**32)
 Game.auto=true
 UI.say=async(who,text)=>assert(text);UI.toast=()=>{};Main.title=()=>{}
 Field.enter=function(m,x,y,dir){this.map=MAPS[m];this.px=x;this.py=y;this.dir=dir;Object.assign(Game.s,{map:m,x,y,dir});this.path=[];assert(!this.blocked(x,y),m+' entry '+x+','+y)}
 let decisions,walked,battles,pots,arrivals,counts
 UI.choose=async(title,items)=>{const i=decisions.shift();assert(items[i],title);return items[i].value}
 const fight=Battle.start
 // Estimate from actual simulated actions at default text speed. The fast
 // mode bypasses animations, so sum their normal durations without sleeping.
 let ms,commands,trialsUsed
 if(process.argv.includes('--timing')){
  Battle.sleep=n=>{ms+=n}
  Battle.say=(text,n)=>{ms+=n||600}
  Battle.lunge=()=>{ms+=144}
  for(const k of ['partyTurn','foeTurn']){
   const original=Battle[k]
   Battle[k]=function(...args){
    if(k==='partyTurn')commands++
    if(k==='foeTurn'&&(!['warden','ironmaw'].includes(args[0].eid)||args[0].charge))ms+=240
    return original.apply(this,args)
   }
  }
  const origTrial=resolveTrial
  resolveTrial=(...args)=>{trialsUsed++;return origTrial(...args)}
 }
 Battle.start=async function(form,opts={}){
  for(const id of form)assert(DB.ENEMIES[id],id)
  battles++;counts[Field.map.id]=(counts[Field.map.id]||0)+1
  if(!sim)return 'win'
  const pct=()=>Math.round(100*partyChars().reduce((a,c)=>a+c.hp,0)/partyChars().reduce((a,c)=>a+stats(c).mhp,0))
  if(opts.boss)arrivals.push([form[0],partyChars()[0].lv,pct()])
  ms=1000+(opts.boss?1500:700);commands=trialsUsed=0
  const result=await fight.call(this,form,{...opts,sim:1})
  if(process.argv.includes("--timing"))console.log("time",Field.map.id,opts.boss?"boss":opts.noflee?"event":"normal",ms,commands,trialsUsed,this.B.turns)
  if(result!=='win')throw Error('Lost '+form+' after '+battles+' fights, '+JSON.stringify(arrivals))
  for(const c of partyChars()){
   const cap=stats(c).mhp
   while(c.hp<cap*.55&&useUp('potion')){pots++;c.hp=Math.min(cap,c.hp+150)}
  }
  return result
 }
 Field.encounter=async()=>Battle.start(pick(DB.FORMATIONS[Field.zoneAt()]))
 async function walk(x,y,near=false){
  const p=Field.findPath(x,y,near)
  assert(p,Field.map.id+' from '+Field.px+','+Field.py+' to '+[x,y])
  for(const [i,[a,b]] of p.entries()){
   const from=Field.map.id
   Field.px=a;Field.py=b;brewStep();walked++;await Field.arrive()
   if(i<p.length-1)assert.equal(Field.map.id,from)
  }
 }
 async function operateLift(){
  const m=Field.map
  const obj=m.objs.find(o=>o.steps[0][0]==='freight')
  await walk(obj.x,obj.y,true)
  if(m.level===2&&m.root==='spire'){
   const coin=Game.s.lightCoin??=random%9,tray=Math.floor(coin/3)
   decisions.unshift(2,tray,tray,coin%3)
  }else if(m.level!==2)decisions.unshift(0)
  const count=Game.s.inv.elixir||0
  await Field.interact({obj})
  if(m.level===2&&m.root==='ruins'){assert.equal(Game.s.inv.elixir,count+1);await Field.interact({obj});assert.equal(Game.s.inv.elixir,count+1)}
  if(m.level===2){assert(Game.s.flags[m.express]);reload()}
  else assert.equal(Field.map.level,4-m.level)
 }
 async function travel(to){
  if(Field.map.id===to)return
  while(Field.map.id!=='world'){
   const m=Field.map
   if(m.returnBridge&&Game.s.flags[m.returnBridge])assert(Field.findPath(...m.up).length<25)
   if(express&&m.level===3&&Game.s.flags[m.express])await operateLift()
   else if(m.level)await walk(...m.up)
   else await walk(m.rows.at(-1).indexOf('+'),m.rows.length-1)
   assert.notEqual(Field.map.id,m.id)
  }
  const city=to.replace(/Inn$/,'')
  await walk(...sites[ids.indexOf(city)])
  while(Field.map.root===to&&Field.map.down){
   const m=Field.map
   assert(Field.findPath(...m.up),'retreat '+m.id)
   assert(Field.findPath(...m.mark,true),'lift '+m.id)
   for(const key in m.chests)assert(Field.findPath(...key.split(',').map(Number),true),m.id+' loot '+key)
   if(express&&m.level===2&&!Game.s.flags[m.express])await operateLift()
  if(m.returnBridge){
   assert(Field.findPath(...m.down).length>120)
   assert(!Field.cell(20,23).walk)
  }
   await walk(...m.down)
   assert.equal(Field.map.level,m.level+1)
   if(m.returnBridge)assert(Game.s.flags[m.returnBridge])
   if(express&&!sim&&Field.map.level===3){await operateLift();await operateLift()}
   saveGame();reload()
  }
  if(city!==to){
   const key=Object.keys(Field.map.links).find(k=>Field.map.links[k][0]===to)
   await walk(...key.split(',').map(Number))
  }
  assert.equal(Field.map.id,to)
 }
 async function interact(m,actor,at){
  await travel(m)
  const npc=actor&&Field.map.npcs.find(n=>n.id===actor)
  const obj=!actor&&Field.map.objs.find(o=>o.x===at[0]&&o.y===at[1])
  const target=npc||obj
  assert(target,m+':'+(actor||at))
  await walk(target.x,target.y,true)
  await Field.interact({npc,obj})
 }
 function reload(){
  assert(loadGame())
  const s=Game.s;prepare();Game.s=s;Field.enter(s.map,s.x,s.y,s.dir)
 }
 for(const path of [[0,0],[1,0],[0,1],[1,1]]){
  walked=battles=pots=0;decisions=path.slice();arrivals=[];counts={}
  await begin()
 for(const id of ['frost','town','monastery']){
 const m=MAPS[id]
 Field.enter(id,...MAPS.world.doors[id])
 // Validate streets independent of moving actors, then walk real routes below.
 const open=(x,y)=>m.leg[m.rows[y]?.[x]]?.walk
 const seen=new Set(),queue=[[Field.px,Field.py]]
 for(const [x,y] of queue){
  if(!open(x,y)||seen.has(x+','+y))continue
  seen.add(x+','+y)
  queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
 }
 m.rows.forEach((r,y)=>[...r].forEach((c,x)=>{
  if(open(x,y))assert(seen.has(x+','+y),id+' disconnected '+[x,y])
  if(c==='%')assert(open(x,y-1)&&open(x,y+1),id+' stair landing '+[x,y])
 }))
 for(const [x,y,w,h] of m.quarter.falls||[]){
  for(let j=y-1;j<=y+h;j++)assert.equal(m.rows[j].slice(x,x+w),'~'.repeat(w),'spillway '+j)
 }
 if(id==='monastery'){
  const mill=m.spots.find(p=>p.cell===2)
  assert.equal(m.rows[mill.y].slice(mill.x+1,mill.x+3),'~~')
  assert(m.quarter.falls.some(([x,y,w,h])=>x===mill.x+1&&y+h===mill.y+1),'wheel misses waterfall')
 }
 if(id==='town'){
  // Every patch of sea must connect to open water east of the quays.
  const sea=new Set(),flood=[[m.rows[0].length-1,0]]
  for(const [x,y] of flood){
   if(m.rows[y]?.[x]!=='~'||sea.has(x+','+y))continue
   sea.add(x+','+y)
   flood.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])
  }
  assert.equal(sea.size,m.rows.join('').split('~').length-1,'enclosed harbor')
 }
 for(const o of m.quarter.homes){
  for(let j=o.y-o.h+1;j<=o.y;j++)assert.match(m.rows[j].slice(o.x,o.x+o.w),/^[&@]+$/,id+' frontage '+[o.x,j])
 }
 for(const o of [...m.npcs,...m.objs])assert(Field.findPath(o.x,o.y,true),id+' '+[o.x,o.y])
 for(const key in m.chests)assert(Field.findPath(...key.split(',').map(Number),true),id+' chest '+key)
 for(const key in m.links){
 const p=key.split(',').map(Number)
 assert(Field.findPath(...p),id+' door '+key)
 if(!m.links[key][0].endsWith('Hall'))continue
 Field.enter(id,...MAPS.world.doors[id])
 await walk(...p)
 assert.equal(Field.map.passage,id)
 for(const [x,y] of [[5,8],[10,3]])assert(Field.findPath(x,y,true))
 await walk(...(Field.py===13?[18,2]:[4,14]))
 assert.equal(Field.map.id,id)
 assert.deepEqual(Quarters.landing(m,Field.px,Field.py),[Field.px,Field.py])
 }
 }
 await begin()
  if(process.argv.includes('--inspect')){
   for(const map of Object.values(MAPS))console.log(map.id,map.name,'\n'+map.rows.join('\n'))
   return
  }
  if(!sim&&path[1])for(const side of book.sides){
   for(const [i,a] of side.steps.entries()){
    await interact(a.map,a.actor,a.at)
    assert(Game.s.flags[side.id+i],side.id+i);reload()
   }
   const a=side.steps.at(-1);await interact(a.map,a.actor,a.at)
   assert.equal(Game.s.inv[side.reward],1)
  }
  while(Campaign.goal()){
   const g=Campaign.goal()
   await travel(g.map)
   if(g.key==='firebox'||g.key==='sluice'){
    const other=book.story.find(b=>b.when&&b.map===g.map&&b.when!==g.when)
    assert(!Field.findPath(...other.at,true),'unpaid branch is open')
   }
   await interact(g.map,g.at==='lead'?'lead':null,g.at)
   reload();assert(Game.s.flags[g.key],g.key)
  }
  assert(Game.s.flags.won&&Game.s.end&&!decisions.length)
  console.log(path,Game.s.end,{walked,battles,pots,gold:Game.s.gold,arrivals,counts})
 }
}
