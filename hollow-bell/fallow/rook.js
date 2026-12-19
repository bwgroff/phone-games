// Rook's sparring school. State belongs to the practice session only.
const SwordLab=(()=>{
 const schools=['Precision','Counter','Onslaught']
 const D=Disciplines,{skills,spent,known,has,cap,choose}=D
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
 art('Challenge',4,'100% damage. Draw the next two single-target attacks from this foe.','p'),
 [art('Reflexes',0,'25% chance to return an uncountered physical hit for 100%.'),art('Composure',0,'Each counter restores 4 MP and brings your turn 15% closer.')],
 art('Reversal',6,'150% damage plus the HP lost since your last action.','p'),
 [art('Mass Provocation',8,'Draw one single-target attack from each foe and enter Riposte.'),
 art('Vendetta',6,'Counter every physical attack this foe lands on you for 175% for 4 enemy turns.')],
 art('Blade Catch',9,'Parry two rings to cancel a physical charge and deal its power back.','pp'),
 [art('Opportunist',0,'40% chance to counter twice.'),art('Swordbreaker',0,'Counters cut physical attack by 25% for 3 turns.')],
 art('Perfect Counter',15,'Tap gold rings. Let red crosses pass. 3 clean beats negate and return 400%. Two or early parries halve and return 125%.','ppp')
 ],
 [
 art('Rush',3,'125% damage. Build 2 Momentum instead of 1.','aa'),
 art('Cleave',5,'85% damage to all foes.','aaa'),
 [art('Bloodlust',0,'Gain 2 extra Momentum per kill on your turn.'),art('Relentless',0,'Keep Momentum on Defend and Item turns.')],
 art('Flurry',7,'Alternate four accelerating cuts. Each hit deals 65%. First miss ends the chain.','aaaa'),
 [art('Reckless Charge',8,'Tap 10 times in 2 seconds for 325% damage. Take 50% more damage until your next turn.','rrrrrrrrrr'),
 art('Pursuit',6,'180% damage. On a kill, attack another foe. Up to 3 targets.','aaa')],
 art('Whirlwind',10,'Spend all Momentum. Deal 130% + 25% per stack to every foe.','aaaa'),
 [art('Frenzy',0,'Start an attack at full Momentum for a 25% chance of an extra Strike.'),art('Second Wind',0,'Start a turn at full Momentum to recover 8% HP and 3 MP.')],
 art('Thousand Cuts',16,'Spend all Momentum for 3 cuts plus 1 per stack. Each hit deals 100% damage. A miss costs one cut.','ffffffff')
 ]].map(p=>p.map(x=>[x].flat()))
 const presets=[[8,4,0],[0,8,4],[4,0,8],[6,6,0],[4,4,4],[0,0,0]]
 const initial=()=>({limit:12,tab:0,ranks:[8,4,0],forks:{},solo:false,form:0})
 schools.forEach((name,i)=>D.tree(name,paths[i]))
 D.hero('duelist','Rook','rook',schools,'Footwork · A perfect sword drill brings your next turn 12% closer.',[510,40,83,48,29,21,24],[duel])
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
   '<p>'+['Break defenses and interrupt charges.','Tap when the shrinking ring meets the gold guard. Stances take effect immediately.','Alternate left and right cuts by swiping or tapping the arrows. Momentum cap '+cap(s)+' · Gain 1 on an attacking turn, lose 1 on other turns. Each adds 8% physical damage. Caps rise at ranks 1, 3, 5, 7 and 8.'][i]+'</p>'+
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
  const parry=pattern[0]==='p',chain=pattern[0]==='a'
  const stream=pattern[0]==='f',mash=pattern[0]==='r'
  const generate=()=>[...pattern].map(x=>{
   if(parry||chain||mash)return {mode:x}
   return {mode:x==='?'?pick(['s','c','b','t']):x,line:Math.floor(Math.random()*3),pos:Math.floor(Math.random()*9)}
  })
  let seq
  const total=pattern.length,perfect={hits:total,total,early:false}
  if(!total)return perfect
  if(!practice&&Battle.B.fast){
   const grade=Battle.B.opts?.lab?.grade??1
   return {...perfect,hits:Math.floor(total*grade+Math.random())}
  }
  if(!practice&&(Battle.B.auto||Game.auto||Game.opts?.assist))
   return {...perfect,hits:Math.max(1,Math.round(total*2/3)),early:key==='perfectcounter'}
  const overlay=document.createElement('div'),root=overlay.attachShadow({mode:'open'})
  if(practice){
   overlay.className='trialCover'
   overlay.style.cssText='position:fixed;z-index:99999;overflow:auto'
   document.body.append(overlay)
  }else{
   const cmd=document.getElementById('bcmd')
   overlay.className='inBattle'
   cmd.replaceChildren(overlay);cmd.scrollTop=0
  }
  const labels={f:'Tap each gold button. Or swipe along the slash anywhere in the lane, in either direction.',r:'Tap rapidly to fill the meter.',p:'Tap as the rings meet',s:'Match stroke',c:'Tap the lit cell',t:'Wait for gold, then match stroke',b:'Tap cell, then stroke',m:'Repeat from memory',a:'Swipe or tap alternating sides. Start either way.'}
  const lines=['/','—','\\']
  const cues=`
   #ring,#cuts,#lane,#power{display:none}
   main:is(.stream,.mash) :is(article,nav),:host(.inBattle) main:is(.stream,.mash) nav{display:none}
   main.stream #lane,main.mash #power{display:block;position:relative;overflow:hidden;width:100%;height:min(42dvh,320px);padding:0;touch-action:none;user-select:none;box-sizing:border-box;margin:12px auto;background:linear-gradient(90deg,#0d2032,#28475c,#0d2032);border-radius:8px}
   #lane:before{content:"";position:absolute;top:72%;left:4%;right:4%;height:34px;transform:translateY(-50%);background:linear-gradient(transparent,#ffcf613d 47%,#ffda78 48% 52%,#ffcf613d 53%,transparent);border-block:1px solid #a27f49}
   #lane span{position:absolute;left:50%;top:-50%;width:30px;height:30px;transform:translate(-50%,-50%);border:1px solid #6592a7;border-radius:50%;background:#10283c;color:#c6f5ff;pointer-events:none}
   #lane span:after{content:"";position:absolute;top:13px;left:2px;right:2px;height:4px;background:currentColor;transform:rotate(var(--angle));border-radius:4px}
   #lane span.now{color:#302112;background:#ffdb84;box-shadow:0 0 14px #ffc860}
   #power b{position:absolute;bottom:0;left:0;right:0;height:0;background:linear-gradient(#ffdf83,#d56730);box-shadow:0 -3px 8px #ffda78}
   #power span{position:absolute;inset:0;display:grid;place-items:center;font:54px system-ui;text-shadow:0 2px 6px #101620;color:white}
   #power:active span{transform:scale(.83)}
   #power.full b{background:#ffcf69}
   :host(.inBattle) main:is(.stream,.mash){grid-template-columns:1fr;grid-template-rows:21px 11px minmax(0,1fr)}
   :host(.inBattle) main.stream #lane,:host(.inBattle) main.mash #power{grid-area:3/1;height:100%;margin:0}
   :host(.inBattle) main.stream{grid-template-rows:20px 0 minmax(0,1fr)}
   main.stream section{display:none}
   #ring,#cuts{display:none}
   main.parry article,main.chain article,main.parry nav,main.chain nav{display:none}
   main.parry #ring{display:grid;place-items:center;position:relative;width:min(78vw,42dvh,320px);aspect-ratio:1;margin:18px auto;border-radius:50%;background:radial-gradient(#28465b,#0d2032 70%);border:1px solid #42647a;padding:0}
   #ring svg{width:100%;position:absolute;inset:0}
   #ring[data-ready=feint]{background:#4d1d2d}
   #ring[data-ready=feint]:after{position:absolute;content:"×";font:700 55px system-ui;color:#ff8a78;z-index:1;text-shadow:0 2px 4px black}
   #ring[data-ready=feint] #incoming{stroke-dasharray:12 10}
   #ring[data-ready=yes]{box-shadow:0 0 24px #f8cf66aa;background:#674823}
   main.chain #cuts{display:flex;gap:9px;touch-action:none;user-select:none;margin:18px auto}
   #cuts button{flex:1;height:min(32dvh,235px);border:2px solid #ffc978;font:54px system-ui;touch-action:none;background:linear-gradient(#27435b,#122638)}
   #cuts button.spent{opacity:.35;border-color:#59718a;transform:scale(.94)}
   strong{display:block;min-height:24px;font-size:18px}
   main.play strong{font:22px monospace;letter-spacing:3px;color:#ffe1a2}
   main.play nav button{opacity:.24;color:#a3b9c8}
   main.cellInput article button,main.strokeInput nav button{border:2px solid #ffce71;background:#233948;opacity:1;color:#fff1c0;box-shadow:0 3px #966534}
   main.cellInput article .cell{background:#ffc867;box-shadow:inset 0 0 0 4px #fff2c7}
   main.cellInput article .cell i{background:#594428}
   main.cellInput article .cell .hot{background:#131f30;box-shadow:none}
   main.strokeInput .cell{border-color:#466276;background:#142535}
   main.strokeInput .cell i:not(.hot){opacity:.32}
   main.play section{position:relative;height:10px;border-radius:5px;margin:10px 0 16px}
   main.timing section{background:linear-gradient(to right,#283f55 63%,#e6a944 63%);outline:1px solid #8297a5}
   main.timing section div{position:absolute;top:-5px;height:20px;width:4px!important;background:white!important;box-shadow:0 0 4px black}
   main.timing:not(.strike) nav button{border-color:#547185;color:#91a8b5;opacity:.75}
   main.strike nav button{background:#ffce71;color:#182234;box-shadow:0 0 14px #ffcc6877}
   main.watch .cell{border-color:#8ad6c8}
   main.watch strong{color:#8ad6c8}
   main.play article button:disabled{opacity:1}
   :host(.inBattle){position:relative;inset:auto;display:block;overflow:hidden;container-type:size;background:transparent;width:100%;height:100%;z-index:auto}
   :host(.inBattle) main{box-sizing:border-box;display:grid;grid-template-columns:min(100cqh,51cqw) 1fr;grid-template-rows:22px 12px minmax(0,1fr);column-gap:10px;width:100%;height:100%;padding:0}
   :host(.inBattle) h2{display:none}
   :host(.inBattle) main.play strong{grid-area:1/2;font-size:clamp(13px,4cqw,18px);letter-spacing:1px;white-space:nowrap;min-height:0}
   :host(.inBattle) main.play section{grid-area:2/2;margin:0 3px;height:7px}
   :host(.inBattle) main article{grid-area:1/1/4/2;margin:auto;width:100%;height:auto;gap:4px}
   :host(.inBattle) nav{grid-area:3/2;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));margin:3px 0;gap:5px}
   :host(.inBattle) nav button{min-height:0;height:auto;line-height:1;font-size:26px;padding:0}
   :host(.inBattle) main:is(.parry,.chain) nav{display:none}
   :host(.inBattle) main.parry #ring{grid-area:1/1/4/2;width:100%;margin:auto;justify-self:center}
   :host(.inBattle) main.parry strong{align-self:center;grid-area:1/2/4/3;font-size:28px}
   :host(.inBattle) main.parry section{display:none}
   :host(.inBattle) main.chain{grid-template-columns:1fr}
   :host(.inBattle) main.play:is(.chain,.mash,.stream) :is(strong,section){grid-column:1}
   :host(.inBattle) main.chain #cuts{grid-area:3/1;margin:5px 0}
   :host(.inBattle) #cuts button{height:100%;min-height:0}
   main.stream.stream nav{display:flex;gap:0}
   main.stream.stream nav button{opacity:1;color:#ffe6ae;min-width:0;margin:0 2px;touch-action:none;font-weight:bold}
   main.stream.stream nav button.now{color:#251c0c;background:#ffda75;border-color:white;box-shadow:0 0 12px #ffb63099}
   main.stream #lane{background:linear-gradient(90deg,#112a3c 33.2%,#284357 33.2% 66.8%,#112a3c 66.8%);margin-bottom:5px}
   #lane:before{height:22%;top:69%;left:0;right:0}
   #lane em{position:absolute;left:16.667%;transform:translate(-50%,-50%);border-radius:50%;width:34px;font:bold 27px/34px system-ui;animation:fall 2s infinite linear}
   main.stream:not(.play) nav button:first-child{animation:guide 2s infinite linear}
   main.play #lane em{display:none}
   @keyframes fall{0%{top:-10%}54%{top:58%;background:#193246;color:white}55%,80%{opacity:1;background:#ffda75;color:#241d10}85%,100%{opacity:0;top:78%}}
   @keyframes guide{54%,86%{background:#193246;color:#ffe6ae}55%,85%{background:#ffda75;color:#241d10;box-shadow:0 0 14px gold}}
   @media(prefers-reduced-motion:reduce){#lane em,main.stream:not(.play) nav button:first-child{animation:none;top:69%;background:#ffda75;color:#241d10}}
   :host(.inBattle) main.play.stream{grid-template-columns:1fr;grid-template-rows:20px minmax(0,1fr) clamp(42px,30cqh,65px)}
   :host(.inBattle) main.play.stream #lane{grid-area:2/1;margin:0}
   :host(.inBattle) main.play.stream nav{grid-area:3/1;display:flex;margin:3px 0 0}


  `
  root.innerHTML='<style>:host{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#050e1af7;color:#fff1cf;text-align:center;font:16px system-ui;touch-action:manipulation;overflow:auto}main{width:min(90vw,370px);padding:12px 0}h2{font:26px Georgia;margin:6px}button{background:#193246;color:#ffde98;border:1px solid #74929d;border-radius:7px;min-height:46px;min-width:82px;font:inherit;touch-action:manipulation}article{display:grid;width:min(79vw,40dvh,320px);aspect-ratio:1;margin:12px auto;gap:4px;grid-template-columns:repeat(3,1fr)}article button{position:relative;min-width:0;min-height:0;background:#0b1b2b;border-color:#283c51}i{position:absolute;left:14%;width:72%;top:49%;height:3px;background:#38556b}i:first-child{transform:rotate(-45deg)}i:last-child{transform:rotate(45deg)}.hot{background:#ffe8ae;box-shadow:0 0 10px gold;height:5px}.cell{background:#275062;border-color:#9ef3ec}nav{display:flex;gap:6px;margin-bottom:14px}nav button{flex:1;font-size:32px;height:10dvh}nav button:disabled{opacity:.35}section{background:#162b40;height:7px;margin:14px 0}div{height:100%;background:#80d8d1}strong{color:#8ddcd7}p{line-height:1.45}'+cues+'</style><main><h2>'+a.name+'</h2><p>'+a.text+'</p><strong></strong><section><div></div></section><aside id="lane" aria-label="Swipe along the slashes at the gold line"><em aria-hidden="true">/</em>'+('<span></span>').repeat(8)+'</aside><button id="power" aria-label="Tap rapidly"><b></b><span>ϟ</span></button><button id="ring"  aria-label="Parry"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="43" fill="none" stroke="#edbd6b" stroke-width="10" opacity=".4"/><circle cx="100" cy="100" r="43" fill="none" stroke="#ffdf84" stroke-width="2"/><path d="M100 74 L121 82 V99 Q121 116 100 129 Q79 116 79 99 V82 Z" fill="#456780" stroke="#fff3cd" stroke-width="3"/><path fill="#a2cbd7" d="M100 80 V121 Q85 110 85 98 V86Z"/><circle id="incoming" cx="100" cy="100" r="94" fill="none" stroke="#e4ffff" stroke-width="4"/></svg></button><aside id="cuts"><button aria-label="Cut left">←</button><button aria-label="Cut right">→</button></aside><article>'+('<button><i></i><i></i><i></i></button>').repeat(9)+'</article><nav>'+lines.map(l=>'<button>'+l+'</button>').join('')+'</nav><button id="go">Begin</button> <button id="back">'+(practice?'Close':'Skip')+'</button></main>'
  const q=x=>root.querySelector(x),cells=[...root.querySelectorAll('article button')],buttons=[...root.querySelectorAll('nav button')],tip=q('strong'),bar=q('div')
  const memory=pattern[0]==='m'
  tip.textContent=memory?'Watch 3 strokes, then repeat.':pattern[0]==='?'?'Follow the changing instruction.':[...new Set([...pattern].map(x=>labels[x]))].join(' → ')
  return new Promise(resolve=>{
   let index=0,hits=0,early=false,active=false,frame,timer,start,limit,mode
   const board=q('main'),results=[]
   const ring=q('#ring'),incoming=q('#incoming'),cuts=q('#cuts'),pads=[...root.querySelectorAll('#cuts button')]
   const kind=chain?'chain':parry?'parry':stream?'stream':mash?'mash':''
   board.className=kind
   let last=-1,drag=null
   function progress(){
    tip.textContent=Array.from({length:total},(_,i)=>results[i]||(i===index?'◆':'◇')).join('')
   }
   function controls(inputType){
    board.className='play '+kind+' '+inputType
    cells.forEach(c=>c.disabled=inputType!=='cellInput')
    buttons.forEach(b=>b.disabled=!stream&&!inputType.startsWith('strokeInput'))
    bar.style.left=''
   }
   function close(){active=false;clearTimeout(timer);cancelAnimationFrame(frame);overlay.remove();resolve({hits,total,early})}
   function finish(){
    active=false;cancelAnimationFrame(frame)
    controls('')
    tip.textContent=hits+' / '+total+(early?' ◷':hits===total?' ★':'')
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
    results.push(ok?'✓':'×');progress()
    controls('')
    bar.style.width='100%'
    AUD.sfx(ok?'ok':'miss')
    bar.style.background=ok?'#8ce0bd':'#fa8271'
    draw(null)
    if(parry)ring.dataset.ready='no'
    if(++index===total||(!ok&&mode==='a'))finish()
    else if(chain)next()
    else timer=setTimeout(next,145)
   }
   // Both games use one uninterrupted clock. Successful cuts never pause the stream.
   const lane=q('#lane'),power=q('#power'),notes=[...root.querySelectorAll('#lane span')]
   const speed=(stream?1.5:1)/(has(s,'steadyhand')?1.25:1)
   const elapsed=()=>(performance.now()-start)*speed
   function endRun(){
    active=false;drag=null
    if(stream)buttons.forEach(b=>b.className='')
    bar.style.background=hits===total?'#ffcf69':'#ed886c'
    finish()
   }
   function runFrame(){
    if(!active)return
    const time=elapsed()
    if(mash){
     bar.style.width=Math.max(0,100-time/20)+'%'
     if(time>=2000)return endRun()
    }else{
     while(index<total&&time>seq[index].beat+350)scoreSlash(false)
     if(!active)return
     light(time)
     for(let i=index;i<total;i++){
      const delta=seq[i].beat-time
      // Slow inside the gold band so a thumb has time to react.
      notes[i].style.top=(delta>350?58-(delta-350)*.069:69-delta*11/350)+'%'
      notes[i].className=Math.abs(delta)<=350?'now':''
     }
    }
    frame=requestAnimationFrame(runFrame)
   }
   function beginRun(){
    controls('');progress();start=performance.now();active=true
    if(mash){
     q('#power b').style.height='0%';power.className=''
    }else{
     let beat=1300
     for(let i=0;i<total;i++){
      if(i)beat+=960-i*24
      seq[i].beat=beat
      notes[i].style.left=((seq[i].line+.5)*100/3)+'%';notes[i].hidden=false;notes[i].style.background=''
      notes[i].style.setProperty('--angle',((seq[i].line-1)*45)+'deg')
     }
    }
    runFrame()
   }
   if(mash){
    function tap(){
     if(!active)return
     if(elapsed()>=2000)return endRun()
     hits++;index=hits;results.push('◆');progress()
     q('#power b').style.height=(hits*10)+'%'
     AUD.sfx('cursor')
     if(hits===total){power.className='full';AUD.sfx('ok');endRun()}
    }
    power.onpointerdown=e=>{if(e.isPrimary){e.preventDefault();tap()}}
    power.onclick=e=>{if(e.detail===0)tap()}
   }
   function light(time){
    const note=seq[index]
    buttons.forEach((b,i)=>b.className=note&&note.line===i&&Math.abs(note.beat-time)<=350?'now':'')
   }
   function scoreSlash(ok){
    drag=null
    notes[index++].hidden=true
    if(ok)hits++
    results.push(ok?'✓':'×');progress()
    AUD.sfx(ok?'ok':'miss')
    if(index===total)endRun()
    else light(elapsed())
   }
   function attempt(matches){
    if(active&&Math.abs(seq[index].beat-elapsed())<=350)scoreSlash(matches)
   }
   if(stream){
    lane.onpointerdown=e=>{
     if(!active||drag)return
     drag={id:e.pointerId,x:e.clientX,y:e.clientY}
     lane.setPointerCapture(e.pointerId)
    }
    function slice(e){
     if(!active||drag?.id!==e.pointerId)return
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y
     if(Math.hypot(dx,dy)<16)return
     drag=null
     const angle=Math.atan2(dy,dx)-(seq[index].line-1)*Math.PI/4
     attempt(Math.abs(Math.cos(angle))>=Math.cos(Math.PI/6))
    }
    lane.onpointermove=slice
    lane.onpointerup=e=>{slice(e);drag=null}
    lane.onpointercancel=()=>{drag=null}
   }
   const perfectGuard=key==='perfectcounter'
   const goldStart=perfectGuard ? .65:.72
   const inGold=f=>f>=goldStart&&(perfectGuard?f<1:f<=.96)
   function tick(){
    const f=(performance.now()-start)/limit
    if(f>=1)return score(!!seq[index].fake)
    if(parry){
     // Keep the warning fixed even when the ring speed varies.
     const feint=seq[index].fake&&(goldStart-f)*limit<=350+1e-7
     const ready=inGold(f)
     incoming.setAttribute('r',94-61*f)
     incoming.setAttribute('stroke',feint?'#ff705f':ready?'#ffdc76':'#e4ffff')
     ring.dataset.ready=feint?'feint':ready?'yes':'no'
    }else if(mode==='t'){
     bar.style.left=f*100+'%'
     board.className='play timing strokeInput'+(f>=.63?' strike':'')
    }else{
     bar.style.width=(1-f)*100+'%'
     bar.style.background='#80d8d1'
    }
    frame=requestAnimationFrame(tick)
   }
   function next(){
    const step=seq[index];mode=step.mode
    if(!chain&&!parry){
     draw(memory?null:step)
     controls(mode==='c'||mode==='b'?'cellInput':'strokeInput')
    }else controls('')
    progress()
    active=true;start=performance.now()
    limit=(parry?({challenge:1450,reversal:1300,bladecatch:1150,perfectcounter:1400}[key]+Math.random()*180):chain?(index===0?1150:Math.max(350,820-index*65)):mode==='b'?1650:mode==='t'?1250:1100)*(has(s,'steadyhand')?1.25:1)
    tick()
   }
   if(parry)(practice?ring:board).onclick=()=>{
    if(!active)return
    const f=(performance.now()-start)/limit
    if(seq[index].fake)return score(false)
    const soft=perfectGuard&&f>=.45&&f<goldStart
    early||=soft
    score(soft||inGold(f))
   }
   function cut(side){
    if(!active)return
    if(side===last||performance.now()-start>=limit)return score(false)
    last=side
    pads.forEach((b,i)=>b.className=i===side?'spent':'')
    score(true)
   }
   if(chain){
    pads.forEach((b,i)=>b.onclick=e=>{if(e.detail===0)cut(i)})
    cuts.onpointerdown=e=>{
     if(!active||drag)return
     drag={id:e.pointerId,x:e.clientX,side:pads.indexOf(e.target),moved:false}
     cuts.setPointerCapture(e.pointerId)
    }
    cuts.onpointermove=e=>{
     if(!active||drag?.id!==e.pointerId)return
     const dx=e.clientX-drag.x
     if(Math.abs(dx)<32||drag.moved&&Number(dx>0)===last){
      if(drag.moved&&(last===1?dx>0:dx<0))drag.x=e.clientX
      return
     }
     drag.moved=true;drag.x=e.clientX;cut(Number(dx>0))
    }
    cuts.onpointerup=e=>{
     if(drag?.id!==e.pointerId)return
     if(!drag.moved&&drag.side>=0)cut(drag.side)
     drag=null
    }
    cuts.onpointercancel=()=>{drag=null}
   }
   function input(cell,n){
    if(!active||chain||parry||stream||mash)return
    const step=seq[index],f=(performance.now()-start)/limit
    if(f>=1)return score(false)
    if(cell!==(mode==='b'||mode==='c'))return
    if(cell&&mode==='b'&&step.pos===n){mode='s';controls('strokeInput');return}
    if(mode==='t'&&f<.63){
     if(key!=='perfectcounter')return score(false)
     early=true
    }
    score(n===(cell?step.pos:step.line))
   }
   cells.forEach((c,i)=>{c.ariaLabel='Cell '+(i+1);c.onclick=()=>input(true,i)})
   buttons.forEach((b,i)=>{
    if(!stream){b.onclick=()=>input(false,i);return}
    const tap=()=>{if(active)attempt(seq[index].line===i)}
    b.onpointerdown=e=>{if(e.isPrimary){e.preventDefault();tap()}}
    b.onclick=e=>{if(!e?.detail)tap()}
   })
   function begin(){
    last=-1;drag=null;pads.forEach(b=>b.className='')
    bar.style.background='#80d8d1'
    seq=generate()
    if(key==='perfectcounter'&&Math.random()<.72)seq[Math.floor(Math.random()*total)].fake=true
    q('#go').hidden=true;q('p').hidden=true
    if(!practice)q('#back').hidden=true
    index=hits=results.length=0;early=false
    if(stream||mash)return beginRun()
    if(!memory)return next()
    controls('watch')
    bar.style.width='100%';bar.style.background='#8ad6c8'
    function flash(i){
     if(i===total)return next()
     tip.innerHTML='<svg width="32" height="20" viewBox="0 0 32 20" aria-label="Watch"><path d="M1 10 Q16 -7 31 10 Q16 27 1 10Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="10" r="5" fill="currentColor"/></svg> '+'◆'.repeat(i+1)+'◇'.repeat(total-i-1)
     draw(seq[i]);timer=setTimeout(()=>{draw(null);timer=setTimeout(()=>flash(i+1),175)},550)
    }
    flash(0)
   }
   if(practice){
    q('#back').onclick=close
    q('#go').onclick=begin
   }else{
    // Display the actual input surface during the cue. No prompt time is spent here.
    q('#go').hidden=q('#back').hidden=q('p').hidden=true
    controls('');progress()
    bar.style.background='#ffe8ae'
    if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
     (parry?ring:chain?cuts:stream?lane:mash?power:q('article')).animate?.([{opacity:.45},{opacity:1}],{duration:320})
    if(key==='perfectcounter')timer=setTimeout(begin,320)
    else Feedback.cue(root,begin,()=>{overlay.remove();resolve(null)})
   }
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
 const old={...Battle},state=D.state
 const trained=u=>!!state(u)
 const active=()=>D.lab()||Battle.B?.opts?.sword
 const charged=f=>f.charge&&DB.ESKILL[f.charge.sk].phys
 const restore=(u,n)=>u.mp=Math.min(u.mmp,u.mp+n)
 const duration=(f,n)=>Math.max(1,n-(f.E.boss?1:0))
 function targetInfo(s,f){
  const hints=[]
  if(f.charge)hints.push(DB.ESKILL[f.charge.sk].name+(f.charge.zone&&f.charge.t===1?' · Next action':' in '+f.charge.t))
  if(f.hp<f.mhp*.35)hints.push('Deathblow range')
  if(has(s,'keeneye')){
   hints.push(f.hp+'/'+f.mhp+' HP','Armor '+f.def)
   for(const k of ['weak','resist','immune','absorb'])if(f.E[k]?.length)hints.push(k+' '+f.E[k].join(', '))
  }
  for(const [k,label] of Object.entries({rend:'Armor ↓',disarm:'Attack ↓',broken:'Attack ↓',mute:'No magic',bound:'No techniques',mark:'Vendetta',draw:'Provoked'}))if(f[k]||f.st[k])hints.push(label+' '+(f[k]||f.st[k]))
  return hints.join(' · ')
 }
 Battle.menu=function(u){
  if(!trained(u))return old.menu.call(this,u)
  const s=state(u),b=this.B,w=$('#bcmd'),danger=this.alive('e').find(f=>f.charge)
  w.replaceChildren();w.style.overflowY='auto';w.scrollTop=0
  const head=UI.el('div','commandTop',null,w)
  UI.el('strong','',u.name+' · '+u.mp+' MP',head)
  if(cap(s))UI.el('span','','Momentum '+(u.mom||0)+' / '+cap(s),head)
  if(D.lab()&&!danger)UI.el('div','tactic',D.lab().label(u),w)
  if(danger)UI.el('div','alarm',D.lab()?.field?.warnings.label()||danger.name+' · '+DB.ESKILL[danger.charge.sk].name+' in '+danger.charge.t,w)
  const g=UI.el('div','skills',null,w)
  g.style.gridTemplateColumns='repeat(3,minmax(0,1fr))'
  const rows=D.branches(s).flatMap((n,i)=>known(s,i).length?[[n,'school'+i]]:[])
  rows.push(['Strike +3 MP','attack'],['Defend','defend'],['Item','bag'])
  if(D.lab()?.field)rows.push(['Move · 30%','move'])
  if(D.lab()?D.ally().length>1:CampaignRoster.cooperative(u).length)rows.push(['Together','pair'])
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
 async function perform(u,k,t,result){
  const s=state(u),a=skills[k],b=Battle,m=u.mom||0
  if(!a?.mp||!has(s,k)||u.mp<a.mp||k==='bladecatch'&&!charged(t))return null
  b.clearCmd()
  const guard=k==='perfectcounter'
  const attempt=guard?{hits:0,total:0}:result||await drill(s,k,m)
  if(!attempt)return null
  const {hits:h,total:n}=attempt
  const full=h===n,q=k==='recklesscharge' ? .25+.75*h/n : n ? .5+.5*h/n : 1
  u.mp-=a.mp
  if(n&&full&&s.hero==='duelist')u.footwork=true
  if(n&&full&&has(s,'perfectionist'))restore(u,a.mp)
  if(!result)await b.say(a.name+(n?' · '+h+'/'+n:''),370)
  const hit=(p,f=t,extra={})=>b.strike(u,f,{phys:p,...extra})
  if(k==='riposte'||guard||k==='massprovocation'){
   u.refunded=false;u.stance=guard?'perfect':'riposte'
   if(k==='massprovocation')for(const f of b.alive('e')){f.draw=Math.max(1,f.draw||0);f.provoker=u}
  }else if(k==='vendetta'){t.mark=4;t.avenger=u}
  else{
   if(k!=='bladecatch')await b.lunge(u)
   if(k==='duel'||k==='deathblow'){
    await hit(k==='deathblow'&&t.hp<t.mhp*.35?[1,2,3,4.5][h]:.75+.5*h)
    if(k==='duel'&&h>=2){
     t.next+=b.wait(t)*.3
     if(full&&t.charge){t.charge=null;await b.say('Interrupted!',350)}
    }
   }else if(k==='pierce')await hit(1.3*q,t,{half:true})
   else if(k==='bladecatch'){
    const p=charged(t),name=DB.ESKILL[t.charge?.sk]?.name||'Charge'
    if(result)await Feedback.parry(u,t,full,name)
    if(full){
     t.charge=null
     if(result&&!b.B.fast)b.renderTL()
     await hit(p)
    }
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
     if(k==='challenge'){t.draw=2;t.provoker=u}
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
  const s=state(u),foes=Battle.alive('e')
  const field=D.lab()?.field
  let k=cmd,t
  if(cmd.startsWith('school')){
   const i=+cmd.at(-1)
   const options=known(s,i).map(x=>skills[x]).filter(a=>a.mp).map(a=>{
    const text=field?.describe(a.id)||a.text
    if(a.use){
     const why=D.blocked(u,a)
     return {value:a.id,label:a.name,right:a.price?.(u)||D.cost(u,a)+' MP',info:(why?why+' · ':'')+text,disabled:!!why}
    }
    const blocked=a.id==='bladecatch'&&!foes.some(charged)
    return {value:a.id,label:a.name,right:a.mp+' MP',info:blocked?'Wait for a physical charge.':text,disabled:blocked||u.mp<a.mp}
   })
   field?.extend(u,i,options)
   k=await Battle.sub(D.branches(s)[i]+' · '+u.mp+' MP',options)
   if(!k)return null
  }
  const log=!Battle.B.fast&&D.lab()?.log
  const stamp=log&&performance.now(),pending=log&&Warnings.units(),health=log&&Battle.B.party.reduce((n,p)=>n+p.hp,0)
  const before=foes.reduce((n,f)=>n+f.hp,0)
  let rank
  const shared=k==='bag'&&D.lab()&&D.ally().find(p=>D.owns(p,'stable')&&p.stock?.balm)
  if(!auto&&field&&Live.clock[k]&&Live.active(u,k))rank=await Live.timeline(u,k)
  else if(!auto&&field&&Live.blade[k]&&Live.active(u,k)){
   const result=await Live.bladeUI(u,k)
   if(!result)return null
   rank=await perform(u,k,result.t,result)
  }
  else if(field?.road&&auto&&field.handles(k))rank=await Tactics.auto(u,k,auto)
  else if(field?.handles(k)&&!auto)rank=await field.execute(u,k)
  else if(shared){
   const choice=await D.heroes.alchemist.share(u,shared)
   rank=choice==='bag'?await old.doCmd.call(Battle,u,k,auto):choice
  }else if(k==='pair'&&D.lab())rank=await D.lab().pair(u)
  else if(skills[k]?.use)rank=await D.execute(u,skills[k],auto)
  else if(['attack','defend','bag','pair'].includes(k))rank=await old.doCmd.call(Battle,u,k,auto)
  else{
   if(!['riposte','massprovocation','perfectcounter','cleave','whirlwind'].includes(k)){
    const choices=foes.filter(f=>k!=='bladecatch'||charged(f))
    t=auto||(choices.length===1&&choices[0])||await Battle.sub(skills[k].name,choices.map(f=>({label:f.name,info:targetInfo(s,f),value:f})))
    if(!t)return null
   }
   rank=await perform(u,k,t)
  }
  if(rank==null)return null
  if(log)log.push({actor:u.name,name:skills[k]?.name||({move:'Move',attack:'Strike',defend:'Defend',bag:'Item',pair:'Together',implosion:'Implosion'})[k]||k,
   ms:Math.round(performance.now()-stamp),damage:Math.max(0,before-foes.reduce((n,f)=>n+f.hp,0)),
   heal:Math.max(0,Battle.B.party.reduce((n,p)=>n+p.hp,0)-health),interrupt:pending.filter(v=>!v.charge||v.ko).length})
  if(k==='move'&&field)return rank
  const attack=foes.reduce((n,f)=>n+f.hp,0)<before
  if(!u.ko&&attack&&has(s,'frenzy')&&u.mom===cap(s)&&Math.random()<.25){
   const f=Battle.alive('e')[0]
   if(f)await Battle.strike(u,f,{phys:1})
  }
  const delta=attack?(k==='rush'?2:1)+(has(s,'bloodlust')?foes.filter(f=>f.ko).length*2:0):
   has(s,'relentless')&&['defend','bag'].includes(k)?0:-1
  u.mom=u.ko||['whirlwind','thousandcuts'].includes(k)?0:Math.max(0,Math.min(cap(s),(u.mom||0)+delta))
  u.lost=0
  if(D.lab())D.emit('end',u,k,attack)
  if(u.quick){rank*=1-u.quick;u.quick=0}
  if(u.footwork){u.footwork=false;return rank*.88}
  return rank
 }
 Battle.doCmd=function(u,cmd,auto){return trained(u)?action(u,cmd,auto):old.doCmd.call(this,u,cmd,auto)}
 Battle.autoAct=function(u){
  if(!trained(u))return old.autoAct.call(this,u)
  if(D.lab()){
   const weak=D.ally().sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0]
   const down=this.B.party.find(p=>p.ko)
   if(down&&Game.s.inv.feather)return this.useItem(u,'feather',down)
   if(weak.hp<weak.mhp*.25&&Game.s.inv.potion)return this.useItem(u,'potion',weak)
   if(u.mp<4&&Game.s.inv.ether&&state(u).hero!=='alchemist')return this.useItem(u,'ether',u)
  }
  const choice=D.lab()&&D.auto(u)
  if(choice)return action(u,...choice)
  const fs=this.alive('e'),f=fs.find(charged)||fs[0]
  const k=['bladecatch','thousandcuts','flawlessedge','cleave','duel','rush'].find(x=>has(state(u),x)&&skills[x].mp<=u.mp&&(x!=='bladecatch'||charged(f)))
  return action(u,k||'attack',f)
 }


 Battle.turnStart=function(u){
  if(D.lab()&&u.side==="e"&&u.st.bleed>1){this.dmg(u,Math.ceil(u.mhp*(u.E.boss?.025:.07)));if(u.ko)return true}
  if(trained(u)){
   if(D.lab())D.turn(u)
   u.stance=null;u.reckless=false
   if(has(state(u),'secondwind')&&u.mom===cap(state(u))){
    this.heal(u,Math.round(.08*u.mhp));restore(u,3)
   }
  }
  return old.turnStart.call(this,u)
 }
 Battle.dmg=function(u,d,col){
  if(D.lab()&&trained(u))d=D.damage(u,d)
  if(trained(u))u.lost=(u.lost||0)+Math.min(d,u.hp)
  old.dmg.call(this,u,d,col)
  if(trained(u)&&u.ko){u.mom=0;u.stance=null;u.lost=0;u.reckless=false}
 }
 Battle.foeTurn=async function(f){
  if(!active())return old.foeTurn.call(this,f)
  const original=f.E,ok=k=>k==='attack'||!(DB.ESKILL[k]?.phys?f.bound:f.mute)
  const list=f.E.skills.filter(([k])=>ok(k))
  if(f.charge&&!ok(f.charge.sk))f.charge=null
  f.E={...original,skills:list.length?list:[['attack',1]]}
  try{return await (D.lab()?.field?D.lab().field.warnings.foe(f):old.foeTurn.call(this,f))}
  finally{
   f.E=original
   for(const key of ['bound','mute','broken','disarm','mark'])if(f[key])f[key]--
  }
 }
 Battle.foeSkill=async function(f,k){
  if(!active())return old.foeSkill.call(this,f,k)
  f.area=DB.ESKILL[k]?.all
  try{return await old.foeSkill.call(this,f,k)}finally{delete f.area}
 }
 Battle.strike=async function(u,v,o){
  let s=state(u)
  if(!active()||!v||v.ko)return old.strike.call(this,u,v,o)
  o={...o}
  if(D.lab()&&trained(u))D.attack(u,v,o)
  if(trained(u)&&o.phys){
   let mult=1+.08*(u.mom||0)
   if(has(s,'anatomist')&&(v.st.rend||v.disarm||v.broken))mult*=1.35
   if(o.half&&!v.st.rend)mult*=(100+2.5*v.def)/(100+1.25*v.def)
   return old.strike.call(this,u,v,{...o,phys:o.phys*mult})
  }
  if(u.side!=='e')return old.strike.call(this,u,v,o)
  if(u.provoker&&!u.provoker.ko&&u.draw&&!u.area&&!o.counter){v=u.provoker;u.draw--}
  if(D.lab())v=D.protect(u,v,o)
  if(!v){await this.say('Afterimage!',240);return {dmg:0}}
  const r=v;s=state(r)
  o={...o}
  if(o.phys)o.phys*=u.disarm ? .6 : u.broken ? .75 : 1
  if(!s)return old.strike.call(this,u,v,o)
  if(r.reckless){if(o.phys)o.phys*=1.5;else if(o.mag)o.mag*=1.5}
  if(!o.phys||o.counter)return old.strike.call(this,u,v,o)
  let counter=0,negate=false
  if(r.stance==='perfect'){
   const result=await drill(s,'perfectcounter',0)
   if(result.hits>=2){
    negate=result.hits===result.total&&!result.early
    counter=negate?4:1.25;o.phys*=.5
    if(negate&&has(s,'perfectionist')&&!r.refunded){restore(r,15);r.refunded=true}
   }
  }else{
   if(r.stance==='riposte'){o.phys*=.5;counter=1.25}
   if(u.mark&&u.avenger===r)counter=1.75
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

