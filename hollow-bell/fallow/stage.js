// Small fixed palette stages. All high-contrast scenery stops above the play area.
;(()=>{
 DB.ITEMS.pinegrip={name:'Leather grip',kind:'relic',atk:4,price:0,desc:'Soft leather from Pinefield. +4 attack.'}
 const cache=new Map(),original=GFX.backdrop,F=FieldLab
 function stage(theme,aspect){
  const h=220,w=Math.round(h*aspect),key=theme+w
  if(cache.has(key))return cache.get(key)
  const [cv,g]=GFX.canvas(w,h)
  let seed=235
  const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n)
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),a,b)}
  const palettes={
   dusk:['#303051','#a46371','#f4aa77','#765367','#41394e','#312e42','#211f36'],
   tide:['#1b2846','#51738a','#92b8be','#43627a','#2a435c','#233748','#152338'],
   night:['#18152e','#4a3863','#be6378','#593958','#352743','#302738','#18192e'],
   vault:['#100f22','#253545','#48606b','#1a2938','#101b2c','#243441','#141b2a'],
   cellar:['#211827','#493239','#84523e','#322334','#201928','#382c33','#201b2b']
  }
  const [sky,haze,light,far,near,floor,deep]=palettes[theme]
  function wash(y,end,colors){
   const gr=g.createLinearGradient(0,y,0,end)
   colors.forEach((c,i)=>gr.addColorStop(i/(colors.length-1),c))
   rect(0,y,w,end-y,gr)
  }
  wash(0,42,[sky,haze,light])
  const indoors=theme==='vault'||theme==='cellar'
  if(!indoors){
   const x=w*.63
   for(let i=-9;i<=9;i++){
    const r=Math.round(Math.sqrt(85-i*i))
    rect(x-r,23+i,2*r,1,'#ffdfa8')
   }
   for(let i=0;i<18;i++)rect(rand(w),7+rand(20),rand(32)+6,1,'#eab6a54d')
   for(let i=0;i<w;i++){
    const v=Math.floor(25+5*Math.sin(i*.12)+4*Math.sin(i*.055)+rand(2))
    rect(i,v,1,42-v,far)
    const y=42-Math.floor(19*Math.pow(Math.abs(i/w-.52)*1.8,2)+3*Math.sin(i/10))
    rect(i,y,1,44-y,near)
   }
   for(const [t,y] of [[.13,16],[.19,22],[.86,19]]){
    const x=w*t
    rect(x,y,7,25,near);rect(x-1,y-1,9,2,near)
    rect(x+3,y-9,1,9,near);rect(x+4,y-9,6,2,near)
    rect(x+3,y+3,1,3,light)
   }
   wash(42,51,[near,far,floor])
   for(let i=0;i<30;i++)rect(x-14+rand(23),42+rand(8),rand(9)+1,1,'#ffe3b748')
  }else{
   for(let i=0;i<w;i+=32){
    rect(i,0,6,47,near);rect(i+5,8,1,37,far)
    for(let j=0;j<13;j++)rect(i+6+j,0,26-2*j,9+Math.floor(12-Math.sqrt(144-(12-j)**2)),near)
    rect(i,40,9,6,near)
    if(i%64===0){rect(i+7,22,2,6,near);rect(i+7,20,2,3,'#efbe89')}
   }
   wash(41,51,[near,floor])
  }
  wash(51,h,[floor,floor,deep])
  for(let i=0;i<185;i++)rect(rand(w),52+rand(h-52),3+rand(14),1,i%2?'#07112719':'#a7c9c70a')
  if(cache.size>10)cache.clear()
  cache.set(key,cv);return cv
 }
 GFX.backdrop=function(kind,w,h){
  const f=F.current(),b=Battle.B
  if(!b||!w||!h)return original.call(this,kind,w,h)
  const theme=f?.road?['','tide','tide','dusk','dusk','dusk','night','night'][b.opts.wave]:
   f?.story?f.chapterFight>=4?'cellar':f.chapterFight===0?'night':'vault':kind==='cave'?'cellar':'tide'
  return stage(theme,w/(h+40))
 }
 const loop=Battle.loop,menu=Battle.menu,cmd=Battle.doCmd,foe=Battle.foeTurn
 Battle.loop=function(){
  if(this.B.opts.spatial){
   if(this.B.fast){this.B.W=390;this.B.H=470;F.place(this.B)}
   Warnings.begin()
  }
  return loop.call(this)
 }
 Battle.menu=function(u){
  const promise=menu.call(this,u)
  if(this.B.opts.spatial){
   const grid=document.querySelector('#bcmd .skills'),alarm=document.querySelector('#bcmd .alarm')
   if(alarm&&Warnings.units().length)alarm.textContent=Warnings.label()
   if(grid)grid.style.gridTemplateColumns='repeat(3,minmax(0,1fr))'
   if(grid)UI.el('button','','Move<small>30% turn</small>',grid).onclick=()=>{
    const done=this.B.cmdResolve;this.B.cmdResolve=null;done?.('move')
   }
  }
  return promise
 }
 Battle.doCmd=function(u,k,auto){
  if(this.B.opts.spatial&&k==='move')return move(u)
  return cmd.call(this,u,k,auto)
 }
 async function move(u){const a=await F.choose(u,'move');return a?F.resolve(a):null}
 Battle.foeTurn=function(u){
  if(this.B.opts.spatial){
   if(u.charge?.zone)return Warnings.foe(u)
   if(!u.charge&&u.E.boss&&((u.beats=(u.beats||0)+1)%3===0)&&Warnings.arm(u,'rushline',this.alive('p')[0]))return 1.4
  }
  return foe.call(this,u)
 }
 const prism=CampaignRoster.skills.get('prism')
 if(prism){prism[0]='Split Beam';prism[1]='Aim three rays. Two blind, three pierce.'}
 const classicTrial=trial
 trial=async function(u,t,id,mode=0){
  if(id!=='duel'||mode||!Battle.B?.opts?.spatial||Battle.B.fast||Game.opts?.assist)return classicTrial(u,t,id,mode)
  const result=await Live.bladeUI(u,'duel',t)
  return result?{hits:result.hits,mode}:null
 }
 const art=perform,brew=brewCommand
 perform=async function(u,k,auto){
  if(auto||!Battle.B.opts.spatial||k!=='prism')return art(u,k,auto)
  const cost=CampaignRoster.skills.get(k)[2]
  if(!CampaignRoster.knows(u.id,k)||u.mp<cost)return null
  const a=await F.choose(u,k)
  if(!a)return null
  u.mp-=cost;return F.resolve(a)
 }
 brewCommand=async function(u,auto){
  if(auto||!Battle.B.opts.spatial||u.id!=='brann')return brew(u,auto)
  const l=still(),key=await Battle.sub('Brews · '+labLine(),formulas(l).map(k=>({value:k,label:recipes[k][0],right:'×'+l.stock[k],disabled:!l.stock[k],info:k==='cinder'?'Aim a fire blast. Up to 180 at the center.':recipes[k][2]})))
  if(!key||!l.stock[key])return null
  if(key!=='cinder')return brew(u,{key})
  const a=await F.choose(u,'cinderbomb')
  if(!a)return null
  l.stock.cinder--;return F.resolve(a)
 }
})()
