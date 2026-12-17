// Reuse the same identity, cadence and stance when the party faces him at Cairnfield.
const summerCommander=Object.freeze({level:16,hp:680,mp:42,str:86,mag:21,def:40,mdef:32,spd:36,ward:.4})
const Detail=(()=>{
 const oldStats=stats
 stats=function(p){
  if(p.id!=='mira')return oldStats(p)
  const d=summerCommander
  return {...oldStats(p),mhp:d.hp,mmp:d.mp,str:d.str,mag:d.mag,def:d.def,mdef:d.mdef,atk:d.str*3+12,spd:d.spd}
 }
 function veteran(s){
  const p=Game.s.roster.mira
  if(!s.veteran){p.lv=summerCommander.level;p.hp=stats(p).mhp;p.mp=stats(p).mmp;p.xp=0;s.veteran=true}
 }
 const folk=['pilot','soup','fish','bell','mara','porter','keeper','vendor'],crew=['captain','tallis','jory','brann',...folk],frames=new Map()
 let imgs
 const oldHero=ValeArt.hero
 // Both ranks wear the watch blues. Keep hair, skin, trim and metal ramps intact.
 function uniform(sheet,portrait){
  const [a,g]=GFX.canvas(sheet.width,sheet.height)
  g.drawImage(sheet,0,0)
  const x=portrait?512:0,y=portrait?480:344
  const pixels=g.getImageData(x,y,portrait?512:1536,portrait?544:340),d=pixels.data
  for(let i=0;i<d.length;i+=4){
   const r=d[i],green=d[i+1],blue=d[i+2]
   if(blue>r+6&&green>r+5&&green>blue*.64){
    d[i]=r*.78+blue*.19;d[i+1]=green*.44+blue*.11;d[i+2]=blue*.92+green*.12
   }
  }
  g.putImageData(pixels,x,y)
  if(portrait)a.src=a.toDataURL('image/webp',.92)
  return a
 }
 function install(images){
  images.soldiers=uniform(images.soldiers,false)
  if(images.faces)images.faces=uniform(images.faces,true)
  imgs=images
  const district=paintPlace
  paintPlace=function(c,o,x,y,t,time){
   if(o.cell!==11)return district(c,o,x,y,t,time)
   const w=6*t,b=y+t*.78+Math.sin(time*1.8)*2
   c.save();c.imageSmoothingEnabled=true
   c.translate(x+t*.5,b);c.fillStyle='#09163280';c.beginPath();c.ellipse(0,0,w*.43,t*.3,0,0,7);c.fill()
   c.drawImage(images.relics,0,0,1254,716,-w/2,-w*.57,w,w*.57)
   c.scale(1,-.25);c.globalAlpha=.19;c.drawImage(images.relics,0,0,1254,716,-w/2,-w*.57,w,w*.57);c.restore()
  }
  ValeArt.hero=function(id,d,f,pose,t){
   const n=['linn','rook','tailor','dancer','florist','flute'].indexOf(id)
   const row=n<0?crew.indexOf(id):12+n
   if(row<0)return oldHero(id,d,f,pose,t)
   const side=d>=2,col=n>=2?n-2:n<0&&row>=4?(row-4)%4:side?(f||pose==='attack'?1:2):d?3:0
   const flip=(row<4||n===0||n===1)&&(d===3||!side&&f===2)
   const crown=(n===0||n===1)&&!pose&&Game.s?.flags?.crowns
   const key=[row,col,flip,!!f,pose,crown].join()
   if(frames.has(key))return frames.get(key)
   const [a,g]=GFX.canvas(48,pose?39:72)
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   if(!pose)g.scale(2,2)
   g.translate((pose?24:12)+((pose==='attack')?-3:0),(pose?39:36)-1-(f?1:0))
   if(flip)g.scale(-1,1)
   if(pose==='hurt')g.rotate(.16)
   if(n>=0)g.drawImage(imgs.siblings,384*col,[0,335,677][Math.min(2,n)],384,335,-18,-34,36,34)
   else g.drawImage(row>=3?imgs.folk:imgs.soldiers,384*col,[4,344,686][row>=3?Math.floor(row/4):row],384,330,-18,-34,36,34)
   if(crown){
    g.drawImage(imgs.siblings,464,679,224,65,side?-11:-10,-35,20,7)
    g.fillStyle='#ffcb6a';g.fillRect(side?-6:-5,-29,10,1)
   }
   frames.set(key,a);return a
  }
 }
 const cuts=[[6,58,602,453],[610,58,630,458],[3,606,537,622],[541,547,708,689]]
 function monster(g,i,x,y,w,flip=false){
  let b=cuts[i],h=w*b[3]/b[2]
  g.save();g.translate(x,y);if(flip)g.scale(-1,1)
  g.imageSmoothingEnabled=true;g.drawImage(imgs.reef,...b,-w/2,-h,w,h);g.restore()
 }
 const cache=new Map(),fallback=GFX.monster
 GFX.monster=(tpl,pal,size)=>{
  if(tpl==='dancer'||tpl==='florist')return ValeArt.hero(tpl,0,0)
  if(imgs&&tpl.startsWith('mill')){
   const key=tpl+':'+size
   if(cache.has(key))return cache.get(key)
   const [a,g]=GFX.canvas(size,size)
   const [x,y,w,h]=[[32,136,558,222],[696,65,762,280],[0,475,628,432],[632,400,904,546]][Number(tpl.slice(4))]
   g.imageSmoothingEnabled=true;g.drawImage(imgs.rats,x,y,w,h,0,size-size*h/w,size,size*h/w)
   cache.set(key,a);return a
  }
  if(!imgs)return fallback(tpl,pal,size)
  let i=tpl==='shell'?3:tpl==='eel'?2:0
  const key=i+'-'+size
  if(cache.has(key))return cache.get(key)
  const [a,g]=GFX.canvas(size,size)
  monster(g,i,size/2,size-1,size*(i===2?.83:1))
  cache.set(key,a);return a
 }
 function shore(c,t){
  const crabs=[[117,196,13],[157,181,18],[184,207,21],[201,166,14],[221,194,17],[261,200,13],[292,181,15],[273,222,20]]
  crabs.forEach(([x,y,size],j)=>{
   const time=t/(2.65+j*.29)+j*1.637,k=Math.floor(time),f=time-k
   const hash=n=>Math.sin(n*78.531+j*7.3)
   const ease=f<.57?0:(1-Math.cos((f-.57)*Math.PI/.43))*.5
   const a=hash(k),b=hash(k+1)
   monster(c,f<.43?1:0,x+14*(a+(b-a)*ease),y+6*(hash(k+11)*(1-ease)+hash(k+12)*ease),size,f<.57?x>200:b<a)
  })
 }
 recipes.cinder[2]='180 base fire damage to one foe.'
 const captain=[['Breakwater','Sweep the entire pack for 85% attack. Bypasses shell armor.',6,'sweep'],arts.mira[1],['Rally','Choose an ally to act next. They recover 5 MP.',3,'rally']]
 schools.mira=['Orders','Breakwater · Holdfast · Rally'];arts.mira=captain
 schools.kael=['Fencing','Duel · Bind · Riposte']
 arts.kael=[arts.kael[1],['Bind','Cancel a charge and halve defense for three turns.',4,'bind'],['Riposte','Step in for the party and counter the next physical blow.',3,'riposte']]
 schools.sera=['First aid','Dress wound · Flare · Salts']
 arts.sera=[['Dress wound','Restore 95 HP and stop poison.',4,'dress'],['Flare','Blind the pack for two turns.',3,'flare'],['Salts','Bring a fallen ally back with 65 HP.',6,'salts']]
 const performBase=perform,hitBase=Battle.strike,oldMenu=Battle.menu
 Battle.menu=function(u){
  let promise=oldMenu.call(this,u)
  const tip=document.querySelector('#bcmd .tactic')
  if(tip&&!this.alive('e').some(v=>v.charge)&&this.B.notes<3)tip.textContent=schools[u.id]?.[1]||'Brewed stock • limited uses'
  return promise
 }
 Battle.strike=async function(u,v,o){
  const guard=this.alive('p').find(p=>p.st.riposte)
  if(!guard||!o.phys||u.side!=='e'||o.counter)return hitBase.call(this,u,v,o)
  delete guard.st.riposte
  const result=await hitBase.call(this,u,guard,{...o,phys:o.phys*.25})
  if(!guard.ko)await hitBase.call(this,guard,u,{phys:2.6,counter:true,pierce:true})
  return result
 }
 perform=async function(u,id,auto){
  if(!['sweep','rally','bind','riposte','dress','flare','salts'].includes(id))return performBase(u,id,auto)
  const [name,desc,cost]=arts[u.id].find(a=>a[3]===id)
  if(u.mp<cost)return null
  const b=Battle.B,all=Battle.alive('p'),foes=Battle.alive('e')
  let list=id==='salts'?b.party.filter(a=>a.ko):id==='rally'?all.filter(a=>a!==u):id==='bind'?foes:id==='dress'?all:[u]
  if(!list.length){await Battle.say('No eligible target.',520);return null}
  const t=auto||list.length===1?list[0]:await Battle.sub(name,list.map((p,i)=>({label:p.name,right:p.hp+' HP',value:p})))
  if(!t)return null
  Battle.clearCmd();u.mp-=cost
  if(!b.fast){b.cut={id:u.id,text:name,start:b.t};AUD.sfx('ok')}
  switch(id){
   case 'sweep':await Battle.lunge(u);for(const f of foes)await Battle.strike(u,f,{phys:.85,pierce:true});break
   case 'bind':t.charge=null;t.st.rend=3;await Battle.strike(u,t,{phys:1.15});break
   case 'riposte':u.st.riposte=2;break
   case 'flare':for(const f of foes){f.st.blind=2;Battle.castFx(f,'fire')}break
   case 'dress':Battle.heal(t,95);delete t.st.poison;break
   case 'salts':t.ko=false;t.hp=65;t.next=u.next+Battle.wait(t);Battle.castFx(t,'holy');break
   case 'rally':t.next=u.next;t.mp=Math.min(t.mmp,t.mp+5);break
  }
  await Battle.say(name,400);return 1
 }
 const partyUI=Battle.renderParty
 Battle.renderParty=function(){
  partyUI.call(this)
  if(!Watch.isPine()&&!this.B.fast)for(const u of this.B.party){
   const img=document.querySelector('#bparty img[src="'+portrait(u.id)+'"]')
   if(img&&Watch.faces[u.id])img.srcset=Watch.faces[u.id]
  }
 }
 const autoBase=Battle.autoAct
 Battle.autoAct=function(u){
  if(Watch.isPine())return autoBase.call(this,u)
  let foes=this.alive('e')
  if(this.B.notes>=2&&foes.some(f=>f.charge))return perform(u,'hush',true)
  if(u.id==='brann')return autoBase.call(this,u)
  if(u.id==='mira'&&foes.length>1&&u.mp>=6)return perform(u,'sweep',true)
  if(u.id==='kael'&&u.mp>=5)return perform(u,'duel',foes[0])
  if(u.id==='sera'&&u.mp>=6&&this.B.party.some(p=>p.ko))return perform(u,'salts',true)
  return this.doCmd(u,'attack',foes[0])
 }
 return {veteran,shore,install,monster}
})()

