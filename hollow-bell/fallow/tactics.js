// Aim previews are pure. A held Tonic pours directly into party HP.
const Tactics=(()=>{
 const D=Disciplines,F=FieldLab,at=F.center
 const distance=(p,v)=>Math.hypot(p.x-v.x,p.y-v.y)
 const clamp=x=>Math.max(0,Math.min(1,x))
 const friendly=k=>['pour','cover','ward'].includes(k)
 const custom=k=>friendly(k)||k==='sun'||['fan','fuse','bolt','cone','nova','flash'].includes(k)
 Object.assign(F.moves,{
  scatterbomb:['fan','Three blasts. Drag from the middle one to spread and rotate.'],
  shapedcharge:['cone','Aim a cone. Break armor for 3 turns.'],
  thunderflask:['bolt','Zap nearby foes in sequence. Interrupt the first.'],
  mine:['fuse','Plant a mine. The first foe acting inside takes 410.'],
  starbomb:['nova','Up to 520 at the center. Wide blast.'],
  flashpowder:['flash','Blind nearby foes for 2 turns.'],
  tonic:['pour','Hold to pour. Slide to share 310 HP. Release to finish.'],
  rampart:['ward','Slide left to widen the shield, right to strengthen it.'],
  crystalshell:['ward','Left for a wide shield, right for a strong one.'],
  interpose:['cover','Take a friend’s direct hits or shield yourself.'],
  rescue:['cover','Heal 35% and intercept direct hits.'],
  falsesun:['sun','Move Hunt’s gold circle away from allies. Blind the enemy nearest the light.']
 })
 function description(a){
  if(!a.mp)return a.text
  const live=Live.info(a.id)
  if(live)return live+'<br>'+a.text
  const m=F.moves[a.id]
  if(m)return 'Field · '+m[1]+'<br>Classic · '+a.text
  return (['riposte','massprovocation','perfectcounter','bladecatch'].includes(a.id)?'Counter · ':a.pattern||a.drill?'Drill · ':'Direct · ')+a.text
 }
 function plan(kind,u,p,key,held={}){
  const b=Battle.B,f=F.current(),s=f.unit,hits=[],a={kind,u,p,key,hits}
  const friends=D.ally(),foes=D.enemy(),dist=t=>distance(p,at(t))
  const nearest=ts=>ts.slice().sort((l,r)=>dist(l)-dist(r))[0]
  if(kind==='sun'){
   const t=nearest(foes)
   if(t)hits.push({t})
   const hunts=Warnings.units().filter(v=>v.charge.sk==='hunt')
   a.hunts=hunts
   a.r=hunts.length?68*s:0
   a.risk=hunts.length?friends.filter(v=>dist(v)<=a.r):[]
   const blind='Blind '+t.name
   a.note=hunts.length?(a.risk.length?'Hunt hits '+a.risk.map(v=>v.name).join(', '):'Hunt hits only the light')+' · '+blind:blind+' · 50% miss chance on physical attacks'
   return a
  }
  if(friendly(kind)){
   if(kind==='ward'){
    const q=clamp((p.x/b.W-.73)/.214)
    a.p={x:b.W*.855,y:p.y};a.r=(41+121*(1-q))*s
    const frac=(key==='rampart'?.32:.35)-.20*(1-q)
    for(const t of friends)if(distance(a.p,at(t))<=a.r)hits.push({t,damage:Math.round(frac*t.mhp*(D.owns(u,'mason')?1.4:1))})
    if(hits.length)a.note=Math.round(frac*100)+'% shield · '+hits.map(h=>h.t.name).join(' + ')
   }else{
    const t=nearest(friends)
    if(kind==='pour'){
     return pour(u,p,held,t&&dist(t)<48*s?t:null,performance.now())
    }else if(t&&dist(t)<60*s){
     hits.push({t});a.note=(u===t?'Protect ':'Intercept for ')+t.name
    }
   }
   return a
  }
  if(kind==='fan'){
   const v=held.start||p,d=distance(v,p),m=Math.min(116*s,Math.max(44*s,d))
   const dx=d<6?0:(p.x-v.x)/d,dy=d<6?1:(p.y-v.y)/d
   a.p=v;a.r=65*s;a.points=[-1,0,1].map(i=>({x:v.x+i*m*dx,y:v.y+i*m*dy}))
  }else if(kind==='cone'){
   const o=at(u),theta=Math.atan2(p.y-o.y,p.x-o.x)
   a.points=[-.22,.22].map(n=>({x:o.x+Math.cos(theta+n)*b.W,y:o.y+Math.sin(theta+n)*b.W}))
  }else if(kind==='bolt'){
   let v=nearest(foes),prev=p
   while(v&&distance(prev,at(v))<s*(hits.length?137:48)&&hits.length<3){
    hits.push({t:v,damage:[300,150,75][hits.length]});prev=at(v)
    v=foes.filter(t=>!hits.some(h=>h.t===t)).sort((l,r)=>distance(prev,at(l))-distance(prev,at(r)))[0]
   }
  }else a.r=(kind==='nova'?155:kind==='flash'?128:96)*s
  if(kind==='fuse'){
   if(p.x<=.73*b.W&&p.y>=f.top-32&&p.y<=f.bottom+32){
    hits.push({t:u});a.note='Plant here · Triggers on an enemy turn'
   }
   return a
  }
  if(kind!=='bolt')for(const t of foes){
   const v=at(t),o=at(u)
   let damage=0
   if(kind==='cone'){
    const cos=((v.x-o.x)*(p.x-o.x)+(v.y-o.y)*(p.y-o.y))/(distance(v,o)*distance(p,o))
    if(cos>=Math.cos(.22))damage=210
   }else if(kind==='fan')damage=a.points.reduce((n,z)=>n+151*clamp((a.r-distance(z,v))/(a.r-t.radius)),0)
   else if(dist(t)<=a.r)damage=kind==='nova'?110+410*clamp((a.r-dist(t))/(a.r-t.radius)):150
   if(damage>=1)hits.push({t,damage:Math.round(damage)})
  }
  if(D.owns(u,'primer'))for(const h of hits)if(h.t.st.rend)h.damage=Math.round(h.damage*1.3)
  return a
 }
 function mark(type,p,r,n,owner){
  const f=F.current(),b=Battle.B
  ;(f.marks??=[]).push({type,x:p.x/b.W,y:p.y/b.H,r:r/f.unit,n,owner})
 }
 const pool=p=>mark('brine',p,54*F.current().unit,2)
 const pos=m=>({x:m.x*Battle.B.W,y:m.y*Battle.B.H})
 const inside=(m,v)=>distance(pos(m),v)<=m.r*F.current().unit
 // Credit elapsed time to the previous recipient even on the frame a finger moves.
 function pour(u,p,state,target,now){
  const a=state.dose??={kind:'pour',key:'tonic',u,hits:[],remaining:310,applied:true,last:now,fraction:0}
  function add(v,n){
   if(!v||v.ko)return
   const amount=Math.min(n,a.remaining,v.mhp-v.hp)
   if(amount<=0)return
   let h=a.hits.find(h=>h.t===v)
   if(!h){h={t:v,damage:0};a.hits.push(h)}
   h.damage+=amount;v.hp+=amount;a.remaining-=amount
  }
  const quantity=a.fraction+Math.max(0,now-a.last)*.155
  if(a.target)add(a.target,Math.floor(quantity))
  a.fraction=quantity%1;a.last=now;a.target=target;a.p=p
  if(!a.hits.length&&target)add(target,1)
  a.note=a.remaining+' / 310 left · '+(target?(target.name+' '+target.hp+'/'+target.mhp):'Slide to an ally')
  return a
 }
 async function resolve(a){
  const {kind,u,key,hits}=a,f=F.current(),skill=D.skills[key],t=hits[0].t
  Battle.clearCmd()
  u.mp-=D.cost(u,skill)
  if(!Battle.B.fast){
   Battle.setPose(u,'cast',350);AUD.sfx(friendly(kind)?'heal':'big')
   a.progress=1;await Battle.sleep(235)
  }
  f.action=null
  if(kind==='sun'){
   await skill.use(u,t,1)
   for(const v of a.hunts){
    v.charge.zone.decoy={x:a.p.x/Battle.B.W,y:a.p.y/Battle.B.H}
   }
   if(!Battle.B.fast){
    Battle.pop(t,'Blind','#ffdd82')
    if(a.hunts.length)await Battle.say(a.risk.length?'Hunt still hits '+a.risk.map(v=>v.name).join(', '):'Hunt will hit the decoy',570)
   }
  }else if(kind==='cover')await skill.use(u,t,1)
  else if(kind==='fuse')mark('mine',a.p,a.r,Infinity,u)
  else for(const {t:v,damage} of hits){
   if(kind==='pour'){if(!a.applied)D.heal(v,damage);else Battle.num(v,damage,'#8affc0')}
   else if(kind==='ward'){D.shield(v,damage);Battle.pop(v,'+'+damage+' shield','#8bf0ff')}
   else{
    Battle.hitFx(v,kind==='bolt'?'bolt':'fire')
    Battle.dmg(v,damage,'#ffd280')
    if(kind==='cone')D.buff(v,'rend',3)
    if(kind==='flash')D.buff(v,'blind',2)
    if(kind==='bolt'&&v===t)v.charge=null
   }
  }
  D.emit('after',u,t,skill,1)
  return 1
 }
 function paint(a,line,ring,start){
  const {kind,p,hits,points,r}=a,c=friendly(kind)?'#7affe1':'#ffd181'
  if(kind==='sun'){
   line([start,p],c,2)
   ring(p,8,'#ffba51','#fff9cf')
   if(a.r)ring(p,r,a.risk.length?'#ff6666':'#80ffd1')
   line([p,at(hits[0].t)],'#fff3b6',1.5)
   for(let i=0;i<12;i++){
    const x=Math.sin(i*Math.PI/6),y=Math.cos(i*Math.PI/6)
    line([{x:p.x+x*10,y:p.y+y*10},{x:p.x+x*21,y:p.y+y*21}],c,2)
   }
  }else if(kind==='cone')for(const v of points)line([at(a.u),v],c,3)
  else if(kind==='bolt'||friendly(kind))line([start,...hits.map(h=>at(h.t)),p],c,3)
  if(r&&kind!=='sun')for(const z of points||[p]){
   ring(z,r,c,a.progress?'#ffe49c88':friendly(kind)?'#59eac629':'#ff904429')
   ring(z,5,c,c)
  }
 }
 function draw(g){
  const f=F.current()
  g.save()
  for(const foe of Warnings.units()){
   const decoy=foe.charge.zone.decoy
   if(!decoy||f.action?.kind==='sun')continue
   const p=pos(decoy)
   g.fillStyle='#ffe57c';g.shadowBlur=16;g.shadowColor='#ffb632'
   g.beginPath();g.arc(p.x,p.y,11,0,Math.PI*2);g.fill();g.shadowBlur=0
  }
  for(const m of f.marks||[]){
   const p=pos(m),mine=m.type==='mine'
   g.strokeStyle=mine?'#ffce63':'#f3797b';g.fillStyle=mine?'#ffad3620':'#ef425637'
   g.beginPath();g.arc(p.x,p.y,m.r*f.unit,0,2*Math.PI);g.fill();g.stroke()
   g.fillStyle=g.strokeStyle;g.font='bold 12px system-ui';g.textAlign='center'
   g.fillText(mine?'✸ Mine':'−55 HP · '+m.n,p.x,p.y+m.r*f.unit-7)
  }
  for(const t of D.enemy())if(guarded(t)){
   g.strokeStyle='#93dfff';g.lineWidth=2;g.beginPath();g.arc(t.px,at(t).y,t.radius+3,-1.1,1.1);g.stroke()
  }
  g.restore()
 }
 function guarded(t){
  return D.enemy().some(v=>v!==t&&v.E.role==='guard'&&!v.bound&&distance(at(v),at(t))<116*F.current().unit)
 }
 const dmg=Battle.dmg,start=Battle.turnStart
 Battle.dmg=function(t,d,c){
  if(F.current()?.road&&t.side==='e'&&guarded(t))d=Math.round(d*.55)
  const n=F.current()?.night
  if(n&&t.E?.role==='regent'){
   d=NightWatch.damage(t,d)
   if(n.open)n.openDamage+=Math.min(t.hp,d)
  }
  return dmg.call(this,t,d,c)
 }
 Battle.turnStart=async function(u){
  const f=F.current()
  if(f?.marks)for(const m of f.marks){
   if(m.type==='mine'&&u.side==='e'&&!u.ko&&inside(m,at(u))){
    m.n=0;Battle.dmg(u,D.owns(m.owner,'primer')&&u.st.rend?533:410)
   }
   if(m.type==='brine'&&u.E?.role==='regent'){
    for(const t of D.ally())if(inside(m,at(t)))Battle.dmg(t,55,'#ff9793')
    m.n--
   }
  }
  if(f?.marks)f.marks=f.marks.filter(m=>m.n>0)
  return u.ko||start.call(this,u)
 }
 // Simulated runs use the same collision tests and costs as a released gesture.
 async function auto(u,key,target){
  const kind=F.moves[key][0],b=Battle.B
  const t=friendly(kind)?target:D.enemy().find(v=>v.charge)||D.enemy()[0]
  const p=at(t),candidates=[]
  for(const v of [t,...(friendly(kind)?[]:D.enemy().filter(v=>v!==t))]){
   const q=at(v)
   if(kind==='cleave')candidates.push(F.plan(kind,u,{x:0,y:q.y},{x:b.W*.71,y:q.y},key))
   else if(kind==='prism')for(const x of [.03,.35,.65])candidates.push(F.plan(kind,u,{x:b.W*x,y:q.y},null,key))
   else if(kind==='pour')candidates.push({kind,u,key,p:q,hits:[{t:v,damage:Math.min(310,v.mhp-v.hp)}]})
   else candidates.push(F.plan(kind,u,q,q,key))
  }
  const score=a=>a.hits.reduce((n,h)=>n+(h.damage||h.bands?.length*60||100),0)
  const a=candidates.sort((a,b)=>score(b)-score(a))[0]
  if(!a?.hits.length)return F.resolve(F.plan('strike',u,p,null,'attack'))
  return F.resolve(a)
 }
 return {pour,auto,custom,friendly,plan,resolve,paint,description,pool,draw,guarded,inside}
})()
