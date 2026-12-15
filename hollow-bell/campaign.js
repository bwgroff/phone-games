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
 // Render machinery and mineral seams below the traversable layer.
 function depths(c,m,T,ox,oy,W,H,time){
  c.save()
  const hot=m.glow==='spire'
  c.translate(-ox,-oy)
  c.scale(T,T)
  c.fillStyle=hot?'#160f1e':'#080e23'
  c.fillRect(0,0,31,31)
  for(let j=0;j<9;j++)for(let i=0;i<9;i++){
   const seed=(i*711+j*1327+i*j*37)%101
   const x=4*i+(seed%7)*.18,y=4*j+(seed%5)*.2
   if(x*T<ox-4*T||y*T<oy-4*T||x*T>ox+W+4*T||y*T>oy+H+4*T)continue
   c.save();c.translate(x,y)
   const r=1.1+seed*.008
   const halo=c.createRadialGradient(0,0,.05,0,0,r*1.95)
   halo.addColorStop(0,hot?'#f6742f88':'#17b4b282');halo.addColorStop(1,'#0d122500')
   c.fillStyle=halo;c.fillRect(-4,-4,8,8)
   if(hot){
    c.rotate((i+j)%2?time*.21:-time*.21)
    c.scale(r,r)
    for(let k=0;k<16;k++){
     c.rotate(Math.PI/8)
     c.fillStyle='#3c2226';c.fillRect(-.1,.72,.22,.28)
     c.fillStyle='#ae6341';c.fillRect(-.1,.94,.21,.045)
     if(k%2===0){c.fillStyle='#623433';c.fillRect(-.055,0,.11,.79)}
    }
    for(const [rad,col,l] of [[.8,'#301c28',.24],[.88,'#b27145',.035],[.72,'#82453a',.05],[.24,'#452530',.19],[.28,'#c78047',.05],[.1,'#ffc16b',.04]]){
     c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.stroke()
    }
   }else{
    c.rotate(seed%6)
    for(let k=0;k<6;k++){
     c.rotate(1.05)
     const len=.65+((seed+k*13)%21)/17
     c.fillStyle='#13243f';c.beginPath();c.moveTo(-.32,0);c.lineTo(-.18,len*.7);c.lineTo(0,len);c.lineTo(.32,.52);c.lineTo(.24,0);c.fill()
     c.fillStyle=k%3?'#1d4160':'#24758a';c.beginPath();c.moveTo(.04,.12);c.lineTo(0,len);c.lineTo(.29,.52);c.fill()
     c.fillStyle='#74dfdc';c.fillRect(0,len,.05,.05)
    }
   }
   c.restore()
  }
  for(let k=0;k<310;k++){
   const x=(k*7.753)%31,y=(k*12.47+31-time*(.3+k%6*.11)%31)%31
   c.fillStyle=hot?'#ffab60':'#8ffbff';c.globalAlpha=.45+.4*Math.sin(k+time*2);c.fillRect(x,y,.055,.08)
  }
  c.restore()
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
 prepare=()=>{
  base(C.seed)
  const world=MAPS.world,rows=world.rows.map(x=>[...x])
  world.leg={...world.leg};world.name=C.region
  for(const [x,y,ch] of C.road)rows[y][x]=ch
  for(const [i,d] of C.dungeons.entries()){
   dungeon(d)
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
  if(m.id===g.map)return compass(position(g))+' '+g.label
  const name=MAPS[g.map].name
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
  cv.width=w*r;cv.height=h*r
  cv.style.cssText='display:block;width:100%;max-height:41vh;object-fit:contain;margin:8px auto'
  const c=cv.getContext('2d'),world=m.id==='world'
  const mark=(x,y,color,letter)=>{
   c.fillStyle='#081831';c.beginPath();c.arc((x+.5)*r,(y+.5)*r,11,0,Math.PI*2);c.fill()
   c.textAlign='center';c.font='bold 17px Georgia';c.fillStyle=color;c.fillText(letter,(x+.5)*r,(y+.5)*r+6)
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const cell=Field.cell(x,y)
   c.fillStyle=!cell.walk?(/sea|water|murk/.test(cell.tile)?'#18466a':'#182444'):world?(/road|bridge|planks/.test(cell.tile)?'#e5b767':y<10?'#a6c6cf':'#689272'):'#648485'
   c.fillRect(x*r,y*r,r,r)
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const {L}=Field.cell(x,y)
   if(L.exit||L.door||L.save)mark(x,y,'#ffe9cd',L.exit?'↓':L.save?'S':m.passage||m.links?.[[x,y]]?.[0].endsWith('Hall')?'↕':m.links?.[[x,y]]?.[0].endsWith('Inn')?'I':'F')
  }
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
  UI.el('div','small','☆ You　<span style="color:#ffcd60">◆ Story</span>　<span style="color:#9afaff">✦ Optional</span>'+(world?'':'<br>I  Inn　F  Forge　↕ Passage　S  Save　↓  Exit'),panel)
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
  const text=objective();if(b.textContent!==text)b.textContent=text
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
 return {depths,goal,play,epilogue,perform,sideStage,position,journal}
})()
