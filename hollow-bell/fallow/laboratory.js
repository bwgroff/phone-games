// Disposable fights reuse the campaign timeline, sprites, audio, commands and damage engine.
const CombatLab=(()=>{
 const D=Disciplines,H=D.heroes,slots=['kael','sera','mira','brann']
 const formations=[
  ['Mixed patrol','crab','breakshell','eel'],['Claw pack','crab','crab','crab'],
  ['Armored boss','breakshell'],['Spellcasters','eel','eel'],['Cider cellar','brown','grey','black'],['The Bell Thief','black','white'],['Practice dummy','crab']
 ]
 const dummyIndex=formations.length-1
 function config(){
  return {team:['duelist','lightweaver','guardian'],builds:Object.fromEntries(Object.keys(H).map(id=>[id,D.build(id)])),level:8,steps:30,initialSteps:195,enemyLevel:8,waves:1,form:0,health:100,stock:3,boost:1,grade:.7}
 }
 function label(u){
  const s=D.state(u)
  if(D.lab().dummy)return 'Last hit sequence '+D.lab().last+' · Total '+D.lab().damage
  return [H[s.hero].resource?.(u),D.status(u),u.stance].filter(Boolean).join(' · ')||H[s.hero].name+' · Lv '+u.c.lv
 }
 async function pair(u){
  const p=await Battle.sub('Together · 3 MP each',D.ally().filter(t=>t!==u).map(t=>({
   label:t.name,info:'Both strike for 125%. Partner’s turn moves back 40%.',value:t,disabled:u.mp<3||t.mp<3
  })))
  if(!p)return null
  const f=D.enemy().length===1?D.enemy()[0]:await Battle.sub('Choose a foe',D.enemy().map(t=>({label:t.name,value:t})))
  if(!f)return null
  u.mp-=3;p.mp-=3;D.shift(p,.4)
  Battle.clearCmd();await Battle.say(u.name+' + '+p.name,400)
  for(const a of [u,p])if(!f.ko){await Battle.lunge(a);await D.physical(a,f,1.25)}
  return 1
 }
 function prepare(c){
  if(!Battle.B?.fast||!D.lab())Watch.start({pine:true},()=>{})
  newGame()
  Game.s.party=slots.slice(0,c.team.length);Game.s.roster={}
  Game.s.inv=c.stock?{potion:c.stock,ether:Math.ceil(c.stock/2),feather:1}:{}
  const members={}
  c.team.forEach((id,i)=>{
   const slot=slots[i]
   DB.CHARS[slot].name=H[id].name
   Game.s.roster[slot]=makeChar(slot,c.level)
   members[slot]=c.builds[id]
  })
  return {members,grade:c.grade,label,pair,level:c.level,health:c.health,steps:c.steps,initialSteps:c.initialSteps,carry:{},history:[],casts:{},damage:0}
 }
 function encounter(c,lab,sim,wave){
  const form=formations[c.form].slice(1),profile={},n=c.team.length
  const f=(1+.075*(c.enemyLevel-8))*c.boost
  for(const k of form){
   const boss=['breakshell','white'].includes(k)
   const e=profile[k]={...DB.ENEMIES[k],boss,xp:0,ap:0,gold:0,drop:null,counter:false}
   const base=boss?(form.length===1?2100:620):form.length===2?350:315
   e.hp=Math.round(base*([0,.34,.67,.97,1.3][n])*f)
   e.str=Math.round((boss?(form.length===1?54:36):37)*([0,.51,.77,1,1.12][n])*f)
   e.mag=Math.round((boss?31:23)*([0,.51,.77,1,1.12][n])*f)
   e.spd=boss?33:24;e.def=boss?45:16;e.mdef=boss?30:15
   if(k==='eel')e.skills=[["beam",3],['steam',1]]
   if(k==='breakshell')e.skills=[["pincer",2],["cleave",4],["attack",1],["breaker",1]]
   if(k==='white')e.skills=[['attack',2],['breaker',2]]
  }
  if(c.field!=null){
   form.splice(0,form.length,'crab','crab','crab','breakshell')
   FieldLab.setup(c,lab,profile)
  }
  if(c.form===dummyIndex){
   Object.assign(profile.crab,{name:'Practice dummy',tpl:'sparring',hp:Math.round(1200/DB.TUNE.hp),def:16,mdef:16,weak:[],resist:[],absorb:[],immune:[],skills:[]})
   lab.dummy=true;lab.last=0;lab.pack={...Game.s.inv}
  }
  return {form,opts:{lab,practice:true,sim,preempt:true,noflee:true,enemyProfile:profile,backdrop:c.form>=4?'cave':'monastery',wave}}
 }
 const buildUI=Battle.buildUI
 Battle.buildUI=function(){
  if(D.lab()?.dummy)this.B.foes[0].next=Infinity
  buildUI.call(this)
  if(D.lab()?.dummy)document.getElementById('autoBtn')?.remove()
 }
 const loop=Battle.loop
 Battle.loop=function(){
  const lab=D.lab()
  if(lab)for(const u of this.B.party){
   D.initialize(u,D.state(u),lab.level)
   const prev=lab.carry[u.id]
   if(prev)Object.assign(u,prev)
   else u.hp=Math.ceil(u.mhp*lab.health/100)
   H[D.state(u).hero].walk?.(u,prev?(lab.road?0:lab.steps):lab.initialSteps)
   u.next=this.wait(u)*.18
  }
  if(lab?.field){
   if(this.B.fast){this.B.W=390;this.B.H=470;FieldLab.place(this.B)}
   this.B.party.forEach((p,i)=>p.next=i+1)
   this.B.foes.forEach((t,i)=>t.next=this.wait(t)*.75+i)
   lab.field.warnings.begin()
  }
  if(lab?.dummy){
   this.B.foes[0].next=Infinity
   this.B.auto=false
   document.getElementById('autoBtn')?.remove()
   for(const u of this.B.party)H[D.state(u).hero].walk?.(u,1000)
  }
  return loop.call(this)
 }
 // A target remains damageable and selectable but has no scheduled action.
 const damage=Battle.dmg,turn=Battle.partyTurn
 Battle.dmg=function(t,d,col){
  const l=D.lab()
  if(!l?.dummy||t.side!=='e')return damage.call(this,t,d,col)
  l.damage+=d
  if(t.hp>d)return damage.call(this,t,d,col)
  this.num(t,d,col||'#fff')
  Object.assign(t,{hp:t.mhp,st:{},aura:null,disarm:0,bound:0,broken:0,mark:0,mute:0})
 }
 Battle.partyTurn=async function(u){
  const l=D.lab()
  if(!l?.dummy)return turn.call(this,u)
  const before=l.damage
  const rank=await turn.call(this,u)
  l.last=l.damage-before
  if(this.B.turns%this.B.party.length===0){
   const target=this.B.foes[0]
   for(const k of Object.keys(target.st))if(--target.st[k]<=0)delete target.st[k]
   for(const k of ['mute','bound','disarm','broken','mark'])if(target[k])target[k]--
  }
  for(const p of this.B.party){p.mp=p.mmp;H[D.state(p).hero].walk?.(p,1000)}
  Game.s.inv={...l.pack}
  if(this.B.fast&&this.B.turns>=12)this.B.result='practice'
  if(!this.B.fast&&this.B.turns>=599)this.B.turns=1
  return rank
 }
 const monster=GFX.monster
 let dummyArt
 GFX.monster=function(tpl,...args){
  if(tpl!=='sparring')return monster.call(this,tpl,...args)
  if(dummyArt)return dummyArt
  const [cv,g]=GFX.canvas(56,56)
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
  const ink='#23192a',wood='#865135',gold='#e6b468'
  for(let i=0;i<14;i++)for(const dir of [-1,1]){
   rect(26+dir*i,40+i,5,3,ink);rect(27+dir*i,40+i,3,2,wood)
  }
  rect(24,7,9,47,ink);rect(25,7,6,46,wood);rect(26,8,2,42,gold)
  rect(4,22,48,7,ink);rect(5,23,46,4,wood);rect(5,23,46,1,gold)
  for(let i=0;i<3;i++){rect(7+i*2,22,1,6,gold);rect(44+i*2,22,1,6,gold)}
  for(let y=-18;y<=18;y++)for(let x=-18;x<=18;x++){
   const r=Math.hypot(x,y),n=((x*41+y*13+7000)%11)
   if(r>18)continue
   const c=r>16?ink:r>14?wood:r>11?gold:r>8?'#a73c39':r>5?'#f6d596':r>2?'#b13737':'#ffe687'
   rect(28+x,23+y,1,1,c)
   if(n<3||y>9)rect(28+x,23+y,1,1,'#24152f35')
  }
  dummyArt=cv;return cv
 }
 const draw=GFX.battler
 GFX.battler=function(s,p,f){
  const lab=D.lab()
  if(lab){
   const id=slots.find(k=>DB.CHARS[k].spr===s)
   if(lab.members[id])return ValeArt.hero(H[lab.members[id].hero].sprite,2,f,p,Battle.B.t)
  }
  return draw.apply(this,arguments)
 }
 const faces={}
 function face(id){
  if(!faces[id]){
   const [cv,g]=GFX.canvas(64,64)
   g.drawImage(ValeArt.hero(H[id].sprite,0,0,null,0),-16,-4,96,144)
   faces[id]=cv.toDataURL()
  }
  return faces[id]
 }
 for(const [key,selector] of [['renderParty','#bparty'],['renderTL','#tl']]){
  const base=Battle[key]
  Battle[key]=function(){
   base.call(this)
   const l=D.lab()
   if(!l||this.B.fast)return
   for(const img of document.querySelectorAll(selector+' img')){
    const id=slots.find(k=>img.getAttribute('src')===portrait(k))
    if(l.members[id])img.src=face(l.members[id].hero)
   }
  }
 }
 async function run(c,sim=true,ready){
  const l=prepare(c)
  if(!sim)l.grade=.7
  if(ready)ready()
  if(c.scenario)return Trials.run(c,l,sim,encounter)
  if(c.road)return Expedition.run(c,l,sim,encounter)
  for(let wave=1;wave<=c.waves;wave++){
   const {form,opts}=encounter(c,l,sim,wave)
   const result=await Battle.start(form,opts)
   const b=Battle.B
   for(const u of b.party){
    l.carry[u.id]={hp:u.hp,mp:u.mp,ko:u.ko}
    if(u.stock)Object.assign(l.carry[u.id],{stock:u.stock,progress:u.progress})
   }
   const hp=Math.round(100*b.party.reduce((n,u)=>n+u.hp,0)/b.party.reduce((n,u)=>n+u.mhp,0))
   l.history.push({wave,result,hp,turns:b.turns,potions:Game.s.inv.potion||0,mp:b.party.reduce((a,u)=>a+u.mp,0)})
   if(result!=='win'||l.dummy)break
  }
  return l
 }


 const styles=`
 :host{position:fixed;inset:0;z-index:200;overflow:auto;overscroll-behavior:contain;background:radial-gradient(ellipse at top left,#223d47,transparent 60%),#091321;color:#f6efdb;font:15px/1.4 system-ui;touch-action:pan-y}
 *{box-sizing:border-box}main{max-width:800px;padding: max(16px,env(safe-area-inset-top)) 13px 130px;margin:auto}
 h1,h2,h3,p{margin:0}h1{font:32px Georgia}h2{font:22px Georgia}p,small{color:#c5d5db}small{display:block;font-size:13px}
 header,footer,.row{display:flex;gap:8px;align-items:center;justify-content:space-between}
 header{margin-bottom:18px}a{color:#ffd798;text-decoration:none}
 h3,em{font:600 11px system-ui;letter-spacing:1.3px;text-transform:uppercase;color:#8bd7c6}h3{margin:18px 0 8px}
 select,button{font:inherit;color:inherit;border-radius:7px;border:1px solid #496374;background:#12283b;padding:8px;min-height:44px;min-width:0;cursor:pointer}
 select{width:100%;color:#ffdc9a}button:disabled{opacity:.5;cursor:default}button[aria-pressed=true],.lit{border-color:#e3b975;background:#2a404a}
 .cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
 .cast button{padding:6px;position:relative;font:16px Georgia}
 canvas{display:block;margin:0 auto;width:46px;height:69px;image-rendering:pixelated}
 .cast span{position:absolute;top:4px;left:6px;color:#ffdc98;font:13px system-ui}
 .trials button{display:grid;grid-template-columns:47px 1fr;gap:8px;align-items:center;text-align:left;width:100%;background:linear-gradient(100deg,#1d3845,#132335);border-color:#405e72}
 .trials{display:grid;gap:7px;margin:10px 0;grid-template-columns:repeat(auto-fit,minmax(min(100%,296px),1fr))}
 .trials strong{display:block;color:#ffdfaa;font:19px Georgia;margin:3px 0}
 .trials canvas{pointer-events:none}
 .trials small{line-height:1.25}
 .results summary{padding:6px 0;cursor:pointer;color:#9de3d1}
 .controls,article{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 #drills button{text-align:left}#drills small{display:block;margin-top:4px;line-height:1.35}
 .controls label{font-size:13px;color:#c3d9dd}.controls select{font-size:15px}
 section,details{padding:11px;border-radius:9px;border:1px solid #405667;background:#0e1c2cee;margin:10px 0}
 summary{cursor:pointer;color:#ffdb9e;min-height:34px;line-height:32px}
 section{display:flex;flex-direction:column;gap:7px;min-width:0;margin:0}
 article{margin-top:16px;position:relative}
 article+article:before{content:"↓";position:absolute;left:49%;top:-19px;color:#e4b879}
 article section:only-child{grid-column:1/-1}section small{flex:1}section b{font:19px Georgia;color:#ffe6b9}
 section div{display:flex;gap:5px;flex-wrap:wrap}section button{font-size:13px;padding:7px;flex:1}
 nav{display:flex;gap:4px;position:sticky;top:0;z-index:2;background:#101f2f;padding:7px 0;margin:10px 0}
 nav button{flex:1;padding:6px 1px;font-size:clamp(12px,3.4vw,16px)}
 footer{position:fixed;bottom:0;left:0;right:0;background:#0c1927f7;border-top:1px solid #5c7480;padding:10px max(13px,calc(50vw - 380px)) max(10px,env(safe-area-inset-bottom));z-index:5}
 footer button{background:#efc487;color:#1b2533;font-weight:700;min-width:116px}
 .results{border-left:3px solid #efc487;padding:8px 10px;background:#1a3540}
 .row button{font-size:13px}input{width:100%;accent-color:#f5cf8a}
 `
 // Group identical drills once, but keep every sword sequence and tempo playable.
 function catalog(){
  const names={wheel:'Match the hue',gradient:'Sort the gradient',odd:'Find the odd shade',dial:'Stop the hand'}
  const sword={sss:'Match strokes',ss:'Match strokes',c:'Find the cell',ccc:'Find the cells',bsb:'Cells and strokes',ctt:'Timed strokes',mmm:'Recall three strokes','??????':'Mixed prompts',p:'One ring',pp:'Two rings',ppp:'Three rings with feints',aa:'Alternate twice',aaa:'Alternate three times',aaaa:'Alternate four times',rrrrrrrrrr:'Rapid taps',ffffffff:'Falling slashes'}
  const groups=new Map()
  for(const h of Object.values(H)){
   for(const [i,branch] of h.branches.entries()){
    for(const id of [...(i?[]:h.free),...D.trees[branch].flat()]){
     const a=D.skills[id]
     if(!a.drill&&!a.pattern)continue
     const key=a.drill||id
     const title=a.drill?Exercises.tasks[key].title||names[key]:sword[a.pattern]
     if(!groups.has(key))groups.set(key,{id,title,skills:new Set(),heroes:new Set(),branch})
     const group=groups.get(key)
     group.skills.add(id);group.heroes.add(h.name)
    }
   }
  }
  return [...groups.values()]
 }
 function open(host,images,quick=false){
  const params=new URLSearchParams(location.search),key='fallow-lab-2'
  let c=config(),id=H[params.get('trees')]?params.get('trees'):'duelist',result='',busy=false,expanded=false
  if(params.has('resume'))try{const data=JSON.parse(sessionStorage.getItem(key));if(data){c=data.c;id=data.id}}catch{}
  else if(!c.team.includes(id))c.team=[id,...c.team].slice(0,4)
  else c.team=[id,...c.team.filter(k=>k!==id)]
  const panel=document.createElement('div'),root=panel.attachShadow({mode:'open'})
  document.body.append(panel);host.hidden=true
  const q=s=>root.querySelector(s)
  function select(key,title,values,labels){
   return '<label>'+title+'<select data-field="'+key+'">'+values.map((v,i)=>'<option value="'+v+'" '+(c[key]===v?'selected':'')+'>'+(labels?.[i]??v)+'</option>').join('')+'</select></label>'
  }
  const drills=catalog()
  let customField=false,fieldOpen=params.has('field')
  function drillShelf(){
   const blocks=new Map()
   for(const group of drills){
    const {id,title,heroes,skills,branch}=group
    const sword=D.skills[id].pattern
    const label=[...heroes].join(' & ')+(sword?' · '+branch:'')
    if(!blocks.has(label))blocks.set(label,[])
    const list=[...skills].map(k=>D.skills[k].name).join(' · ')
    blocks.get(label).push('<button data-drill="'+id+'">'+(sword?list:title)+'<small>'+(sword?title:list)+'</small></button>')
   }
   return '<details id="drills" '+(params.has('drills')?'open':'')+'><summary>Practice · '+drills.length+' drills</summary><small>Try any drill without spending points. Skills listed together share an exercise.</small>'+
    [...blocks].map(([label,buttons])=>'<h3>'+label+'</h3><div class="controls">'+buttons.join('')+'</div>').join('')+'</details>'
  }
  function practice(k){
   const group=drills.find(g=>g.skills.has(k))
   if(!group)return
   const a=D.skills[k]
   if(a.drill)return D.drills[a.drill](true)
   const owner=Object.values(H).find(h=>h.branches.includes(group.branch)&&h.id===id)
   return SwordLab.drill(owner?c.builds[id]:c.builds.duelist,k,5,true)
  }
  function render(){
   const top=panel.scrollTop,s=c.builds[id],h=H[id],i=s.tab,team=c.team,inside=team.includes(id)
   function card(k,j,n){
    const a=D.skills[k],owned=D.has(s,k),locked=j>s.ranks[i]||j===s.ranks[i]&&D.spent(s)>=s.limit
    return '<section class="'+(owned?'lit':'')+'"><em>'+(j<0?'Free':j+1)+' · '+(a.price?'Stock':a.mp?a.mp+' MP':'Passive')+'</em><b>'+a.name+'</b><small>'+Tactics.description(a)+'</small><div>'+
     (j<0?'':'<button data-pick="'+j+'-'+n+'" '+(locked?'disabled':'')+'>'+(owned?'✓ Refund '+(s.ranks[i]-j):j<s.ranks[i]?'Swap':locked?'Locked':'Learn')+'</button>')+
     (Trials.playable(k)?'<button data-scene="'+id+'/'+k+'">Try live</button>':'')+
     (a.pattern||a.drill?'<button data-drill="'+k+'">Drill</button>':'')+'</div></section>'
   }
   const levels=Array.from({length:15},(_,i)=>i+1)
   root.innerHTML='<style>'+styles+'</style><main><header><h1>Combat lab</h1><a href="?">‹ Title</a></header>'+result+NightWatch.panel()+Trials.panel()+Expedition.panel()+
    '<details id="formation" '+(fieldOpen?'open':'')+'><summary>Formation trial · Full battle menu</summary>'+
    '<label>Party and skills<select id="fieldTeam"><option>Orin, Linn & Rook · Trial builds</option><option '+(customField?'selected':'')+'>My builds · '+team.map(k=>H[k].name).join(', ')+'</option></select></label>'+
    '<p>Choose a formation. For aimed moves, drag on the field or pad and release. Cancel before you start.</p><div class="cast">'+
    FieldLab.layouts.map(([name,...pts],j)=>'<button data-fieldfight="'+j+'"><svg viewBox="0 0 100 58" width="100%" aria-hidden="true">'+pts.map(([x,y],i)=>'<circle cx="'+(x*128)+'" cy="'+(7+y*46)+'" r="'+(i===3?7:5)+'" fill="'+(i===3?'#ffce77':'#7fe1d6')+'"/>').join('')+'</svg>'+name+'</button>').join('')+'</div><small>◆ Fixed ground · ◎ Follows an ally · ▲ Moves with the attacker. The matching timeline symbol marks impact. Move costs 30% of a turn.</small></details>'+drillShelf()+
    '<h3>Party · '+team.length+' / 4</h3><div class="cast">'+Object.values(H).map(x=>'<button data-hero="'+x.id+'" aria-pressed="'+(id===x.id)+'"><span>'+(team.indexOf(x.id)+1||'–')+'</span><canvas width="96" height="144"></canvas>'+x.name+'</button>').join('')+'</div>'+
    '<div class="row" style="margin-top:9px"><button data-act="join" '+(inside?team.length===1?'disabled':'':team.length===4?'disabled':'')+'>'+(inside?'Remove':'Add')+' '+h.name+'</button><button data-act="lead" '+(team[0]===id||!inside?'disabled':'')+'>Lead</button><button data-act="solo">Solo</button><button data-act="reset">Reset</button></div>'+
    '<button style="width:100%;margin-top:9px" data-act="dummy">Practice dummy · '+h.name+' solo</button>'+
    '<details id="encounters" '+(expanded?'open':'')+'><summary>'+formations[c.form][0]+' · Lv '+c.enemyLevel+' · '+c.waves+' fight'+(c.waves===1?'':'s')+'</summary><div class="controls">'+
    select('form','Enemy group',formations.map((_,i)=>i),formations.map(x=>x[0]))+select('waves','Consecutive fights',[1,2,3,4,5,6,8,10])+
    select('level','Party level',levels)+select('enemyLevel','Enemy level',levels)+select('health','Starting HP %',[25,50,75,100])+select('stock','Potions',[0,1,2,3,5,10])+
    select('initialSteps','Steps before battle',[0,40,65,120,195,400])+select('steps','Steps between fights',[0,15,30,45,65,90,150])+
    select('boost','Enemy strength',[.7,1,1.3,1.6],['70%','100%','130%','160%'])+
    select('grade','Simulated accuracy',[.35,.7,1],['35%','70%','100%'])+'</div><button style="width:100%;margin:9px auto" data-act="simulate" '+(c.form===dummyIndex?'disabled':'')+'>Simulate 20 runs</button><small>HP, MP and supplies carry between fights. The first party member leads. No chapter saves change.</small></details>'+
    '<h3>'+h.name+' · Innate</h3><p>'+h.innate+'</p><h3>Techniques · '+D.spent(s)+' / '+s.limit+' points</h3>'+
    '<div class="row"><select aria-label="Preset" id="preset"><option disabled selected>Load build…</option>'+[...h.branches,'Balanced','Two branches','Clear'].map((x,j)=>'<option value="'+j+'">'+x+' · '+[[8,4,0],[0,8,4],[4,0,8],[4,4,4],[6,6,0],[0,0,0]][j].join('/')+'</option>').join('')+'</select><input aria-label="Budget" id="limit" type="range" min="0" max="15" value="'+s.limit+'"></div>'+
    '<small>Learn from the top down. One point per row, one choice per fork. Refund removes that row and all below it. Lowering the budget trims the deepest branch.</small>'+
    '<nav>'+h.branches.map((x,j)=>'<button data-tab="'+j+'" aria-pressed="'+(i===j)+'">'+x+'<br>'+s.ranks[j]+' / 8</button>').join('')+'</nav>'+
    '<p>'+({Onslaught:'Cap '+D.cap(s)+' · +8% damage per Momentum. Attack to gain 1. Other actions lose 1. Alternate sides for cuts.',Precision:'Tap the gold controls. When a marker appears, wait for gold.',Counter:'Tap when the rings meet. Stances activate immediately.'}[h.branches[i]]||'')+'</p>'+
    (i===0?h.free.map(k=>'<article>'+card(k,-1)+'</article>').join(''):'')+
    D.rows(s,i).map((row,j)=>'<article>'+row.map((k,n)=>card(k,j,n)).join('')+'</article>').join('')+
    '<h3>Other previews</h3><a href="?trees=musician&classic=1">Original practice room and supporting cast →</a></main>'+
    '<footer><small>'+team.map(k=>H[k].name).join(' · ')+'<br>'+formations[c.form][0]+(c.form===dummyIndex?'':' × '+c.waves)+'</small><button data-act="fight">Fight</button></footer>'
   for(const canvas of root.querySelectorAll('canvas')){
    const hero=H[canvas.parentElement.dataset.hero||canvas.dataset.who]
    canvas.getContext('2d').drawImage(ValeArt.hero(hero.sprite,0,0,null,0),0,0,96,144)
   }
   q('#formation').ontoggle=e=>{if(e.target.isConnected)fieldOpen=e.target.open}
   q('#fieldTeam').onchange=e=>{customField=e.target.selectedIndex===1}
   q('#encounters').ontoggle=e=>{if(e.target.isConnected)expanded=e.target.open}
   q('#preset').onchange=e=>{const v=+e.target.value;s.ranks=[[8,4,0],[0,8,4],[4,0,8],[4,4,4],[6,6,0],[0,0,0]][v];s.limit=Math.max(s.limit,D.spent(s));s.tab=v<3?v:0;s.forks={};render()}
   q('#limit').onchange=e=>{s.limit=+e.target.value;while(D.spent(s)>s.limit)s.ranks[s.ranks.indexOf(Math.max(...s.ranks))]--;render()}
   for(const select of root.querySelectorAll('[data-field]'))select.onchange=()=>{c[select.dataset.field]=+select.value;expanded=true;render()}
   panel.scrollTop=top
  }
  root.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b||busy)return
   const d=b.dataset,s=c.builds[id]
   if(d.drill){
    AUD.unlock()
    return practice(d.drill)
   }
   if(d.hero)id=d.hero
   if(d.tab!=null)s.tab=+d.tab
   if(d.pick)D.choose(s,s.tab,...d.pick.split('-').map(Number))
   if(d.act==='join')c.team=c.team.includes(id)?c.team.filter(k=>k!==id):[...c.team,id]
   if(d.act==='lead')c.team=[id,...c.team.filter(k=>k!==id)]
   if(d.act==='solo')c.team=[id]
   if(d.act==='reset'){c=config();id='duelist';result=''}
   if(d.act==='dummy')return fight({...c,team:[id],form:dummyIndex,waves:1})
   if(d.scene)return fight(Trials.settings(d.scene))
   if(d.road){
    const settings=Expedition.settings(d.road,c)
    if(settings)return fight(settings)
    return render()
   }
   if(d.fieldfight!=null)return fight(FieldLab.settings(+d.fieldfight,customField?c:null))
   if(d.act==='fight')return fight()
   if(d.act==='simulate')return simulate()
   render()
   if(d.tab!=null){const nav=q('nav');panel.scrollTop+=nav.getBoundingClientRect().top}
  })
  async function simulate(){
   busy=true
   const settings=JSON.parse(JSON.stringify(c))
   const button=q('[data-act="simulate"]')
   const last=[]
   try{
    for(let i=0;i<20;i++){
     button.textContent='Simulating '+(i+1)+' / 20'
     if(i%4===0)await new Promise(r=>requestAnimationFrame(r))
     const l=await run(settings)
     last.push(l.history.at(-1))
    }
    const average=k=>Math.round(10*last.reduce((a,v)=>a+v[k],0)/20)/10
    const wins=last.filter(v=>v.result==='win').length
    result='<div class="results">'+wins+' / 20 complete · '+Math.round(settings.grade*100)+'% input accuracy<small>'+settings.team.map(k=>H[k].name).join(' · ')+' vs '+formations[settings.form][0]+' × '+settings.waves+'</small><small>Average remaining · '+average('hp')+'% HP · '+average('mp')+' MP · '+average('potions')+' potions</small><small>Automatic tactics. Includes losses.</small></div>'
   }catch(err){console.error(err);result=esc(err.message)}
   finally{Battle.B=null;busy=false;render();panel.scrollTop=0}
  }
  async function fight(settings=c){
   if(busy)return
   busy=true
   try{sessionStorage.setItem(key,JSON.stringify({c,id}))}catch{}
   panel.style.display='none'
   const exit=document.createElement('button')
   exit.textContent='Exit lab fight';exit.style.cssText='position:fixed;right:5px;top:calc(53px + env(safe-area-inset-top));z-index:230;background:#132033;color:#ffda92;font-size:12px;padding:8px'
   exit.onclick=()=>location.href='?trees='+id+'&resume=1'+(NightWatch.fights[settings.scenario]?'&watch=1':settings.scenario?'&trials=1':settings.road?'&gauntlet=1':settings.field!=null?'&field=1':'')
   document.body.append(exit)
   try{
    music.activate();AUD.unlock();Game.autoBattle=false
    const l=await run(settings,false,()=>{
     Watch.show(images.street,images)
    })
    result=settings.scenario?Trials.summary(settings,l):settings.road?Expedition.summary(l):'<div class="results">'+(settings.field!=null?FieldLab.layouts[settings.field][0]:'')+l.history.map(r=>'<small>'+r.wave+' · '+(r.result==='win'?'Victory':'Defeat')+' · '+r.turns+' turns · '+r.hp+'% HP · '+r.mp+' MP · '+r.potions+' potions</small>').join('')+'</div>'
   }catch(err){console.error(err);result=esc(err.message)}
   finally{exit.remove();Watch.hide({});host.hidden=true;panel.style.display='block';busy=false;render();panel.scrollTop=0}
  }
  if(params.has('dummy'))fight({...c,team:[id],form:dummyIndex,waves:1})
  else if(quick)fight()
  else{
   render()
   if(params.has('drill'))practice(params.get('drill'))
  }
 }
 return {face,catalog,config,prepare,encounter,run,open,formations,dummyIndex}
})()

