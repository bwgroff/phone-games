// Rook's sparring school. State belongs to the practice session only.
const SwordLab=(()=>{
 const schools=['Precision','Counter','Onslaught']
 const skills={}
 function art(name,mp,text,pattern=''){
  const id=name.toLowerCase().replaceAll(' ','')
  skills[id]={id,name,mp,text,pattern}
  return id
 }
 const duel=art('Duel',4,'Match 3 strokes. Deal 75 / 125 / 175 / 225% for 0–3 hits. Two delay the foe. Three also cancel a charge.','sss')
 const paths=[
 [
 art('Pierce',3,'130% damage. Ignore half the armor.','c'),
 art('Disarm',5,'100% damage. Cut physical attack by 40% for 3 turns.','ss'),
 [art('Keen Eye',0,'See HP, weaknesses and resistances when targeting.'),art('Steady Hand',0,'Get 25% more time for every sword prompt.')],
 art('Expose',7,'140% damage. Halve armor for everyone attacking this foe for 3 turns.','ccc'),
 [art('Tendon Strike',8,'175% damage. Block physical techniques for 1–3 turns. Basic attacks still work.','bsb'),
 art('Throat Strike',8,'175% damage. Block spells for 1–3 turns.','ctt')],
 art('Deathblow',10,'Repeat 3 strokes from memory. Same damage as Duel, or 100 / 200 / 300 / 450% below 35% HP.','mmm'),
 [art('Anatomist',0,'Deal 35% more physical damage to foes with reduced armor or attack.'),art('Perfectionist',0,'A perfect drill refunds the MP cost once.')],
 art('Flawless Edge',18,'Six random prompts. +100% damage per hit. All six ignore armor.','??????')
 ],
 [
 art('Riposte',3,'Until your next turn, halve physical hits and strike back for 125% each.'),
 art('Challenge',4,'100% damage. Draw the next two single-target attacks from this foe.','s'),
 [art('Reflexes',0,'25% chance to return an uncountered physical hit for 100%.'),art('Composure',0,'Each counter restores 4 MP and brings your turn 15% closer.')],
 art('Reversal',6,'150% damage plus the HP lost since your last action.','t'),
 [art('Mass Provocation',8,'Draw one single-target attack from each foe and enter Riposte.'),
 art('Vendetta',6,'Counter every physical attack this foe lands on you for 175% for 4 enemy turns.')],
 art('Blade Catch',9,'Match both cell and stroke to cancel a charging physical technique and deal its power back.','b'),
 [art('Opportunist',0,'40% chance to counter twice.'),art('Swordbreaker',0,'Counters cut physical attack by 25% for 3 turns.')],
 art('Perfect Counter',15,'Until your turn, match each incoming physical stroke. Gold negates it and returns 400%. Early matches halve it and return 125%.','t')
 ],
 [
 art('Rush',3,'125% damage. Build 2 Momentum instead of 1.','s'),
 art('Cleave',5,'85% damage to all foes.','cc'),
 [art('Bloodlust',0,'Gain 2 extra Momentum per kill on your turn.'),art('Relentless',0,'Keep Momentum on Defend and Item turns.')],
 art('Flurry',7,'Four faster and faster strokes. Each correct hit deals 65%. First miss ends the chain.','aaaa'),
 [art('Reckless Charge',8,'325% damage. Take 50% more damage until your next turn.','sst'),
 art('Pursuit',6,'180% damage. On a kill, attack another foe. Up to 3 targets.','cs')],
 art('Whirlwind',10,'Spend all Momentum. Deal 130% + 25% per stack to every foe.','csc'),
 [art('Frenzy',0,'Start an attack at full Momentum for a 25% chance of an extra Strike.'),art('Second Wind',0,'Start a turn at full Momentum to recover 8% HP and 3 MP.')],
 art('Thousand Cuts',16,'Spend all Momentum for 3 strokes plus 1 per stack. Each hit deals 100%. First miss ends the chain.','aaaaaaaa')
 ]].map(p=>p.map(x=>[x].flat()))
 const presets=[[8,4,0],[0,8,4],[4,0,8],[6,6,0],[4,4,4],[0,0,0]]
 const initial=()=>({limit:12,tab:0,ranks:[8,4,0],forks:{},solo:false,form:0})
 const spent=s=>s.ranks.reduce((a,b)=>a+b)
 const cap=s=>[0,1,1,2,2,3,3,4,5][s.ranks[2]]
 const known=(s,i)=>[...(i===0?[duel]:[]),...paths[i].slice(0,s.ranks[i]).map((row,j)=>row[s.forks[i+'-'+j]||0])]
 const has=(s,k)=>schools.some((_,i)=>known(s,i).includes(k))
 function choose(s,i,j,n){
  const key=i+'-'+j
  if(j>s.ranks[i]||!paths[i][j]?.[n])return
  if(j===s.ranks[i]){
   if(spent(s)>=s.limit)return
   s.ranks[i]++
  }else if((s.forks[key]||0)===n){s.ranks[i]=j;return}
  s.forks[key]=n
 }
 const forms=['Mixed patrol','Physical pack','Armored boss','Spellcasters']
 function editor(el,s,render){
  const i=s.tab,left=s.limit-spent(s)
  const card=(k,j,n)=>{
   const a=skills[k],owned=has(s,k),free=j<0,locked=j>s.ranks[i]||j===s.ranks[i]&&!left
   return '<section class="'+(owned?'lit':'')+'"><em>'+(free?'Free · ':j+1+' · ')+(a.mp?a.mp+' MP':'Passive')+'</em><b>'+a.name+'</b><small>'+a.text+'</small><div>'+
   (free?'':'<button data-pick="'+j+'-'+n+'" '+(locked?'disabled':'')+'>'+(owned?'✓ Refund '+(s.ranks[i]-j):j<s.ranks[i]?'Swap':locked?'Locked':'Learn')+'</button>')+
   (a.pattern?'<button data-try="'+k+'">Drill</button>':'')+'</div></section>'
  }
  el.innerHTML='<style>.dojo{display:grid;gap:9px}.dojo section{display:flex;flex-direction:column;background:#0e1b2c;border:1px solid #43576c;border-radius:9px;padding:10px;min-width:0}.dojo section.lit,.dojo button.lit{border-color:#eabc71;background:#253846}.dojo small{flex:1;margin:5px 0 8px}.dojo section div,.dojo nav,.dojo aside{display:flex;gap:5px;flex-wrap:wrap}.dojo aside section,.dojo nav button{flex:1}.dojo button{font-size:14px;padding:6px}.dojo button:disabled{opacity:.5}.dojo nav{position:sticky;top:0;background:#0c1929;padding:6px 0;z-index:1}.dojo nav strong{width:100%;color:#ffd693}.dojo nav button{min-width:0;font-size:clamp(12px,3.5vw,16px)}.dojo select{font:15px system-ui}.dojo aside+aside:before{content:"↓";position:absolute;top:-16px;left:48%;color:#eabc71}.dojo aside{position:relative;margin-top:7px}</style>'+
   '<p>Start at the top. Each row costs 1 point. Lowering the budget refunds your deepest ranks first. Pick one card in a split row. Swap it freely or refund that row and everything below it in the branch.</p>'+
   '<select aria-label="Starting builds"><option disabled selected>Load a build…</option>'+presets.map((p,n)=>'<option value="'+n+'">'+['Precision','Counter','Onslaught','Precision + Counter','Balanced','Clear all'][n]+' · '+p.join(' / ')+'</option>').join('')+'</select>'+
   '<div class="row"><label>Points <input type="range" min="0" max="15" value="'+s.limit+'"></label><span>'+spent(s)+' / '+s.limit+' spent</span></div>'+
   '<div class="row"><select aria-label="Opponents">'+forms.map((f,n)=>'<option '+(s.form===n?'selected':'')+'>'+f+'</option>').join('')+'</select><label style="white-space:nowrap"><input type="checkbox" '+(s.solo?'checked':'')+'> Solo</label></div>'+
   '<nav><strong>'+left+' left · '+(s.solo?'Solo':'Party')+' vs '+forms[s.form]+'</strong>'+schools.map((name,n)=>'<button data-tab="'+n+'" class="'+(n===i?'lit':'')+'">'+name+'<br>'+s.ranks[n]+' / 8</button>').join('')+'</nav>'+
   '<p>'+['Break defenses and interrupt charges.','Read the enemy. Stances take effect immediately.','Momentum cap '+cap(s)+' · Gain 1 on an attacking turn, lose 1 on other turns. Each adds 8% physical damage. Caps rise at ranks 1, 3, 5, 7 and 8.'][i]+'</p>'+
   '<p>Damage is relative to Strike. Misses weaken attacks and shorten effects. Bosses recover one turn sooner. Drill any technique for free.</p>'+
   (i===0?card(duel,-1):'')+paths[i].map((row,j)=>'<aside>'+row.map((k,n)=>card(k,j,n)).join('')+'</aside>').join('')
  const [preset,budget,form,solo]=el.querySelectorAll('select,input')
  preset.onchange=()=>{s.ranks=[...presets[+preset.value]];s.limit=Math.max(spent(s),s.limit);s.forks={};s.tab=Math.max(0,s.ranks.indexOf(Math.max(...s.ranks)));render()}
  budget.onchange=()=>{s.limit=+budget.value;while(spent(s)>s.limit)s.ranks[s.ranks.indexOf(Math.max(...s.ranks))]--;render()}
  form.onchange=()=>{s.form=form.selectedIndex;render()}
  solo.onchange=()=>{s.solo=solo.checked;render()}
  el.onclick=e=>{
   const d=e.target.dataset
   if(d.try){AUD.unlock();return drill(s,d.try,5,true)}
   if(d.pick)choose(s,i,...d.pick.split('-').map(Number))
   else if(d.tab!=null){s.tab=+d.tab;el.getRootNode().host.scrollTop=0}
   else return
   render()
  }
 }


 function drill(s,key,m,practice=false){
  const a=skills[key],pattern=a.pattern.slice(0,key==='thousandcuts'?3+m:undefined)
  const generate=()=>[...pattern].map(x=>({mode:x==='?'?pick(['s','c','b','t']):x,line:Math.floor(Math.random()*3),pos:Math.floor(Math.random()*9)}))
  let seq
  const total=pattern.length,perfect={hits:total,total,early:false}
  if(!total)return perfect
  if(!practice&&Battle.B.fast)return perfect
  if(!practice&&(Battle.B.auto||Game.auto||Game.opts?.assist))
   return {...perfect,hits:Math.max(1,Math.round(total*2/3)),early:key==='perfectcounter'}
  const overlay=document.createElement('div'),root=overlay.attachShadow({mode:'open'})
  overlay.className='trialCover';overlay.style.cssText='position:fixed;z-index:99999;overflow:auto'
  document.body.append(overlay)
  const labels={s:'Match stroke',c:'Tap the lit cell',t:'Wait for gold, then match stroke',b:'Tap cell, then stroke',m:'Repeat from memory',a:'Match stroke • speed up'}
  const lines=['/','—','\\']
  root.innerHTML='<style>:host{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#050e1af7;color:#fff1cf;text-align:center;font:16px system-ui;touch-action:manipulation;overflow:auto}main{width:min(90vw,370px);padding:12px 0}h2{font:26px Georgia;margin:6px}button{background:#193246;color:#ffde98;border:1px solid #74929d;border-radius:7px;min-height:46px;min-width:82px;font:inherit;touch-action:manipulation}article{display:grid;width:min(79vw,40dvh,320px);aspect-ratio:1;margin:12px auto;gap:4px;grid-template-columns:repeat(3,1fr)}article button{position:relative;min-width:0;min-height:0;background:#0b1b2b;border-color:#283c51}i{position:absolute;left:14%;width:72%;top:49%;height:3px;background:#38556b}i:first-child{transform:rotate(-45deg)}i:last-child{transform:rotate(45deg)}.hot{background:#ffe8ae;box-shadow:0 0 10px gold;height:5px}.cell{background:#275062;border-color:#9ef3ec}nav{display:flex;gap:6px;margin-bottom:14px}nav button{flex:1;font-size:32px;height:10dvh}nav button:disabled{opacity:.35}section{background:#162b40;height:7px;margin:14px 0}div{height:100%;background:#80d8d1}strong{color:#8ddcd7}p{line-height:1.45}</style><main><h2>'+a.name+'</h2><p>'+a.text+'</p><strong></strong><section><div></div></section><article>'+('<button><i></i><i></i><i></i></button>').repeat(9)+'</article><nav>'+lines.map(l=>'<button>'+l+'</button>').join('')+'</nav><button id="go">Begin</button> <button id="back">'+(practice?'Close':'Skip')+'</button></main>'
  const q=x=>root.querySelector(x),cells=[...root.querySelectorAll('article button')],buttons=[...root.querySelectorAll('nav button')],tip=q('strong'),bar=q('div')
  const memory=pattern[0]==='m'
  tip.textContent=memory?'Watch 3 strokes, then repeat.':pattern[0]==='?'?'Follow the changing instruction.':[...new Set([...pattern].map(x=>labels[x]))].join(' → ')
  return new Promise(resolve=>{
   let index=0,hits=0,early=false,active=false,frame,timer,start,limit,mode
   function close(){active=false;clearTimeout(timer);cancelAnimationFrame(frame);overlay.remove();resolve({hits,total,early})}
   function finish(){
    active=false;cancelAnimationFrame(frame)
    tip.textContent=hits+' / '+total+(early?' · Early':hits===total?' · Perfect':'')
    if(practice){q('#go').hidden=false;q('#go').textContent='Again'}
    else timer=setTimeout(close,420)
   }
   function draw(step){
    cells.forEach((cell,i)=>{
     cell.className=i===step?.pos?'cell':''
     ;[...cell.children].forEach((l,j)=>l.className=i===step?.pos&&step.line===j?'hot':'')
    })
   }
   function score(ok){
    active=false;cancelAnimationFrame(frame)
    if(ok)hits++
    tip.textContent=ok?'Hit':'Miss'
    AUD.sfx(ok?'ok':'miss')
    bar.style.background=ok?'#8ce0bd':'#fa8271'
    draw(null)
    if(++index===total||(!ok&&mode==='a'))finish()
    else timer=setTimeout(next,145)
   }
   function tick(){
    const f=(performance.now()-start)/limit
    if(f>=1)return score(false)
    bar.style.width=(1-f)*100+'%'
    const gold=mode==='t'&&f>=.63
    bar.style.background=gold?'#ffd05c':'#80d8d1'
    tip.style.color=gold?'#ffd05c':''
    tip.textContent=(index+1)+' / '+total+' · '+(gold?'Strike now!':labels[mode])
    frame=requestAnimationFrame(tick)
   }
   function next(){
    const step=seq[index];mode=step.mode
    draw(memory?null:step)
    buttons.forEach(b=>b.disabled=mode==='c'||mode==='b')
    active=true;start=performance.now()
    limit=(mode==='a'?1100-88*index:mode==='b'?1650:mode==='t'?1250:1100)*(has(s,'steadyhand')?1.25:1)
    tick()
   }
   function input(cell,n){
    if(!active)return
    const step=seq[index],f=(performance.now()-start)/limit
    if(f>=1)return score(false)
    if(cell!==(mode==='b'||mode==='c'))return
    if(cell&&mode==='b'&&step.pos===n){mode='s';buttons.forEach(b=>b.disabled=false);return}
    if(mode==='t'&&f<.63){
     if(key!=='perfectcounter')return score(false)
     early=true
    }
    score(n===(cell?step.pos:step.line))
   }
   cells.forEach((c,i)=>{c.ariaLabel='Cell '+(i+1);c.onclick=()=>input(true,i)})
   buttons.forEach((b,i)=>b.onclick=()=>input(false,i))
   q('#back').onclick=close
   q('#go').onclick=()=>{
    seq=generate()
    q('#go').hidden=true;q('p').hidden=true
    if(!practice)q('#back').hidden=true
    index=hits=0;early=false
    if(!memory)return next()
    function flash(i){
     if(i===total)return next()
     tip.textContent='Remember '+(i+1)+' / '+total
     draw(seq[i]);timer=setTimeout(()=>{draw(null);timer=setTimeout(()=>flash(i+1),175)},550)
    }
    flash(0)
   }
   if(!practice&&key==='perfectcounter')q('#go').click()
  })
 }


 function fight(s,opts){
  if(s.solo)Game.s.party=['kael']
  const p=opts.enemyProfile
  p.crab.skills=[['attack',1],['bite',1]]
  p.eel.skills=[['beam',2],['steam',1]]
  Object.assign(p.breakshell,{boss:true,def:48,skills:[['drill',2],['attack',1]]})
  if(s.form===2)p.breakshell.hp*=1.6
  if(s.form===3)p.eel.hp*=2
  if(s.solo)for(const e of Object.values(p)){
   e.hp=Math.round(e.hp*.48);e.str=Math.round(e.str*.56);e.mag=Math.round(e.mag*.6)
  }
  const form=[['crab','breakshell','eel'],['crab','crab','crab'],['breakshell'],['eel','eel']][s.form]
  return Battle.start(form,{...opts,sword:s})
 }
 const old={...Battle},state=()=>Battle.B?.opts?.sword
 const rook=u=>state()&&u.side==='p'&&u.id==='kael'
 const charged=f=>f.charge&&DB.ESKILL[f.charge.sk].phys
 const restore=(u,n)=>u.mp=Math.min(u.mmp,u.mp+n)
 const duration=(f,n)=>Math.max(1,n-(f.E.boss?1:0))
 function targetInfo(s,f){
  const hints=[]
  if(f.charge)hints.push(DB.ESKILL[f.charge.sk].name+' in '+f.charge.t)
  if(f.hp<f.mhp*.35)hints.push('Deathblow range')
  if(has(s,'keeneye')){
   hints.push(f.hp+'/'+f.mhp+' HP','Armor '+f.def)
   for(const k of ['weak','resist','immune','absorb'])if(f.E[k]?.length)hints.push(k+' '+f.E[k].join(', '))
  }
  for(const [k,label] of Object.entries({rend:'Armor ↓',disarm:'Attack ↓',broken:'Attack ↓',mute:'No magic',bound:'No techniques',mark:'Vendetta',draw:'Provoked'}))if(f[k]||f.st[k])hints.push(label+' '+(f[k]||f.st[k]))
  return hints.join(' · ')
 }
 Battle.menu=function(u){
  if(!rook(u))return old.menu.call(this,u)
  const s=state(),b=this.B,w=$('#bcmd'),danger=this.alive('e').find(f=>f.charge)
  w.replaceChildren();w.style.overflowY='auto';w.scrollTop=0
  const head=UI.el('div','commandTop',null,w)
  UI.el('strong','',u.name+' · '+u.mp+' MP',head)
  if(cap(s))UI.el('span','','Momentum '+(u.mom||0)+' / '+cap(s),head)
  if(danger)UI.el('div','alarm',danger.name+' · '+DB.ESKILL[danger.charge.sk].name+' in '+danger.charge.t,w)
  const g=UI.el('div','skills',null,w)
  g.style.gridTemplateColumns='repeat(3,minmax(0,1fr))'
  const rows=schools.flatMap((n,i)=>known(s,i).length?[[n,'school'+i]]:[])
  rows.push(['Strike +3 MP','attack'],['Defend','defend'],['Item','bag'])
  if(CampaignRoster.cooperative(u).length)rows.push(['Together','pair'])
  return new Promise(done=>{
   b.cmdResolve=done
   for(const [label,key] of rows){
    const btn=UI.el('button','',label,g)
    btn.style.fontSize='clamp(12px,3.6vw,16px)'
    btn.onclick=()=>{if(b.cmdResolve){b.cmdResolve=null;done(key)}}
   }
   if(Game.auto)setTimeout(()=>done('attack'),5)
  })
 }
 async function perform(u,k,t){
  const s=state(),a=skills[k],b=Battle,m=u.mom||0
  if(!a?.mp||!has(s,k)||u.mp<a.mp||k==='bladecatch'&&!charged(t))return null
  b.clearCmd()
  const guard=k==='perfectcounter'
  const {hits:h,total:n}=guard?{hits:0,total:0}:await drill(s,k,m)
  const full=h===n,q=n ? .5+.5*h/n : 1
  u.mp-=a.mp
  if(n&&full&&has(s,'perfectionist'))restore(u,a.mp)
  await b.say(a.name+(n?' · '+h+'/'+n:''),370)
  const hit=(p,f=t,extra={})=>b.strike(u,f,{phys:p,...extra})
  if(k==='riposte'||guard||k==='massprovocation'){
   u.refunded=false;u.stance=guard?'perfect':'riposte'
   if(k==='massprovocation')for(const f of b.alive('e'))f.draw=Math.max(1,f.draw||0)
  }else if(k==='vendetta')t.mark=4
  else{
   await b.lunge(u)
   if(k==='duel'||k==='deathblow'){
    await hit(k==='deathblow'&&t.hp<t.mhp*.35?[1,2,3,4.5][h]:.75+.5*h)
    if(k==='duel'&&h>=2){
     t.next+=b.wait(t)*.3
     if(full&&t.charge){t.charge=null;await b.say('Interrupted!',350)}
    }
   }else if(k==='pierce')await hit(1.3*q,t,{half:true})
   else if(k==='bladecatch'){
    if(full){const p=charged(t);t.charge=null;await hit(p)}
   }else if(k==='flawlessedge'){if(h)await hit(h,t,{pierce:full})}
   else if(k==='cleave'||k==='whirlwind'){
    for(const f of b.alive('e'))await hit((k==='cleave' ? .85 : 1.3+.25*m)*q,f)
   }else if(k==='flurry'||k==='thousandcuts'){
    for(let i=0;i<h&&!u.ko;i++){
     if(t.ko)t=b.alive('e')[0]
     if(!t)break
     await hit(k==='flurry' ? .65 : 1)
     if(!b.B.fast)await b.sleep(115)
    }
   }else if(k==='pursuit'){
    for(let i=0;i<3&&t&&!u.ko;i++){
     await hit(1.8*q)
     if(!t.ko)break
     t=b.alive('e')[0]
    }
   }else{
    const power={disarm:1,expose:1.4,tendonstrike:1.75,throatstrike:1.75,challenge:1,reversal:1.5,rush:1.25,recklesscharge:3.25}
    await hit(power[k]*q)
    if(k==='reversal'&&!t.ko&&u.lost)b.dmg(t,Math.round(u.lost*q))
    if(k==='recklesscharge')u.reckless=true
    if(h){
     const turns=duration(t,Math.ceil(3*h/n))
     if(k==='challenge')t.draw=2
     if(k==='disarm')t.disarm=turns
     if(k==='expose')t.st.rend=turns+1
     if(k==='tendonstrike')t.bound=turns
     if(k==='throatstrike')t.mute=turns
     if(!t.ko){
      const effect={challenge:'Provoked',disarm:'Attack ↓',expose:'Armor ↓',tendonstrike:'Techniques blocked',throatstrike:'Magic blocked'}[k]
      if(effect)await b.say(effect+' · '+(k==='challenge'?'2 attacks':turns+' turn'+(turns===1?'':'s')),500)
     }
    }
   }
  }
  return 1
 }
 async function action(u,cmd,auto){
  const s=state(),foes=Battle.alive('e')
  let k=cmd,t
  if(cmd.startsWith('school')){
   const i=+cmd.at(-1)
   k=await Battle.sub(schools[i]+' · '+u.mp+' MP',known(s,i).map(x=>skills[x]).filter(a=>a.mp).map(a=>{
    const blocked=a.id==='bladecatch'&&!foes.some(charged)
    return {value:a.id,label:a.name,right:a.mp+' MP',info:blocked?'Wait for a physical charge.':a.text,disabled:blocked||u.mp<a.mp}
   }))
   if(!k)return null
  }
  const before=foes.reduce((n,f)=>n+f.hp,0)
  let rank
  if(['attack','defend','bag','pair'].includes(k))rank=await old.doCmd.call(Battle,u,k,auto)
  else{
   if(!['riposte','massprovocation','perfectcounter','cleave','whirlwind'].includes(k)){
    const choices=foes.filter(f=>k!=='bladecatch'||charged(f))
    t=auto||await Battle.sub(skills[k].name,choices.map(f=>({label:f.name,info:targetInfo(s,f),value:f})))
    if(!t)return null
   }
   rank=await perform(u,k,t)
  }
  if(rank==null)return null
  const attack=foes.reduce((n,f)=>n+f.hp,0)<before
  if(!u.ko&&attack&&has(s,'frenzy')&&u.mom===cap(s)&&Math.random()<.25){
   const f=Battle.alive('e')[0]
   if(f)await Battle.strike(u,f,{phys:1})
  }
  const delta=attack?(k==='rush'?2:1)+(has(s,'bloodlust')?foes.filter(f=>f.ko).length*2:0):
   has(s,'relentless')&&['defend','bag'].includes(k)?0:-1
  u.mom=u.ko||['whirlwind','thousandcuts'].includes(k)?0:Math.max(0,Math.min(cap(s),(u.mom||0)+delta))
  u.lost=0
  return rank
 }
 Battle.doCmd=function(u,cmd,auto){return rook(u)?action(u,cmd,auto):old.doCmd.call(this,u,cmd,auto)}
 Battle.autoAct=function(u){
  if(!rook(u))return old.autoAct.call(this,u)
  const fs=this.alive('e'),f=fs.find(charged)||fs[0]
  const k=['bladecatch','thousandcuts','flawlessedge','cleave','duel','rush'].find(x=>has(state(),x)&&skills[x].mp<=u.mp&&(x!=='bladecatch'||charged(f)))
  return action(u,k||'attack',f)
 }


 Battle.turnStart=function(u){
  if(rook(u)){
   u.stance=null;u.reckless=false
   if(has(state(),'secondwind')&&u.mom===cap(state())){
    this.heal(u,Math.round(.08*u.mhp));restore(u,3)
   }
  }
  return old.turnStart.call(this,u)
 }
 Battle.dmg=function(u,d,col){
  if(rook(u))u.lost=(u.lost||0)+Math.min(d,u.hp)
  old.dmg.call(this,u,d,col)
  if(rook(u)&&u.ko){u.mom=0;u.stance=null;u.lost=0;u.reckless=false}
 }
 Battle.foeTurn=async function(f){
  if(!state())return old.foeTurn.call(this,f)
  const original=f.E,ok=k=>k==='attack'||!(DB.ESKILL[k]?.phys?f.bound:f.mute)
  const list=f.E.skills.filter(([k])=>ok(k))
  if(f.charge&&!ok(f.charge.sk))f.charge=null
  f.E={...original,skills:list.length?list:[['attack',1]]}
  try{return await old.foeTurn.call(this,f)}
  finally{
   f.E=original
   for(const key of ['bound','mute','broken','disarm','mark'])if(f[key])f[key]--
  }
 }
 Battle.foeSkill=async function(f,k){
  if(!state())return old.foeSkill.call(this,f,k)
  f.area=DB.ESKILL[k]?.all
  try{return await old.foeSkill.call(this,f,k)}finally{delete f.area}
 }
 Battle.strike=async function(u,v,o){
  const s=state()
  if(!s||!v||v.ko)return old.strike.call(this,u,v,o)
  if(rook(u)&&o.phys){
   let mult=1+.08*(u.mom||0)
   if(has(s,'anatomist')&&(v.st.rend||v.disarm||v.broken))mult*=1.35
   if(o.half&&!v.st.rend)mult*=(100+2.5*v.def)/(100+1.25*v.def)
   return old.strike.call(this,u,v,{...o,phys:o.phys*mult})
  }
  if(u.side!=='e')return old.strike.call(this,u,v,o)
  const r=this.alive('p').find(rook)
  if(r&&u.draw&&!u.area&&!o.counter){v=r;u.draw--}
  o={...o}
  if(o.phys)o.phys*=u.disarm ? .6 : u.broken ? .75 : 1
  if(v!==r)return old.strike.call(this,u,v,o)
  if(r.reckless){if(o.phys)o.phys*=1.5;else if(o.mag)o.mag*=1.5}
  if(!o.phys||o.counter)return old.strike.call(this,u,v,o)
  let counter=0,negate=false
  if(r.stance==='perfect'){
   const result=await drill(s,'perfectcounter',0)
   if(result.hits){
    negate=!result.early
    counter=negate?4:1.25;o.phys*=.5
    if(negate&&has(s,'perfectionist')&&!r.refunded){restore(r,15);r.refunded=true}
   }
  }else{
   if(r.stance==='riposte'){o.phys*=.5;counter=1.25}
   if(u.mark)counter=1.75
   if(!counter&&has(s,'reflexes')&&Math.random()<.25)counter=1
  }
  const result=negate?{dmg:0}:await old.strike.call(this,u,v,o)
  if(counter&&(negate||result.dmg)&&!r.ko&&!u.ko){
   await this.say(negate?'Perfect counter!':'Counter!',320)
   const count=has(s,'opportunist')&&Math.random()<.4?2:1
   for(let i=0;i<count&&!u.ko;i++){
    await this.strike(r,u,{phys:counter,counter:true})
    if(has(s,'swordbreaker'))u.broken=duration(u,3)+1
    if(has(s,'composure')){
     restore(r,4);r.next=Math.max(u.next,r.next-this.wait(r)*.15)
    }
   }
  }
  return result
 }
 return {initial,editor,skills,paths,known,has,choose,cap,fight,drill}
})()

