(()=>{
const host=document.getElementById('harbor'),root=host.attachShadow({mode:'open'})
root.append(document.getElementById('port').content.cloneNode(true))
const $=k=>root.querySelector(k),canvas=$('canvas'),c=canvas.getContext('2d'),foot=$('footer'),modal=$('dialog')
const images={},names=['town','eye','fin','cut','gut','city','ribs','street','ward','cellar','race'],places=['The ferry quay','East beach','The long strand','The wound','Inside Leviathan','The far side of the stair','The rib maze','Lamp Street','The infirmary','The cider cellar','The old millrace','Vi’s house & workshop','The Lantern Inn','The smithy']
let S,clock=0,X=0,Y=0,W=480,H=320,trail=[],locked=true,drag=null,bolt=-10,opening=true,last=0,dialogue=false,signal=0
const saveKey='fallow-2',sleep=n=>new Promise(r=>setTimeout(r,n))
const init=()=>({m:0,x:205,y:204,step:0,heard:false,crabs:false,line:false,bottle:2,see:false,body:false,door:false})
function save(){try{localStorage.setItem(saveKey,JSON.stringify(S))}catch{foot.insertAdjacentHTML('beforeend','<small>Storage unavailable. Keep this tab open.</small>')}}
function read(){try{return JSON.parse(localStorage.getItem(saveKey))}catch{}}
let ac,main,air,mute=false,beat=0
function tone(f,d,v=.06,type='sine',delay=0,to=f,effect=false){
 if(!ac)return
 v*=effect||d<.2||type==="triangle"&&to!==f?AUD.vol.sfx:AUD.vol.music;if(!v)return
 let o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d)
 g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+Math.min(.06,d*.2));g.gain.exponentialRampToValueAtTime(.0001,n+d)
 o.connect(g);g.connect(main);o.start(n);o.stop(n+d+.02)
}
function audio(){
 // This title replaces Main.title. Unlock the same score player on the
 // opening tap, dropping its pending title song so the field keeps its own music.
 AUD.stop()
 music.activate()
 if(ac){ac.resume();return}
 try{ac=new AudioContext();ac.resume();main=ac.createGain();main.connect(ac.destination)
 const buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 let n=ac.createBufferSource(),filter=ac.createBiquadFilter();air=ac.createGain()
 n.buffer=buf;n.loop=true;filter.frequency.value=1450;n.connect(filter);filter.connect(air);air.connect(main);air.gain.value=.08;n.start()
 setInterval(()=>{
 if(document.hidden||opening||host.hidden)return
 let m=S.m,a=beat++%16
 air.gain.setTargetAtTime(S.quiet&&m>=4?.001:AUD.vol.sfx*(m>=4?.008:m===0?.042:.11+.045*Math.sin(beat*.4)),ac.currentTime,.5)
 if(S.pine){
 air.gain.value=.001
 if(plate==='dark'||plate==='arrival')return
 if(S.listening){if(!locked&&a%3===0)listenMusic();return}
 if(S.goBack){if(a%4===0)tone(147,2.2,.04);return}
 if(m===9||m===10){
  if(a%4===0)tone([98,87,73,82][a>>2],2.1,.045)
  if(a%2===1)tone([392,294,233,220,196,233,220,196][a>>1],.34,.038,'triangle')
  if(m===10&&!S.bell&&a===0)tone(880,.8,.046)
  return
 }
 if(plate==='flowering'){if(a%4===0)for(let f of [110,165,247,330])tone(f,4,.05);return}
 if(a%4===0)tone([147,196,110,165][a>>2],2.3,.06)
 if(!(a%2))tone([440,587,659,740,659,440,494,392][a>>1],1.25,.032,'triangle')
 return
 }
 if(S.final){
 if(a%4===0)for(let n of [146.83,220,293.66,349.23])tone(n,4,.052)
 if(a%2===0)tone([440,523,587,659,698,659,587,523][a/2],1.9,.055,'triangle')
 return
 }
 if(S.quiet)return
 if(m===5&&S.across){if(a%4===0){tone(79,.43,.15,'sine',0,41);tone(68,.3,.1,'sine',.25,40)}return}
 if(m===0||m===5){
 let r=(m?[38,34,41,36]:[38,43,45,38])[a>>2]
 const hz=i=>440*2**((i-69)/12)
 if(a%4===0)for(let j of [0,7,12,15])tone(hz(r+j),m?5:2,.056)
 let k=(m?[69,0,0,65,64,0,0,0,60,0,62,0,0,0,0,0]:[69,62,65,69,70,67,62,0,64,69,72,76,74,69,65,0])[a]
 if(k)tone(hz(k),1.7,.042,'triangle')
 }else if(!S.see&&m===1){if(!a)tone(44,6,.09)}
 else{if(m>=6&&a%4===1)tone([110,130,98,82][a>>2],3,.052,'triangle');if(!(a%4)){tone(79,.43,.15,'sine',0,41);tone(68,.3,.1,'sine',.25,40)}
 if(!(a%8))tone(m===4?49:55,4,.067,'triangle')
 
 }
 },380)
 }catch{}
}
function thunder(){bolt=clock;for(let i=0;i<16;i++)tone(45+Math.random()*100,1.5+Math.random(),.067,'triangle',.35+i*.05,24)}
async function panel(config){
 if(locked||opening)return
 locked=true;stop()
 Watch.show(canvas,images)
 try{await Watch.menu(journal(),config)}finally{Watch.hide(S);resize();hud()}
}
$('#audio').onclick=()=>panel(true)
document.addEventListener('visibilitychange',()=>document.hidden?ac?.suspend():ac?.resume())
const roads=[
 [[64,118,145,66,193,89,230,94,355,112,460,91,479,97,479,112,399,128,363,154,230,186,176,197,105,220,36,223,27,212,69,190,95,166,87,146,60,145],[183,185,219,177,239,231,200,245],[163,236,223,223,181,297,152,289],[380,134,403,124,426,189,394,204],[102,104,103,61,132,60,147,105],[402,109,431,57,450,54,441,111]],
 [[0,196,65,198,170,189,284,189,386,197,480,208,480,266,390,270,363,255,317,272,119,272,71,246,31,238,0,224]],
 [[0,200,96,168,220,160,317,175,415,167,480,181,480,197,444,204,353,200,325,215,279,238,230,254,183,232,127,228,60,246,0,218]],
 [[0,195,105,190,191,190,213,149,240,131,260,153,289,183,360,188,480,205,480,260,309,261,240,240,200,261,49,264,0,243]],
 [[145,320,150,280,191,250,234,222,220,188,175,170,132,143,91,118,57,109,74,80,143,94,203,104,264,104,286,128,209,135,272,159,298,195,290,233,332,290,320,320],[212,109,376,79,414,77,446,32,451,52,418,98,356,105,248,133]],
 [[2,270,183,271,237,294,356,295,421,272,480,271,480,319,0,319]]
]
// Corridors are authored as centerlines of varying width, on the field's four-pixel art grid.
const floors={}
function floor(m,width,...chains){
 const set=floors[m]=floors[m]||new Set()
 for(const a of chains)for(let i=2;i<a.length;i+=2){
  const [x,y,u,v]=a.slice(i-2,i+2),n=Math.ceil(Math.hypot(u-x,v-y))
  for(let j=0;j<=n;j++){
   const p=Math.round((x+(u-x)*j/n)/4)*4,q=Math.round((y+(v-y)*j/n)/4)*4
   for(let r=-width;r<=width;r+=4)for(let h=-width;h<=width;h+=4)
    if(Math.hypot(r,h)<=width)set.add((q+h)*512+p+r)
  }
 }
}
floor(6,8,
 [219,306,220,264,193,256,165,257,130,270,78,280,56,269,50,241,88,230,109,221,132,251,130,270],
 [108,222,131,201,168,194,198,172,168,168,143,155,134,133,159,129,182,114,218,114,245,89,211,79,219,54,199,37,151,35,132,24,93,42,69,30],
 [110,221,74,213,83,185,64,173,36,165,36,151,62,129,32,113,15,96,32,77,53,70,82,73,116,59,135,58],
 [93,41,109,65,116,81,128,94,119,115,131,136],
 [221,265,258,259,273,247,273,226,300,220,317,200,310,184,314,149,336,137,373,130,401,147,440,143,458,129,455,113,433,96,415,89,380,90,367,77,357,48,371,40,410,50,427,45,441,20],
 [318,199,340,187,367,188,409,193,436,194,452,214,441,238,402,245,392,259,384,281,339,272,329,265,337,242,317,217],
 [246,88,270,92,302,80,314,64,290,53,302,36,315,26],
 [314,63,336,72,365,66],[62,129,94,137,131,128],[199,172,228,185,262,186,294,180,310,184])
floor(6,12,[217,263,222,265],[121,135,142,137],[241,85,258,90],[318,142,345,132],[403,245,424,244])
// Tile coordinates refer to the walking sprite's feet, not its head.
// Rows are spans on the stonework, including the narrow ascending approaches.
const lampRows=[
 [],[],[21,21],[10,14,21,21],[10,10,14,15,21,21],
 [7,10,15,15,21,28],[7,9,24,24],
 [1,9,16,18,24,24],[7,9,18,19,23,24],
 [8,8,18,23],[8,12,18,23],[12,24],
 [12,12,23,26],[12,12,23,23],[11,13,22,23],
 [6,18,21,22],[4,6,11,22],[4,4,11,11,14,14],[11,15],[12,13]
].map(spans=>Array.from({length:30},(_,x)=>{
 for(let j=0;j<spans.length;j+=2)if(x>=spans[j]&&x<=spans[j+1])return '.'
 return '#'
}).join(''))

floor(8,20,[157,110,313,110,314,246,151,246,151,111],[177,108,178,241],[211,109,211,252],[244,105,244,293],[274,102,274,241],[300,112,299,241],[305,105,381,100],[128,250,103,259])
const beds=[[110,120],[112,170],[109,218],[370,120],[374,169],[375,218]]
function objectiveId(){
 if(S.pine)return pineGoal()||'finished'
 if(S.farewell&&!S.ashore)return S.returning?'breach':'leave'
 switch(S.m){
 case 6:return 'tunnel'
 case 7:return S.evacuating?'cross':S.brewed?'gate':S.asked&&!S.water?'pump':'ward'
 case 8:return S.evacuating?S.case?'out':'case':!S.asked?'orin':!S.water?'out':!S.brewed?'orin':S.treated<6?'bed'+beds.findIndex((_,i)=>!S.doses[i]):'out'
 case 5:return S.view?'descend':'look'
 case 3:if(S.ashore)return 'splinter';break
 }
}
function direction(){
 if(S.pine)return pineHint()
 if(S.farewell&&!S.ashore)return S.returning?'Descend the bone bridge and return to the beach.':'Stay a moment, then take the stairs on the left with Orin.'
 if(S.final)return 'Six patients brought ashore.'
 if(S.ashore)return 'Help Orin down from the wound.'
 if(S.m===6)return 'Find a passage through the ribs. The heartbeat is stronger to the northeast.'
 if(S.m===4)return S.door?'Climb the stairs.':!S.checked&&!S.woman?'Check the people lying in the passage.':'Cross the bone bridge toward the light.'
 if(S.m===5&&S.view)return 'Take the steps down to Lamp Street.'
 if(S.evacuating)return S.m===8?S.case?'Return to the bridge.':'Recover Orin’s instruments by the west wall, then return to the street.':'Reach the western landing and signal the bearers.'+(S.case?'':' Orin’s instruments are still in the ward.')
 if(S.m===7)return S.brewed?'Clear the west bridge for the stretcher crews.':!S.asked?'Follow the lamp to the infirmary in the northeast.':!S.water?'Find the covered well on the south quay.':'Bring clean water to the infirmary.'
 if(S.m===8)return !S.asked?'Find the doctor.':!S.water?'Leave by the south steps and find the well.':!S.brewed?'Take the water to Orin.':S.treated<6?'Give the medicine to the six patients.  '+S.treated+' of 6 ready.':'Take the stretcher crews back to Lamp Street.'
}
function locations(put){
 if(S.m===6){
  put('tunnel',441,22,'A narrow opening')
  if(!S.flask)put('flask',46,240,'Lost pack')
  if(!S.rope)put('rope',74,31,'A coil of rope')
  if(!S.lost)put('lost',410,245,'A shoe')
 }else if(S.m===7){
  put('ward',419,81,'Infirmary')
  if(S.asked&&!S.water)put('pump',203,282,'Covered well')
  if(!S.laundry)put('laundry',68,283,'Balcony')
  if(!S.bread)put('bread',168,56,'Bakery')
  if(S.brewed)put(S.evacuating?'cross':'gate',S.evacuating?26:248,S.evacuating?120:184,'Bridge')
 }else if(S.m===8){
  if(!S.brewed)put('orin',288,119,'Orin',true)
  if(S.evacuating&&!S.case)put('case',113,255,'Instrument case')
  if(S.brewed&&!S.evacuating)beds.forEach(([x,y],i)=>{if(!S.doses[i])put('bed'+i,i<3?141:330,y,'Give medicine')})
  put('out',244,294,'Lamp Street')
 }
}
function countdown(){
 return 137+Math.floor(105*Math.random())
}
function wander(d){
 if(S.m!==6&&S.m!==4)return false
 if(S.returning)return false
 if(S.m===4&&S.y<156)return false
 if(S.door)return false
 S.until=(S.until??countdown())-d
 if(S.until>0)return false
 S.until=countdown()
 return true
}
function dungeonArt(m,t){
 if(m===6){
  for(let j=0;j<42;j++)glow((121*j)%480,(67*j)%320,3+Math.sin(t*3+j)*2,'#41f9ff82')
  if(!S.flask){c.fillStyle='#c79153';c.fillRect(40,235,12,8);c.fillStyle='#ffe8b2';c.fillRect(40,238,12,2)}
  if(!S.lost)drawPerson('keeper',411,245,1,false,true)
 }
 if(m===7){
  for(let [x,y] of [[416,62],[194,271],[361,103],[155,51]])glow(x,y,21+Math.sin(t*4+x)*3,'#ffbc494e')
  for(let j=0;j<45;j++){
   let u=j%2?230:86,v=j%2?219:169
   c.fillStyle='#96ffff62';c.fillRect(u+(j*28+t*13)%50,v+j*11%19,4,1)
  }
  if(!S.asked&&Math.sin(t*5)>.1)glow(423,63,25,'#ffebb8dd')
  if(S.brewed&&!S.boss)Detail.monster(c,3,225,182,48,true)
  if(S.evacuating&&!S.across){
   drawPerson('captain',224,190,2)
   glow(229,178,18,'#ffcb4f55')
  }
 }
 if(m===8){
  
  for(let i=0;i<6&&!S.evacuating;i++){
   let [x,y]=beds[i]
   drawPerson(['pilot','fish','keeper','vendor','mara','porter'][i],x,y,2,false,true)
   const well=S.doses?.[i],quilt=c.createLinearGradient(0,y-12,0,y+1)
   for(const [a,color] of (well?['#254553','#acdaca','#619d9d','#42818b','#1b364e']:['#563d58','#eedbce','#ba9fa7','#907991','#473653']).entries())quilt.addColorStop(a/4,color)
   c.fillStyle=quilt;c.beginPath();c.roundRect(x-4,y-12,21,13,3);c.fill()
   c.fillStyle='#3b23464a'
   for(const j of [1,6,10]){c.beginPath();c.moveTo(x+j,y-1);c.lineTo(x+j+2,y-1);c.lineTo(x+j-1,y-9);c.fill()}
   c.fillStyle='#fff2d4ae';c.fillRect(x-3,y-11,2,10)
  }
  for(let x of [194,280])glow(x,264,32+Math.cos(t*3)*2,'#ffa5577a')
 }
}

