// Shared interpreter. Campaign scripts are built offline into data only.
const Campaign = window.book && (() => {
 const C=window.book, base=prepare
 Object.assign(DB.TUNE,{gold:C.economy.gold})
 for(const [id,price] of Object.entries(C.economy.prices))DB.ITEMS[id].price=price
 document.title=C.title+' • The Hollow Bell'
 for(const [key,item] of Object.entries(C.relics)) DB.ITEMS[key]={kind:'relic',price:0,...item}
 const flags=()=>Game.s.flags
 const allowed=expr=>!expr||(expr[0]==='!'?!flags()[expr.slice(1)]:!!flags()[expr])
 const goal=()=>C.story.find(g=>!flags()[g.key]&&allowed(g.when))
 const scene=k=>[['scene',k]]
 const townPos=(m,id)=>{const n=m.npcs.find(n=>n.id===id);return [n.x,n.y]}
 function position(g){
  const m=MAPS[g.map]
  return g.at==='lead'?m.lead:g.at
 }
 function dungeon(d){
  if(d.template){
   const m=MAPS[d.template];m.objs=[];m.triggers=[];m.bossArt=[]
   m.name=d.name;m.rate=d.rate;m.icon=d.icon
   return
  }
  const leg={...LEG[d.map],L:L('lever'),Z:L('murk'),b:L('grate',1,{enc:1})}
  for(const [tile,key] of Object.entries(d.gates))leg[tile]=L('murk',0,{flag:key,alt:'grate'})
  const chests={}
  for(const [x,y,item,n] of d.loot)chests[[x,y]]={item,n}
  const zone=d.map
  DB.FORMATIONS[zone]=d.foes
  map(d.map,d.rows,leg,{name:d.name,icon:d.icon,music:'dungeon',amb:d.amb,glow:d.glow,
   zone,depths:true,rate:d.rate,exitTo:['world',...d.return,0],objs:[],npcs:[],chests,spots:d.spots})
  MAPS.world.doors[d.map]=[...d.start,1]
 }
 // The world landmark retains its original ID. Existing saves inside a boss
 // chamber still resolve there. New trips start on the outer floor.
 function stack(d){
  if(!d.floors)return
  const deep=MAPS[d.map],start=MAPS.world.doors[d.map].slice(0,2)
  const ids=d.floors.map((_,i)=>d.map+'B'+(i+1)).concat(d.map)
  const out=deep.exitTo,key='express_'+d.map
  const access=(x,y)=>({x,y,steps:[['freight']]})
  const root=d.map,base=DB.FORMATIONS[root]
  for(const [i,p] of d.floors.entries()){
   const chests={},links={}
   for(const [x,y,item,n] of p.loot)chests[[x,y]]={item,n}
   const zone=ids[i]
   DB.FORMATIONS[zone]=i?base:base.map(f=>f.slice(0,2))
   DB.BACKDROP[zone]=DB.BACKDROP[root]
   const leg={...deep.leg,'>':L('stairs',1,{door:1}),'@':L('machine'),'!':L('lever',0,{flagTile:key,alt:'leverdown'}),
    n:L('murk',0,{flag:'north',alt:'grate'}),s:L('murk',0,{flag:'sea',alt:'grate'})}
   for(const ch of ['.','G','r','b'])leg[ch]={...leg[ch],enc:1}
   if(p.returnBridge)leg.j=L('murk',0,{flag:p.returnBridge,alt:'grate'})
   links[p.down]=[ids[i+1],...(d.floors[i+1]?.start||start),1]
   map(zone,p.rows,leg,{name:d.name+' B'+(i+1)+' · '+p.name,
    zone,amb:deep.amb,music:deep.music,glow:deep.glow,depths:true,root,level:i+1,profile:p.profile,down:p.down,
    up:p.exit,returnBridge:p.returnBridge,links,chests,rate:p.rate,npcs:[],objs:[access(...p.mark)],mark:p.mark,
    express:key,exitTo:i?[ids[i-1],...d.floors[i-1].landing,0]:out})
  }
  const prev=d.floors.at(-1),up=[start[0],deep.rows.length-1]
  const mark=[start[0]-2,start[1]]
  Object.assign(deep,{root,level:ids.length,profile:d.profile,up,mark,express:key,
   name:d.name+' B'+ids.length+' · '+({mine:'Drill chamber',spire:'Central press',ruins:'Drowned nave'})[root],
   exitTo:[ids.at(-2),...prev.landing,0]})
  deep.objs.push(access(...mark))
  deep.leg={...deep.leg,'@':L('machine')}
  const row=deep.rows[mark[1]]
  deep.rows[mark[1]]=row.slice(0,mark[0])+'@'+row.slice(mark[0]+1)
  for(const ch of ['.','b','G','r'])if(deep.leg[ch]?.walk)deep.leg[ch]={...deep.leg[ch],enc:1}
  deep.entry=ids[0]
  deep.title=d.name
  deep.arrival=start
  MAPS.world.doors[ids[0]]=[...d.floors[0].start,1]
 }
 async function freight(){
  const m=Field.map,deep=MAPS[m.root],key=m.express
  const options=(title,desc,labels)=>UI.choose(title,labels.map((label,value)=>({label,value})),{desc,back:false,style:{position:'absolute',left:'5%',right:'5%',top:'16%',maxHeight:'78%'}})
  if(m.level===2){
   if(flags()[key])return UI.say('Lift','The express lift is running between B1 and B3.')
   if(m.root==='spire'){
    // One counterfeit is lighter. Two comparisons suffice if the first
    // divides the coins into thirds. A wrong claim costs no resources.
    const fake=Game.s.lightCoin??=rand(0,8)
    const size=await options('Assay desk','Nine seals numbered 1–9. One is lighter. Find it in two weighings to start the freight lift. Choose the first weighing.',['1 vs 2','1–2 vs 3–4','1–3 vs 4–6','1–4 vs 5–8','Leave'])
    if(size===4||size==null)return
    const n=size+1
    const result=fake<n?'Left pan rises.':fake<2*n?'Right pan rises.':'The pans balance.'
    const pairs=[[0,1],[3,4],[6,7],[2,5]]
    const test=await options('One weighing left',result+' You weighed '+(n===1?'1 vs 2':('1–'+n+' vs '+(n+1)+'–'+(2*n)))+'.',pairs.map(([a,b])=>(a+1)+' vs '+(b+1)).concat('Leave'))
    if(!pairs[test])return
    const [a,b]=pairs[test]
    const weight=fake===a?'Left pan rises.':fake===b?'Right pan rises.':'The pans balance.'
    const notes='First weighing: '+result+'  '+(a+1)+' vs '+(b+1)+': '+weight
    const tray=await options('Which tray holds the light seal?',notes,['1–3','4–6','7–9','Leave'])
    if(tray===3||tray==null)return
    const guess=await options('Choose the light seal',notes,[1,2,3].map(i=>'Seal '+(3*tray+i)))
    if(guess==null||3*tray+guess!==fake)return UI.say('Assay desk','The seal does not fit. You can try again.')
   }else await UI.say('',m.root==='mine'?'You free the counterweight. A cage rattles up the shaft.':'You raise the sluice. Water turns the old lift wheel.')
   flags()[key]=1;AUD.sfx('door')
   if(m.root==='ruins'){addItem('elixir',1);await UI.say('','A sealed flask rolls out of the lift cage. You found an Elixir. It restores one ally’s HP and MP.')}
   await UI.say('Express lift','B1 and B3 are now connected. Look for the brass cage near the stairs on either floor.')
   saveGame()
   return
  }
  if(!flags()[key])return UI.say('Express lift','Out of service. '+({mine:'Release the counterweight',spire:'Check the seals at the assay desk',ruins:'Raise the sluice'})[m.root]+' on B2. Look for the crossed tools on your map.')
  const up=m.level===3
  if(await options('Express lift','This lift skips the middle level.',[up?'Ride up to B1':'Ride down to B3','Stay here'])!==0)return
  await Field.fadeOut()
  if(up)Field.enter(deep.entry,...MAPS.world.doors[deep.entry])
  else Field.enter(deep.id,...deep.arrival,1)
 }
 prepare=()=>{
  base(C.seed)
  const world=MAPS.world,rows=world.rows.map(x=>[...x])
  world.leg={...world.leg};world.name=C.region
  for(const [x,y,ch] of C.road)rows[y][x]=ch
  for(const [i,d] of C.dungeons.entries()){
   dungeon(d);stack(d)
   ids[i+4]=d.map;sites[i+4]=d.site;towns[i+4]=d.name
   const [x,y]=d.site;rows[y][x]=d.symbol
   world.leg[d.symbol]=L('wruins',1,{enter:d.map})
  }
  world.rows=rows.map(r=>r.join(''))
  for(const [id,props] of Object.entries(C.enemies))Object.assign(DB.ENEMIES[id],props)
  for(const [index,t] of C.towns.entries()){
   const m=MAPS[ids[index+1]]
   m.name=towns[index+1]=t.name
   for(const [id,lines] of Object.entries(t.locals))m.npcs.find(n=>n.id===id).talk=lines
   m.objs.shift()
   const lead=m.npcs[0]
   lead.spr.hair=['#ffdc99','#fcf3d3','#454f98'][index]
   m.npcs[3].spr.cloth='#9852be'
  }
  for(const g of C.story){
   const m=MAPS[g.map], [x,y]=position(g)
   if(g.at==='lead')m.npcs[0].talk=scene(g.map)
   else if(!m.objs.some(o=>o.x===x&&o.y===y))m.objs.push({x,y,steps:scene(g.map+'@'+[x,y])})
   if(g.boss){
    (m.bossArt??=[]).push({x,y:y-1,id:g.boss,w:3,unless:g.key})
    ;(m.triggers??=[]).push({x,y,once:g.key,steps:scene(g.map+'@'+[x,y])})
   }
   if(g.switch)m.leg={...m.leg,[m.rows[y][x]]:L('lever',0,{flagTile:g.key,alt:'leverdown'})}
  }
  for(const side of C.sides)for(const [i,a] of side.steps.entries()){
   const m=MAPS[a.map],talk=scene(side.id+'/'+i)
   if(a.actor){
    let npc=m.npcs.find(n=>n.id===a.actor)
    if(!npc){npc=person(a.actor,...a.at,'#b95fa3',talk);m.npcs.push(npc)}
    if(!side.steps.slice(0,i).some(p=>p.map===a.map&&p.actor===a.actor))npc.talk=talk
    npc.still=true;npc.wander=0
   }else m.objs.push({x:a.at[0],y:a.at[1],steps:talk})
  }
 }
 variation=()=>C.variant
 targetSite=()=>ids.indexOf(goal()?.map)
 localGoal=()=>goal()?position(goal()):null
 objective=()=>{
  const g=goal(),m=Field.map
  if(!g)return C.title+' · Fin'
  if(m.id===g.map)return (m.level?'B'+m.level+' ':'')+compass(position(g))+' '+g.label
  if(m.level){
   const deeper=g.map===m.root
   const lift=flags()[m.express]&&(deeper?m.level===1:m.level===3)
   return 'B'+m.level+' '+compass(lift?m.mark:deeper?m.down:m.up)+' '+(lift?'Express lift':deeper?'Descend':m.level===1?'Outside':'Ascend')
  }
  const name=MAPS[g.map].title||MAPS[g.map].name
  return m.id==='world'?compass(sites[targetSite()])+' '+name:(m.passage?'Either stair':m.inside?'Exit':'South exit')+' → '+name
 }
 function sideStage(s){return s.steps.findIndex((_,i)=>!flags()[s.id+i])}
 // One-way gears. Each click turns a hand and its right-hand neighbour.
 function turn(d,i){return d.map((n,j)=>(n+(j===i||j===i+1?1:0))%4)}
 async function regulator(title,start,target){
  const labels=['XII','III','VI','IX'],hands=['↑','→','↓','←']
  let current=start
  while(current.some((x,i)=>x!==target[i])){
   const options=current.map((n,i)=>({label:['Left','Centre','Right'][i]+'   '+hands[n]+' '+labels[n],right:n===target[i]?'◆ Set':'Goal  '+labels[target[i]],value:i}))
   const i=Game.auto?current.findIndex((x,i)=>x!==target[i]):await UI.choose(title,options.concat({label:'Let Nell finish',value:3}),{back:false,desc:'Turn a dial a quarter clockwise. Its neighbour to the right turns too. Set all three, starting on the left.',style:{position:'absolute',left:'5%',right:'5%',top:'16%',maxHeight:'76%'}})
   if(i===3)break
   current=turn(current,i);AUD.tone(60+current[i]*3,.2,0)
  }
  AUD.sfx('door');await UI.say('Nell','All three hands agree. Stand clear.')
 }
 async function openAtlas(){
  if(Field.busy||Game.mode!=='field')return
  Field.busy=true
  const m=Field.map, g=goal()
  const wrap=UI.el('div','full')
  Object.assign(wrap.style,{background:'#060e21d9',justifyContent:'center',alignItems:'center',zIndex:12})
  const panel=UI.el('div','win scroll',null,wrap)
  Object.assign(panel.style,{width:'min(92%,430px)',maxHeight:'89%',padding:'14px'})
  UI.el('h3',null,esc(m.name),panel)
  const cv=UI.el('canvas',null,null,panel)
  const w=m.rows[0].length,h=m.rows.length,r=12
  const paintedWorld=m.id==='world'&&land?.naturalWidth
  const scale=m.quarter||paintedWorld?32/r:1
  cv.width=w*r*scale;cv.height=h*r*scale
  cv.style.cssText='display:block;width:100%;max-height:41vh;object-fit:contain;margin:8px auto'
  const c=cv.getContext('2d'),world=m.id==='world'
  if(m.quarter){
   // Snapshot at the review scale without moving the player's camera.
   const view=Object.assign(Object.create(Field),{forceS:2,fade:0,shakeT:0,cam:()=>({x:0,y:0}),update(){},amb:null,inc:null,steam:[]})
   c.save()
   draw.call(view,c,cv.width,cv.height,0)
   c.restore()
   c.scale(scale,scale)
  }
  const mark=(x,y,color,letter)=>{
   c.fillStyle='#081831';c.beginPath();c.arc((x+.5)*r,(y+.5)*r,11,0,Math.PI*2);c.fill()
   if(letter==='☆'){c.fillStyle=color;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?4:9;c.lineTo((x+.5)*r+d*Math.cos(a),(y+.5)*r+d*Math.sin(a))}c.closePath();c.fill();return}
   c.textAlign='center';c.font='bold 17px Georgia';c.fillStyle=color;c.fillText(letter,(x+.5)*r,(y+.5)*r+6)
  }
  if(paintedWorld){
   if(chart?.M!==m)chart=atlas(m)
   c.drawImage(chart.cv,0,0);c.scale(scale,scale)
  }
  if(!m.quarter&&!paintedWorld)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const cell=Field.cell(x,y)
   c.fillStyle=!cell.walk?(/sea|water|murk/.test(cell.tile)?'#18466a':'#182444'):world?(/road|bridge|planks/.test(cell.tile)?'#e5b767':y<10?'#a6c6cf':'#689272'):'#648485'
   c.fillRect(x*r,y*r,r,r)
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const {L}=Field.cell(x,y)
   if(m.level&&(L.exit||L.door||L.save))mark(x,y,'#ffe9cd',L.exit?'↑':L.door?'↓':'S')
   else if(L.exit||L.door||L.save)mark(x,y,'#ffe9cd',L.exit?'↓':L.save?'S':m.passage||m.links?.[[x,y]]?.[0].endsWith('Hall')?'↕':m.links?.[[x,y]]?.[0].endsWith('Inn')?'I':'F')
  }
  if(m.level)mark(...m.mark,flags()[m.express]?'#70ff9b':'#ffbd62',m.level===2?'⚒':'↕')
  if(world)for(let i=1;i<sites.length;i++){
   const [x,y]=sites[i]
   c.font='bold 16px Georgia';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#081831'
   c.strokeText(towns[i],r*(x+.5),r*(y-.8));c.fillStyle='#fff2cd';c.fillText(towns[i],r*(x+.5),r*(y-.8))
   mark(x,y,'#fff2cd','•')
  }
  for(const s of C.sides){
   const a=s.steps[sideStage(s)]
   if(a?.map===m.id)mark(...(a.actor?townPos(m,a.actor):a.at),'#9afaff','✦')
  }
  if(g&&(world||g.map===m.id))mark(...(world?sites[targetSite()]:position(g)),'#ffcd60','◆')
  mark(Field.px,Field.py,'#fff','☆')
  UI.el('div','small','☆ You　<span style="color:#ffcd60">◆ Story</span>　<span style="color:#9afaff">✦ Optional</span>'+(world?'':m.level?'<br>↑ Return　↓ Deeper　S Save　↕ Lift　⚒ Repair':'<br>I  Inn　F  Forge　↕ Passage　S  Save　↓  Exit'),panel)
  const [,who,desc]=journal()[0]
  UI.el('p','small gold',esc(desc),panel)
  for(const [,name,text] of journal().slice(1,-1))UI.el('p','small','<b>'+esc(name)+'</b> · '+esc(text),panel)
  const close=UI.el('button','opt','Back to the road',panel)
  const done=()=>{wrap.remove();Field.busy=false}
  close.onclick=done;wrap.onclick=e=>{if(e.target===wrap)done()}
 }
 function journal(){
  const g=goal(),lines=[say(C.title,g?MAPS[g.map].name+' • '+g.hint:Game.s.end)]
  for(const s of C.sides){
   const i=sideStage(s)
   if(i>0)lines.push(say(s.name,s.steps[i].hint))
  }
  lines.push(say('Field notes','Gold marks your objective. Blue marks optional stories. Tap to walk or hold to steer. In town, leave by the south gate. Use Menu for equipment, training and Orin’s still.'))
  return lines
 }
 guide=()=>{
  let b=$('#guide')
  if(Game.mode!=='field'||Field.busy){b?.remove();return}
  if(!b){b=UI.el('button','win fbtn');b.id='guide';b.onclick=()=>{Field.path=[];Field.pending=null;openAtlas()}}
  const text=(Field.map.quarter?'Map · ':'')+objective();if(b.textContent!==text)b.textContent=text
 }
 const draw=Field.draw
 Field.draw=function(ctx,w,h,dt){
  draw.call(this,ctx,w,h,dt)
  if(Game.mode!=='field'||this.busy||this.map.id==='world')return
  const cam=this.cam(),t=this.S*16
  ctx.save();ctx.textAlign='center';ctx.font='bold 17px Georgia'
  for(const s of C.sides){
   const a=s.steps[sideStage(s)]
   if(a?.map!==this.map.id)continue
   const [x,y]=a.actor?townPos(this.map,a.actor):a.at
   ctx.lineWidth=3;ctx.strokeStyle='#152646';ctx.fillStyle='#86f5ff'
   const p=[(x+.5)*t-cam.x,(y-.75)*t-cam.y+Math.sin(this.t*4)*3]
   ctx.strokeText('✦',...p);ctx.fillText('✦',...p)
  }
  ctx.restore()
 }
 const tap=Field.tap
 Field.tap=function(x,y){
  const cam=this.cam(),t=this.S*16
  const g=goal()
  for(const s of C.sides){
   const a=s.steps[sideStage(s)]
   if(a?.map!==this.map.id)continue
   const [u,v]=a.actor?townPos(this.map,a.actor):a.at
   if(Math.abs(x+cam.x-(u+.5)*t)<t*.5&&Math.abs(y+cam.y-(v-.75)*t)<t*.45)
    return fieldTap.call(this,(u+.5)*t-cam.x,(v+.5)*t-cam.y)
  }
  if(g?.map===this.map.id){
   const [a,b]=position(g)
   if(Math.abs(x+cam.x-(a+.5)*t)<t*.58&&Math.abs(y+cam.y-(b-.7)*t)<t*.5)return fieldTap.call(this,(a+.5)*t-cam.x,(b+.5)*t-cam.y)
  }
  for(const b of this.map.bossArt||[])if(!flags()[b.unless]&&Math.abs(x+cam.x-(b.x+.5)*t)<t*1.5&&y+cam.y>=(b.y-2)*t&&y+cam.y<(b.y+1)*t)
   return fieldTap.call(this,(b.x+.5)*t-cam.x,(b.y+1.5)*t-cam.y)
  return tap.call(this,x,y)
 }
 async function perform(lines){
  for(const [op,a,b,c] of lines){
   if(op==='dial'){
    await regulator(a,b,c)
   }else if(op==='choice'){
    const v=await UI.choose(a,b.map(([label,info,value])=>({label,info,value})),{back:false,style:{position:'absolute',top:'27%',left:'5%',right:'5%'}})
    flags()[v]=1
   }else if(op==='fight'){
    if(!await encounterBell(a,b))return false
   }else if(op==='when'){
    if(!await perform(allowed(a)?b:c||[]))return false
   }else if(op==='chapter'){
    Game.s.chapter=a
    if(!Game.auto)await UI.say('Training',b)
   }else if(op==='recruit'){
    joinChar(a);obtainShard(b);Game.s.roster[a].spells[c]=100
    await UI.say('',cname(a)+' joined the party!')
   }else if(op==='attune')obtainShard(a)
   else if(op==='silence'){AUD.stop();AUD.ambient(null)}
   else if(op==='motif')motif(a)
   else if(op==='finish')Game.s.end=a
   else await Field.run([[op,a,b,c]])
  }
  return true
 }
 async function play(key){
  Field.path=[];Field.pending=null
  let [id,step]=key.split('/'),s=C.sides.find(s=>s.id===id)
  if(s){
   const i=sideStage(s),a=s.steps[+step]
   if(a.actor&&s.steps[i]?.actor===a.actor&&s.steps[i].map===a.map)step=i
   if(i!==+step)return UI.say(a.actor||'',i<0?s.after:i>+step?s.steps[i].hint:a.before)
   if(!await perform(s.steps[i].lines))return
   flags()[s.id+i]=1
   if(i===s.steps.length-1){
    const r=DB.ITEMS[s.reward];addItem(s.reward,1);AUD.sfx('chest')
    await UI.say(r.name,r.desc+' Equip from Menu → Equip → Relic.')
   }
  }else{
   const g=goal(),town=C.towns.find(t=>t.map===key)
   if(!g||key!==(g.at==='lead'?g.map:g.map+'@'+g.at)){
    if(town?.loss&&flags().mint&&!flags()[town.event])return UI.say(town.who,town.loss)
    return UI.say(town?.who||'',town?(flags()[town.event]?town.after:town.before):'The mechanism is still.')
   }
   if(!await perform(g.lines))return
   flags()[g.key]=1
  }
  if(!saveGame()&&!Game.auto)UI.toast('Save failed. Try Menu → Save.')
  if(flags().won){await UI.say(C.title,'Fin  ◆  '+Game.s.end);Main.title()}
 }
 begin=async()=>{
  prepare();Field.enter('world',...C.start,1,true)
  await Field.run(C.opening);saveGame()
 }
 async function epilogue(){
  const lines=C.story.at(-1).lines
  await perform(lines.slice(lines.findIndex(line=>line[0]==='choice')+1))
  await UI.say(C.title,'Fin  ◆  '+Game.s.end)
 }
 return {freight,goal,play,epilogue,perform,sideStage,position,journal}
})()
