// Shared combat definitions. Save progress by character identity, never by
// the four legacy battle slots. Campaign scripts grant lessons at story events.
const CampaignRoster=(()=>{
 const skills=new Map()
 for(const row of [...Object.values(arts).flat(),...Object.values(lessons).flat()]){
  if(row[3]!=='signature')skills.set(row[3],row.slice(0,4))
 }
 for(const row of [
  ['Interpose','Take physical hits for allies at half damage until your next turn.',2,'interpose'],
  ['Holdfast','Time the brace to ward everyone. A late brace protects only you.',4,'holdfast'],
  ['Breakwater','Sweep all foes for 85% attack. Ignores armor.',6,'sweep'],
  ['Bind','Cancel a charge and halve armor for three turns.',4,'bind'],
  ['Riposte','Intercept and counter the next physical blow.',3,'riposte'],
  ['Dress wound','Restore 95 HP and cure poison.',4,'dress'],
  ['Flare','Blind the pack for two turns.',3,'flare'],
  ['Salts','Revive a fallen ally with 65 HP.',6,'salts'],
  ['Feint','Match shifting controls. Two parries restore 4 MP.',9,'feint'],
  ['Still hour','Delay every enemy by half a turn.',10,'hour'],
  ['Tempo','Echo a rhythm to bring allies’ turns forward.',4,'tempo'],
  ['Lullaby','Echo a rhythm to delay enemies.',6,'lullaby'],
  ['March','Match two beats for +30% party damage for two turns. Three beats also clear slow.',6,'march']
 ])skills.set(row[3],row)
 const classes={
  guardian:{name:'Guardian',school:'Protection',order:['interpose','holdfast','sweep']},
  duelist:{name:'Duelist',school:'Blade',order:['duel','point','cross','feint']},
  lightweaver:{name:'Lightweaver',school:'Lightweaving',order:['prism','sun','halo']},
  chronomancer:{name:'Chronomancer',school:'Time',order:['dial','haste','windup','hour']},
  alchemist:{name:'Alchemist',school:'Brews',order:['moon','storm'],stock:['balm','cinder','tea']},
  musician:{name:'Musician',school:'Music',order:['tempo','lullaby','march']},
  lieutenant:{name:'Lieutenant',school:'Fencing',order:['duel','bind','riposte']},
  medic:{name:'Field medic',school:'First aid',order:['dress','flare','salts']}
 }
 // One graph drives both story prerequisites and the practice diagrams.
 const branches={
  duelist:{cross:['duel'],feint:['point','cross']},
  guardian:{sweep:['interpose']},lightweaver:{halo:['prism']},
  chronomancer:{hour:['dial']},musician:{march:['tempo']},
  medic:{salts:['dress']},lieutenant:{riposte:['duel']}
 }
 function requires(role,key){
  const order=classes[role].order,i=order.indexOf(key)
  return branches[role]?.[key]||(i>0?[order[i-1]]:[])
 }
 const pairs={
  mirage:['Mirage Blade','duelist','lightweaver','duel','prism','Strike through armor for 250% attack.'],
  flash:['Flash Powder','lightweaver','alchemist','prism','cinder','Burn and blind all foes. Uses one Cinder bomb.'],
  second:['Second Strike','duelist','chronomancer','duel','dial','Two cuts. The second delays the target.'],
  distill:['Rapid Distillation','chronomancer','alchemist','dial','balm','Finish one recipe in progress. Once per battle.'],
  venom:['Envenom','duelist','alchemist','duel','balm','Poison a foe and cut its armor for three turns.'],
  image:['Afterimage','lightweaver','chronomancer','prism','haste','Shield each ally from the next physical hit.']
 }
 const cast=Object.create(null)
 const state=()=>Game.s.techniques??={learned:{},pairs:[]}
 function book(id){
  const member=cast[id]
  return member?(state().learned[member.key]??=[]):[]
 }
 function knows(id,key){return !!cast[id]&&(book(id).includes(key)||classes[cast[id].role].stock?.includes(key)===true)}
 function sync(id){
  const role=classes[cast[id].role],rows=role.order.filter(k=>knows(id,k)).map(k=>skills.get(k))
  arts[id]=id==='brann'?[]:rows
  lessons[id]=id==='brann'?rows.map(row=>[...row,0]):id==='kael'?duelIds.slice(1).map(k=>[...skills.get(k),Infinity]):[]
  schools[id]=[role.school,rows.map(r=>r[0]).join(' · ')]
  DB.CHARS[id].role=rows.length||role.stock?role.name:'Apprentice'
 }
 function bind(party){
  for(const slot of Object.keys(cast))delete cast[slot]
  const seen=new Set()
  for(const [id,member] of Object.entries(party)){
   const role=classes[member.role]
   const slot={duelist:'kael',chronomancer:'mira',lightweaver:'sera',alchemist:'brann'}[member.role]
   if(slot&&slot!==id)throw Error('Wrong base stats for '+member.role)
   if(!DB.CHARS[id]||!role||!member.key||seen.has(member.key)||(id==='brann')!==!!role.stock)throw Error('Invalid combat slot '+id)
   seen.add(member.key);cast[id]=member
   DB.CHARS[id].name=member.name
   const saved=book(id)
   for(const key of member.start||[]){
    if(!role.order.includes(key))throw Error('Invalid starting skill '+key)
    if(!saved.includes(key))saved.push(key)
   }
   sync(id)
  }
 }
 function teach(id,key){
  if(!cast[id])return false
  const path=classes[cast[id].role].order,i=path.indexOf(key)
  if(i<0||knows(id,key)||requires(cast[id].role,key).some(k=>!knows(id,k)))return false
  book(id).push(key);sync(id);return true
 }
 function partners(key,party){
  const row=pairs[key]
  if(!row)return
  const ids=[1,2].map(i=>party.find(id=>cast[id]?.role===row[i]&&knows(id,row[i+2])))
  if(ids.every(Boolean))return ids
 }
 function pairId(key,ids){return JSON.stringify([key,...ids.map(id=>cast[id].key)])}
 function teachPair(key){
  const ids=partners(key,Game.s.party)
  if(!ids)return false
  const tag=pairId(key,ids)
  if(state().pairs.includes(tag))return false
  state().pairs.push(tag);return true
 }
 function cooperative(u){
  const team=Battle.alive('p'),out=[]
  for(const [key,row] of Object.entries(pairs)){
   const ids=partners(key,team.map(p=>p.id))
   if(!ids?.includes(u.id)||!state().pairs.includes(pairId(key,ids)))continue
   const members=ids.map(id=>team.find(p=>p.id===id))
   let blocked=members.some(p=>p.mp<3||p.st.sleep||p.st.frozen)?'Both need 3 MP and must be awake and mobile.':''
   if(key==='flash'&&!still().stock.cinder)blocked='No Cinder bombs.'
   if(key==='distill'&&(Battle.B.distilled||!nextBrew()))blocked='Used or stock full.'
   out.push({key,members,blocked,label:row[0],info:blocked||row[5]})
  }
  return out
 }
 async function together(u,key,target){
  const pair=cooperative(u).find(r=>r.key===key)
  if(!pair||pair.blocked)return null
  const foes=Battle.alive('e'),[a,b]=pair.members
  if(['mirage','second','venom'].includes(key)){
   target??=await Battle.sub(pair.label,foes.map(p=>({label:p.name,value:p})))
   if(!foes.includes(target))return null
  }
  Battle.clearCmd();a.mp-=3;b.mp-=3
  await Battle.say(a.name+' + '+b.name+' · '+pair.label,500)
  if(key==='mirage')await Battle.strike(a,target,{phys:2.5,pierce:true})
  if(key==='second'){
   await Battle.strike(a,target,{phys:1.35})
   if(!target.ko&&!a.ko){await Battle.strike(a,target,{phys:1.35});target.next+=Battle.wait(target)*.5}
  }
  if(key==='venom'){target.st.poison=3;target.st.rend=3;await Battle.strike(a,target,{phys:1.7})}
  if(key==='flash'){
   still().stock.cinder--
   for(const f of foes){f.st.blind=3;await Battle.strike(a,f,{mag:180,fixedMag:0,el:'fire'})}
  }
  if(key==='image')for(const p of Battle.alive('p'))p.afterimage=true
  if(key==='distill'){
   const l=still(),r=nextBrew()
   l.batches[r.k]=0;l.progress=0;l.cursor=(r.i+1)%formulas(l).length
   if(r.shared)addItem('potion',1);else l.stock[r.k]++
   Battle.B.distilled=true
  }
  return 1
 }
 return {classes,cast,skills,pairs,requires,bind,knows,teach,teachPair,cooperative,together}
})()