async function braceBridge(){
 if(Game.opts.assist)return true
 return new Promise(resolve=>{
  foot.innerHTML='<b>Holdfast · The west bridge</b><p>Brace when the marker enters gold.</p><div style="height:14px;background:linear-gradient(90deg,#101927 36%,#e9a848 36% 64%,#101927 64%)"><div id=beam style="width:5px;height:100%;background:white"></div></div><nav></nav>'
  let start=performance.now(),p=0,done=false
  const finish=ok=>{done=true;foot.innerHTML='';resolve(ok)}
  btn($('nav'),'Brace',()=>finish(Math.abs(p-.5)<.14))
  function run(t){if(done)return;if(t-start>3500)return finish(false);p=.5-.49*Math.cos((t-start)*.0028);$('#beam').style.marginLeft=p*98+'%';requestAnimationFrame(run)}
  requestAnimationFrame(run)
 })
}
function coda(){
 if(S.shard){
  c.fillStyle='#070d20d9';c.fillRect(X,Y,W,H)
  const w=Math.min(W*.88,H*1.4)
  glow(X+W/2,Y+H/2,w*.48,'#9b642966')
  c.imageSmoothingEnabled=true;c.drawImage(images.relics,0,720,1254,534,X+(W-w)/2,Y+H/2-w*.21,w,w*.426)
 }
 if(S.final){
  c.fillStyle='#040c1af3';c.fillRect(X,Y,W,H)
  let u=X+W/2,v=Y+H*.46
  glow(u,v,98,'#78462955')
  c.textAlign='center';c.fillStyle='#fec681';c.font='9px Georgia';c.fillText('✦     T H E   G O D S   O F     ✦',u,v-17)
  c.font='bold '+Math.min(32,W/5.6)+'px Georgia';c.fillStyle='#fff1ce';c.fillText('SUMMER',u,v+17)
  c.fillStyle='#b28956';c.fillRect(u-47,v+31,94,.65)
  c.fillStyle='#a9c2d4';c.font='9px Georgia';c.fillText('F A L L O W   H A R B O R',u,v+53)
 }
}
function crossing(){
 if(!S.span)return
 const t=clock-(S.lastPair||S.span)
 for(let j=0;j<2;j++){
  const x=298-(t-j*1.25)*58
  if(x>298||x<169)continue
  c.save();c.globalAlpha=Math.min(1,(298-x)/16,(x-169)/14)
  drawPerson('jory',x-14,187,2,true);drawPerson('jory',x+14,187,2,true)
  c.fillStyle='#41232a';c.fillRect(x-16,178,32,2)
  c.drawImage(ValeArt.hero(j?'pilot':'keeper',0,0,null,clock),0,0,48,32,x-13,170,9,8)
  let g=c.createLinearGradient(x,170,x,179);g.addColorStop(0,'#efdebc');g.addColorStop(1,'#597578')
  c.fillStyle=g;c.beginPath();c.roundRect(x-6,171,17,7,3);c.fill();c.restore()
 }
}
function inside(x,y,P){
 let b=false
 for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)if((P[i+1]>y)!=(P[j+1]>y)&&x<(P[j]-P[i])*(y-P[i+1])/(P[j+1]-P[i+1])+P[i])b=!b
 return b
}
const dist=(x,y,a=S.x,b=S.y)=>Math.hypot(x-a,y-b)
function ok(x,y){
 if(floors[S.m])return floors[S.m].has(Math.round(y/4)*2048+Math.round(x/4)*4)
 
 return roads[S.m].some(p=>inside(x,y,p))
}
function btn(root,txt,f){let b=document.createElement('button');b.innerHTML=txt;b.onclick=f;root.append(b);return b}
function talk(who,line){
 dialogue=true;foot.innerHTML='<b>'+who+'</b><p>'+line+'</p><small style="text-align:right">Continue　 ▾</small>'
 const col=['Commander','Lt. Tallis','Jory'].indexOf(who)
 if(col>=0||['Orin','Linn','Rook'].includes(who)){
 let a=document.createElement('div')
 a.style.cssText='float:left;width:clamp(57px,19vw,87px);aspect-ratio:3/4;margin:0 14px 6px 0;border:1px solid #b69761;border-radius:5px;background:url('+images.faces.src+') '+(col*50)+'% 4% / 300% auto'
 if(col<0)a.style.background='url('+portrait(who==='Linn'?'sera':who==='Rook'?'kael':'brann')+') center top / cover'
 foot.prepend(a)
 }
 let timer=null
 const p=foot.querySelector('p')
 if(Game.opts.textSpeed!==2){
  let end=0;p.textContent=''
  timer=setInterval(()=>{p.textContent=line.slice(0,++end);if(end>=line.length){clearInterval(timer);timer=null}},16)
 }
 return new Promise(resolve=>foot.onclick=()=>{if(timer){clearInterval(timer);timer=null;p.textContent=line;return}foot.onclick=null;dialogue=false;tone(670,.1,.025);resolve()})
}
async function say(...lines){for(let v of lines){let [a,b]=v.split('|');await talk(({C:'Commander',T:'Lt. Tallis',J:'Jory',E:'Edda',M:'Mara',P:'Pilot'})[a]||a,b)}}
function choice(who,txt,opts){
 foot.innerHTML='<b>'+who+'</b><p>'+txt+'</p><nav></nav>'
 return new Promise(r=>opts.forEach((v,i)=>btn($('nav'),v,()=>{foot.innerHTML='';r(i)})))
}
function journal(){
 let hint=direction();if(hint)return hint
 if(!S.m&&S.step===3)return 'The crews need help. Take the east path by the beacon, beyond the bazaar.'
 

 return [
 'We’re escorting the garrison payroll to Rookfield. Ask the pilot on the jetty when we can sail.',
 'The ferry is staying in port. Edda’s serving outside the inn to the west. Supper for three.',
 'Mara saw the water pull two boats over the breakwater. Take the east road past the fish market.',
 'Walk east along the water. Look for the missing crews.',
 'Follow Leviathan east. Find out what happened to him.',
 'Get past the scavengers and examine the wound.',
 'Search inside for survivors.',
 'Follow the stairs. Find out who built them.',
 'A whole town inside Leviathan. Someone down there is signaling for help.'
 ][S.step]
}
$('#book').onclick=()=>panel(false)
function points(){
 let a=[]
 const put=(id,x,y,label,idle)=>a.push({id,x,y,label,idle})
 if(S.final)return a
 if(S.ashore){put('splinter',230,158,'A splinter');return a}
 if(S.farewell){if(S.returning)put('breach',224,298,'To the shore');else put('leave',66,286,'Leave the city');return a}
 
 if(S.m>=6){locations(put);return a}
 if(S.m===1){
 put('boat',49,244,'Overturned skiff')
 if(S.see){put('eye',243,201,'Leviathan');put('east',468,230,'Follow the shore')}
 }else if(S.m===2){
 put('fin',98,178,'Shelter beneath the fin');put('wreck',350,210,'Broken fishing boat');put('east',469,190,'Beyond the wreck')
 }else if(S.m===3){
 if(!S.crabs)put('fight',191,202,'Drive off the swarm')
 else if(!S.body)put('body',227,165,'A hand')
 else put('east',238,146,'Climb inside')
 }else if(S.m===4){
 put('dead',244,212,'Check for a pulse');put('cloth',128,114,'A fallen woman')
 if(S.door)put('east',434,65,'Climb the stairs')
 else put('rail',383,89,'A brass handrail')
 }else if(!S.done){if(S.view)put('descend',307,300,'Descend');else put('look',245,297,'Look down')}
 return a
}
// Chapter I uses the existing mill district, original party and field services.
let plate=null,plateAt=0
function stillFrame(key){plate=key;plateAt=clock}
// Project the king behind the pine ridge. Trace its skyline once at load,
 // keeping the spire and each treetop in front of the antlers.
let ridge=null
function procession(t,w,h){
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
 if(!ridge){
  const [a,g]=GFX.canvas(800,1200)
  g.drawImage(images.valley,0,0,800,1200)
  const data=g.getImageData(0,0,800,1200).data
  ridge=new Path2D();ridge.moveTo(0,0)
  for(let x=0;x<800;x++){
   let y=510
   while(y<656&&data[(800*y+x)*4]>144)y++
   ridge.lineTo(x/2,y/2)
  }
  ridge.lineTo(400,0);ridge.closePath()
 }
 const rise=ease((t-.1)/8.1),approach=ease((t-1)/8),bow=ease((t-7.6)/2.8)
 const step=t*3.4,walk=1-bow
 const zoom=Math.max(w/400,h/600)*(1+.035*approach)
 const shake=walk*Math.exp(-((t%1.85)*8))*2.5*Math.sin(t*42)
 c.save();c.translate(w*.5,h*.51);c.scale(zoom,zoom);c.translate(-200,-302+shake+8*approach)
 c.imageSmoothingEnabled=true
 c.drawImage(images.valley,0,0,400,600)
 c.save();c.clip(ridge)
 // Keep the fractured tine and the spire in frame. Motion comes from
 // cresting the hill and lowering the head, with the feet hidden by trees.
 const size=264+12*approach
 const px=219-68*approach+4*bow
 const py=330-285*rise+size*.5+15*bow+walk*1.6*Math.cos(step)
 c.save();c.translate(px,py)
 c.rotate(.035*(1-rise)-.065*bow+.006*Math.sin(step)*walk)
 c.globalAlpha=.76+.19*rise
 c.drawImage(images.stag,-size*.37,-size*.5,size,size*1402/1122)
 c.restore()
 const mist=c.createLinearGradient(0,166,0,330)
 mist.addColorStop(0,'#ffc7a200');mist.addColorStop(.68,'#fda78230');mist.addColorStop(1,'#927c9abb')
 c.fillStyle=mist;c.fillRect(0,166,400,164)
 for(let i=0;i<13;i++){
  const f=t-2.1-i*.08
  if(f<=0)continue
  const x=202+(i%2?1:-1)*(i*4+f*(19+i)),y=302-f*(17+i*2)+7*Math.sin(i)
  const flap=3*Math.sin(13*f+i)
  c.strokeStyle='#472842';c.lineWidth=1.1;c.beginPath();c.moveTo(x-4,y-flap);c.lineTo(x,y);c.lineTo(x+4,y-flap);c.stroke()
 }
 c.restore()
 const shade=c.createLinearGradient(0,292,0,590)
 shade.addColorStop(0,'#21163900');shade.addColorStop(1,'#21163990')
 c.save();c.globalAlpha=approach;c.fillStyle=shade;c.fillRect(0,292,400,308);c.restore()
 for(let i=0;i<75;i++){
  const f=t-3-i*.044
  if(f<0)continue
  c.save();c.translate((i*103+29*f+14*Math.sin(i+f))%400,(300+i*17%160+f*(13+i%19))%650)
  c.rotate(i+2*f);c.fillStyle=i%2?'#ffd6ad':'#ff939c'
  c.beginPath();c.ellipse(0,0,1+i%3,.7+.5*Math.sin(f*5+i),0,0,7);c.fill();c.restore()
 }
 c.restore()
}


