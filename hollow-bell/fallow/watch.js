// Prologue adapter for the same Field, Battle, Menu and party model as Borrowed Years.
const Watch=(()=>{
 const originalParty=JSON.parse(JSON.stringify({arts,schools,lessons}))
 let pine=false,portraits
 function siblings(){
  pine=true
  if(portraits)portraits.disabled=true
  for(const [id,name,role] of [['sera','Linn','Lightweaver'],['kael','Rook','Duelist']]){
   Object.assign(DB.CHARS[id],{name,role})
   arts[id]=originalParty.arts[id];schools[id]=originalParty.schools[id];lessons[id]=originalParty.lessons[id]
  }
 }
 const roles={mira:['Commander','Vanguard','captain'],kael:['Tallis','Lieutenant','tallis'],sera:['Jory','Field medic','jory']}
 const prefs='fallow-config-1'
 Main.title=()=>{}
 Main.drawSky=()=>{}
 // The outer viewport supplies the field canvas. Keep the engine's overlay and battle loop.
 Field.draw=()=>{}
 guide=()=>{}
 const sprite=spec=>Object.keys(roles).find(k=>DB.CHARS[k].spr===spec)
 const original=GFX.person
 GFX.person=(s,d,f)=>pine&&sprite(s)?ValeArt.hero(sprite(s)==='sera'?'linn':'rook',d,f,null,Field.t):s?.folk?ValeArt.hero(s.folk,d,f,null,Field.t):s===DB.CHARS.brann.spr?ValeArt.hero("brann",d,f,null,Field.t):sprite(s)?ValeArt.hero(roles[sprite(s)][2],d,f,null,Field.t):original(s,d,f)
 GFX.battler=(s,p,f)=>ValeArt.hero(pine?(sprite(s)==='sera'?'linn':'rook'):roles[sprite(s)]?.[2]||"brann",2,f,p,Battle.B?.t)
 for(const [id,[name,role]] of Object.entries(roles))Object.assign(DB.CHARS[id],{name,role})
 schools.mira=['Orders','Rain · Holdfast · Haste']
 schools.sera=['Fieldcraft','Flame · Mend · Prism']
 lessons.kael=[];lessons.mira=[];lessons.sera=[]
 arts.mira[0][1]='Soak all enemies. Follow with Frost to freeze.';arts.mira[1]=['Holdfast','Time a brace to ward the whole line for two turns.',4,'holdfast']
 const performArt=perform
 perform=async function(u,id,auto){
  if(id!=='holdfast')return performArt(u,id,auto)
  if(u.mp<4)return null
  Battle.clearCmd()
  let success=auto||Game.opts.assist||Battle.B.fast
  if(!success){
   const w=$('#bcmd')
   w.innerHTML='<div class="tactic">Brace when the white line reaches gold.</div><div style="background:linear-gradient(90deg,#131829 37%,#dc9539 37% 63%,#131829 63%);height:20px;margin:8px"><div id="needle" style="width:4px;height:100%;background:white"></div></div>'
   success=await new Promise(resolve=>{
    let start=performance.now(),pos=0,done=false
    const finish=v=>{done=true;resolve(v)}
    UI.el('button','opt','Brace',w).onclick=()=>finish(Math.abs(pos-.5)<.13)
    function tick(t){
     if(done)return
     if(t-start>2450)return finish(false)
     pos=.5-.48*Math.cos((t-start)*.0028)
     $('#needle').style.marginLeft=pos*98+'%'
     requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   })
  }
  Battle.clearCmd();u.mp-=4
  for(const p of success?Battle.alive('p'):[u]){p.st.ward=2;Battle.castFx(p,'holy')}
  await Battle.say(success?'Holdfast · Party warded':'Late · Commander warded',650)
  return 1
 }
 const automatic=Battle.autoAct
 Battle.autoAct=function(u){
  if(u.id==='mira'&&u.mp>=4&&this.alive('e').some(e=>e.charge)&&this.B.notes<2)return perform(u,'holdfast',true)
  if(u.id==='mira'&&this.alive('e').some(e=>e.aura?.k==='soaked')&&this.B.notes<3&&!this.alive('e').some(e=>e.charge&&this.B.notes>=2))return this.doCmd(u,'attack',this.alive('e')[0])
  return automatic.call(this,u)
 }
 DB.ESKILL.breaker={name:'Undertow',charge:2,mag:22,el:'water',all:true,tell:'draws back for a surge…'}
 DB.ESKILL.pincer={name:'Crushing claw',charge:2,phys:2.1,tell:'raises a claw…'}
 Object.assign(DB.ENEMIES.crab,{hp:72,def:18,str:24,resist:[],absorb:[],skills:[['attack',4],['pincer',3]],xp:18,gold:4})
 Object.assign(DB.ENEMIES.eel,{name:'Carrion eel',hp:86,str:26,mag:17,absorb:[],skills:[['attack',3],['breaker',4]],xp:25,gold:6})
 DB.ENEMIES.breakshell={...DB.ENEMIES.crab,name:'The Breakshell',tpl:'shell',hp:670,boss:true,scale:1.4,def:23,str:40,mag:25,spd:17,skills:[['pincer',3],['attack',3],['breaker',2]],xp:50}
 const forms=[['crab','crab'],['eel','crab'],['eel','eel'],['breakshell']]
 DB.ESKILL.gnash={name:'Gnaw',charge:2,phys:2.1,tell:'bares her teeth…'}
 const packs=[
  ['brown','Cider rat',43,8,13,9],['grey','Rafter rat',55,9,17,12],
  ['black','Mill guard',76,13,14,17],['white','Bell Thief',253,16,15,46]
 ]
 packs.forEach(([id,name,hp,str,spd,xp],i)=>{
  DB.ENEMIES[id]={...DB.ENEMIES.wolf,name,tpl:'mill'+i,hp,str,spd,xp,gold:i+2,boss:i===3,scale:i===3?1.6:1,
   skills:i===3?[['attack',3],['gnash',5]]:[['attack',4],['bite',2]],weak:i%2?['ice']:['fire']}
 })
 forms.push(['brown','brown'],['grey','brown'],['black','grey'],['white'],['white','brown','grey'])
 function start(state,act){
  prepare(4103);joinChar('mira')
  if(state.partyData)Game.s=state.partyData
  else{
   delete Game.s.roster.brann
   Game.s.party=['mira','kael','sera']
   Game.s.inv={potion:state.bottle??2,ether:1,feather:1}
   for(const p of partyChars()){p.shard=null;p.pendingPath=[]}
   Game.s.gold=0;healAll()
  }
  if(state.pine)siblings();else Detail.veteran(state)
  state.partyData=Game.s
  try{
   const opts=JSON.parse(localStorage.getItem(prefs))
   if(opts){for(let k of ['music','sfx'])AUD.setVol(k,opts.vol[k]);applyTextSize()}
  }catch{}
  const m=MAPS.town
  Object.assign(m,{name:'Fallow Harbor',npcs:[],chests:{},links:{},objs:[],canSave:false,warm:false})
  const npc=(id,x,y,color)=>m.npcs.push(person(id,x,y,color,[]))
  npc('pilot',32,24,'#34609b');npc('soup',7,20,'#b03735');npc('fish',16,13,'#339b86')
  npc('bell',27,13,'#583a83');npc('mara',10,21,'#6e7daf')
  m.npcs.at(-1).if='alarm'
  npc('porter',19,18,'#b48752');npc('keeper',8,27,'#4d8266');npc('vendor',12,9,'#785675')
  for(const n of m.npcs){n.still=true;n.spr={folk:n.id}}
  m.objs=[{x:29,y:14,id:'east'}]
  Field.tileLore=()=>null
  Field.interact=p=>act(p.npc?.id||p.obj?.id)
  Field.arrive=function(){
   Game.s.x=this.px;Game.s.y=this.py;Game.s.dir=this.dir
   if(this.px===29&&this.py===14){this.path=[];this.pending=null;act('east')}
   else if(this.py===35){this.path=[];this.pending=null;act('south')}
  }
  const x=state.partyData.map==='town'?Game.s.x:23,y=state.partyData.map==='town'?Game.s.y:19
  Object.assign(Field,{map:m,px:x,py:y,dir:3,trail:[[x-1,y,3],[x-2,y,3]],path:[],from:null,pending:null,busy:false,fade:0})
  Object.assign(Game.s,{map:'town',x,y})
  Game.mode='field'
 }
 function target(step){return step===0?[32,24]:step===1?[7,20]:[29,14]}
 function field(c,canvas,dt,s,locked){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  Game.s.flags.alarm=s.step>=3;Field.busy=locked
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);c.imageSmoothingEnabled=false
  drawField.call(Field,c,w,h,dt)
  if(s.m)return
  if(s.pine){
   const T=Field.S*16,cam=Field.cam()
   if(s.listening==="midnight"||s.goBack){
    c.fillStyle="#07133770";c.fillRect(0,0,w,h)
    for(const [x,y] of [[28,27],[10,15],[11,34],[18,24],[7,24],[20,31],[16,9],[26,14],[15,31],[6,15]]){
     const a=(x+.5)*T-cam.x,b=(y+.5)*T-cam.y
     const g=c.createRadialGradient(a,b,1,a,b,T*2)
     g.addColorStop(0,"#ffcf7d75");g.addColorStop(1,"#ffa84100")
     c.fillStyle=g;c.fillRect(a-2*T,b-2*T,T*4,T*4)
    }
    return
   }
   if(s.met){c.fillStyle=s.night?'#edab5836':'#47133760';c.fillRect(0,0,w,h)}
   for(let i=0;i<80;i++){
    let x=(i*97+Field.t*12+Math.cos(i+Field.t)*14)%w,y=(i*67+Field.t*23)%h
    c.fillStyle=i%2?'#ffb6b7ed':'#fff2c4ef';c.fillRect(x,y,3+Math.sin(i+Field.t)*2,2)
   }
   return
  }
  c.fillStyle='rgba(5,14,50,.28)';c.fillRect(0,0,w,h)
  const night=c.createLinearGradient(0,0,0,h)
  night.addColorStop(0,'#07132888');night.addColorStop(.45,'#13274510');night.addColorStop(1,'#04113036')
  c.fillStyle=night;c.fillRect(0,0,w,h)
  const T=Field.S*16,cam=Field.cam()
  for(const [x,y] of [[6,19],[15,12],[28,12],[7,20],[17,5],[31,20],[14,22],[4,24]]){
   let a=(x+.5)*T-cam.x,b=y*T-cam.y
   const g=c.createRadialGradient(a,b,1,a,b,T*2)
   g.addColorStop(0,'#ffbd5048');g.addColorStop(1,'#ff902400')
   c.fillStyle=g;c.fillRect(a-2*T,b-2*T,T*4,T*4)
  }
  // Lanterns follow the quay even under camera movement.
  for(const [x,y] of [[21,19],[29,20],[31,23],[8,20],[14,14],[24,14]]){
   if([[Field.rx,Field.ry],...Field.trail.slice(0,2)].some(([a,b])=>Math.abs(x-a)<.75&&Math.abs(y-b)<1))continue
   const u=(x+.52)*T-cam.x,v=(y+.14)*T-cam.y
   const g=c.createRadialGradient(u,v,0,u,v,T*1.5)
   g.addColorStop(0,'#ffad3877');g.addColorStop(1,'#ff800000')
   c.fillStyle=g;c.fillRect(u-2*T,v-2*T,T*4,T*4)
   c.fillStyle='#291b28';c.fillRect(u-2,v,4,T*.59);c.fillRect(u-6,v-10,12,15)
   c.fillStyle='#ffd483';c.fillRect(u-4,v-8,8,10);c.fillStyle='#fff4bf';c.fillRect(u-2,v-6,4,7)
  }
  for(let j=0;j<115;j++){c.fillStyle='#aadcff42';c.fillRect((j*59+w-Field.t*36%w)%w,(j*89+Field.t*290)%h,1,7)}
 }
 function tap(x,y,steer){
  if(steer)return Field.steer(x,y)
  const t=Field.S*16,cam=Field.cam()
  const o=[...Field.npcs(),...Field.map.objs].find(n=>Math.abs(x+cam.x-(n.x+.5)*t)<t*.65&&y+cam.y>(n.y-1.1)*t&&y+cam.y<(n.y+1)*t)
  if(o)return fieldTap.call(Field,(o.x+.5)*t-cam.x,(o.y+.5)*t-cam.y)
  return fieldTap.call(Field,x,y)
 }

 // The rescue has fixed medical supplies. The campaign unlocks the Still later.
 brewStep=()=>{}
 Menu.fieldBrews=null
 Battle.gameOver=async function(){
  const snap=this.B.snapshot
  this.teardown();Game.s=JSON.parse(snap)
  return 'lose'
 }
 async function fight(index,sim=false,inside=false){
  return Battle.start(forms[index],{sim,boss:index===3||index>=7,noflee:true,backdrop:index>=4?'cave':index===3?'monastery':inside||index?'ruins':'lake'})
 }
 async function menu(text,config){
  Game.mode='menu';Field.path=[];Field.pending=null
  if(config)await Menu.config()
  else for(;;){
   const [f,w]=Menu.frame(null)
   w.innerHTML='<div class="gold">'+(pine?'Pinefield':'Fallow Harbor')+' · '+Game.s.gold+' crowns</div><p class="small">'+esc(text)+'</p>'+partyChars().map(a=>Menu.charRow(a)).join('')
   Menu.paint(w)
   const k=await UI.choose(null,['Items','Equip','Combat guide','Config','Save','Close'].map(label=>({label,value:label})),{parent:f,grid:true,back:false})
   f.remove()
   if(!k||k==='Close')break
   if(k==='Save')break
   if(k==='Combat guide'){
    const [panel]=Menu.frame()
    await UI.choose(pine?'Festival games':'Watch detail',[{label:'Close'}],{parent:panel,back:false,desc:pine?'Strike restores 3 MP and adds a Chime note. Alternate Flame and Frost to double the second hit. Hush stops a charge for two notes. Try Prism and Duel to earn extra damage.':'Strike restores 3 MP and adds a note. Breakwater sweeps the pack. Bind cancels a charge. Riposte counters a physical hit. Jory treats wounds and revives fallen allies. Tallis can interrupt a charge with three Duel matches. Holdfast wards the party. Spend two Chime notes on Hush to stop all charges, or three for Refrain or Finale.'})
    panel.remove()
   }else await Menu[k.toLowerCase()]()
  }
  try{localStorage.setItem(prefs,JSON.stringify({vol:AUD.vol}))}catch{}
 }
 const watchFaces={}
 function portraitSheet(img){
  const styles=[]
  Object.keys(roles).forEach((id,i)=>{
   const [cv,c]=GFX.canvas(128,160)
   c.imageSmoothingEnabled=true;c.drawImage(img,img.width*i/3,0,img.width/3,img.height*.625,0,0,128,160)
   watchFaces[id]=cv.toDataURL()
   styles.push('img[src$="face'+faces[id]+'.webp"]{content:url('+cv.toDataURL()+')!important;object-fit:cover}')
  })
  const el=document.createElement('style');el.textContent=styles.join('');document.head.append(el);portraits=el
 }
 function show(canvas,images){
  AUD.unlock()
  Main.size()
  Main.ctx.drawImage(canvas,0,0,Main.W,Main.H)
  scenery[0]=images.street;scenery[2]=images.cut;scenery[3]=pine?(Field.map.id==='fallow10'?images.race:images.cellar):images.gut
  document.getElementById('harbor').hidden=true
 }
 function hide(state){
  state.partyData=Game.s
  Battle.B=null;Game.mode='field';UI.clear();AUD.stop();AUD.ambient(null)
  document.getElementById('harbor').hidden=false
 }
 return {isPine:()=>pine,faces:watchFaces,start,field,tap,target,menu,show,hide,fight,portraitSheet}
})()