;(()=>{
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
  for(const p of success?Battle.alive('p'):[u]){p.st.ward=Math.max(2,p.st.ward||0);Battle.castFx(p,'holy')}
  await Battle.say(success?'Holdfast · Party warded':'Late · Self warded',650)
  return 1
 }
 const performBase=perform,hitBase=Battle.strike
 Battle.strike=async function(u,v,o){
  const guard=this.alive('p').find(p=>p.st.riposte)
  if(!guard||this.alive('p').some(p=>p.st.cover&&p!==v)||!o.phys||u.side!=='e'||o.counter)return hitBase.call(this,u,v,o)
  delete guard.st.riposte
  const result=await hitBase.call(this,u,guard,{...o,phys:o.phys*.25})
  if(!guard.ko)await hitBase.call(this,guard,u,{phys:2.6,counter:true,pierce:true})
  return result
 }
 perform=async function(u,id,auto){
  if(!['sweep','bind','riposte','dress','flare','salts'].includes(id))return performBase(u,id,auto)
  const [name,desc,cost]=arts[u.id].find(a=>a[3]===id)
  if(u.mp<cost)return null
  const b=Battle.B,all=Battle.alive('p'),foes=Battle.alive('e')
  let list=id==='salts'?b.party.filter(a=>a.ko):id==='bind'?foes:id==='dress'?all:[u]
  if(!list.length){await Battle.say('No eligible target.',520);return null}
  const t=list.includes(auto)?auto:(auto||list.length===1)?list[0]:await Battle.sub(name,list.map((p,i)=>({label:p.name,right:p.hp+' HP',value:p})))
  if(!t)return null
  Battle.clearCmd();u.mp-=cost
  if(!b.fast){b.cut={id:u.id,text:name,start:b.t};AUD.sfx('ok')}
  switch(id){
   case 'sweep':await Battle.lunge(u);for(const f of foes)await Battle.strike(u,f,{phys:.85,pierce:true});break
   case 'bind':if(CampaignRoster.has(u,'pursuit'))t.next+=Battle.wait(t)*.5;t.charge=null;t.st.rend=3;await Battle.strike(u,t,{phys:1.15});break
   case 'riposte':if(CampaignRoster.has(u,'sentinel'))u.st.ward=Math.max(u.st.ward||0,1);u.st.riposte=2;break
   case 'flare':for(const f of foes){f.st.blind=2;Battle.castFx(f,'fire')}break
   case 'dress':if(CampaignRoster.has(u,'salve'))t.st.ward=Math.max(t.st.ward||0,1);Battle.heal(t,95);delete t.st.poison;break
   case 'salts':t.ko=false;t.hp=Math.min(t.mhp,CampaignRoster.has(u,'revive')?120:65);t.next=u.next+Battle.wait(t);Battle.castFx(t,'holy');break
  }
  await Battle.say(name,400);return 1
 }
})()
// Passive training is a separate event from learning the first command.
// The effect is automatic. It never takes a command slot or spends a turn.
;(()=>{
 const R=CampaignRoster
 const options={
  lieutenant:[
   ['pursuit','Pursuit','Bind also pushes the target back by half a turn.'],
   ['sentinel','Sentinel','Riposte wards you until your next turn.']
  ],
  medic:[
   ['salve','Salve','Dress wound also protects the patient until their next turn.'],
   ['revive','Resuscitate','Salts restore 120 HP instead of 65.']
  ],
  guardian:[
   ['resolve','Resolve','The first hit you intercept each turn restores 3 MP.'],
   ['bastion','Bastion','Holdfast also makes you intercept physical hits until your next turn, even on a late brace.']
  ],
  duelist:[['riposte',...talents.kael[0]],['sanctuary',...talents.kael[1]]],
  lightweaver:[['refraction',...talents.sera[0]],['afterglow',...talents.sera[1]]],
  chronomancer:[['borrowed',...talents.mira[0]],['rewind',...talents.mira[1]]],
  musician:[
   ['encore','Encore','A perfect rhythm returns 3 MP.'],
   ['harmony','Harmony','Two or more beats also heal every active ally for 12 HP.']
  ],
  alchemist:[
   ['fieldkit','Field kit','Start each battle with Ward until your second turn.'],
   ['catalyst','Catalyst','Cinder bombs and Star bombs take 20% fewer steps to brew.']
  ]
 }
 R.passives=options
 const progress=id=>{
  const key=R.cast[id].key
  return (Game.s.passives??={})[key]??={}
 }
 function chosen(id){return R.cast[id]&&options[R.cast[id].role]?.find(o=>o[0]===progress(id).choice)}
 R.has=(u,key)=>!!u&&chosen(u.id)?.[0]===key
 R.passiveName=id=>chosen(id)?.[1]
 R.unlockPassive=id=>{
  const member=R.cast[id]
  if(!member||!options[member.role]||(!R.classes[member.role].stock&&!R.knows(id,R.classes[member.role].order[0])))return false
  progress(id).ready=true
  return true
 }
 function apply(id){
  const role=R.cast[id].role
  if(['sera','kael','mira'].includes(id)){
   const training=Game.s.training??={}
   delete training[id]
   if(['lightweaver','duelist','chronomancer'].includes(role)&&chosen(id))training[id]=options[role].indexOf(chosen(id))
  }
 }
 R.choosePassive=(id,key)=>{
  if(!R.cast[id]||!progress(id).ready||chosen(id)||!options[R.cast[id].role]?.some(o=>o[0]===key))return false
  progress(id).choice=key;apply(id);return true
 }
 const bind=R.bind
 R.bind=party=>{
  bind(party)
  for(const [id,member] of Object.entries(party)){
   if(member.trained)R.unlockPassive(id)
   apply(id)
  }
 }
 const cost=brewCost
 brewCost=function(k,l){
  const normal=cost(k,l)
  return R.has({id:'brann'},'catalyst')&&['cinder','burst'].includes(k)?Math.ceil(normal*.8):normal
 }
 const start=Battle.turnStart
 Battle.turnStart=async function(u){
  if(this.B.turns===1)for(const p of this.alive('p'))if(R.has(p,'fieldkit'))p.st.ward=Math.max(2,p.st.ward||0)
  return start.call(this,u)
 }
 R.ready=()=>Game.s.party.filter(id=>R.cast[id]&&progress(id).ready)
 R.training=async()=>{
  const heroes=R.ready()
  const id=heroes.length===1?heroes[0]:await UI.choose('Passives',heroes.map(id=>({label:cname(id),value:id,right:R.passiveName(id)||'Choose'})))
  if(!id)return
  const passive=chosen(id),list=options[R.cast[id].role]
  if(passive)return UI.choose(cname(id)+' · '+passive[1],[{label:'Close'}],{desc:passive[2],back:false})
  const key=await UI.choose(cname(id)+' · Choose a passive',list.map(([value,label,info])=>({value,label,info})),{info:true,desc:'Always active. Choose one for this campaign, or return later.'})
  const pick=list.find(o=>o[0]===key)
  if(pick&&await UI.choose('Learn '+pick[1]+' permanently?',[{label:'Learn',value:1}],{desc:pick[2]})){
   R.choosePassive(id,key);AUD.sfx('level')
  }
 }
})()
// Fallow uses only earned techniques. Even scripted and automatic turns
// go through the same authorization gate.
;(()=>{
 const R=CampaignRoster
 function commands(u){
  const list=[['Strike','One foe · +3 MP','attack'],['Defend','40% less damage until next turn','defend']]
  if(R.cast[u.id]?.role==='alchemist')list.push(['Brews','Personal stock','book'])
  else if(arts[u.id]?.length)list.push([...schools[u.id],'book'])
  if(R.cooperative(u).length)list.push(['Together','3 MP each','pair'])
  list.push(['Item','Use supplies','bag'])
  return list
 }
 R.commands=commands
 Battle.partyTurn=baseTurn
 Battle.menu=function(u){
  const b=this.B,w=$('#bcmd'),danger=this.alive('e').find(f=>f.charge)
  w.replaceChildren()
  const head=UI.el('div','commandTop',null,w)
  UI.el('strong','',u.name,head);UI.el('span','',u.mp+' MP',head)
  UI.el('div',danger?'alarm':'tactic',danger?danger.name+' · '+DB.ESKILL[danger.charge.sk].name+' in '+danger.charge.t:R.passiveName(u.id)||'Choose an action.',w)
  const g=UI.el('div','skills',null,w),list=commands(u)
  if(list.length===5)g.style.gridTemplateColumns='repeat(3,minmax(0,1fr))'
  return new Promise(done=>{
   b.cmdResolve=done
   for(const [label,info,key] of list){
    const btn=UI.el('button','',label+'<small>'+info+'</small>',g)
    btn.onclick=()=>{if(b.cmdResolve){b.cmdResolve=null;AUD.sfx('ok');done(key)}}
   }
   if(Game.auto)setTimeout(()=>done('attack'),5)
  })
 }
 const hitPicker=Battle.pickHit
 Battle.pickHit=function(u){
  const promise=hitPicker.call(this,u,false)
  const tip=document.querySelector('#bcmd .tactic')
  if(tip)tip.textContent='Strike · Restore 3 MP.'
  return promise
 }
 const base=Battle.doCmd
 Battle.doCmd=async function(u,cmd,auto){
  if(cmd==='defend'){
   this.clearCmd();u.st.ward=Math.max(1,u.st.ward||0)
   await this.say(u.name+' braces.',350);return 1
  }
  if(cmd==='pair'){
   const list=R.cooperative(u)
   if(!list.length)return null
   const key=await this.sub('Together · 3 MP each',list.map(v=>({label:v.label,value:v.key,info:v.info,disabled:!!v.blocked})))
   return key?R.together(u,key):null
  }
  if(!['attack','bag','book'].includes(cmd)&&!R.knows(u.id,cmd))return null
  if(cmd==='book'&&!commands(u).some(row=>row[2]==='book'))return null
  const result=await base.call(this,u,cmd,auto)
  this.B.notes=0
  return result
 }
 async function rhythm(){
  if(Battle.B.fast||Game.opts.assist)return 2
  const w=$('#bcmd');w.replaceChildren()
  const tip=UI.el('div','tactic','Watch three beats. Keep tapping the same beat three more times.',w)
  const pad=UI.el('button','opt','Begin',w)
  return new Promise(resolve=>{
   const back=UI.el('button','','Back',w)
   let frame
   back.onclick=()=>{cancelAnimationFrame(frame);resolve(null)}
   pad.onclick=()=>{
    const start=performance.now()+300,period=620
    let beat=-1
    const taps=new Set()
    pad.onclick=()=>{
     const time=(performance.now()-start)/period,n=Math.round(time)
     if(n>=3&&n<6&&Math.abs(n-time)<.25)taps.add(n)
    }
    function step(now){
     const t=(now-start)/period,n=Math.floor(t)
     if(t>5.45){resolve(taps.size);return}
     if(n>=0&&n!==beat){
      beat=n
      if(n<3){AUD.note(4);pad.textContent='● '.repeat(n+1)}
      else if(!Battle.B.opts?.practice){tip.textContent='Keep the beat';pad.textContent='Tap'}
     }
     if(Battle.B.opts?.practice){
      if(t>=2.5){
       tip.textContent='♫  '+[3,4,5].map(i=>taps.has(i)?'◆':t>i+.25?'×':'◇').join(' ')
       pad.textContent='◎'
       pad.style.borderColor='#ffce71'
       pad.style.background=Math.abs(t-Math.round(t))<.25?'#845625':'#233644'
      }else if(n>=0)pad.style.opacity=String(1-(t-n)*.65)
      if(t>=2.5)pad.style.opacity='1'
     }else if(t>=2.5)pad.textContent='Tap'
     frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
   }
   if(Battle.B.opts?.practice){
    tip.textContent='♫  ◇ ◇ ◇'
    pad.textContent='♫';pad.style.fontSize='27px';pad.click()
   }
  })
 }
 const execute=perform
 perform=async function(u,id,auto){
  if(!R.knows(u.id,id))return null
  if(id==='interpose'){
   if(u.mp<2)return null
   u.mp-=2;u.st.cover=1;Battle.clearCmd()
   await Battle.say(u.name+' steps in front of the party.',440);return 1
  }
  if(['tempo','lullaby','march'].includes(id)){
   const cost=R.skills.get(id)[2]
   if(u.mp<cost)return null
   const hits=auto?2:await rhythm()
   if(hits==null)return null
   u.mp-=cost;Battle.clearCmd()
   const song=id!=='lullaby'
   for(const t of Battle.alive(song?'p':'e')){
    if(id==='march'){
     if(hits>=2)t.st.valor=Math.max(t.st.valor||0,t===u?3:2)
     if(hits===3)delete t.st.slow
    }else if(song)t.next=Math.max(u.next,t.next-Battle.wait(t)*.16*hits)
    else t.next+=Battle.wait(t)*.16*hits
   }
   if(hits===3&&R.has(u,'encore'))u.mp=Math.min(u.mmp,u.mp+3)
   if(hits>=2&&R.has(u,'harmony'))for(const p of Battle.alive('p'))Battle.heal(p,12)
   await Battle.say(hits+' / 3 beats',400);return 1
  }
  const done=await execute(u,id,auto)
  if(done&&id==='holdfast'&&R.has(u,'bastion'))u.st.cover=1
  return done
 }
 const hit=Battle.strike
 Battle.strike=async function(u,t,o){
  if(u.side==='e'&&t?.side==='p'&&!t.ko&&o.phys&&!o.counter){
   if(t.afterimage){delete t.afterimage;this.pop(t,'Afterimage','#ffe398');return {dmg:0}}
   const cover=this.alive('p').find(p=>p!==t&&p.st.cover)
   if(cover&&R.has(cover,'resolve')&&!cover.st.coverRefund){
    cover.st.coverRefund=1;cover.mp=Math.min(cover.mmp,cover.mp+3)
    if(!this.B.fast)this.pop(cover,'+3 MP','#88dcff')
   }
  }
  return hit.call(this,u,t,o)
 }
 const resolve=resolveTrial
 resolveTrial=async function(u,t,id,result){
  await resolve(u,t,id,result)
  if(id==='duel'&&result.mode===3&&result.hits>=2)u.mp=Math.min(u.mmp,u.mp+4)
  Battle.B.notes=0
 }
 Battle.autoAct=async function(u){
  const foes=this.alive('e'),danger=foes.find(f=>f.charge),team=this.alive('p')
  const can=k=>R.knows(u.id,k)&&u.mp>=R.skills.get(k)[2]
  if(can('salts')&&this.B.party.some(p=>p.ko))return perform(u,'salts',true)
  const weak=team.find(p=>p.hp<p.mhp*.4)
  if(can('dress')&&weak)return perform(u,'dress',weak)
  if(can('holdfast')&&danger&&!u.st.ward)return perform(u,'holdfast',true)
  if(can('interpose')&&weak&&weak!==u&&!u.protectedLast){u.protectedLast=true;return perform(u,'interpose',true)}
  u.protectedLast=false
  if(can('sweep')&&foes.length>1)return perform(u,'sweep',true)
  if(can('bind')&&danger)return perform(u,'bind',danger)
  if(can('duel'))return perform(u,'duel',danger||foes[0])
  if(can('prism'))return perform(u,'prism',foes[0])
  if(can('dial')&&danger)return perform(u,'dial',danger)
  if(R.knows(u.id,'balm')&&weak&&still().stock.balm)return brewCommand(u,{key:'balm',target:weak})
  return this.doCmd(u,'attack',foes[0])
 }
})()