function illustration(){
 const w=canvas.width,h=canvas.height,t=clock-plateAt
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#070914';c.fillRect(0,0,w,h)
 if(plate==='dark'){
  c.fillStyle='#dcae72';c.textAlign='center';c.font='italic '+Math.floor(w/21)+'px Georgia'
  c.fillText(S.met?'That night':'Pinefield',w/2,h*.49);return
 }
 if(plate==='arrival'){procession(t,w,h);return}
 const im=images[plate],z=Math.max(w/im.width,h/im.height)
 const x=(w-im.width*z)/2,y=clamp(h*.45-im.height*z*.46,h-im.height*z,0)
 c.save();c.globalAlpha=clamp(t/.8,0,1)
 c.imageSmoothingEnabled=true;c.drawImage(im,x,y,im.width*z,im.height*z)
 c.restore()
}
// All furniture and walkability come from the engine's interior legend.
function roomGrid(w,h,style='d'){
 const a=Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>!x||x===w-1||y===h-1?'#':!y?'U':y===1?'#':','))
 function fill(x,y,width,height,k){for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)a[j][i]=k}
 function row(x,y,s){for(const v of s)a[y][x++]=v}
 function wall(x,y,n){fill(x,y,n,1,'U');fill(x,y+1,n,1,'#')}
 return {a,fill,row,wall,finish:()=>({rows:a.map(r=>r.join('')),leg:ILEG(style),inside:style})}
}
function livingSpace(kind,style){
 if(kind==='forge'){
  const {row,fill,wall,finish}=roomGrid(18,14,style)
  row(2,1,'w###w####w###w')
  row(1,2,'xFR,b,Rx,,Skk,,o')
  fill(10,2,1,4,'#');wall(11,5,3)
  row(2,5,'R,,A,,k');row(11,7,'R,,kxb')
  row(1,8,'Ibb,,k,,I')
  row(2,10,'RRk');row(13,10,'o,,R')
  row(8,12,'++')
  return finish()
 }
 if(kind==='inn'){
  const {row,fill,wall,finish}=roomGrid(21,15,style)
  for(const x of [1,8,15]){
   row(x+2,1,'w');row(x,2,'B,,oS');row(x+1,4,'tr')
   if(x<15)fill(x+5,2,1,5,'#')
   wall(x,5,2);wall(x+4,5,1)
  }
  row(9,0,'H');row(9,1,'h')
  fill(3,7,15,1,'r')
  row(1,8,'o,,I,,,I,,o,,Sbb,,x')
  row(2,10,'ktk,,ktk');row(13,10,'kktkkk')
  row(1,12,'b,,o');row(16,12,'b,,o')
  row(10,13,'++')
  return finish()
 }
 const {row,fill,wall,finish}=roomGrid(17,13,style)
 row(2,1,'w#####h#####w');row(8,0,'H')
 fill(5,2,1,4,'#');fill(11,2,1,4,'#')
 row(1,2,'B,,S');row(12,2,'S,,B')
 row(6,2,'b,,,k');row(6,4,'o,t,o');row(12,4,'trr')
 wall(1,5,2);wall(13,5,3)
 row(3,7,'rrrrrrrrrrr')
 row(1,8,'oSS,,I,,,,I,,kx');row(2,10,'ktk');row(12,10,'x,t')
 row(8,11,'++')
 return finish()
}
// Same timbers, barrels and brickwork on both floors. Only the lower
// sluice has running water. Every plank is a normal walkable tile.
function ciderFloor(lower){
 const {row,fill,wall,finish}=roomGrid(lower?25:23,lower?19:18)
 if(lower){
  fill(10,2,4,16,'~');fill(14,10,10,2,'~')
  fill(10,5,4,2,'=');fill(10,14,4,2,'=');fill(19,10,2,2,'=')
  row(1,2,'xbb,,x,,I');row(14,2,'I,,bb,,Sxx')
  row(3,4,'l');row(6,5,'t,,I');row(14,5,'I,,t')
  row(1,8,'bb,,x,,kk');row(1,9,'bx,,,,,bb')
  fill(5,8,1,4,'#');row(2,11,'t')
  row(15,8,'bxx,,I,,t');row(15,12,'kkx,,,I,x')
  row(6,13,'bb,I');row(14,13,'I,,t');row(2,16,'^^,,xx')
  row(17,16,'bb,,xxo')
 }else{
  row(10,2,'^^');row(2,2,'Sx,,bb');row(15,2,'bb,,xS')
  for(const x of [2,7,13,18])for(const y of [5,10]){
   fill(x,y,3,2,'b');row(x,y+2,'x,x')
  }
  for(const x of [6,16]){row(x,4,'t');fill(x,5,1,3,'#');fill(x,10,1,3,'#')}
  row(9,9,'I,,,I');row(2,15,'bbxx');row(15,15,'xxbb')
  row(10,16,'^^')
 }
 const m=finish()
 Object.assign(m.leg,{'^':L('stairs',1),'~':L('water'),'=':L('planks',1),l:L('lever')})
 return m
}
function room(m){
 return {id:'fallow'+m,name:places[m],objs:[],npcs:[],chests:{},links:{},
  ...(m<11?ciderFloor(m===10):livingSpace(m===12?'inn':m===13?'forge':'home','d'))}
}
const entryTiles={9:[10,15],10:[3,15],11:[7,4],12:[10,12],13:[8,11]}
function enterRoom(m,x=entryTiles[m][0],y=entryTiles[m][1]){
 moveTo(m,x*16+8,y*16+8)
 if(m===11){Field.dir=3;Field.trail=[[9,4,2]]}
}
function targets(){
 if(S.m===12)return [['outside',10,13],['register',15,10],['hearth',9,1]]
 if(S.m===13)return [['outside',8,12],['rack',3,10],['anvil',5,5],['practice',12,9]]
 if(S.m===11)return [['outside',8,11],['sewing',3,10],['letter',12,4],['stove',8,1]]
 if(S.m===9)return [
  ['upstairs',10,16],['tunnelDown',10,2],
  ...(!S.west?[['west',3,8]]:[]),...(!S.east?[['eastPack',19,9]]:[]),
  ...(!S.tonic?[['tonic',2,3]]:[]),...(!S.cache?[['cache',20,14]]:[])]
 return [['backUp',3,16],...(!S.bell?[['nest',21,4],...(!S.wheel?[['wheel',3,4]]:[]),...(!S.scouts?[['scouts',16,14]]:[])]:[])]
}
function millGoal(){
 if(S.m===13&&(S.west||S.east)&&!CampaignRoster.knows('kael','duel'))return 'practice'
 if(S.m>=11)return 'outside'
 if(S.m===9)return S.bell?'upstairs':!S.west?'west':!S.east?'eastPack':'tunnelDown'
 return S.bell?'backUp':null
}
function millHint(){
 if(S.m===13&&(S.west||S.east)&&!CampaignRoster.knows('kael','duel'))return 'Practice the sword master’s lesson by the south door.'
 if(S.m>=12)return 'Look around or return to Pinefield through the south door.'
 if(S.m===11)return 'Look around the house or head out the south door to help Mrs. Vale.'
 if(S.m===9)return S.bell?'Take the south stairs back to Pinefield.':S.west&&S.east?'Follow the bell through the north arch.':'Clear both aisles beside the vats. '+(+!!S.west + +!!S.east)+' of 2 clear.'
 return S.bell?'Back to the stairs on the southwest bank.':S.scouts?'Look for the white rat across the water.':'Find the white rat. A pack is guarding the lower bridge.'
}

async function ratFight(id){
 const index={west:4,eastPack:5,scouts:6,nest:S.wheel||S.scouts?7:8}[id]
 if(id==='nest'&&!S.wheel&&!S.scouts&&await choice('The nest','Two more are watching the lower bridge. Take on all three?',['Fight','Back away']))return
 if(await runBattle(index)!=='win'){await say('Rook|We can get back to the stairs. Let’s catch our breath.');return}
 if(id==='nest'){
  S.bell=true;tone(880,1)
  await say('Linn|There’s the bell! She dragged it right under the boards.','Rook|Can you get it out?','Linn|Here. Hold the board up. … Got it.')
 }else{
  S[id==='eastPack'?'east':id]=true
  if(id==='scouts')return say('Rook|That’s the last of the little ones.')
  tone(880,.8,.09);tone(880,.6,.05,'sine',.28)
  if(S.west&&S.east)await say('Rook|There it is again. Down by the old wheel.','Linn|That’s the bell. There must be a way down.')
  else await say('Linn|Red silk. They’ve been lining their nests with it.')
 }
}
async function millEvent(id){
 switch(id){
 case 'hostess':return say('Innkeeper|You two can watch from upstairs if the bridge gets too crowded. Just mind the little ones on the stairs.')
 case 'smith':{
  const rook=Game.s.roster.kael
  if(S.grip)return say('Smith|How’s the hand?','Rook|Hasn’t blistered once.')
  if(S.west&&S.east&&rook&&!rook.equip.relic){
   rook.equip.relic='pinegrip';S.grip=true;save()
   return say('Smith|You’ve worn right through the wrapping. Give me a minute.','Smith|There. Try it now.','Rook|Oh, that’s much better.','Leather grip|Rook equipped the new grip. Attack +4.')
  }
  return say('Smith|Hold out your hand, Rook. Let’s see where the grip’s rubbing.','Rook|Here. It blisters after a few rounds.','Smith|Bring it round tonight. I’ll wind some softer leather over it.')
 }
 case 'register':return say('Guest book|The first three pages are full of familiar names. A family from Glenfell has booked the whole top floor again.','Linn|They always bring their own pillows. I used to wonder why until I slept here.')
 case 'hearth':return say('By the fire|A row of little boots is drying on the hearth. Somebody has tucked apple blossom into each one.')
 case 'practice':{
  if(!S.west&&!S.east)return say('Rook|Let’s get the rats out of the cider house first.')
  if(await choice('The practice blade','Try the sword master’s exercise? Match the direction of at least two cuts.',['Practice','Later']))return
  if(!CampaignRoster.knows('kael','duel'))await say('Rook|The master thinks I’m watching the wrong thing. He says I keep looking at the other man’s feet.','Linn|I’ll make three cuts. You watch the blade. Ready?')
  Watch.show(canvas,images)
  let result
  try{result=await trial({id:'kael',name:'Rook'},{name:'Linn',E:{tpl:'practice'}},'duel')}finally{Watch.hide(S);resize()}
  if(result==null)return
  if((result.hits??result)<2)return say('Linn|You looked down again on that last one. Want another go?')
  if(CampaignRoster.teach('kael','duel'))return say('Linn|There. Your heel stayed down the whole time.','Rook learned Duel|Use Blade in battle. Two matches delay a foe. Three also interrupt a charge.')
  return say('Linn|I’ll have to go faster next time.')
 }
 case 'rack':return say('Rook|I used to come in and try that one every week to see if I was strong enough to lift it.','Linn|Can you lift it now?','Rook|Just about.')
 case 'anvil':return say('Order book|Twelve pairs of shoes for the oxen pulling the pilgrims’ carts. Collection before dawn.')
 case 'sewing':return say('Linn|I cut all six skirts yesterday. Vi let me use her good shears.','Rook|Does she know you call the other pair her bad shears?')
 case 'stove':return say('Linn|Vi left the porridge on the hob for us.','Rook|I’ve had mine. That’s all yours.')
 case 'letter':return say('The sword master’s note|Your heel is still coming up. Have your sister watch your back foot the next time you practice.','Linn|I told you so.','Rook|You did.')
 case 'outside':await transition(()=>{S.m=0;pineMap()});break
 case 'west':case 'eastPack':case 'scouts':case 'nest':return ratFight(id)
 case 'tonic':case 'cache':
  S[id]=true;addItem(id==='tonic'?'potion':'ether');return say(id==='tonic'?'First aid box|Found a potion.':'Behind a loose board|Found an ether.')
 case 'tunnelDown':
  if(!S.west||!S.east)return say('Rook|We’ll have rats in the apples again by the time we come back. Let’s finish up here.')
  await transition(()=>enterRoom(10));break
 case 'wheel':
  if(S.scouts)return say('Linn|The lower bridge is clear. Leave the sluice shut.')
  if(await choice('Sluice release','The drain runs under the lower bridge. Flush the rats out into the river?',['Release','Leave it']))return
  S.wheel=S.scouts=true;tone(93,1.8,.12,'triangle',0,35);Field.shakeT=.6
  await wait(1000);return say('Rook|Look at them go! Straight out the drain.')
 case 'backUp':await transition(()=>enterRoom(9,10,3));break
 case 'upstairs':
  await transition(()=>{S.m=0;pineMap()})
  if(S.bell&&!S.paid){S.paid=true;healAll();await say('Mrs. Vale|Leave those boots outside, both of you. I’ve cut you some cake.','Linn|You saved me the end piece.','Mrs. Vale|Well, it’s your Finding Day. You get both ends.','Plum cake|HP and MP restored.')}
  break
 }
}


