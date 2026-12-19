// Shared formation controls. Store centers in formation coordinates so a
// viewport change can reproject a displaced unit without resetting its position.
const FieldLab=(()=>{
 const D=Disciplines
 const layouts=[
  ['Cluster',[.17,.25],[.39,.27],[.28,.69],[.59,.8]],
  ['Line',[.12,.54],[.295,.54],[.47,.54],[.65,.54]],
  ['Split',[.12,.04],[.59,.17],[.16,.94],[.60,.93]]
 ]
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const mix=(a,b,t)=>a+(b-a)*t
 const current=()=>Battle.B?.opts?.lab?.field||Battle.B?.opts?.spatial
 function settings(i,custom){
  if(custom)return {...custom,field:i,form:0,waves:1}
  const c=CombatLab.config()
  c.field=i;c.team=['alchemist','lightweaver','duelist']
  c.builds.alchemist.ranks=[5,4,3]
  c.builds.lightweaver.ranks=[4,5,3]
  c.builds.duelist.ranks=[2,2,8]
  return c
 }
 function setup(c,l,profile){
  l.field={index:c.field,warnings:Warnings,handles:k=>Object.hasOwn(moves,k),execute,
   describe:k=>Live.info(k)||(moves[k]&&'Aim · '+moves[k][1]),
   extend(u,i,options){
    if(!i&&D.state(u).hero==='alchemist')options.splice(1,0,{label:'Implosion',value:'implosion',right:'3 MP',info:'Aim · '+moves.implosion[1],disabled:u.mp<3})
   }}
  const scale=(1+.075*(c.enemyLevel-8))*c.boost
  Object.assign(profile.crab,{name:'Crab',hp:Math.round(310*scale/DB.TUNE.hp),str:Math.round(24*scale),skills:[['attack',1]]})
  Object.assign(profile.breakshell,{name:'Shell',hp:Math.round(540*scale/DB.TUNE.bossHp),str:Math.round(27*scale),skills:[['attack',2],['cleave',1],['pincer',2]]})
 }
 function place(b){
  const f=current(),w=b.W,h=b.H
  b.S=clamp(Math.min(w/370,h/365)*1.4,1.05,2)
  f.unit=b.S/1.4
  f.top=Math.min(.35*h,Math.max(85,h*.32))
  f.bottom=h-43-24*b.S
  f.origin={x:.74*w,y:(f.top+f.bottom)/2}
  b.foes.forEach((u,i)=>{
   const layout=f.layout||(f.story&&b.foes.length===1?[[.34,.54]]:null)
   u.home??=(layout?.[i]||layouts[f.index][i+1]).slice()
   u.radius=(i===3?26:21)*f.unit
   u.px=u.home[0]*w;u.py=mix(f.top,f.bottom,u.home[1])+24*b.S
  })
  b.party.forEach((u,i)=>{
   u.px=w*(i%2 ? .89 : .83);u.py=mix(Math.max(f.top+14,Math.min(125,h*.41)),h-25,b.party.length===1 ? .5 : i/(b.party.length-1))
   if(u.spot){u.px=u.spot[0]*w;u.py=u.spot[1]*h+24*b.S}
   u.radius=17*f.unit
  })
 }
 const center=u=>({x:u.px,y:u.py-24*Battle.B.S})
 const palette=['#ff6555','#77ff9e','#80baff']
 function plan(kind,u,p,end,key,held){
  if(Tactics.custom(kind))return Tactics.plan(kind,u,p,key,held)
  const b=Battle.B,f=current(),s=f.unit,o=f.origin
  const enemies=D.enemy(),hits=[],r=(kind==='pull'?202:kind==='spin'?78+8*(u.mom||0):key==='firepot'?154:89)*s
  if(kind==='move'){
   const start=center(u),range=125*s
   const aim={x:clamp(p.x,b.W*.73,b.W*.944),y:clamp(p.y,77,b.H-46)}
   const k=Math.min(1,range/Math.max(.001,dist(start,aim)))
   const dest={x:mix(start.x,aim.x,k),y:mix(start.y,aim.y,k)}
   const blocked=D.ally().some(t=>t!==u&&dist(center(t),dest)<38*s)
   if(!blocked&&dist(start,dest)>8)hits.push({t:u})
   return {kind,key,u,p:dest,start,hits,r:range,blocked}
  }
  const slopes=[]
  const lens={...o}
  if(kind==='prism'){
   // The vertical axis steers the center ray. Horizontal travel opens the fan.
   lens.y=p.y
   const spread=clamp((.65-p.x/b.W)*1.46,0,.95)
   for(const k of [-1,0,1])slopes.push(spread*k)
  }
  const len=end?dist(p,end):0
  for(const t of enemies){
   const v=center(t),d=dist(p,v)
   if(kind==='prism'){
    const bands=slopes.map((m,i)=>Math.abs(v.y-lens.y-(lens.x-v.x)*m)/Math.hypot(1,m)<=t.radius?i:-1).filter(i=>i>=0)
    if(bands.length)hits.push({t,bands})
   }else if(kind==='cleave'){
    if(len<25*s)continue
    const k=clamp(((v.x-p.x)*(end.x-p.x)+(v.y-p.y)*(end.y-p.y))/(len*len),0,1)
    if(dist(v,{x:mix(p.x,end.x,k),y:mix(p.y,end.y,k)})<=t.radius+6*s)hits.push({t})
   }else if(kind==='bomb'){
    const power=f.story?recipes.cinder[3]:(key==='firepot'?94:245)*(D.owns(u,'primer')&&t.st.rend?1.3:1)
    const damage=Math.round(power*clamp((r-d)/(r-t.radius),0,1))
    if(damage)hits.push({t,damage})
   }else if((kind==='pull'||kind==='spin')&&d<=r)hits.push({t})
   else if(kind==='ray'){
    const dx=o.x-p.x
    if(dx<=1)continue
    const slope=(p.y-o.y)/dx
    const offset=Math.abs(v.y-o.y-(o.x-v.x)*slope)/Math.hypot(1,slope)
    if(offset<=t.radius)hits.push({t,accuracy:1-.55*offset/t.radius})
   }
  }
  if(kind==='ray'){hits.sort((a,b)=>b.t.px-a.t.px);hits.splice(1)}
  if(kind==='strike'){
   const t=enemies.sort((a,b)=>dist(center(a),p)-dist(center(b),p))[0]
   if(t)hits.push({t})
  }
  // Each color is absorbed by the first body it meets.
  if(kind==='prism'){
   hits.sort((a,b)=>b.t.px-a.t.px)
   const used=new Set()
   for(const h of hits)h.bands=h.bands.filter(i=>!used.has(i)&&used.add(i))
  }
  return {kind,key,u,p,end,hits:hits.filter(h=>!h.bands||h.bands.length),r,slopes,lens}
 }
 // Tuck foes toward the chosen point, preserving readable space for their HP.
 function destinations(a){
  const b=Battle.B,f=current(),s=f.unit
  const nodes=D.enemy().map(t=>{
   const start=center(t),move=a.hits.some(h=>h.t===t)
   return {t,start,move,x:mix(start.x,a.p.x,move ? .74 : 0),y:mix(start.y,a.p.y,move ? .74 : 0)}
  })
  for(let pass=0;pass<16;pass++){
   for(const [i,n] of nodes.entries())for(const m of nodes.slice(0,i)){
    const dx=n.x-m.x,dy=n.y-m.y,wx=Math.max(61,64*s)-Math.abs(dx),wy=86*s-Math.abs(dy)
    if(wx<=0||wy<=0||(!n.move&&!m.move))continue
    const axis=wx<wy?'x':'y',delta=(axis==='x'?wx*(Math.sign(dx)||1):wy*(Math.sign(dy)||1))
    if(n.move)n[axis]+=delta*(m.move ? .5 : 1)
    if(m.move)m[axis]-=delta*(n.move ? .5 : 1)
   }
   for(const n of nodes)if(n.move){
    n.x=clamp(n.x,.105*b.W,.65*b.W);n.y=clamp(n.y,f.top,f.bottom)
   }
  }
  return nodes.filter(n=>n.move)
 }
 async function resolve(a){
  const b=Battle.B,f=current(),{kind,u,hits}=a
  if(kind==='move'){
   Battle.clearCmd()
   if(!b.fast){
    AUD.sfx('cursor')
    const start=performance.now()
    await new Promise(ok=>{
     function step(){
      const q=clamp((performance.now()-start)/230,0,1)
      u.px=mix(a.start.x,a.p.x,q)
      u.py=mix(a.start.y,a.p.y,q)+24*b.S-Math.sin(Math.PI*q)*9
      if(q<1)requestAnimationFrame(step);else ok()
     }
     step()
    })
   }
   u.spot=[a.p.x/b.W,a.p.y/b.H]
   f.action=null;place(b)
   return .3
  }
  if(!hits.length){
   const skill=D.skills[a.key]
   if(!f.story){
    u.mp-=skill?D.cost(u,skill):kind==='pull'?3:0
    if(skill?.price)D.emit('after',u,null,skill,0)
   }
   f.action=null;Battle.clearCmd();await Battle.say('Miss',350);return 1
  }
  if(Tactics.custom(kind))return Tactics.resolve(a)
  const nodes=kind==='pull'?destinations(a):[]
  const skill=D.skills[a.key]
  if(!f.story)u.mp-=skill?D.cost(u,skill):kind==='pull'?3:0
  if(!b.fast){
   Battle.clearCmd();Battle.setPose(u,kind==='cleave'||kind==='spin'||kind==='strike'?'attack':'cast',500)
   AUD.sfx('cursor')
   const start=performance.now(),ms=kind==='bomb'?520:kind==='pull'?460:300
   await new Promise(ok=>{
    function step(){
     const q=clamp((performance.now()-start)/ms,0,1)
     a.progress=q
     for(const n of nodes){
      n.t.px=mix(n.start.x,n.x,q);n.t.py=mix(n.start.y,n.y,q)+24*b.S
     }
     if(q<1)requestAnimationFrame(step);else ok()
    }
    step()
   })
   AUD.sfx(kind==='bomb'?'big':'ok')
  }
  for(const n of nodes)n.t.home=[n.x/b.W,(n.y-f.top)/(f.bottom-f.top)]
  if(nodes.length)place(b)
  f.action=null
  const light=u.glow===3
  const echo=kind==='prism'&&D.owns(u,'afterray')&&(u.rays=(u.rays||0)+1)%3===0
  if(kind==='prism'&&light)u.glow=0
  await Promise.all(hits.map(async ({t,damage,bands})=>{
   if(t.ko)return
   if(kind==='bomb'){
    if(f.story)await Battle.strike(u,t,{mag:damage,fixedMag:0,el:'fire'})
    else{Battle.hitFx(t,'fire');Battle.dmg(t,damage,'#ffbd68')}
   }
   if(kind==='prism'){
    if(f.story)await Battle.strike(u,t,trialAttack('prism',bands.length*2,u))
    else{
     const power=(.56+.61*bands.length)*(light?1.5:1)
     await D.magic(u,t,power,bands.length===3)
     if(echo&&!t.ko)await D.magic(u,t,power*.5,bands.length===3)
    }
    if(!t.ko&&bands.length>=2)D.buff(t,'blind',D.owns(u,'veil')?3:2)
   }
   if(kind==='ray')await skill.use(u,t,hits[0].accuracy)
   if(kind==='spin')await D.physical(u,t,1.3+.25*(u.mom||0))
   if(kind==='strike'||kind==='cleave')await D.physical(u,t,kind==='strike'?1:1.25)
  }))
  if(kind==='strike')D.mp(u,3)
  if(skill?.use&&!f.story){
   const q=kind==='prism'?new Set(hits.flatMap(h=>h.bands)).size/3:hits[0].accuracy??1
   D.emit('after',u,hits[0].t,skill,q)
  }
  return 1
 }

 function paint(g,a){
  const {kind,u,p,end,r,hits,slopes,progress:q}=a,f=current(),o=a.lens
  const start={x:u.px-10,y:u.py-32},gold='#ffdc84',mint='#78ffdf'
  function line(points,color,width){
   g.beginPath();points.forEach(({x,y},i)=>i?g.lineTo(x,y):g.moveTo(x,y))
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  function ring(v,size,c,fill){
   g.beginPath();g.arc(v.x,v.y,size,0,Math.PI*2)
   if(fill){g.fillStyle=fill;g.fill()}
   g.strokeStyle=c;g.lineWidth=2;g.stroke()
  }
  g.save();g.lineCap='round'
  if(kind==='move'){
   const color=hits.length&&!Warnings.risk(a).length?mint:'#ff8978'
   ring(a.start,r,'#b1fffa66')
   line([a.start,p],'#112338',6);line([a.start,p],color,3)
   ring(p,18,color,'#0e1739bb')
   if(hits.length)line([{x:p.x-9,y:p.y},{x:p.x,y:p.y-8},{x:p.x+9,y:p.y}],color,3)
   g.restore();return
  }
  if(kind==='pour'){
   for(const v of D.ally()){
    const pos=center(v),x=Math.min(Battle.B.W-81,pos.x-38),y=pos.y-37
    g.fillStyle='#061a26';g.fillRect(x,y,78,21)
    g.fillStyle='#53908e';g.fillRect(x+3,y+14,72,5)
    g.fillStyle='#74ffb6';g.fillRect(x+3,y+14,72*v.hp/v.mhp,5)
    g.textAlign='center';g.font='bold 11px system-ui';g.fillStyle='#fff'
    g.fillText(v.hp+' / '+v.mhp,x+39,y+11)
    if(a.target===v){
     line([start,pos],'#71ffbb99',4);ring(pos,v.radius+5,mint)
     for(let j=0;j<6;j++){
      const f=(Battle.B.t*1.8+j/6)%1
      ring({x:mix(start.x,pos.x,f),y:mix(start.y,pos.y,f)},2,mint,mint)
     }
    }
   }
   g.restore();return
  }
  if(Tactics.custom(kind))Tactics.paint(a,line,ring,start)
  else if(kind==='prism'){
   line([start,o],'#fff5c4',4)
   const edge=m=>({x:0,y:o.y+o.x*m})
   g.globalAlpha=q==null ? .21 : .46
   for(let j=0;j<80&&slopes[2]>.01;j++){
    g.beginPath();g.moveTo(o.x,o.y)
    for(const i of [j,j+2])g.lineTo(0,edge(mix(slopes[0],slopes[2],i/80)).y)
    g.fillStyle='hsl('+j*3+',95%,62%)';g.fill()
   }
   g.globalAlpha=1
   slopes.forEach((m,i)=>{
    const hit=hits.find(h=>h.bands.includes(i)),x=hit?hit.t.px:0
    line([o,{x,y:o.y+(o.x-x)*m}],slopes[2]<.01?'#fff9c8':palette[i],q==null?3:6)
   })
   g.fillStyle='#befbff';g.beginPath();g.moveTo(o.x,o.y-15);g.lineTo(o.x+14,o.y+10);g.lineTo(o.x-14,o.y+10);g.fill()
  }else if(kind==='bomb'){
   const arc=t=>({x:mix(start.x,p.x,t),y:mix(start.y,p.y,t)-Math.sin(t*Math.PI)*66})
   if(q==null||q<.64){
    ring(p,r,gold,'#ff992222');ring(p,20,gold,'#ffb53444')
    for(let i=0;i<22;i++)ring(arc(i/22),1,'#fff3b9')
    const v=arc(q==null?0:q/.64)
    ring(v,8,gold,'#301729');ring({x:v.x+4,y:v.y-8},3,'#ffee91','#ff7528')
   }else{
    const t=(q-.64)/.36
    g.globalAlpha=1-.7*t;ring(p,r*t,gold,'#ff792e99');ring(p,r*t*.6,'#fff','#ffe566')
    for(let i=0;i<16;i++)ring({x:p.x+Math.cos(i*2.4)*r*t,y:p.y+Math.sin(i*2.4)*r*t},4,'#fff8b5','#ff9038')
   }
  }else if(kind==='ray'){
   const m=(p.y-o.y)/Math.max(1,o.x-p.x),x=hits[0]?.t.px??0
   const path=[start,o,{x,y:o.y+(o.x-x)*m}]
   line(path,'#6eeafa66',11);line(path,'#f0ffff',q==null?2:5)
   ring(o,6,mint)
  }else if(kind==='spin'){
   ring(p,r,mint,'#58dbc744')
   for(let i=0;i<3;i++){
    const angle=(q??Battle.B.t*.2)*6.28+i*2.094
    g.beginPath();g.arc(p.x,p.y,r*.88,angle,angle+1.3)
    g.lineWidth=4;g.strokeStyle='#fffad7';g.stroke()
   }
  }else if(kind==='pull'){
   ring(p,r,'#ae93ff','#8a5bfa25')
   if(q==null)for(const n of destinations(a)){
    line([n.start,n],'#cbabff',2);ring(n,9,'#e5ceff','#643aacaa')
   }
   ring(p,14,'#cab2ff','#1b0d38')
  }else if(kind==='cleave'){
   const v=q==null?end:{x:mix(p.x,end.x,q),y:mix(p.y,end.y,q)}
   line([p,v],'#7afad777',14);line([p,v],'#e8fff6',q==null?3:6)
   ring(p,5,mint);ring(v,6,mint)
  }else line([start,p],gold,2)
  g.globalAlpha=1
  for(const {t,bands,damage} of hits){
   const v=center(t)
   ring(v,t.radius+3,'#0b1223');ring(v,t.radius+1,mint)
   if(kind==='sun'){
    g.textAlign='center';g.font='bold 13px system-ui';g.lineWidth=4;g.strokeStyle='#101425';g.fillStyle=gold
    g.strokeText('Blind',v.x,v.y+5);g.fillText('Blind',v.x,v.y+5)
   }
   if(bands)bands.forEach((k,i)=>ring({x:v.x+11*(i-(bands.length-1)/2),y:v.y-t.radius},5,'#071325',palette[k]))
   if(damage){
    const amount=t.side==='e'&&f.road&&Tactics.guarded(t)?Math.round(damage*.55):damage
    g.textAlign='center';g.font='bold 15px system-ui';g.lineWidth=4;g.strokeStyle='#1b1422';g.fillStyle=gold
    const shown=f.night?NightWatch.damage(t,amount):amount
    g.strokeText(shown,v.x,v.y);g.fillText(shown,v.x,v.y)
   }
  }
  g.restore()
 }
 const moves={
  move:['move','Move on the party side. Costs 30% of a turn.'],
  cinderbomb:['bomb','Aim a blast. Up to 245 damage at its center.'],
  firepot:['bomb','Wide blast. Up to 94 damage per foe.'],
  implosion:['pull','Gather foes for the next attack.'],
  prism:['prism','Up or down to aim. Left spreads, right focuses.'],
  ray:['ray','Aim through the center. Delay the first foe hit by 25%.'],
  pinpoint:['ray','A centered hit interrupts a charge.'],
  lens:['ray','Focus attacks on the first foe hit.'],
  cleave:['cleave','Swipe through foes for 125% damage each.'],
  whirlwind:['spin','Aim a circle. Spend Momentum for more reach and power.'],
  attack:['strike','Aim at one foe. Restore 3 MP.']
 }
 async function execute(u,key){
  const skill=D.skills[key]
  if(skill&&(!D.owns(u,key)||D.blocked(u,skill)))return null
  if(key==='tonic'&&!D.ally().some(t=>t.hp<t.mhp))return null
  if(key==='implosion'&&(D.state(u).hero!=='alchemist'||u.mp<3))return null
  const a=await choose(u,key)
  return a?resolve(a):null
 }
 function choose(u,key){
  const b=Battle.B,f=current(),cmd=document.getElementById('bcmd')
  const [kind,hint]=moves[key]
  cmd.innerHTML='<div style="display:flex;gap:5px"></div><div style="margin-top:6px;border:1px solid #7392a6;border-radius:6px;background:repeating-linear-gradient(90deg,#081827,#081827 24.6%,#16354a 25%);color:#fbe9b6;display:grid;place-content:center;text-align:center;font:14px system-ui;touch-action:none;padding:4px;height:calc(100% - 54px)"></div>'
  const [bar,pad]=cmd.children
  cmd.scrollTop=0
  const surface=document.createElement('div')
  surface.style.cssText='position:fixed;z-index:212;touch-action:none;cursor:crosshair'
  const size=()=>{
   const rect=Battle.canvasRect()
   Object.assign(surface.style,{left:rect.left+'px',top:rect.top+'px',width:b.W+'px',height:b.H+'px'})
  }
  size();window.addEventListener('resize',size);document.body.append(surface)
  return new Promise(ok=>{
   let held,closed=false
   const cancel=document.createElement('button')
   cancel.textContent='Cancel'
   cancel.style.cssText='margin-left:auto;min-height:44px;padding:0 14px;color:#ffcfab;background:#111d33;border:1px solid #ca9d75;border-radius:6px;font:600 14px system-ui'
   const title=document.createElement('strong')
   title.style.cssText='align-self:center;color:#ffdc94;font:17px Georgia'
   title.textContent=u.name+' · '+(D.skills[key]?.name||(key==='move'?'Move':key==='attack'?'Strike':'Implosion'))
   bar.append(title);bar.append(cancel)
   pad.textContent=hint+(kind==='pour'?'':' Release to use.')
   if(kind==='sun'){
    const targets=Warnings.units().filter(v=>v.charge.sk==='hunt').map(v=>v.charge.zone.decoy?'Sun':v.charge.zone.target.name)
    pad.textContent=targets.length?'Hunt → '+targets.join(', ')+'. Drag the gold ring away from allies.':'No Hunt to divert. Aim at a foe to blind it.'
   }
   let pouring=false,lastHP=310
   function commit(){
    cancel.disabled=true;cancel.textContent='Locked'
   }
   const cups=[]
   if(kind==='pour'){
    const team=D.ally()
    pad.textContent=''
    Object.assign(pad.style,{gridTemplateColumns:'repeat('+team.length+',1fr)',placeContent:'stretch',padding:'0'})
    for(const v of team){
     const el=document.createElement('div')
     el.style.cssText='pointer-events:none;display:grid;place-content:center;white-space:pre-line;border:1px solid #436078;min-width:0;font:bold 13px system-ui'
     pad.append(el);cups.push({el,v})
    }
    title.textContent='Tonic · Hold & slide · 310 HP'
    drawDose(null)
   }
   function drawDose(target){
    for(const c of cups){
     const {el,v}=c,hot=v===target
     if(c.hp===v.hp&&c.hot===hot)continue
     c.hp=v.hp;c.hot=hot
     el.textContent=v.name.replace('Commander','Cmdr')+'\n'+v.hp+'/'+v.mhp
     el.style.background='linear-gradient(to top,'+(hot?'#247764':'#15494b')+' '+100*v.hp/v.mhp+'%,#0c2334 0)'
     el.style.borderColor=hot?'#ffe999':'#436078'
    }
   }
   function pourFrame(){
    if(closed||!held||!pouring)return
    const a=held.dose
    Tactics.pour(u,a.p,held,a.target,performance.now())
    showPour(a)
    if(!closed)requestAnimationFrame(pourFrame)
   }
   function showPour(a){
    if(a.remaining<310&&!cancel.disabled){commit();if(!b.fast)AUD.sfx('heal')}
    title.textContent='Tonic · '+a.remaining+' HP left'
    drawDose(a.target)
    if(lastHP!==a.remaining){
     lastHP=a.remaining
     if(!b.fast&&(!a.remaining||a.remaining%5===0))Battle.renderParty()
    }
    if(a.hits.length&&(!a.remaining||D.ally().every(t=>t.hp===t.mhp)))finish(a)
   }
   function finish(action){
    if(closed)return
    closed=true;held=null;f.action=action
    window.removeEventListener('keydown',escape)
    window.removeEventListener('resize',size)
    if(kind==='pour'&&action&&!b.fast)Battle.renderParty()
    surface.remove();cmd.replaceChildren();ok(action)
   }
   const menu=()=>{if(!cancel.disabled)finish(null)}
   cancel.onclick=menu
   const escape=e=>{if(e.key==='Escape')menu()}
   window.addEventListener('keydown',escape)
   function point(e){
    const el=e.currentTarget,rect=el.getBoundingClientRect(),indirect=el===pad
    const x=clamp((e.clientX-rect.left)/rect.width,0,1),y=clamp((e.clientY-rect.top)/rect.height,0,1)
    // Prism maps the whole surface to aim and spread. The other pad
    // gestures retain their zoomed-in enemy area.
    if(indirect&&kind==='pour'){
     const team=D.ally()
     return center(team[Math.min(team.length-1,Math.floor(x*team.length))])
    }
    if(indirect&&(kind==='move'||Tactics.friendly(kind)))return {x:mix(.73,.944,x)*b.W,y:mix(77,b.H-46,y)}
    return indirect&&kind!=='prism'&&kind!=='ray'?{x:x*b.W*.8,y:mix(f.top-32,f.bottom+32,y)}:{x:x*b.W,y:y*b.H}
   }
   function update(e){
    const r=e.currentTarget.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.left+r.width||e.clientY<r.top||e.clientY>r.top+r.height){
     if(kind==='pour'&&held.dose){
      showPour(Tactics.pour(u,held.dose.p,held,null,performance.now()))
     }else pad.textContent='Slide back to aim'
     return
    }
    const v=point(e)
    f.action=plan(kind,u,kind==='cleave'?held.start:v,v,key,held)
    const h=f.action.hits
    if(kind==='pour'){
     showPour(f.action)
     if(!pouring&&!closed){pouring=true;requestAnimationFrame(pourFrame)}
     return
    }
    if(kind!=='move'&&(h.length||!Tactics.friendly(kind)))commit()
    if(kind==='move'){
     const risks=Warnings.risk(f.action)
     if(h.length&&f.marks?.some(m=>m.type==='brine'&&Tactics.inside(m,f.action.p))){
      pad.textContent='Burning brine · −55 HP';return
     }
     pad.textContent=!h.length?(f.action.blocked?'Occupied':'Choose a destination'):
      risks.length?'Still in danger · '+risks.map(t=>DB.ESKILL[t.charge.sk].name).join(', '):'Clear · Release to move'
     return
    }
    pad.textContent=f.action.note||(h.length?h.length+' in range · Release to use':kind==='cleave'?'Swipe through a foe':'No targets in range')
   }
   for(const el of [pad,surface]){
    el.onpointerdown=e=>{
     if(closed||held||e.button!==0)return
     e.preventDefault();el.setPointerCapture(e.pointerId)
     held={id:e.pointerId,start:point(e)};update(e)
    }
    el.onpointermove=e=>{if(held?.id===e.pointerId)update(e)}
    el.onlostpointercapture=el.onpointercancel=e=>{
     if(held?.id!==e.pointerId)return
     if(cancel.disabled)finish(f.action)
     else finish(null)
    }
    el.onpointerup=e=>{
     if(held?.id!==e.pointerId)return
     update(e)
     if(closed)return
     if(!f.action?.hits.length&&!cancel.disabled){finish(null);return}
     finish(f.action)
    }
   }
  })
 }
 const timeline=Battle.renderTL
 Battle.renderTL=function(){
  timeline.call(this)
  if(current()&&!this.B.fast)Warnings.timeline()
 }
 const layout=Battle.layout,draw=Battle.draw,ui=Battle.buildUI
 Battle.layout=function(){layout.call(this);if(current())place(this.B)}
 Battle.draw=function(g,...args){
  draw.call(this,g,...args)
  if(current())Warnings.draw(g)
  if(current()?.night){
   NightWatch.draw(g)
   const line=NightWatch.label()
   if(line){
    const w=this.B.W
    g.save();g.font='bold 13px system-ui';g.textAlign='center'
    g.fillStyle='#071421ef';g.fillRect(6,55,w-112,23)
    g.fillStyle=current().night.open?'#85ffdd':'#ffdb88'
    g.fillText(line,(w-100)/2,71,w-120)
    g.restore()
   }
  }
  const a=current()?.action
  if(a)paint(g,a)
  if(current()?.live)Live.draw(g)
 }
 Battle.buildUI=function(){
  ui.call(this)
  if(current()){
   if(current().story)this.B.auto=false
   document.getElementById('autoBtn')?.remove()
   document.getElementById('bcmd').classList.add('formationCommands')
  }
 }
 return {current,center,choose,moves,settings,setup,layouts,place,plan,resolve,paint}
})()

