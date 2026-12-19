const Expedition=(()=>{
 const D=Disciplines,F=FieldLab,key='fallow-salt-road-1'
 const stages=[
  ['The tidal flats','Three scavengers share a feeding ground. Line up a cut or spread a blast.',0,'claw claw claw'],
  ['The salt pans','Hunters pick off isolated allies. A gold ring follows its target. Shield them or interrupt the Hunter.',2,'hunter claw hunter'],
  ['Pilgrim bridge','A blue arc means the Guard is protecting a neighbor. Separate them or kill the guard.',1,'claw guard claw lancer'],
  ['Low water','Menders retreat and heal the most wounded foe. Shut them down early.',0,'mender hunter claw lancer'],
  ['Broken causeway','The purple lane turns with the Lancer’s position. Move, interrupt or pull it off course.',2,'lancer guard hunter lancer'],
  ['Floodgates','A Caller aims at crowded ground. Leave the red circle before it breaks.',0,'mender guard hunter caller'],
  ['The Brine Regent','Rupture leaves burning brine for two boss turns. Move clear or lose 55 HP each pulse.',2,'mender hunter regent']
 ]
 const roles={
  claw:['crab','Claw',340,31,21],hunter:['eel','Hunter',350,36,27],
  guard:['breakshell','Guard',530,34,19],lancer:['black','Lancer',405,35,25],
  mender:['grey','Mender',325,27,26],caller:['white','Caller',560,37,24],
  regent:['breakshell','Brine Regent',1950,42,26]
 }
 const slot=c=>key+(c?.clockRun?'-clock':'')
 function load(clockRun=false){try{const p=JSON.parse(localStorage.getItem(slot({clockRun})));return p?.c?.road&&stages[p.wave-1]?p:null}catch{return null}}
 function settings(mode,c){
  if(mode==='resume'||mode==='resume-clock'){const s=load(mode==='resume-clock');return s?{...s.c,resume:s}:null}
  let v=F.settings(0)
  v.team.push('guardian');v.builds.guardian.ranks=[6,2,4]
  v.builds.alchemist.ranks=[8,4,0]
  v.initialSteps=115
  if(mode==='clock'){
   v.team=['chronomancer','duelist','lightweaver','alchemist']
   v.builds.chronomancer.ranks=[2,6,4]
   v.builds.chronomancer.forks['2-1']=1
   v.builds.duelist.ranks=[2,6,4]
  }
  if(mode==='custom')v=F.settings(0,c)
  return {...v,road:true,waves:7,clockRun:mode==='clock'}
 }
 function panel(){
  const p=load(),clock=load(true)
  return '<details '+(p||clock||new URLSearchParams(location.search).has('gauntlet')?'open':'')+'><summary>The Salt Road · Gauntlet</summary><p>Six fights and a boss. HP, MP, brews and supplies carry over. Choose gear after the bridge. Retry from the last stop.</p>'+
   '<small>Nell’s party has a separate save. Starting a new run replaces that slot only. Custom and Commander parties share a slot.</small>'+
   (clock?'<button data-road="resume-clock">Resume Nell · '+clock.wave+'/7 · '+stages[clock.wave-1][0]+'</button>':'')+
   (p?'<button data-road="resume">Resume original slot · '+p.wave+'/7 · '+stages[p.wave-1][0]+'</button>':'')+
   '<button style="width:100%;margin:8px 0;background:#20434e" data-road="clock">Start · Nell, Rook, Linn & Orin</button><div class="row"><button data-road="new">Start · Orin, Linn, Rook & Commander</button><button data-road="custom">Start with my builds</button></div></details>'
 }
 function waveData(c,l,sim,wave,encounter){
  const [name,hint,index,pack]=stages[wave-1]
  const {opts}=encounter({...c,field:index},l,sim,wave)
  const form=pack.split(' '),ratio=c.team.length/4,scale=(1+.075*(c.enemyLevel-8))*c.boost
  Object.assign(l.field,{road:true,name,hint,layout:wave===3?[[.105,.54],[.29,.54],[.47,.54],[.65,.54]]:wave===7?[[.13,.09],[.15,.86],[.51,.48]]:null})
  opts.boss=wave===7
  for(const role of form){
   const [id,title,hp,str,spd]=roles[role],boss=role==='regent'
   const power=Math.round(str*scale*(.52+.48*ratio))
   opts.enemyProfile[role]={...DB.ENEMIES[id],role,name:title,boss,hp:Math.round(hp*ratio*scale/(boss?DB.TUNE.bossHp:DB.TUNE.hp)),
    str:power,mag:power,def:role==='guard'?46:21,mdef:19,spd,skills:[['attack',1]],counter:false,scale:boss?1.35:1,xp:0,ap:0,gold:0,drop:null}
  }
  return {form,opts}
 }
 const distance=(a,b)=>Math.hypot(a.px-b.px,a.py-b.py)
 function target(isolate){
  const party=D.ally()
  function value(p){
   const d=Math.min(...party.filter(v=>v!==p).map(v=>distance(p,v)),200)
   return (isolate?d:-d)-p.hp/p.mhp*45
  }
  return party.sort((a,b)=>value(b)-value(a))[0]
 }
 function prepare(b){
  const f=F.current(),l=D.lab()
  if(f.story){
   if(!b.opts.boss&&f.chapterFight===2){
    Warnings.arm(b.foes[0],'hunt',D.ally().at(-1))
    b.foes[0].next=Math.max(b.foes[0].next,...D.ally().map(u=>u.next+1))
   }
   if(b.opts.boss){
    const boss=b.foes[0]
    Warnings.arm(boss,'quake',D.ally()[0])
    boss.next=Math.max(boss.next,...D.ally().map(u=>u.next+1))
   }
   return
  }
  for(const u of b.party){
   if(l.gear==='mail'){u.def+=14;u.mdef+=12}
   if(l.gear==='edge'){u.atk*=1.16;u.mag*=1.16}
   if(l.gear==='charm')D.shield(u,u.mhp*.1)
  }
  const lead=['','','hunter','lancer','hunter','lancer','caller','regent'][b.opts.wave]
  const caster=b.foes.find(t=>t.E.role===lead)
  if(caster)Warnings.arm(caster,spell(caster),target(caster.E.role==='hunter'))
 }
 const spell=u=>({hunter:'hunt',lancer:'rushline',caller:'quake',regent:'quake'})[u.E.role]
 async function foe(u){
  const b=Battle.B,role=u.E.role,n=u.actions=(u.actions||0)+1
  if(role==='mender'&&!u.mute){
   if(n===1){
    const ys=[.04,.5,.95].filter(y=>D.enemy().every(v=>v===u||v.home[0]>.29||Math.abs(v.home[1]-y)>.31))
    if(ys.length){u.home=[.1,ys.sort((a,z)=>Math.abs(z-u.home[1])-Math.abs(a-u.home[1]))[0]];F.place(b)}
   }
   const hurt=D.enemy().sort((a,b)=>(b.mhp-b.hp)-(a.mhp-a.hp))[0]
   if(hurt.mhp-hurt.hp>65&&n%3){
    await Battle.say('Mender heals '+hurt.name,330);Battle.heal(hurt,135);return 1
   }
  }
  const t=target(role==='hunter'||role==='claw')
  if(spell(u)&&(n%2||role==='regent')&&Warnings.arm(u,role==='regent'&&n%3===2?'hunt':spell(u),t)){
   await Battle.say(u.name+' prepares '+DB.ESKILL[u.charge.sk].name,375)
   return Math.max(1,(Math.min(...D.ally().map(p=>p.next))+1-u.next)/Battle.wait(u))
  }
  await Battle.strike(u,t,{phys:u.bound?.5:1})
  return 1
 }
 function checkpoint(c,l,wave){
  const {resume,...config}=c
  return JSON.parse(JSON.stringify({c:config,wave,history:l.history,carry:l.carry,gear:l.gear,inv:Game.s.inv}))
 }
 function restore(l,p){
  const copy=JSON.parse(JSON.stringify(p))
  Object.assign(l,{history:copy.history,carry:copy.carry,gear:copy.gear})
  Game.s.inv=copy.inv
 }
 function use(l,id,k){
  const t=l.carry[id],i=DB.ITEMS[k],bag=Game.s.inv
  if(!bag[k]||!i||!t)return
  if(i.revive&&t.ko){t.ko=false;t.hp=Math.round(i.revive*t.mhp)}
  else if(!t.ko&&i.heal&&t.hp<t.mhp)t.hp=Math.min(t.mhp,t.hp+i.heal)
  else if(!t.ko&&i.mp&&t.mp<t.mmp)t.mp=Math.min(t.mmp,t.mp+i.mp)
  else return
  bag[k]--
 }
 function camp(l,wave,failed,saved){
  Game.mode='menu'
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'})
  host.style.cssText='position:fixed;inset:0;background:linear-gradient(#1d3646,#090e20);color:#f5e8cf;z-index:251;overflow:auto;touch-action:pan-y'
  document.body.append(host)
  const [title,hint]=stages[wave-1]
  return new Promise(done=>{
   function render(){
    const last=l.history.at(-1),bag=Game.s.inv
    const gear={edge:'Honed steel · +16% attack and magic',mail:'Reef mail · +14 defense, +12 magic defense',charm:'Salt charm · 10% shield every fight'}
    root.innerHTML='<style>main{margin:auto;max-width:510px;font:15px/1.45 system-ui;padding:max(24px,env(safe-area-inset-top)) 18px 60px}h1{font:32px Georgia;margin:8px 0}small{color:#8edcd1}section{padding:9px 0;border-bottom:1px solid #436075}button{font:inherit;padding:9px;border:1px solid #718e9f;background:#18293d;color:inherit;border-radius:6px;margin:4px 4px 0 0;min-height:44px}button[aria-pressed=true],#go{background:#f0c583;color:#101c2b}button:disabled{opacity:.4}footer{margin-top:20px}</style><main><small>THE SALT ROAD　·　'+wave+' / 7</small><h1>'+(failed?'Defeated at ':'')+title+'</h1>'+hint+
     (failed?'<p>Retry restores the party and inventory from before this battle.</p>':(last?'<p>'+last.turns+' turns last fight · '+last.hp+'% HP left · '+l.steps+' steps of brewing on the way here</p>'+recap(last.log):'<p>Drag on the field or pad. Release to commit. Slide off to cancel. Move costs 30% of a turn.</p>')+
     Object.entries(l.carry).map(([id,t])=>'<section><b>'+D.heroes[l.members[id].hero].name+'</b>　'+(t.ko?'KO':t.hp+'/'+t.mhp+' HP')+' · '+t.mp+'/'+t.mmp+' MP<br>'+
      (t.ko?['feather']:['potion','ether']).filter(k=>bag[k]&&(k!=='potion'||t.hp<t.mhp)&&(k!=='ether'||t.mp<t.mmp)).map(k=>'<button data-id="'+id+'" data-item="'+k+'">'+DB.ITEMS[k].name+' ×'+bag[k]+'</button>').join('')+
      (t.stock?'<small>'+Object.entries(t.stock).filter(([,v])=>v).map(([k,v])=>D.skills[k].name+' ×'+v).join(' · ')+'</small>':'')+'</section>').join('')+
     (wave===4?'<p>Choose one reward for the party</p>'+Object.entries(gear).map(([k,v])=>'<button data-gear="'+k+'" aria-pressed="'+(l.gear===k)+'">'+v+'</button>').join(''):l.gear?'<p>'+gear[l.gear]+'</p>':''))+
     '<footer><button id="go" '+(!failed&&wave===4&&!l.gear?'disabled':'')+'>'+(failed?'Retry':'Enter battle')+'</button><button id="leave">'+(saved?'Save & exit':'Exit · storage unavailable')+'</button></footer></main>'
   }
   root.addEventListener('click',e=>{
    const d=e.target.dataset
    if(d.item){use(l,d.id,d.item);render()}
    if(d.gear){l.gear=d.gear;render()}
    if(['go','leave'].includes(e.target.id)){host.remove();done(e.target.id==='go')}
   })
   render()
  })
 }
 function recap(log){
  if(!log?.length)return ''
  const seconds=log.reduce((s,a)=>s+a.ms,0)/1000
  const longest=log.reduce((v,a)=>v.ms>=a.ms?v:a)
  return '<details style="margin:10px 0;color:#c5e4e3"><summary style="cursor:pointer;padding:6px 0">'+log.length+' actions · '+seconds.toFixed(1)+'s · Longest was '+longest.name+'</summary>'+
   '<small>From choosing a skill until it resolves, including animation. Pauses can add time.</small>'+
   log.map(a=>'<div style="border-top:1px solid #34515d;padding:5px 0">'+a.actor+' · '+a.name+' <small>'+ (a.ms/1000).toFixed(1)+'s'+(a.damage?' · '+a.damage+' damage':'')+(a.heal?' · +'+a.heal+' HP':'')+(a.interrupt?' · '+a.interrupt+' stopped':'')+'</small></div>').join('')+'</details>'
 }
 function summary(l){
  const wins=l.history.filter(h=>h.result==='win').length
  return '<div class="results"><b>The Salt Road · '+wins+' / 7 cleared</b>'+l.history.map(h=>'<p>'+h.wave+' · '+stages[h.wave-1][0]+(h.result==='win'?'':' · Defeat')+'</p><small>'+h.hp+'% HP · '+h.mp+' MP · '+h.potions+' potions left</small>'+recap(h.log)).join('')+'</div>'
 }
 function save(p){try{localStorage.setItem(slot(p.c),JSON.stringify(p));return true}catch{return false}}
 async function run(c,l,sim,encounter){
  l.road=true
  let wave=c.resume?.wave||1
  if(c.resume)restore(l,c.resume)
  while(wave<=7){
   if(!sim){
    const saved=save(checkpoint(c,l,wave))
    const proceed=await camp(l,wave,false,saved)
    save(checkpoint(c,l,wave))
    if(!proceed)break
   }else if(wave===4&&!l.gear)l.gear=c.gear||'edge'
   const before=checkpoint(c,l,wave)
   l.log=[]
   const {form,opts}=waveData(c,l,sim,wave,encounter)
   const result=await Battle.start(form,opts),b=Battle.B
   for(const u of b.party){
    if(result==='win'&&wave<7)D.heroes[l.members[u.id].hero].walk?.(u,l.steps)
    const {hp,mp,ko,mhp,mmp,stock,progress}=u
    l.carry[u.id]={hp,mp,ko,mhp,mmp,stock,progress}
   }
   const hp=Math.round(100*b.party.reduce((a,u)=>a+u.hp,0)/b.party.reduce((a,u)=>a+u.mhp,0))
   l.history.push({wave,result,hp,log:l.log,turns:b.turns,potions:Game.s.inv.potion||0,mp:b.party.reduce((a,u)=>a+u.mp,0)})
   if(result!=='win'){
    if(sim||!await camp(l,wave,true,!!load(c.clockRun)))break
    restore(l,before);continue
   }
   if(++wave===8&&!sim)try{localStorage.removeItem(slot(c))}catch{}
  }
  return l
 }
 return {summary,settings,panel,prepare,foe,run,stages,checkpoint,restore,use,waveData}
})()