const festival=[
 ['tailor',5,24,'tailor'],['dance',20,15,'dancer'],['flowers',12,25,'florist'],
 ['pipe',27,14,'flute'],['baker',4,14,'soup'],['aunt',30,27,'keeper'],
 ['peddler',16,9,'vendor'],['guard',20,31,'porter'],['masks',24,21,'dancer'],['singer',6,15,'dancer'],['ribbon',14,16,'dancer'],['market',18,21,'florist'],['mill',13,14,'flute']
]
// Walking distance keeps the cues useful around water and buildings.
function signals(){
 return [...Field.npcs(),...Field.map.objs].filter(p=>['ringer','pull'].includes(p.id)).map(p=>{
  const route=Field.findPath(p.x,p.y,true)||[]
  return {p,d:route.length,bell:p.id==='ringer',route}
 })
}
function listeningHint(clues=signals()){
 return clues.map(({d,bell,route})=>{
  const name=bell?'Bell':'Pulse'
  if(d<=2)return name+' · Tap '+(bell?'Rook':'the gate')
  const [x,y]=route[0]
  const dir=x<Field.px?'←':x>Field.px?'→':y<Field.py?'↑':'↓'
  return name+' '+Math.max(1,100-2*d)+'%'+(S.lost>=8?' '+dir:'')
 }).join('　')+(S.listening==='birthday'?'　·　Find Rook by the sound of the bell.':'　·　Follow the pulse together.')
}
function listenStep(){
 const clues=signals()
 S.lost=clues.some(({d,p})=>d<(S.closest[p.id]??Infinity))?0:S.lost+1
 for(const {p,d} of clues)S.closest[p.id]=Math.min(d,S.closest[p.id]??Infinity)
 const hint=foot.querySelector('p')
 if(hint)hint.textContent=listeningHint(clues)
}
function pulse(v){
 tone(138,.42,v,'sine',.39,78,true);tone(121,.38,v*.7,'sine',.62,72,true)
}
function listenMusic(){
 for(const {d,bell} of signals()){
  const v=.012+.115*Math.exp(-d/10)
  if(bell){tone(880,.82,v,'sine',0,880,true);tone(1320,.4,v*.36,'sine',.04,1320,true)}
  else pulse(v)
 }
}
function listen(mode){
 S.listening=mode;S.lost=0;S.closest={};S.foundRook=mode==='midnight'
 if(!S.foundRook){Game.s.party=['sera'];Field.trail=[]}
 pinePoints()
}
async function foundSound(id){
 if(id==='ringer'){
  S.foundRook=true;Game.s.party=['sera','kael']
  const rook=Field.npcs().find(p=>p.id==='ringer')
  Field.trail=[[rook.x,rook.y,0]]
  if(S.listening==='birthday'){
   S.listening=null;S.gift=true;pinePoints()
   await say('Rook|Here. Open it from the other end. There are pins in the flap.',
    'Linn|Oh, Rook. Did you make this?',
    'Rook|Vi did the lining. I cut the leather. Try your shears in it.',
    'Linn|They fit. And there’s a little loop for my chalk.')
   await wait(550)
   return say('Linn|I love it. Thank you.','Rook|Happy Finding Day, Lin. Come here, let me tie your bell back on.')
  }
 }
 S.listening=null;S.goBack=true;pinePoints()
 await say('Linn|It’s loudest here. Can you hear it now?',
 'Rook|All I can hear is the wind in the grass.',
 'Linn|Here. Give me your hand.')
 await say('Linn|It sounds like a heart beating. When I face the road I can feel it here, under my ribs.','Rook|I feel something. Is that your pulse?')
 await wait(850)
 await say('Linn|Mine’s the fast one. Can you feel the slow one underneath?')
 pulse(.1)
 await wait(1350)
 await say('Rook|I’m sorry. I can’t hear it.','Linn|That’s the road the King took. I think that’s who the voice meant.')
 const answer=await choice('Rook','Do you want to go?',['I want it to stop.','I want to know why.'])
 S.reason=answer?'why':'quiet'
 await say(answer?'Linn|All those people on the bridge. Why did he look at me?':'Linn|I tried lying still. I’d get halfway to sleep and find myself standing at the door.')
 await say('Rook|Let’s go home and wake Vi. She’ll want to know before we leave.')
}
async function packing(){
 await say('Aunt Vi|What’s the matter? You’re both freezing. Come sit by the stove.',
 'Linn|Vi, something happened when the Orchard King came past. I can still feel him, even now.',
 'Linn|I want to go after him in the morning. I’m sorry. I know I said I’d open the shop.',
 'Aunt Vi|Never mind the shop. You’ve been quiet all evening. Is this what was bothering you at supper?',
 'Linn|I thought it would wear off once he was over the hill. It’s worse now.',
 'Aunt Vi|How far are you thinking of going?',
 'Linn|Glenfell, to start with. That’s where the pilgrims spend the night.',
 S.reason==='why'?'Linn|Someone there must have seen him up close before. I want to ask them about it.':'Linn|I’m hoping if I catch up with him I’ll be able to sleep.',
 'Aunt Vi|I don’t like you going alone when you feel like this.',
 'Rook|She won’t be alone. I’ll get my pack.',
 'Linn|What if we miss your lesson? You’ve waited all winter for this.',
 'Rook|Glenfell’s on the way to Rookfield. If we have to turn off, I’ll write to him.',
 'Aunt Vi|The first cart goes at dawn. I’ll take your bags down. You two get what sleep you can.')
 await transition(()=>{S.goBack=false;S.night=true;S.m=0;pineMap()})
}
function pineGoal(){if(S.listening)return null;if(S.m>=9)return millGoal();if(!S.mask&&!S.met&&!S.bell)return 'aunt';return S.finished?null:S.night?'road':S.met?'home':!S.mask?'tailor':'stand'}
function pineHint(){
 if(S.m>=9)return millHint()
 if(S.listening)return listeningHint()
 if(S.goBack)return 'Walk home together to wake Aunt Vi, by the laundry.'
 if(!S.mask&&!S.met&&!S.bell)return 'Mrs. Vale is calling from the cider house next door, by the laundry.'
 if(S.finished)return 'The first pilgrims have set out for Glenfell. End of Chapter I.'
 if(S.night)return 'Meet Aunt Vi and the pilgrims at the south gate.'
 if(S.met)return 'Head home by the laundry when you’re ready. The miller is still on the bridge.'
 if(!S.mask)return CampaignRoster.knows('kael','duel')?'Collect your crowns from Aunt Vi outside the inn.':'Practice Duel at the smithy east of the river, or collect your crowns from Aunt Vi.'
 return 'Watch the procession from the mill bridge. Try the flower stall or the masked fencer before you go.'
}
function pinePoints(){
 const m=Field.map
 m.dusk=!!S.met&&!S.night
 const late=S.listening==='midnight'||S.goBack
 Game.s.flags.crowns=!!S.mask&&!S.night&&!late
 m.npcs=festival.filter(([id])=>!late&&(!S.met||(S.night?['aunt','guard']:['aunt','guard','tailor','pipe','mill']).includes(id))).map(([id,x,y,folk])=>({id,x,y,spr:{folk},dir:0,still:true}))
 m.objs=S.finished?[]:S.night?[{id:'road',x:11,y:34}]:S.met?[{id:'home',x:28,y:27}]:S.mask?[{id:'stand',x:10,y:15}]:[]
 if(!S.met&&!S.listening)m.objs.push({id:'inn',x:7,y:23},{id:'forge',x:25,y:19})
 if(S.night)m.npcs.push({id:'vi',x:13,y:33,spr:{folk:'tailor'},dir:0,still:true})
 if(S.listening){
  m.objs=late?[{id:'pull',x:11,y:34}]:[]
  if(!S.foundRook){
   const [x,y]=S.trim==='sun'?[25,14]:[18,9]
   m.npcs.push({id:'ringer',x,y,spr:'kael',dir:0,still:true})
  }
 }
}
function pineMap(){
 const m=MAPS.monastery
 m.name='Pinefield';m.dusk=false;m.chests={};m.links={}
 Object.assign(Field,{map:m,px:S.px??27,py:S.py??27,dir:2,from:null,trail:[],pending:null,path:[],badTap:null})
 Field.trail=[]
 $('header b').textContent='The Gods of Summer'
 pinePoints()
 for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]])if(!Field.blocked(Field.px+u,Field.py+v)){Field.trail=[[Field.px+u,Field.py+v,2]];break}
}
async function chapter(){
 stop();locked=true;opening=false;audio();resize()
 $('aside').hidden=true;$('header').hidden=foot.hidden=false
 const rescue=S.rescue||{instruments:!!S.case,shard:true}
 S={...init(),pine:true,rescue,tileRooms:2};Watch.start(S,id=>queued=id);controls()
 newGame();joinChar('kael');Watch.bind(true);Game.s.map='monastery';Game.s.gold=8;Game.s.inv.ether=1;Game.s.inv.feather=1;S.partyData=Game.s
 pineMap();$('h2').textContent='Pinefield · Several days later'
 enterRoom(11)
 await wait(750)
 await say('Rook|Happy Finding Day, Lin. Vi says we’re to be at the bridge well before the King comes through.',
 'Linn|We’ve got time. Give me your cuff. I’m nearly done.',
 'Rook|Mind the letter in the pocket.')
 await say('Linn|The sword master wrote back?','Rook|Yesterday. Look at the back of my drawing. He’s marked where my foot ought to be.',
 'Linn|“Come early for the Games. I owe you a lesson.” Rook, you’re finally going to meet him!',
 'Rook|If I can get to Rookfield a day ahead of the other fencers. Sure you won’t come?',
 'Linn|I’ve got six bridesmaids to fit while you’re away. Vi’s letting me do them on my own.')
 const trim=await choice('The tournament coat','There’s just enough braid left for the cuff.',['Stitch a little sun','Hide a tiny sword'])
 S.trim=trim?'sword':'sun'
 await say(trim?'Linn|A little sword. See if he corrects my stitching.':'Linn|There. A little sun for luck.',
 'Rook|I brought you some apple blossom. From the tree where I found you.',
 'Linn|You went all the way up there before breakfast?',
 'Rook|I go every year.')
 await wait(650)
 await say('Mrs. Vale|Linn? Could you and your brother come round to the cider house? I need a hand.')
 hud()
}
async function fair(id){
 switch(id){
 case 'inn':case 'forge':return transition(()=>enterRoom(id==='inn'?12:13))
 case 'tailor':
  if(!S.bell&&!S.mask&&!S.met)return say('Aunt Vi|I’ve got the antlers ready. Mrs. Vale took the ribbons home to sew on your silver bell. Go see what’s keeping her.')

  if(S.listening)return say('Aunt Vi|He crossed the water. Try the other bank.')
  if(S.met)return say('Aunt Vi|That poor creature. Did you see the break? Right down into the gold.')
  if(S.mask)return say('Aunt Vi|From the mill bridge you’re just about level with his nose. Hold tight to the rail.')
  await say('Aunt Vi|Let me have a look at that ribbon. Oh, I can stitch that. Hold your crown still.',
   'Rook|Leave the bell off for a minute, Vi.',
   'Linn|You’ve hidden my present again, haven’t you?',
   'Rook|Same rules as always. I get a head start, you find me by the bell.',
   'Aunt Vi|I’ll tell you when you can look.')
  S.mask=true
  await transition(()=>listen('birthday'))
  await say('Aunt Vi|Off you go. I’ll save you both a place on the mill bridge.');break
 case 'pull':case 'ringer':return foundSound(id)

 case 'dance':case 'flowers':{
  const sword=id==='dance',key=sword?'duel':'prism',p=sword?'kael':'sera'
  if(sword&&S.listening)return say('Masked fencer|Have Rook come see me when you catch him.')
  if(S[key])return say('Festival judge|One prize per stall. I know it’s you under there.')
  const ok=await choice(sword?'The masked fencer':'Glass blossoms',sword?'Match two of three cuts to win an ether.':'Linn, pick the odd shade before the glass cools. Three correct wins a potion.',['Play','Later'])
  if(ok)return
  Watch.show(canvas,images)
  let result
  try{result=await trial({id:p,name:cname(p)},{name:sword?'Masked fencer':'Glass blossoms',E:{tpl:sword?'dancer':'florist'}},key)}finally{Watch.hide(S);resize()}
  if(result==null)return
  if((result.hits??result)>=(sword?2:3)){
   S[key]=true;addItem(sword?'ether':'potion')
   await say(sword?'Masked fencer|I nearly had you on the backhand. Take this ether for the road.':'Flower seller|There’s a girl who knows her colors. Take a potion, love.')
  }else await say(sword?'Masked fencer|Watch the blade, not my feet. Try again whenever you like.':'Flower seller|It’s easier if you let your eyes go soft. Have another go if you like.')
  break}
 case 'pipe':return say(S.met?'Piper|I was halfway through the second verse when I realized I was playing alone.':'Piper|The children sing the first verse. We come in when his antlers clear the ridge.')
 case 'baker':return say('Baker|I saw you take that second roll, Rook.','Rook|I left a copper.','Baker|I saw that too. They’re two.')
 case 'aunt':
  if(S.bell||S.mask||S.met)return say('Mrs. Vale|There’s another slice on the sill if you’d like it.')
  if(!S.job)await say('Mrs. Vale|I had your crowns out on the step to dry. I turned around and a great white rat was dragging one down the cellar stairs.','Linn|Did it take the whole thing?','Mrs. Vale|Just the ribbon with your silver bell. There’s a whole lot of them down there, Linn. Can you two get them out before they get into the apples?')
  S.job=true
  if(await choice('Mrs. Vale’s cellar','Take the stairs down beside the press?',['Go down','Later']))return
  await transition(()=>enterRoom(9))
  if(!S.visitedMill){S.visitedMill=true;await say('Rook|One on each side. Pick an aisle.','Linn|If you snag that coat on a nail, you’re mending it yourself.')}
  break
 case 'peddler':return say('Peddler|I walk with the pilgrims as far as Rookfield every year. By Glenfell they’ve usually bought every pair of socks I’ve got.')
 case 'guard':return say('Porter|If you’re walking with us, be at the south gate at first light.')
 case 'singer':return say('Singer|I sing the high part. My dad used to lift me up on his shoulders so the King could hear me.')
 case 'ribbon':return say('Dancer|I’ve tied my mask so tight I can hear my own pulse.')
 case 'market':return say('Garland seller|The little white ones are for the oxen. If they eat the pink ones they get the runs.')
 case 'mill':return say(S.met?'Miller|You saw him turn, didn’t you? All my life he’s walked straight past this bridge.':'Miller|We stop the wheel for the procession. First quiet afternoon I’ve had since the thaw.')
 case 'masks':return say('Dancer|You can tell who’s new. They keep looking down the road. You’ll see him over the hills first.')
 case 'stand':
  if(await choice('The mill bridge','The piper raises his flute. Stay for the procession?',['Stay','Explore']))return
  Field.dir=1;await wait(950)
  await say('Rook|Can you see over my shoulder?','Linn|If you move one antler about an inch to the left.')
  await transition(()=>stillFrame('arrival'))
  for(let i=0;i<5;i++){tone(86,1.6,.14,'sine',0,31);tone(49,.76,.065,'triangle',.19,29);await wait(1850)}
  await say('Linn|Rook. One of his antlers is broken.','Rook|What could have done that?')
  await transition(()=>stillFrame('flowering'));await wait(950)
  await say('Rook|Linn?','Linn|He’s looking at me.')
  await wait(2100);await transition(()=>{stillFrame(null);S.met=true;pinePoints()});await wait(1300)
  await say('Rook|Lin, you can let go of my arm now.','Linn|Did you see him turn his head?','Rook|Yes. I thought he was going to come right down here. Are you all right?','Linn|I think so. Let’s stay a little while.');break
 case 'home':
  if(S.goBack){await transition(()=>enterRoom(11));return packing()}
  if(await choice('Home','Have supper and turn in for the night?',['Go in','Stay out']))return
  stillFrame('dark');await wait(1600)
  await say('A voice in the dark|Go with him.')
  await wait(1200)
  await say('Linn|Rook?','Rook|Mm?','Linn|Did you just say something?','Rook|No. What time is it?')
  await wait(800)
  await say('Linn|Somebody said “Go with him.” And now there’s a sort of thumping. Can you hear it?',
   'Rook|The mill? They started the wheel up again after supper.',
   'Linn|No, the mill’s on the other side of the house. Come here by the window.',
   'Rook|I can’t hear anything, Lin.',
   'Linn|It’s louder out here. I’m going to see where it’s coming from.',
   'Rook|Wait for me. I’ll get the lantern.')
  pulse(.07);await wait(1100)
  await transition(()=>{stillFrame(null);listen('midnight')});break
 case 'vi':return say(S.finished?'Aunt Vi|Safe travels, love.':'Aunt Vi|Your bags are up front with the driver. Are you ready?')
 case 'road':
  if(await choice('South gate','Join the pilgrims walking to Glenfell?',['Set out','Stay in town']))return
  await say('Linn|Here’s the shop key. The blue dresses are ready to hem. I left the measurements on the cutting table.',
   'Aunt Vi|Keep your key. You’ll need it when you come back.',
   S.gift?'Linn|I’ll put it in here with my shears.':'Linn|I will.',
   S.trim==='sword'?'Aunt Vi|Rook, let me see that little sword she stitched.':'Aunt Vi|Rook, let me see that little sun she stitched.',
   'Rook|Here.','Aunt Vi|You’ll have to show me how you turn those corners when you get home.')
  await wait(650)
  await say('Linn|I’ll write from Glenfell.','Aunt Vi|I’ll look for it. Here, let me give you a kiss.')

  S.finished=true;pinePoints();break
 }
}


