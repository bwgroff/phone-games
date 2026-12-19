// Independent full-length encounters using the Salt Road combat rules.
// No camp inventory, progression or road checkpoint is read or written.
const NightWatch=(()=>{
 const D=Disciplines,F=FieldLab
 const fights={
  lantern:['The last lantern','A Mender will restore 360 HP to the wounded Hunter. The Hunter is tracking Orin.','alchemist',4],
  drums:['The drum bridge','The Drummer doubles the next charged attack. Rush is already aimed down the bridge.','duelist',3],
  molt:['The hollow crown','The Regent shrugs off 75% of damage until its charge ends. Its shell closes on its next turn.','chronomancer',7]
 }
 const key='fallow-night-watch-1'
 function records(){try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}}
 function panel(){
  const done=records(),open=new URLSearchParams(location.search).has('watch')
  return '<details '+(open?'open':'')+'><summary>Night Watch · Three full battles</summary><p>Nell, Rook, Linn and Orin · Level 8. Defeat every enemy. Each fight starts fresh.</p><div class="trials">'+
   Object.entries(fights).map(([id,[title,hint,hero]],i)=>'<button data-scene="'+id+'"><canvas data-who="'+hero+'" width="96" height="144"></canvas><span><em>'+(i===2?'Boss':'Battle '+(i+1))+(done[id]?' · Best '+done[id]+' actions':'')+'</em><strong>'+title+'</strong><small>'+hint+'</small></span></button>').join('')+'</div></details>'
 }
 function settings(id){
  const c=Expedition.settings('clock')
  delete c.road
  c.scenario=id;c.stock=2;c.initialSteps=160
  c.builds.alchemist.ranks=[8,4,0]
  return c
 }
 async function run(c,l,sim,encounter){
  const id=c.scenario,wave=fights[id][3]
  const {form,opts}=Expedition.waveData(c,l,sim,wave,encounter)
  l.scenario=id;l.log=[];l.actionCount=0
  l.field.night={id,restored:0,beats:0,powered:0,openDamage:0,windows:0,open:false}
  const profile=opts.enemyProfile
  // Separate the drummer from the otherwise identical claw on this wave.
  if(id==='drums'){
   profile.drummer={...profile.claw,tpl:DB.ENEMIES.grey.tpl,role:'drummer',name:'Drummer',spd:22}
   form[0]='drummer'
  }
  const result=await Battle.start(form,opts)
  const b=Battle.B,hp=Math.round(100*b.party.reduce((v,p)=>v+p.hp,0)/b.party.reduce((v,p)=>v+p.mhp,0))
  l.history.push({result,hp,actions:l.actionCount,turns:b.turns,potions:Game.s.inv.potion||0})
  if(!sim&&result==='win'){
   const done=records()
   done[id]=Math.min(done[id]||Infinity,l.actionCount)
   try{localStorage.setItem(key,JSON.stringify(done))}catch{}
  }
  return l
 }
 function prepare(b){
  const n=b.opts.lab.field.night
  const [nell,rook,linn,orin]=b.party,[a,h,c,d]=b.foes
  function set(v,at,hp,str){
   v.next=at;v.hp=v.mhp=hp;v.atk=str*3;v.str=str
  }
  nell.next=0;rook.next=12;linn.next=18;orin.next=16
  if(n.id==='lantern'){
   set(a,9,490,31);set(h,14,615,48);set(c,22,490,40);set(d,26,610,45)
   h.hp=190
   Warnings.arm(h,'hunt',orin)
   orin.hp=Math.round(orin.mhp*.55)
  }else if(n.id==='drums'){
   set(a,5,800,51);set(h,20,690,54);set(c,25,725,58);set(d,10,875,50)
   Warnings.arm(d,'rushline',rook)
   Warnings.arm(c,'hunt',nell)
  }else{
   set(a,20,550,45);set(h,24,620,50);set(c,9,2900,60)
   Warnings.arm(c,'quake',linn)
   Warnings.arm(h,'hunt',orin)
  }
 }
 function weakest(){return D.enemy().sort((x,y)=>(y.mhp-y.hp)-(x.mhp-x.hp))[0]}
 function draw(g){
  const f=F.current(),n=f.night
  if(f.action||f.live)return
  const foes=D.enemy(),s=Battle.B.S
  g.save()
  g.lineWidth=2.5;g.lineCap='round';g.shadowColor='#041221';g.shadowBlur=3
  for(const v of foes){
   const {x,y}=F.center(v)
   if(v.E.role==='mender'&&n.id==='lantern'&&!v.mute&&!(v.pulses%2)){
    const t=weakest()
    if(t.hp===t.mhp)continue
    const p=F.center(t)
    g.strokeStyle='#89ffc3'
    if(v!==t){
     g.setLineDash([3,6]);g.beginPath();g.moveTo(x,y-15*s)
     g.quadraticCurveTo((x+p.x)/2,Math.min(y,p.y)-48*s,p.x,p.y-24*s);g.stroke();g.setLineDash([])
    }
    g.beginPath();g.moveTo(p.x-5,p.y-24*s);g.lineTo(p.x+5,p.y-24*s)
    g.moveTo(p.x,p.y-24*s-5);g.lineTo(p.x,p.y-24*s+5);g.stroke()
   }
   const shell=v.E.role==='regent',power=n.beats&&v.charge?.zone
   if(!shell&&!power)continue
   g.strokeStyle=power?'#ffb545':n.open?'#85ffdd':'#c3d6ee'
   const r=(power?22:n.open?39:32)*s,arc=n.open?.34:.98
   for(const angle of [0,Math.PI]){
    g.beginPath();g.arc(x,y,r,angle-arc,angle+arc);g.stroke()
   }
  }
  g.restore()
 }
 function label(){
  const n=F.current().night
  const alive=role=>D.enemy().find(v=>v.E.role===role)
  if(n.id==='lantern'){
   const m=alive('mender'),t=weakest()
   return m&&!m.mute&&!(m.pulses%2)&&t?.hp<t?.mhp?'Mender → '+t.name+'  +'+Math.min(360,t.mhp-t.hp)+' HP':''
  }
  if(n.id==='drums')return n.beats?'Next charged attack ×2':alive('drummer')?'Drummer → next charge ×2':''
  return alive('regent')?(n.open?'Shell open · 150% damage until Regent acts':'Shell shut · 25% damage'):''
 }
 async function foe(u,normal){
  const n=F.current().night,role=u.E.role
  if(n.id==='lantern'&&role==='mender'){
   u.pulses=(u.pulses||0)+1
   const t=weakest()
   if(u.pulses%2&&!u.mute&&t.hp<t.mhp){
    const heal=Math.min(360,t.mhp-t.hp)
    n.restored+=heal
    await Battle.say('Mender restores '+t.name,380)
    Battle.heal(t,heal);return 1
   }
   return Battle.foeSkill(u,'attack')
  }
  if(role==='drummer'){
   if(!n.beats&&!u.mute){
    n.beats=1
    if(!Battle.B.fast)AUD.sfx('big')
    await Battle.say('Drumbeat · next charge ×2',600)
    return 1
   }
   return Battle.foeSkill(u,'attack')
  }
  if(n.id==='drums'&&n.beats&&u.charge?.zone&&u.charge.t===1){
   n.beats=0;n.powered++
   const power=u.atk
   u.atk*=2
   try{return await normal(u)}finally{u.atk=power}
  }
  if(role==='regent'){
   if(u.charge?.t>1)return normal(u)
   if(!n.open){
    // Interrupting the wind-up also forces the shell to open at its due time.
    if(u.charge)await normal(u)
    if(!u.ko){
     n.open=true;n.windows++
     await Battle.say('Shell open · strike now',470)
    }
    return 1
   }
   n.open=false
   const party=D.ally()
   const t=party.slice().sort((v,w)=>v.hp-w.hp)[0]
   if(t)Warnings.arm(u,n.windows%2?'hunt':'quake',t)
   await Battle.say('Shell closes',380)
   return 1
  }
  return normal(u)
 }
 function damage(t,d){
  const n=F.current()?.night
  if(!n||t.E?.role!=='regent')return d
  return Math.round(d*(n.open?1.5:.25))
 }
 function summary(c,l){
  const id=c.scenario,ids=Object.keys(fights),next=ids[ids.indexOf(id)+1]
  const n=l.field.night,h=l.history[0]
  const fact=id==='lantern'?n.restored+' HP restored by the Mender':id==='drums'?n.powered+' empowered attacks released':n.openDamage+' damage across '+n.windows+' openings'
  return '<div class="results"><b>'+fights[id][0]+' · '+(h.result==='win'?'Victory':'Defeat')+'</b><p>'+fact+'</p><small>'+h.actions+' party actions · '+h.hp+'% HP · '+h.potions+' potions left</small><div class="row"><button data-scene="'+id+'">Retry</button>'+(next?'<button data-scene="'+next+'">Next · '+fights[next][0]+'</button>':'')+'</div></div>'
 }
 return {fights,panel,settings,run,prepare,foe,draw,label,damage,summary}
})()
