// Formation-only attacks. A charge belongs to its caster, so existing
// interrupts, delay, stun and KO work on the same pending action.
const Warnings=(()=>{
 const field=()=>FieldLab.current()
 const specs={
  quake:{name:'Rupture',phys:2.6,color:'#ff7467',tag:'Fixed',icon:'◆'},
  hunt:{name:'Hunt',phys:1.65,color:'#ffba51',tag:'Tracks',icon:'◎'},
  rushline:{name:'Rush',phys:1.95,color:'#ea93ff',tag:'Lane',icon:'▲'}
 }
 const units=()=>Battle.alive('e').filter(t=>t.charge?.zone).sort((a,b)=>Initiative.chargeAt(a)-Initiative.chargeAt(b))
 const point=t=>({x:t.px,y:t.py-24*Battle.B.S})
 function arm(source,sk,target){
  if(source.ko||source.bound||!target||source.charge||units().length>=2)return false
  const b=Battle.B,p=point(target),o=point(source)
  const zone={target,x:p.x/b.W,y:p.y/b.H,slope:(p.y-o.y)/Math.max(1,p.x-o.x)}
  source.charge={sk,t:1,zone}
  return true
 }
 function begin(){
  const b=Battle.B
  Object.assign(DB.ESKILL,specs)
  if(b.opts.lab?.scenario)return Trials.prepare(b)
  if(field().road||field().story)return Expedition.prepare(b)
  const boss=b.foes[3]
  arm(boss,'quake',b.party[1]||b.party[0])
  boss.next=Math.max(boss.next,...b.party.map(p=>p.next+1))
 }
 function shape(source,preview){
  const b=Battle.B,{zone:z,sk}=source.charge,s=field().unit
  const where=t=>preview?.u===t&&preview.kind==='move'?preview.p:point(t)
  const o=point(source)
  let p={x:z.x*b.W,y:z.y*b.H},r=54*s
  if(sk==='hunt'){
   if(z.target.ko&&!z.decoy)return null
   p=preview?.kind==='sun'?preview.p:z.decoy?{x:z.decoy.x*b.W,y:z.decoy.y*b.H}:where(z.target);r=68*s
  }
  if(sk==='rushline')r=29*s
  const contains=v=>sk==='rushline'?
   v.x>=o.x&&Math.abs(v.y-o.y-z.slope*(v.x-o.x))<=r*Math.hypot(1,z.slope):
   Math.hypot(v.x-p.x,v.y-p.y)<=r
  return {source,o,p,r,sk,lured:sk==='hunt'&&!!(z.decoy||preview?.kind==='sun'),slope:z.slope,targets:Battle.alive('p').filter(t=>contains(where(t)))}
 }
 function risk(a){
  return units().filter(t=>shape(t,a)?.targets.includes(a.u))
 }
 // Forecast with the battle loop's tie order. Each charge resolves only
 // on its designated occurrence, even when moved past an ordinary turn.
 function queue(n=6){
  return Initiative.queue(null,1,n).map(r=>({u:r.v,sk:r.v.charge?.zone?r.sk:null}))
 }
 function timeline(){
  const el=document.getElementById('tl')
  if(!el)return
  const turns=queue()
  Array.from(el.children).forEach((node,i)=>{
   const ev=turns[i],spec=specs[ev?.sk]
   const img=node.querySelector('img')
   if(img&&ev&&node.title!==ev.u.name){
    const v=ev.u
    node.className='turn'+(v.side==='e'?' enemy':'')
    node.title=v.name
    img.src=v.side==='e'?v.icon??(v.icon=GFX.monster(v.E.tpl,v.E.pal,56).toDataURL()):Disciplines.lab()?CombatLab.face(Disciplines.state(v).hero):portrait(v.id)
    node.querySelector('b')?.remove()
   }
   if(!i&&ev?.u.side==='p'){
    const now=document.createElement('span')
    now.textContent='NOW'
    now.style.cssText='position:absolute;bottom:-3px;left:0;width:100%;background:#ffda84;color:#221930;font:bold 9px system-ui'
    node.append(now)
   }
   // The engine advances the clock after the cast message closes.
   if(i===0&&ev?.u===field().casting){node.querySelector('b')?.remove();return}
   if(ev?.u.charge?.zone&&!spec)node.querySelector('b')?.remove()
   if(!spec)return
   node.querySelector('b')?.remove()
   node.style.boxShadow='inset 0 0 0 2px '+spec.color
   node.title=ev.u.name+' · '+spec.name
   const badge=document.createElement('b')
   badge.style.cssText='right:0;bottom:0;background:#1b111b;font:700 16px system-ui;padding:0 2px;color:'+spec.color
   badge.textContent=spec.icon;node.append(badge)
  })
 }
 function label(){
  return units().map(t=>{
   const a=shape(t),s=specs[t.charge.sk]
   return s.icon+' '+(a?.lured?'Hunt → Sun':s.tag)+' · '+(a?.targets.map(p=>p.name).join(', ')||'Clear')
  }).join('   /   ')
 }
 async function impact(u){
  const b=Battle.B,c=u.charge,s=specs[c.sk],a=shape(u)
  u.charge=null
  if(!a)return 1
  if(u.E.role==="regent"&&c.sk==="quake")Tactics.pool(a.p)
  field().impact=a
  try{
   await Battle.say(a.lured&&!a.targets.length?'Hunt struck the decoy':s.name+(a.targets.length?'!':' · Evaded'),410)
   if(!a.targets.length)return 1
   if(!b.fast){AUD.sfx('big');b.shakeT=.25}
   u.area=true
   for(const t of a.targets)if(!t.ko&&!u.ko)await Battle.strike(u,t,{phys:s.phys})
   return 1
  }finally{delete u.area;delete field().impact}
 }
 async function foe(u){
  return field().night?NightWatch.foe(u,normal):normal(u)
 }
 async function normal(u){
  if(u.charge?.zone){
   if(u.charge.t>1){
    u.charge.t--
    return Battle.foeSkill(u,'attack')
   }
   return impact(u)
  }
  if(field().road)return Expedition.foe(u)
  const party=Battle.alive('p')
  const sk=['','hunt','rushline','quake'][u.slot]
  u.beats=(u.beats||0)+1
  if(sk&&u.beats%2===1&&arm(u,sk,party[(u.slot+Math.floor(u.beats/2))%party.length])){
   // Leave at least one party action before impact, even for a slow survivor.
   const earliest=Math.min(...party.map(p=>p.next))
   const rank=Math.max(sk==='quake'?1.55:1,(earliest+1-u.next)/Battle.wait(u))
   field().casting=u
   try{await Battle.say(u.name+' prepares '+specs[sk].name,380)}
   finally{delete field().casting}
   return rank
  }
  return Battle.foeSkill(u,'attack')
 }
 function draw(g){
  const b=Battle.B,f=field(),preview=f.action
  Tactics.draw(g)
  const zones=units().map(t=>shape(t,preview)).filter(Boolean)
  if(f.impact)zones.push(f.impact)
  if(!zones.length)return
  g.save();g.beginPath();g.rect(0,0,b.W,b.H);g.clip()
  for(const a of zones){
   const {o,p,r,sk,slope}=a,s=specs[sk],hot=a===f.impact
   const broken=f.breaking?.source===a.source
   const q=broken?Math.min(1,(performance.now()-f.breaking.stamp)/f.breaking.duration):0
   g.save()
   if(sk==='rushline'){
    g.translate(o.x,o.y);g.rotate(Math.atan(slope));g.beginPath()
    g.rect(0,-r,2*b.W,r*2)
   }else{
    g.beginPath();g.arc(p.x,p.y,r,0,Math.PI*2)
   }
   g.fillStyle=s.color;g.globalAlpha=(hot ? .61 : .17+.04*Math.sin(b.t*5))*(1-q);g.fill()
   g.globalAlpha=1-q;g.lineWidth=4;g.strokeStyle='#170e22aa';g.stroke()
   if(sk==='hunt')g.setLineDash([7,4])
   g.lineWidth=2;g.strokeStyle=s.color;g.stroke()
   g.restore()
   // Keep course markers and impact footprints, but clear the sword cue.
   const selected=f.live?.t===a.source
   if(sk==='hunt'){
    g.save()
    g.setLineDash([5,5]);g.lineDashOffset=-b.t*25
    g.beginPath();g.moveTo(o.x,o.y);g.lineTo(p.x,p.y)
    g.strokeStyle=s.color;g.lineWidth=2;g.stroke()
    g.restore()
   }
   const name=s.icon+' '+s.name+(a.source.charge?.t>1?' in '+a.source.charge.t:'')+(sk==='hunt'?' → '+(a.lured?'Sun':a.source.charge?.zone?.target?.name||'ally'):'')
   g.font='bold 12px system-ui';g.textAlign='center'
   const width=g.measureText(name).width+12
   const side=selected&&f.live&&f.live.type!=='clock'
   const bx=Math.max(width/2+3,Math.min(b.W-width/2-3,o.x+(side?(o.x>b.W*.5?-1:1)*(44+width/2):0))),by=o.y-34*f.unit
   if(broken){
    // Split the actual windup label in place as its danger area collapses.
    for(const d of [-1,1]){
     g.save();g.translate(bx+d*q*24,by+q*q*20);g.rotate(d*q*.45)
     g.globalAlpha=1-q*q
     g.beginPath();g.rect(d<0?-width/2:0,-14,width/2,19);g.clip()
     g.fillStyle=q<.2?'#fff':'#3e2431';g.fillRect(-width/2,-14,width,19)
     g.fillStyle=s.color;g.fillText(name,0,0);g.restore()
    }
    g.save();g.globalAlpha=1-q;g.lineWidth=4;g.strokeStyle='#fff9c9'
    g.beginPath();g.moveTo(bx-11,by+9);g.lineTo(bx+11,by-19);g.stroke();g.restore()
    continue
   }
   g.fillStyle='#150d20ef';g.fillRect(bx-width/2,by-14,width,19)
   g.fillStyle=s.color;g.fillText(name,bx,by)
   const x=sk==='rushline'?o.x+15:p.x,y=sk==='rushline'?o.y:p.y-r
   g.font='bold 17px system-ui';g.textAlign='center';g.strokeStyle='#160d19';g.lineWidth=4
   g.strokeText(s.icon,x,y+5);g.fillStyle=s.color;g.fillText(s.icon,x,y+5)
   for(const t of a.targets){
    const v=preview?.kind==='move'&&preview.u===t?preview.p:point(t)
    g.beginPath();g.ellipse(v.x,v.y+23*b.S,19*f.unit,5*f.unit,0,0,Math.PI*2)
    g.lineWidth=3;g.strokeStyle=s.color;g.stroke()
   }
  }
  g.restore()
 }
 return {begin,foe,draw,arm,shape,risk,queue,timeline,label,units}
})()