function hud(){
 refresh();locked=false;foot.onclick=null;foot.style.fontSize=Game.opts.big?'21px':'';Field.busy=false
 $('h2').textContent=S.m?places[S.m]:S.pine?'Pinefield':places[0]+' · '+compass(Watch.target(S.step))
 foot.innerHTML='<b>'+(S.done?'Prologue complete':'On foot')+'</b><p>'+journal()+'</p><small>'+(S.done?'The Gods of Summer · Fallow Harbor':'Tap to walk　·　Hold to steer　·　Menu for supplies')+'</small>'
 if(S.done)btn(foot,'Chapter I · The Flowering',chapter)
 if(S.done||S.finished)btn(foot,'Back to arcade',()=>location.href='../index.html')
 save()
}
function moveTo(m,x,y){
 S.m=m;S.x=x;S.y=y;trail=[];S.dir=m===4?1:3;locate()
 $('h2').textContent=places[m]
}
async function transition(change){
 canvas.style.transition='opacity .52s ease'
 canvas.style.opacity='0'
 await wait(550);change();await wait(90)
 canvas.style.opacity='1';await wait(550)
 canvas.style.transition=''
}
function wait(ms){foot.innerHTML='';return sleep(ms)}

async function encounter(id){
 locked=true;stop()
 if(S.pine){if(S.m>=9)await millEvent(id);else await fair(id);hud();return}
 if(id.startsWith('bed')){
 const i=Number(id[3])
 if(!S.doses[i]){
 S.doses[i]=true;S.treated++;tone(520,.5)
 if(S.treated===1)await say('Orin|A hand under his head. Good. Just a sip at a time.')
 if(S.treated===3)await say('Patient|Is the water still rising?','T|We’re taking you up the hill. I’ll be with you all the way.')
 if(S.treated===6)await say('Orin|That’s the last one. Is that your company on the steps?')
 }
 hud();return
 }
 switch(id){
 case 'south':await say('T|That’s the road back to the fort. Our ferry’s down at the jetty.');break
 case 'wild':
 await battle(Math.random()<.43?1:Math.random()<.6?2:0);break
 case 'flask':addItem('ether');S.flask=true;await say('Oilskin pouch|A sealed ether vial. The label is in a script you don’t recognize.');break
 case 'rope':S.rope=true;addItem('potion');await say('J|This is one of our lines. We’ve doubled back under the beach.','T|Someone’s tied a field dressing to it. Take it.','Supplies|Found a potion.');break
 case 'lost':S.lost=true;await say('T|She’s wearing the same blue coat as the man outside. There’s a little brass number sewn into the collar.','C|Write it down. We’ll need it when we find their families.');break
 case 'tunnel':
 moveTo(4,244,299);await say('J|I can see light through there.','T|Shade our lantern a minute.');break
 case 'descend':
 S.step=9;moveTo(7,40,120);await say('T|The bridge is still above water. There’s the lamp again, on the far side.');break
 case 'laundry':S.laundry=true;await say('T|The washing’s still out. That’s where the water came up to.','C|It’s above my head.');break
 case 'bread':S.bread=true;addItem('potion');await say('T|The oven’s still warm.','Bakery|A first-aid box was bolted to the wall. Found a potion.');break
 case 'ward':
 moveTo(8,244,290);Field.dir=1
 if(!S.visited){S.visited=true;await say('Voice|Over here! Mind the glass.')}
 break
 case 'orin':
 if(!S.asked){
 await say('Doctor|Thank God. Are there any more coming?','C|A company of soldiers, as soon as my runner reaches the harbor. Where are your people?','Doctor|Most of them were in the lower streets when the wall went. I got these six up here before the second wave.','T|Are there any other ways out?','Doctor|Out where?','C|To the shore. We came in from the sea.')
 await wait(950)
 await say('Doctor|I don’t understand. You were outside?','T|What’s your name?','Doctor|Orin. I’m the night surgeon.','C|Orin, we have a way to get you out. Can we move them?','Orin|Once I’ve got something in them for the pain. Both tanks are full of salt water. There’s a covered well on the south quay. It draws from the spring.','T|Give me something to carry it in.')
 S.asked=true
 }else if(!S.water)await say('Orin|The brass pump on the south quay. Fill the blue jug.')
 else if(!S.brewed){
 await say('Orin|Good. Put it up here. How steady are your hands?','T|Steady enough.','Orin|Crush the bark. Pour the water through the cloth. We want the clear part. Leave the grit behind.')
 while(await choice('Orin’s workbench','The bark has settled. Which part do you use?',['Clear liquid','Sediment']))await say('Orin|That’ll make them sick. Let it settle again.')
 await say('Orin|That’s it. Six cups, right up to the blue line. Give it slowly.','T|I’ll take this side. You see to the others.')
 S.brewed=true;S.treated=0;S.doses={}
 Game.s.roster.brann=makeChar('brann',3);Game.s.party=['mira','kael','brann']
 Game.s.lab=null;still().stock={balm:2,cinder:1,tea:0,moon:0,storm:0,mist:0,burst:0}
 await say('Orin joined the party|Orin carries two healing balms and one cinder bomb. Choose Brews on his turn.')
 }else await say('Orin|I’ll come with you. I know the way across the bridge.')
 break
 case 'pump':
 await say('T|The handle’s stiff. Here, put your foot against the base.','C|Try it now.','T|Fresh. We’re in luck.');S.water=true;break
 case 'out':
 if(S.brewed&&S.treated<6){await say('Orin|We still have patients to see to.');break}
 moveTo(7,410,86)
 if(S.brewed&&!S.crews){
  S.crews=true
  await say('J|Commander! We followed the rope. I’ve got twelve men and six stretchers.','C|Good work, Jory. Get them inside. Two to a bed.','J|Watch yourselves on the bridge. There’s something down there cracking the stonework.','Orin|It followed the blood up from the canal. We’ll never get a stretcher past it.')
 }
 break
 case 'gate':
 if(!S.boss){
  await say('T|It’s pulled half the parapet down!','C|Keep it facing me. Go for the joints when it rears up.')
  if(!await battle(3))break
  S.boss=true
 }
 await say('J|The bridge is coming apart!','C|Get the men in line. I can hold the span if they cross together. Tallis, take them through.','T|And you?','C|I’ll be right behind you.')
 while(!await braceBridge())await say('T|Back a step! Wait for his signal.')
 S.evacuating=true;Game.s.party=['kael','brann'];trail=[]
 await say('Tallis takes command|Scout the west stairs. Signal Jory when the way is clear.','Orin|My instruments. I left them by the west wall in the ward.','T|Can you work without them?','Orin|I can keep these six alive. After that… I don’t know.')
 break
 case 'case':
 S.case=true;await say('Orin|My mother made these. Every handle has her name on it.','T|Put the strap over your head. You’ll need both hands on the way back.');break
 case 'cross':
 if(!S.case&&await choice('The western landing','Leave Orin’s instruments behind?',['Give the signal','Go back']))break
 await say('T|Jory! The stairs are clear. Send them across in pairs.','J|First two away!')
 S.span=clock
 await wait(3500)
 await say('J|Four across. One more pair to go.','Orin|The man in the blue shirt has a broken shoulder. Keep him level.')
 S.lastPair=clock
 await wait(3800)
 S.span=S.lastPair=null;S.across=true
 await say('J|Six. All six are on the stairs!','T|Commander! Now!')
 await wait(900)
 Game.s.party=['kael','brann','mira']
 await transition(()=>{moveTo(5,246,298);Field.dir=1})
 await say('C|Keep climbing. I’ll bring up the rear.','Orin|Wait. From here I can see my house.')
 await wait(1800)
 await say('Orin|The one with the blue door. Just past the bakery. Mum used to send me down for a loaf before the bell rang.')
 S.quiet=true;air?.gain.setTargetAtTime(.001,ac.currentTime,.3)
 tone(76,.57,.20,'sine',0,35);tone(62,.4,.15,'sine',.36,32)
 await wait(2150)
 tone(63,.7,.11,'sine',0,31);tone(53,.44,.055,'sine',.53,29)
 await wait(3300)
 await say('Orin|Did you feel that?','T|The shaking stopped.','Orin|That was his heartbeat. Put your hand here, against the wall.')
 await wait(2300)
 await say('Orin|When I was little I’d press my ear to it at night. I could hear it through the pillow.','Orin|I’ve never heard it stop.')
 await wait(1700)
 await say('T|I’ll wait with you.')
 S.farewell=true;break
 case 'leave':
 await say('Orin|All right. Help me up.')
 await transition(()=>{moveTo(4,424,72);Field.dir=2;S.returning=true})
 await say('J|The ropes are still good. Follow the lamps down to the breach.')
 S.returning=true;break
 case 'breach':
 await say('T|I can smell the sea again.','Orin|Is that what that is?')
 await transition(()=>{S.ashore=true;S.step=10;moveTo(3,220,201);Game.s.party=['kael','brann']})
 break

 case 'splinter':
 await say('Orin|There’s something stuck in the edge of the cut. Hold the light here.')
 S.shard=true;await wait(2100)
 await say('T|It looks like bone. Look at those little threads of gold.','Orin|This piece came away in my hand.','T|Keep it. I’ll need help with the rest.')
 await transition(()=>{S.shard=false;moveTo(1,198,226);S.see=true;S.outside=true;Game.s.party=['mira','kael','brann']})
 await wait(1350)
 await say('Orin|What’s that above us?','J|The sky.','Orin|Where does it end?')
 await wait(1300)
 await say('J|Here. Sit down with me. You don’t have to look up.','T|Sir. We pulled this out of the wound. I wrapped it in sailcloth.','C|How deep was it?','T|It went clean through to the street.','C|Take it to my quarters. I’ll be along in a minute.')
 S.seaward=true;Game.s.party=['mira'];Field.dir=0;await wait(2600)
 S.final=S.done=true;S.step=11;Game.s.party=['mira','kael','sera'];save();await wait(2500);break

 case 'porter':await say('Dockhand|The pay wagon? Under the tarpaulin. Your men have been standing in the rain for an hour.');break
 case 'keeper':await say('Innkeeper|We can put the men up in the loft. Bring the wet things down to the kitchen.');break
 case 'vendor':await say('Net maker|The pilot sent his boy for another anchor this afternoon. Never a good sign.');break
 case 'pilot':
 if(S.step){await say('P|I’ll send a boy round the inn if the wind changes.');break}
 await say('P|You can tell the paymaster yourself. I’m not taking a flat-bottomed ferry round that point tonight.','C|What about first light?','P|If the wind comes round. You can leave the wagon on the pier. I’ll have a man sit with it.','T|I’ll change the guard at midnight. That gives us three hours.','J|Edda’s still serving. I can smell it from here.')
 S.step=1;break
 case 'bell':
 await say('At the little shrine|Dozens of little boats carved from driftwood. Each bears a name and a date.','T|You leave one for Leviathan the first time you come home safe. My father carved mine.');break
 case 'fish':
 if(!S.fish){await say('Fishmonger|Taking the morning boat? You’ll want some ginger. The crossing’s rough in a south wind.','J|I’ll take his too. He says he doesn’t get sick.','In the satchel|Ginger potion. Restores 150 HP.');S.fish=true;addItem('potion')}
 else await say('Fishmonger|Little sips, mind.');break
 case 'soup':
 if(S.step!==1){await say(S.step?'E|I’ve got blankets. Bring them here if you find them.':'E|Find out if you’re sailing first. Last time I sent my bowls on that ferry I didn’t see them again for a month.');break}
 let order=await choice('Edda','Three bowls? I’ve got fish stew and I’ve got mussels.',['Stew','Mussels'])
 await say(order?'E|Take a heel of bread each. Best part’s the broth.':'E|Watch out for bones. The lad who usually picks them out got married this morning.','T|I thought I knew you from somewhere. You used to have a little cart up by the fort.','E|You were the one who’d come by with a tin pot just as I was closing!')
 S.step=3;signal=clock;for(let i=0;i<3;i++)tone(736,1,.12,'sine',i*.4)
 await wait(1700)
 await say('M|Commander! Is there a commander here?','C|Here. What’s happened?','M|Something came ashore on East Beach. The wave went right over the sea wall. Two boats went with it. My husband was aboard one of them.','C|How many men?','M|Five. We heard shouting, then we lost sight of them. Please, we need help.','C|Tallis, bring the long rope. Jory, have the guard follow us with lanterns and blankets.','T|We can get down by the fish market. This way.')
 break
 case 'mara':await say('M|His boat’s the Grebe. Green stripe on the bow. His name’s Hal.');break
 case 'east':
 if(!S.m){if(S.step<3){await say('T|That way leads to the beach. '+journal());break}S.step=3;moveTo(1,18,217);await say('J|Watch your step. The whole bank’s come down.','T|Where’s the point light? We ought to see it from here.')}
 else if(S.m===1){moveTo(2,19,211);await say('T|That’s the last of the harbor lights behind us. We’ve walked the length of Fallow twice.','J|There’s someone under there! I can hear him.')}
 else if(S.m===2){
 if(!S.line){await say('T|Wait. I can still hear those men back under the fin.');break}
 S.step=5;moveTo(3,16,224)
 }else if(S.m===3){
 S.step=6;moveTo(6,220,300);await wait(1100)
 await say('J|I can feel it in my feet.','T|His heart. He’s still alive.','C|Tie the rope off here. Leave it for the men coming after us.')
 }else if(S.m===4){moveTo(5,62,296);Field.dir=3;await wait(600)}
 break
 case 'boat':await say('J|The name’s been scraped off. No one underneath.','T|Look up the beach. See where the keel dragged?');break
 case 'reveal':
 Field.dir=1;await say('J|Is that the cliff?','T|There was open water here this morning.')
 await wait(850);S.see=true;thunder();await wait(2600)
 await say('T|Oh, merciful Father.','J|Leviathan.','C|Tallis, what happened to him?','T|I don’t know. I’ve seen him out beyond the islands in every storm since I was a girl. I’ve never seen him come in.','J|His eye moved. Sir, he’s looking at us.','C|Get the lantern up. We need to see how far he’s come ashore.')
 S.step=4;break
 case 'eye':await say('T|My father used to take me out to see him sound. For a minute you’d have the whole boat in his shadow.');break
 case 'wreck':
 if(!S.wreck){S.wreck=true;addItem('potion');await say('J|Green paint on the bow. The Grebe.','T|The locker’s still shut. There’s a dry medical kit in here.','Recovered|One potion.')}
 else await say('J|This boat’s broken clear in two.');break
 case 'fin':
 if(S.line){await say('Hal|We’re all here. Go on, we’ve got the rope.');break}
 await say('Hal|Over here! We’ve got a man with a broken leg. We can’t get him over the rocks.','C|How many of you are there?','Hal|Five. Both crews. Is Mara all right?','C|She sent us. Tallis, get that rope across.')
 await rescue()
 S.line=true
 await say('T|All five across. The harbor guard have them.','Hal|Commander, you should see what’s round that bend before you go back. There’s blood running into the sea. Enough to turn the whole bay red.')
 break
 case 'horror':
 S.heard=true;Field.dir=1;thunder();await wait(1800)
 await say('T|That’s a wound.','J|How could anything cut that deep?','T|Who would do this to him? Who would try to kill a god?','C|Look at the water.','J|They’re drinking it. God help us, they’re tearing pieces off him.','T|There! In the cut, just above the stream. I saw fingers.','C|Get those things away from him!')
 break
 case 'fight':
 if(!S.heard){locked=false;return encounter('horror')}
 await battle(0);break
 case 'body':
 await say('T|I’ve got his wrist. Jory, help me turn him. Easy.','J|Is he breathing?')
 await wait(1100)
 await say('T|No.','C|One of the fishermen?','T|They’re all accounted for. Look at his clothes. Those are house slippers.','J|Commander. There’s another one, farther in.','C|Are there people inside him?','T|Give me the lantern. I’m going in.')
 S.body=true;break
 case 'dead':

 S.checked=true;await say('T|He’s gone too. Look at his hand.','J|Keys?','T|Six of them. All different.');break
 case 'cloth':
 S.woman=true;await say('C|Can you hear me?','T|She’s cold. Help me get her up out of the water.','J|That light up ahead. That isn’t one of ours, is it?');break
 case 'rail':

 if(!S.checked&&!S.woman){await say('T|We need to check those people behind us first. One of them might still be alive.');break}
 S.stairTime=clock;Field.dir=3;await wait(1300)
 await say('J|Lieutenant? Come here.','T|What have you found?','J|I thought it was another row of teeth. Look at the edges.')
 await wait(850)
 await say('T|Those are stairs.','C|Stone steps? In here?','T|There’s a brass handrail. Somebody’s bolted it straight into the bone.')
 await wait(1100)
 await say('J|Feel the top. It’s worn right through the brass.','T|How many hands would it take to do that?','C|Put your light out, Jory.')
 await wait(1200)
 await say('J|That lamp up there…','C|Somebody lit it. Come on.')
 S.stairTime=null
 S.door=true;S.step=7;break
 case 'look':
 Field.dir=1;signal=clock;S.view=true
 await wait(4900)
 await say('J|Oh…')
 await wait(1800)
 await say('T|All my life. We sailed right alongside him.','T|There were people in there. All that time.','J|I thought those were steps. They’re rooftops.','C|How many people live here?','T|Hundreds, at least. Look at the far bank. The water’s up to the second floor.','J|It’s coming through the gap under the bridge. The whole lower town’s under water.','C|Jory, back to the harbor. Wake the whole garrison. Send every surgeon they have.','J|Sir, look. Across the bridge. Someone’s flashing a lamp.')
 S.lamp=true;await wait(2400)
 await say('C|Answer them, Tallis. Let them know we’re coming.')
 S.step=8;Game.s.party=Game.s.party.filter(id=>id!=='sera');trail=[];break
 }
 hud()
}
async function rescue(){
 let pick=await choice('On the rocks','A channel cuts the crews off. Hal has a length of line. Where do you want it?',['Across the open surf','Behind the fin'])
 if(!pick){await say('T|Too much current! Come round behind the fin. The water’s quiet there.')}
 await say('C|Hal, tie your line to ours. Pull it across and secure it. We’ll take the stretcher first.')
 for(let i=0;i<3;){
 let f=await choice('The stretcher  ·  '+i+' / 3',i===1?'A swell breaks over the rocks. The stretcher starts to tip.':i===2?'The water drains away. The guard have the far end.':'Hal raises his arm. The line goes taut.', ['Haul','Steady'])
 if(f!==+(i===1)){await say(i===1?'T|Hold him level! Wait for the wave to pass.':'T|It’s clear. Pull together on three!');continue}
 S.pulling=++i;tone(295+i*90,.48,.07);await wait(480)
 }
 S.pulling=0
}
async function runBattle(index){
 save()
 const fieldVolume=main?.gain.value
 if(main)main.gain.value=0
 try{
  Watch.show(canvas,images)
  return await Watch.fight(index,false,S.m>=4)
 }finally{
  if(main)main.gain.value=fieldVolume
  Watch.hide(S);resize()
 }
}
async function battle(index){
 if(await runBattle(index)!=='win'){
  await say('T|Back! Give us room to regroup. We can try again when you’re ready.');return
 }
 if(!index&&S.m===3)S.crabs=true
 if(index===0&&S.m===3)await say('J|They’re scattering!','T|Quick, help me get him out.')
 return true
}
// The art coordinates describe scenery only. Bake them into standard Field maps once.
const maps={}
function mapFor(m){
 if(maps[m])return maps[m]
 if(m>=9)return maps[m]=room(m)
 const rows=m===7?lampRows:Array.from({length:20},(_,y)=>Array.from({length:30},(_,x)=>{
  for(let i=2;i<16;i+=4)for(let j=2;j<16;j+=4)if(ok(x*16+i,y*16+j))return '.'
  return '#'
 }).join(''))
 const map={id:'fallow'+m,name:places[m],depths:true,fallow:true,rows,leg:{'.':{walk:true,tile:'floor'},'#':{walk:false,tile:'void'}},objs:[],npcs:[],chests:{},links:{}}
 return maps[m]=map
}
function tile(x,y){
 let best=Infinity,pos
 Field.map.rows.forEach((r,b)=>{for(let a=0;a<r.length;a++){
  if(!Field.cell(a,b)?.walk)continue
  const d=dist(a*16+8,b*16+8,x,y)
  if(d<best){best=d;pos=[a,b]}
 }})
 return pos
}
function refresh(){
 if(!S.m)return
 Field.map.npcs=[]
 if(S.m>=9){
  Field.map.objs=targets().map(([id,x,y])=>({id,x,y}))
  if(S.m===12||S.m===13){
   const inn=S.m===12
   Field.map.npcs.push({id:inn?'hostess':'smith',x:inn?16:7,y:inn?9:6,spr:{folk:inn?'keeper':'porter'},dir:0,still:true})
  }
  return
 }
 Field.map.objs=points().map(p=>{
  const [x,y]=tile(p.x,p.y)
  if(p.id==='orin'){
   Field.map.npcs.push({...p,x,y,spr:DB.CHARS.brann.spr,still:true,dir:0})
   return null
  }
  return {...p,x,y}
 }).filter(Boolean)
}
function locate(){
 const map=Field.map=mapFor(S.m),[x,y]=tile(S.x,S.y)
 const tr=[]
 for(const [dx,dy] of [[-1,0],[1,0],[0,1],[0,-1]]){
  if(!Field.blocked(x+dx,y+dy)&&!Field.blocked(x+dx*2,y+dy*2)){
   tr.push([x+dx,y+dy,3],[x+dx*2,y+dy*2,3]);break
  }
 }
 Object.assign(Field,{px:x,py:y,from:null,moveT:0,trail:tr,path:[],pending:null,badTap:null,dir:S.dir??3})
 S.x=x*16+8;S.y=y*16+8
 refresh()
}
function arrive(){
 S.x=Field.px*16+8;S.y=Field.py*16+8;S.dir=Field.dir
 if(S.m===1&&!S.see&&S.x>=193)return 'reveal'
 if(S.m===3&&!S.ashore&&!S.heard&&S.x>=103)return 'horror'
 if(wander(16))return 'wild'
 if(!Field.path.length&&!Field.pending)save()
}
let queued
function stop(){
 Field.path=[];Field.pending=null;drag=null
}
function controls(){
 const townArrival=Field.arrive
 Field.interact=p=>{queued=p.npc?.id||p.obj?.id}
 Field.arrive=function(){
  if(S.pine&&!S.m){S.px=this.px;S.py=this.py;if(S.listening)listenStep();if(!this.path.length)save();return}
  if(!S.m)return townArrival.call(this)
  queued=arrive()
 }
 if(S.m)locate()
}
canvas.onpointerdown=e=>{
 if(locked||opening||drag)return
 drag={e,start:clock};canvas.setPointerCapture(e.pointerId)
 Watch.tap(e.offsetX,e.offsetY,false)
}
canvas.onpointermove=e=>{if(drag)drag.e=e}
canvas.onpointerup=canvas.onpointercancel=()=>{
 if(drag&&clock-drag.start>.31&&!Field.pending)Field.path=[]
 drag=null
}
addEventListener('keyup',e=>{if(Field.keys)delete Field.keys[e.key]})
addEventListener('blur',()=>{Field.keys={};drag=null})
addEventListener('keydown',e=>{
 if(host.hidden||opening)return
 if(e.key.startsWith('Arrow')&&!locked){e.preventDefault();Field.keys??={};Field.keys[e.key]=true}
 if(e.key==='Enter'||e.key===' '){
  if(dialogue){e.preventDefault();foot.click();return}
  if(!locked){
   const p=[...Field.npcs(),...Field.map.objs].find(p=>Math.abs(p.x-Field.px)+Math.abs(p.y-Field.py)<=1)
   if(p)encounter(p.id)
  }
 }
})

function glow(x,y,r,col){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function drawPerson(id,x,y,d=0,moving=false,fallen=false){
 let pose=moving?[1,0,2,0][Math.floor(clock*9)%4]:0,a=ValeArt.hero(id,d,pose,null,clock),size=30
 c.save();c.translate(Math.round(x),Math.round(y));c.imageSmoothingEnabled=false
 c.fillStyle='#07091696';c.beginPath();c.ellipse(0,0,9,2.6,0,0,7);c.fill()
 if(fallen){c.translate(12,-6);c.rotate(-1.37)}
 else if(S.m<4){c.save();c.scale(1,-.52);c.globalAlpha=.21;c.drawImage(a,-size/3,-size,size*2/3,size);c.restore()}
 c.drawImage(a,-Math.round(size/3),-size,Math.round(size*2/3),size)
 if(id==='captain'&&S.step>=3&&!fallen){
 c.fillStyle='#ffe689';c.fillRect(d===2?-9:7,-11,3,5);glow(d===2?-8:8,-9,29,'#ffac4377')
 }
 c.restore()
}
function marker(x,y,col,exit=false){
 y+=2*Math.sin(clock*3)
 c.save();c.translate(x,y);glow(0,0,11,col+'a4');c.strokeStyle='#16112a';c.lineWidth=1
 c.fillStyle=col;c.beginPath()
 if(exit){if(S.m===3||S.m===4)c.rotate(-1.57);c.moveTo(-5,-7);c.lineTo(4,0);c.lineTo(-5,7);c.lineTo(-2,0)}
 else{c.moveTo(0,-5);c.lineTo(3,0);c.lineTo(0,5);c.lineTo(-3,0)}
 c.closePath();c.stroke();c.fill();c.restore()
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
// Reuse the dungeon background pass. Field draws all walking actors over it.
const baseCam=Field.cam,baseVault=VaultArt.draw
function view(){return S.view?clamp((clock-signal)/4,0,1):0}
function shot(){
 return locked&&(S.stairTime||S.seaward||S.final||S.m===5||S.m===1&&S.see&&S.step===3||S.m===3&&S.heard&&!S.crabs)
}
Field.cam=function(){
 const cam=baseCam.call(this)
 if(!this.map.fallow)return cam
 const s=this.S,w=this.vw/s,h=this.vh/s
 let x=cam.x/s,y=cam.y/s
 if(S.span){x=232-w/2;y=174-h/2}
 if(shot()){
  if(S.m===1){x=238-w/2;y=137-h/2}
  if(S.m===3){x=180-w/2;y=149-h/2}
  if(S.m===5){x=S.x-w/2;y=267-view()*115-h/2}
  if(S.stairTime){const k=clamp((clock-S.stairTime)/1.2,0,1);x+=(398-w/2-x)*k;y+=(67-h/2-y)*k}
  if(S.seaward)y=265-h/2
 }
 return {x:clamp(x,0,480-w)*s,y:clamp(y,0,320-h)*s}
}
VaultArt.draw=function(ctx,map,T,ox,oy,t){
 if(!map.fallow)return baseVault.call(this,ctx,map,T,ox,oy,t)
 X=ox/Field.S;Y=oy/Field.S;W=Field.vw/Field.S;H=Field.vh/Field.S
 c.save();transform();paint(S.m,clock,view());c.restore()
}
function transform(){
 c.setTransform(canvas.width/W,0,0,canvas.height/H,-X*canvas.width/W,-Y*canvas.height/H)
}
function lantern(w,h){
 if(S.pine&&!S.m&&(S.listening==='midnight'||S.goBack)){
  const cam=Field.cam(),t=Field.S*16
  c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  glow((Field.rx+.5)*t-cam.x,(Field.ry+.25)*t-cam.y,t*(2.2+.04*Math.sin(clock*9)),'#ffd27955')
  c.restore()
 }
}
function draw(dt){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 if(plate){illustration();return}
 if(opening){
  H=Math.min(320,480*h/w);W=H*w/h;X=(480-W)/2;Y=(320-H)/2
  transform();paint(0,clock,0);return
 }
 if(drag&&!locked&&clock-drag.start>.31)Watch.tap(drag.e.offsetX,drag.e.offsetY,true)
 // Scale is device-dependent only. Cinematic framing ends before input resumes.
 Field.forceS=Math.max(1.5,Math.round(w/106)/2,h/(Field.map.rows.length*16),w/(Field.map.rows[0].length*16))
 if(S.m>=9)Field.forceS=Math.max(1.5,Math.min(3,Math.round(w/100)/2))
 if(shot()){
  const k=clamp((clock-S.stairTime)/1.2,0,1)
  const height=S.final?300:S.seaward?148:S.stairTime?244-116*k:S.m===5?172+view()*148:285
  Field.forceS=Math.max(h/height,w/480)
 }
 Watch.field(c,canvas,dt,S,locked)
 lantern(w,h)
 if(S.m){
  if(S.m>=9){
   const cam=Field.cam()
   X=cam.x/Field.S;Y=cam.y/Field.S;W=w/Field.S;H=h/Field.S
  }
  c.save();transform();overlay(S.m,clock);c.restore()
 }else if(!locked){
  const title=S.pine?(S.finished?'The road to Glenfell':S.night?'Pinefield · Dawn':S.listening==='midnight'||S.goBack?'Pinefield · Midnight':S.met?'Pinefield · Dusk':'Pinefield · The Flowering'):places[0]+' · '+compass(Watch.target(S.step))
  if($('h2').textContent!==title)$('h2').textContent=title
  const cam=Field.cam()
  X=cam.x/Field.S;Y=cam.y/Field.S;W=w/Field.S;H=h/Field.S
  c.save();transform();markers(0);c.restore()
 }
 if(queued){const id=queued;queued=null;encounter(id)}
}
function paint(m,t,view){

 c.imageSmoothingEnabled=true
 if(m===7){
  c.drawImage(images.street,0,0,images.street.width,12,0,0,480,6)
  c.drawImage(images.street,0,6,480,320)
 }else c.drawImage(images[names[m]],0,0,480,320)
 if(m===1&&!S.see){
 let g=c.createLinearGradient(0,90,0,254);g.addColorStop(0,'#030917fc');g.addColorStop(.5,'#050c19ed');g.addColorStop(1,'#08112a40');c.fillStyle=g;c.fillRect(0,0,480,320)
 }
 if(m===1&&S.see&&!S.ashore){glow(267,87,14+Math.sin(t*2)*3,'#a3ecffac');glow(226,115,22,'#ffb1304b')}
 if(m===4)glow(264,181,245,'#65071e'+Math.floor(59+Math.sin(t*4)*22).toString(16))
 if(m<=3){
 c.fillStyle='#c0f1ff66'
 for(let j=0;j<160;j++){
 let x=(j*133.1+t*2)%480,y=(m===0?268:282)+(j*19.71)%47+3*Math.sin(t*2+j)
 if(m===0&&x<306)continue
 c.globalAlpha=.6+.4*Math.sin(t*3+j);c.fillRect(x,y,1+j%7,.6)
 }
 c.globalAlpha=1
 }
 if(m===0){
 for(let [x,y] of [[58,143],[99,137],[283,84],[180,257],[318,79],[392,158]])glow(x,y,22+Math.sin(t*4+x)*3,'#ffc34b5a')
 for(let j=0;j<20;j++){
 let z=(j*7+t*6)%28;c.fillStyle='#ffe9d11a';c.beginPath();c.arc(59+Math.sin(t+j)*z*.34,157-z,2+z*.09,0,7);c.fill()
 }
 }
 if(m===3){
 for(let j=0;j<28;j++){c.fillStyle='#ff675773';c.fillRect(174+j%5*3,144+(j*7+t*28)%32,.6,3)}
 if(!S.body)drawPerson('keeper',232,170,1,false,true)
 if(!S.crabs)Detail.shore(c,t)
 }
 if(m>=6)dungeonArt(m,t)
 if(m===5&&S.view){
  const water=c.createLinearGradient(0,186,0,258)
  water.addColorStop(0,'#10365400');water.addColorStop(.6,'#194667cb');water.addColorStop(1,'#153553f0')
  c.beginPath();c.moveTo(72,178);c.lineTo(235,206);c.lineTo(383,172);c.lineTo(374,218);c.lineTo(304,268);c.lineTo(238,263);c.lineTo(147,213);c.closePath()
  c.save();c.clip();c.fillStyle=water;c.fillRect(0,172,480,110)
  for(let k=0;k<145;k++){c.fillStyle=k%5?'#8bb3be40':'#c5e0ee75';c.fillRect(70+(k*47+t*6)%340,205+(k*13.7)%66,3+k%12,.7)}
  c.restore()
 }
 if(m===4&&!S.returning){drawPerson('vendor',244,212,0,false,true);drawPerson('keeper',128,114,0,false,true);glow(384,49,27,'#ff9f3977')}
 if(m===5&&view<1){let f=c.createLinearGradient(0,110,0,281);f.addColorStop(0,'#020a16');f.addColorStop(.82,'#031022df');f.addColorStop(1,'#04102400');c.globalAlpha=1-view;c.fillStyle=f;c.fillRect(0,0,480,286);c.globalAlpha=1}
 if(m===5&&S.lamp&&Math.sin(t*5)>.15){glow(270,177,17,'#ffc14ef0');c.fillStyle='#fff';c.fillRect(269,176,2,2)}
 if(S.line&&m===2||m===2&&S.pulling){
 c.strokeStyle='#ffd595';c.lineWidth=1;c.beginPath();c.moveTo(33,214);c.lineTo(93,161);c.stroke()
 if(S.pulling){let u=92-S.pulling*17,v=166+S.pulling*14;drawPerson('fish',u,v,0,false,true)}
 }
 if(m===2&&!S.line&&!S.pulling){drawPerson('fish',90,165);drawPerson('porter',70,171)}
 if(m===7)crossing()
}
function markers(m){
 const goal=objectiveId()||[S.step===0?'pilot':S.step===1?'soup':'east',S.see?'east':null,S.line?'east':'fin',S.crabs?S.body?'east':'body':'fight',S.door?'east':S.checked||S.woman?'rail':'dead'][m]
 for(const p of [...Field.npcs(),...Field.map.objs]){
  if(!m&&S.pine&&p.id==='pull'&&Math.abs(p.x-Field.px)+Math.abs(p.y-Field.py)>5)continue
  if(!m&&p.id==='east'&&S.step<3)continue
  const x=p.x*16+8,y=p.y*16-(p.spr?19:['west','eastPack','nest','scouts'].includes(p.id)?13:0),key=p.id===goal
  if(key&&(x<X+5||x>X+W-5||y<Y+5||y>Y+H-5)){
   const a=clamp(x,X+11,X+W-11),b=clamp(y,Y+12,Y+H-12)
   c.save();c.translate(a,b);c.rotate(Math.atan2(y-b,x-a));glow(0,0,12,'#110f1be0');c.fillStyle='#ffe190';c.font='bold 17px sans-serif';c.fillText('›',-4,5);c.restore()
  }else marker(x,y,key?'#ffdb74':'#b0f7ff',p.id==='east')
 }
}
function overlay(m,t){
 if(!locked)markers(m)
 if(m<4&&!S.final){
 c.strokeStyle='#cdeaff49';c.lineWidth=.48;c.beginPath()
 for(let i=0;i<(m?340:135);i++){let x=(i*97.14+480-t*41%480)%480,y=(i*71.8+t*(145+i%45))%320
 c.moveTo(x,y);c.lineTo(x-1.8,y+6)}
 c.stroke()
 if(t-bolt<.46){c.fillStyle='rgba(194,220,255,'+(.7*Math.exp(-(t-bolt)*7))+')';c.fillRect(0,0,480,320)}
 }
 coda()
}
function frame(ms){
 let dt=Math.min(.06,(ms-last)/1000);last=ms;clock=ms/1000
 if(!host.hidden)draw(dt)
 requestAnimationFrame(frame)
}
function resize(){
 let r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1)
 canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)
}
function begin(state){
 audio();opening=false;$('aside').hidden=true;$('header').hidden=foot.hidden=false;S=state||init();resize()
 if(S.listening==='midnight'){
  S.foundRook=true;S.atGate=false;S.partyData.party=['sera','kael']
 }
 if(S.pine&&S.tileRooms!==2){
  if(entryTiles[S.m]){
   const [x,y]=entryTiles[S.m]
   S.x=x*16+8;S.y=y*16+8
  }
  S.tileRooms=2
 }
 Watch.start(S,id=>{queued=id});controls()
 if(S.done&&!S.final){S.heard=S.body=S.crabs=S.see=true;S.done=false;S.view=true;S.step=8;Game.s.party=['mira','kael'];moveTo(5,244,295)}
 if(S.pine){Game.s.map='monastery';if(!S.m)pineMap();else $('header b').textContent='The Gods of Summer'}
 if(S.view)signal=-10
 hud()
}
// Review runs in a separate document. Never start a save or advance a quest.
function* proofSheets(){
 clock=12;opening=false;locked=true
 S=init();Watch.start(S,()=>{})
 Field.cam=()=>({x:0,y:0})
 const tiles=new Map()
 function sheet(group,name,shared=false){
  const m=Field.map,w=m.rows[0].length,h=m.rows.length
  canvas.width=w*32;canvas.height=h*32
  Field.forceS=2;Field.t=2
  const viewport={clientWidth:canvas.width,clientHeight:canvas.height,width:canvas.width,height:canvas.height}
  if(shared)drawField.call(Field,c,canvas.width,canvas.height,0)
  else {Watch.field(c,viewport,0,S,true);lantern(canvas.width,canvas.height)}
  const open=[]
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const cell=Field.cell(x,y)
   if(cell?.walk)open.push([x,y])
   if(cell&&!m.fallow&&!m.depths)tiles.set(cell.tile,1)
  }
  return {group,name,source:canvas,grid:{open,w,h}}
 }
 yield sheet('Prologue',places[0])
 for(let m=1;m<=8;m++){
  S.m=m;S.view=m===5;S.see=m===1;S.x=80;S.y=230
  locate()
  yield sheet('Prologue',places[m])
 }
 S={...init(),pine:true};Watch.start(S,()=>{});newGame();joinChar('kael');Watch.bind(true);Game.s.map='monastery'
 for(const m of [11,12,13,9,10]){
  enterRoom(m)
  yield sheet('Pinefield',places[m])
 }
 S.m=0
 for(const [name,flags] of [['Flowering',{mask:true}],['After the procession',{met:true}],['Midnight',{listening:'midnight',foundRook:true}],['Dawn',{night:true,listening:null}]]){
  Object.assign(S,flags);pineMap()
  yield sheet('Pinefield',name)
 }
 for(const t of [1.5,3.5,5.5,7.5,10.5]){
  canvas.width=640;canvas.height=960;procession(t,640,960)
  yield {group:'Procession',name:'Ridge · '+t+' s',source:canvas}
 }
 yield {group:'Procession',name:'The King turns',source:images.flowering}
 S=init();Watch.start(S,()=>{})
 for(const [id,m] of Object.entries(MAPS)){
  if(['town','monastery'].includes(id))continue
  Object.assign(Field,{map:m,px:-5,py:-5,trail:[],from:null,busy:true})
  yield sheet('Shared maps',id,true)
 }
 const actors=[...new Set(['linn','rook','captain','tallis','jory','brann','pilot','soup','fish','bell','mara','porter','keeper','vendor',...festival.map(v=>v[3])])]
 for(const id of actors){
  canvas.width=384;canvas.height=144;c.imageSmoothingEnabled=false
  for(let d=0;d<4;d++)c.drawImage(ValeArt.hero(id,d,0,null,0),96*d,0,96,144)
  yield {group:'Cast',name:id,source:canvas}
 }
 for(const id of ['mill0','mill1','mill2','mill3','shell','eel','crab']){
  yield {group:'Enemies',name:id,source:GFX.monster(id,null,256)}
 }
 for(const tile of tiles.keys()){
  const source=GFX.tile(tile,0,0)
  if(source)yield {group:'Tiles',name:tile,source}
 }
 for(const [name,source] of Object.entries(images))yield {group:'Artwork',name,source}
}
async function review(){
 host.hidden=true
 const el=document.createElement('div')
 document.title='Map & art review · The Gods of Summer'
 document.body.append(el)
 const page=el.attachShadow({mode:'open'})
 page.innerHTML=`<style>
 :host{position:fixed;inset:0;z-index:99999;background:#11151c;color:#faf0d7;overflow:auto;touch-action:auto;user-select:text;font:16px system-ui;text-align:left;color-scheme:dark}
 *{box-sizing:border-box;touch-action:auto}
 main,header{max-width:1700px;margin:auto;padding:18px 3vw}
 header{position:sticky;top:0;background:#11151cf7;border-bottom:1px solid #38404e;z-index:1;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
 h1{font:24px Georgia;margin:0 auto 0 0}a,button,select{color:#efd291;font:inherit;cursor:pointer}
 button,select{background:#202939;border:1px solid #485366;padding:6px;border-radius:5px}
 p,small{color:#b1bfd1}h2{font:28px Georgia;border-top:1px solid #465060;padding-top:18px}
 section{display:grid;grid-template-columns:repeat(var(--cols,2),minmax(0,1fr));gap:24px}
 section.mini{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
 section.tiles{grid-template-columns:repeat(auto-fill,minmax(108px,1fr))}
 figure{margin:0;min-width:0}figcaption{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:10px}
 figcaption a{font-size:13px;margin-left:auto}img{width:100%;display:block;background:#1a202c;cursor:zoom-in}
 .pic{position:relative}.pic canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none}
 .paths canvas{display:block}.mini img,.tiles img{image-rendering:pixelated}
 dialog{max-width:100vw;max-height:100dvh;padding:0;border:0;background:#11151c;overflow:auto}
 dialog img{width:auto;max-width:none;cursor:zoom-out}dialog button{position:sticky;top:0;left:0}
 @media(max-width:750px){section{grid-template-columns:1fr}header{position:static}}
 </style><header><a href="?">← Game</a><h1>The Gods of Summer · Art review</h1>
 <select aria-label="Collection"><option>All</option></select><button>One column</button><label><input type="checkbox"> Walkable tiles</label></header>
 <main><p>Full maps and art from this build. Shared maps are engine references outside the playable route. Select an image for actual pixels. Downloads exclude the walkability overlay.</p><small>Rendering…</small></main><dialog><button>Close ×</button><img></dialog>`
 const q=k=>page.querySelector(k),main=q('main'),menu=q('select'),dialog=q('dialog')
 const sections=new Map()
 q('input').onchange=e=>main.classList.toggle('paths',e.target.checked)
 q('header button').onclick=e=>{const one=e.target.textContent==='One column';main.style.setProperty('--cols',one?1:2);e.target.textContent=one?'Two columns':'One column'}
 menu.onchange=()=>{for(const [k,v] of sections)v.parentNode.hidden=menu.value!=='All'&&menu.value!==k;el.scrollTop=0}
 dialog.onclick=()=>dialog.close()
 let count=0
 async function add({group,name,grid,source}){
  if(!sections.has(group)){
   const box=document.createElement('div')
   box.innerHTML='<h2></h2><section></section>';box.firstChild.textContent=group
   const sec=box.lastChild
   sec.className=group==='Tiles'?'tiles':['Cast','Enemies'].includes(group)?'mini':''
   sections.set(group,sec);menu.add(new Option(group));main.append(box)
   box.hidden=menu.value!=='All'&&menu.value!==group
  }
  const fig=document.createElement('figure')
  fig.innerHTML='<figcaption><b></b><small></small><a>Save PNG</a></figcaption><div class="pic"><img loading="lazy"></div>'
  fig.querySelector('b').textContent=name
  const link=fig.querySelector('a'),img=fig.querySelector('img')
  if(!source.toBlob){canvas.width=source.width;canvas.height=source.height;c.drawImage(source,0,0);source=canvas}
  const url=URL.createObjectURL(await new Promise(done=>source.toBlob(done)))
  link.download=group+' - '+name+'.png';img.src=link.href=url;img.alt=name
  img.onclick=()=>{q('dialog img').src=url;dialog.showModal();dialog.scrollTo(0,0)}
  fig.querySelector('small').textContent=grid?grid.w+' × '+grid.h+' tiles':source.width+' × '+source.height
  if(grid){
   const mask=document.createElement('canvas');mask.width=grid.w*16;mask.height=grid.h*16
   const g=mask.getContext('2d');g.fillStyle='#41ffb86b'
   for(const [x,y] of grid.open)g.fillRect(x*16,y*16,15,15)
   fig.lastChild.append(mask)
  }
  sections.get(group).append(fig);q('main small').textContent=++count+' images'
 }
 for(const item of proofSheets()){
  try{await add(item)}catch(e){q('main p').append(' Unable to export '+item.name+'.');console.error(e)}
 }
 for(const name of ['face0','face1','face2','face3','face4','arena0','arena1','arena2','arena3','land','places']){
  const source=new Image();source.src=art+name+'.webp'
  try{await source.decode();await add({group:'Shared art',name,source})}catch{q('main p').append(' Unavailable: '+name+'.')}
 }
 const box=document.createElement('div')
 box.innerHTML='<h2>Music</h2><section></section>'
 const audioList=box.lastChild
 sections.set('Music',audioList);menu.add(new Option('Music'));main.append(box)
 box.hidden=menu.value!=='All'&&menu.value!=='Music'
 for(const [i,name] of ['Crossing','Frost','Town','Battle','Dungeon','Boss'].entries()){
  const item=document.createElement('figure')
  item.innerHTML='<figcaption>'+name+'</figcaption><audio style="width:100%" controls preload="none"></audio>'
  item.lastChild.src=art+'score'+i+'.mp3'
  item.lastChild.onplay=()=>{for(const other of audioList.querySelectorAll('audio'))if(other!==item.lastChild)other.pause()}
  audioList.append(item)
 }
 q('main small').textContent=count+' images · 6 tracks'

}

async function boot(){
 S=init()
 await Promise.all([...names,'faces','foes','soldiers','reef','folk','siblings','hours','relics','flowering','rats','valley','stag'].map(async k=>{
 let a=images[k]=new Image();a.src='../hollow-bell/'+(k==='foes'?'art/':'fallow/')+k+'.webp';await a.decode()
 }))
 Detail.install(images);Watch.portraitSheet(images.faces);let root=$('#buttons'),state=read();root.innerHTML=''
 if(new URLSearchParams(location.search).has('trees'))return BattleLab.open(host,images)
 if(new URLSearchParams(location.search).has('review')){
  try{await review()}catch(err){host.hidden=false;throw err}
  return
 }

 if(state?.final)btn(root,'Chapter I · The Flowering',()=>{S=state;chapter()})
 if(state&&!state.final)btn(root,state.pine?'Continue · '+(state.m?places[state.m]:'Pinefield'):state.done?'Continue · Lamp Street':'Continue',()=>begin(state))
 if(!state?.final)btn(root,state?.pine?'Restart Chapter I':'Start at Chapter I',()=>{
  if(state&&!confirm(state.pine?'Restart from Finding Day breakfast? Your chapter progress will be replaced.':'Skip the rescue and start a new save in Pinefield?'))return
  if(state?.pine)S=state
  chapter()
 })
 btn(root,'Begin prologue',()=>{if(state&&!state.final&&!confirm('Start again from the ferry quay?'))return;begin()})
 const practice=document.createElement('nav')
 practice.style.cssText='display:grid;grid-template-columns:1fr 1fr'
 root.append(practice)
 btn(practice,'Battle trials',()=>location.href='?trees=chronomancer&trials=1')
 btn(practice,'Demo battle',()=>BattleLab.open(host,images,true))
 btn(practice,'Gauntlet',()=>location.href='?trees=duelist&gauntlet=1')
 btn(practice,'Combat lab',()=>BattleLab.open(host,images))
 btn(root,'Map & art review',()=>location.href='?review=1')
 resize();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(frame)
}
addEventListener('load',()=>boot().catch(e=>{$('#buttons').textContent='The harbor artwork could not load. Reload to retry.';console.error(e)}))
})()

