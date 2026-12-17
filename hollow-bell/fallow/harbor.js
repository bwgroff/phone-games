(()=>{
const $=k=>document.querySelector(k),canvas=$('canvas'),c=canvas.getContext('2d'),foot=$('footer'),modal=$('dialog')
const images={},names=['town','eye','fin','cut','gut','city'],places=['The ferry quay','East beach','The long strand','The wound','Inside Leviathan','The far side of the stair']
let S,clock=0,X=0,Y=0,W=480,H=320,path=[],trail=[],face=0,running=false,locked=true,drag=null,zoom=1,turn=null,bolt=-10,opening=true,last=0,elapsed=0,action=null,dialogue=false,signal=0
const saveKey='fallow-2',sleep=n=>new Promise(r=>setTimeout(r,n))
const init=()=>({m:0,x:205,y:204,step:0,heard:false,crabs:false,line:false,bottle:2,health:120,see:false,body:false,door:false})
function save(){try{localStorage.setItem(saveKey,JSON.stringify(S))}catch{}}
function read(){try{return JSON.parse(localStorage.getItem(saveKey))}catch{}}
let ac,main,air,mute=false,beat=0
function tone(f,d,v=.06,type='sine',delay=0,to=f){
 if(!ac)return
 let o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(to,n+d)
 g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(v,n+Math.min(.06,d*.2));g.gain.exponentialRampToValueAtTime(.0001,n+d)
 o.connect(g);g.connect(main);o.start(n);o.stop(n+d+.02)
}
function audio(){
 if(ac){ac.resume();return}
 try{ac=new AudioContext();ac.resume();main=ac.createGain();main.connect(ac.destination)
 const buf=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate),data=buf.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 let n=ac.createBufferSource(),filter=ac.createBiquadFilter();air=ac.createGain()
 n.buffer=buf;n.loop=true;filter.frequency.value=1450;n.connect(filter);filter.connect(air);air.connect(main);air.gain.value=.08;n.start()
 setInterval(()=>{
 if(document.hidden||opening)return
 let m=S.m,a=beat++%16
 air.gain.setTargetAtTime(m>=4?.008:m===0?.042:.11+.045*Math.sin(beat*.4),ac.currentTime,.5)
 if(m===0||m===5){
 let r=(m?[38,34,41,36]:[38,43,45,38])[a>>2]
 const hz=i=>440*2**((i-69)/12)
 if(a%4===0)for(let j of [0,7,12,15])tone(hz(r+j),m?5:2,.056)
 let k=(m?[69,0,0,65,64,0,0,0,60,0,62,0,0,0,0,0]:[69,62,65,69,70,67,62,0,64,69,72,76,74,69,65,0])[a]
 if(k)tone(hz(k),1.7,.042,'triangle')
 }else if(!S.see&&m===1){if(!a)tone(44,6,.09)}
 else{if(!(a%4)){tone(79,.43,.15,'sine',0,41);tone(68,.3,.1,'sine',.25,40)}
 if(!(a%8))tone(m===4?49:55,4,.067,'triangle')
 if(turn)tone([110,147,165,130][a%4],.24,.07,'triangle')
 }
 },380)
 }catch{}
}
function thunder(){bolt=clock;for(let i=0;i<16;i++)tone(45+Math.random()*100,1.5+Math.random(),.067,'triangle',.35+i*.05,24)}
$('#audio').onclick=()=>{audio();mute=!mute;if(main)main.gain.value=+!mute;$('#audio').textContent=mute?'Muted':'Sound'}
document.addEventListener('visibilitychange',()=>document.hidden?ac?.suspend():ac?.resume())
const roads=[
 [[64,118,145,66,193,89,230,94,355,112,460,91,479,97,479,112,399,128,363,154,230,186,176,197,105,220,36,223,27,212,69,190,95,166,87,146,60,145],[183,185,219,177,239,231,200,245],[163,236,223,223,181,297,152,289],[380,134,403,124,426,189,394,204],[102,104,103,61,132,60,147,105],[402,109,431,57,450,54,441,111]],
 [[0,196,65,198,170,189,284,189,386,197,480,208,480,266,390,270,363,255,317,272,119,272,71,246,31,238,0,224]],
 [[0,200,96,168,220,160,317,175,415,167,480,181,480,197,444,204,353,200,325,215,279,238,230,254,183,232,127,228,60,246,0,218]],
 [[0,195,105,190,191,190,213,149,240,131,260,153,289,183,360,188,480,205,480,260,309,261,240,240,200,261,49,264,0,243]],
 [[145,320,150,280,191,250,234,222,220,188,175,170,132,143,91,118,57,109,74,80,143,94,203,104,264,104,286,128,209,135,272,159,298,195,290,233,332,290,320,320],[212,109,376,79,414,77,446,32,451,52,418,98,356,105,248,133]],
 [[2,270,183,271,237,294,356,295,421,272,480,271,480,319,0,319]]
]
function inside(x,y,P){
 let b=false
 for(let i=0,j=P.length-2;i<P.length;j=i,i+=2)if((P[i+1]>y)!=(P[j+1]>y)&&x<(P[j]-P[i])*(y-P[i+1])/(P[j+1]-P[i+1])+P[i])b=!b
 return b
}
const dist=(x,y,a=S.x,b=S.y)=>Math.hypot(x-a,y-b)
function ok(x,y){
 if(S.m===0&&((x>96&&x<143&&y>152&&y<180)||(x<100&&y<165)))return false
 return roads[S.m].some(p=>inside(x,y,p))
}
function route(x,y){
 const q=[[Math.round(S.x/4)*4,Math.round(S.y/4)*4,null]],seen=new Set()
 let best=q[0],min=Infinity
 for(let p of q){
 let [a,b]=p,d=dist(a,b,x,y)
 if(d<min){best=p;min=d;if(d<3)break}
 for(let i=-4;i<=4;i+=4)for(let j=-4;j<=4;j+=4){
 let key=(a+i)*512+b+j
 if(!seen.has(key)&&ok(a+i,b+j)){seen.add(key);q.push([a+i,b+j,p])}
 }
 }
 let r=[]
 while(best[2]){r.push(best.slice(0,2));best=best[2]}
 return r.reverse()
}
function btn(root,txt,f){let b=document.createElement('button');b.innerHTML=txt;b.onclick=f;root.append(b);return b}
function talk(who,line){
 dialogue=true;foot.innerHTML='<b>'+who+'</b><p>'+line+'</p><small style="text-align:right">Continue　 ▾</small>'
 const col=['Commander','Lt. Tallis','Jory'].indexOf(who)
 if(col>=0){
 let a=document.createElement('div')
 a.style.cssText='float:left;width:clamp(57px,19vw,87px);aspect-ratio:3/4;margin:0 14px 6px 0;border:1px solid #b69761;border-radius:5px;background:url('+images.faces.src+') '+(col*50)+'% 4% / 300% auto'
 foot.prepend(a)
 }
 return new Promise(resolve=>foot.onclick=()=>{foot.onclick=null;dialogue=false;tone(670,.1,.025);resolve()})
}
async function say(...lines){for(let v of lines){let [a,b]=v.split('|');await talk(({C:'Commander',T:'Lt. Tallis',J:'Jory',E:'Edda',M:'Mara',P:'Pilot'})[a]||a,b)}}
function choice(who,txt,opts){
 foot.innerHTML='<b>'+who+'</b><p>'+txt+'</p><nav></nav>'
 return new Promise(r=>opts.forEach((v,i)=>btn($('nav'),v,()=>{foot.innerHTML='';r(i)})))
}
function journal(){
 return [
 'We’re escorting the garrison payroll to Rookfield. Ask the pilot on the jetty when we can sail.',
 'The ferry is staying in port. Edda’s red awning is west of the square. Supper for three.',
 'Mara saw the water pull two boats over the breakwater. Take the east road past the fish market.',
 'Walk east along the water. Look for the missing crews.',
 'Follow Leviathan east. Find out what happened to him.',
 'Get past the scavengers and examine the wound.',
 'Search inside for survivors.',
 'Follow the stairs. Find out who built them.',
 'A whole city inside Leviathan. Someone down there is signaling for help.'
 ][S.step]
}
$('#book').onclick=()=>{
 if(locked)return
 drag=null;path=[];action=null
 modal.innerHTML='<b>Field log</b><p>'+journal()+'</p><p>'+S.health+' / 120 strength　·　'+S.bottle+' tonics</p><p>Tap the ground to walk or hold to steer. Tap a person or glint to investigate. Gold chevrons mark passage between areas.</p>'
 if(S.bottle&&S.health<120)btn(modal,'Use tonic · +45',()=>{S.health=Math.min(120,S.health+45);S.bottle--;save();modal.close()})
 btn(modal,'Return',()=>modal.close());modal.showModal()
}
modal.onclick=e=>{if(e.target===modal)modal.close()}
function points(){
 let a=[]
 const put=(id,x,y,label,idle)=>a.push({id,x,y,label,idle})
 if(S.m===0){
 put('pilot',174,275,'Pilot','brann');put('soup',92,149,'Edda','mira');put('fish',251,112,'Fishmonger','sera');put('bell',121,75,'Shrine')
 if(S.step>=3){put('mara',152,137,'Mara','sera');put('east',467,105,'East beach')}
 }else if(S.m===1){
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
 }else if(!S.done)put('look',245,297,'Look down')
 return a
}
function hud(){
 locked=false;foot.onclick=null
 $('h2').textContent=places[S.m]
 foot.innerHTML='<b>'+(S.done?'End of the prologue preview':'On foot')+'</b><p>'+journal()+'</p><small>'+(S.done?'Your journey will continue on Lamp Street.':'Tap to walk　·　Hold to steer　·　Log for help')+'</small>'
 if(S.done)btn(foot,'Title screen',()=>location.reload())
 save()
}
function moveTo(m,x,y){
 S.m=m;S.x=x;S.y=y;trail=[];face=m===4?1:3;zoom=1;path=[];action=null
 $('h2').textContent=places[m]
}
function wait(ms){foot.innerHTML='';return sleep(ms)}

async function encounter(id){
 locked=true;path=[];drag=null;action=null;running=false
 switch(id){
 case 'pilot':
 if(S.step){await say('P|I’ll send a boy round the inn if the wind changes.');break}
 await say('P|You can tell the paymaster yourself. I’m not taking a flat-bottomed ferry round that point tonight.','C|What about first light?','P|If the wind comes round. You can leave the wagon on the pier. I’ll have a man sit with it.','T|I’ll change the guard at midnight. That gives us three hours.','J|Edda’s still serving. I can smell it from here.')
 S.step=1;break
 case 'bell':
 await say('At the little shrine|Dozens of little boats carved from driftwood. Each bears a name and a date.','T|You leave one for Leviathan the first time you come home safe. My father carved mine.');break
 case 'fish':
 if(!S.fish){await say('Fishmonger|Taking the morning boat? You’ll want some ginger. The crossing’s rough in a south wind.','J|I’ll take his too. He says he doesn’t get sick.','In the satchel|Ginger tonic. Restores 45 strength.');S.fish=true;S.bottle++}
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
 if(!S.m){S.step=3;moveTo(1,18,217);await say('J|Watch your step. The whole bank’s come down.','T|Where’s the point light? We ought to see it from here.')}
 else if(S.m===1){moveTo(2,19,211);await say('T|That’s the last of the harbor lights behind us. We’ve walked the length of Fallow twice.','J|There’s someone under there! I can hear him.')}
 else if(S.m===2){
 if(!S.line){await say('T|Wait. I can still hear those men back under the fin.');break}
 S.step=5;moveTo(3,16,224)
 }else if(S.m===3){
 S.step=6;moveTo(4,244,299);await wait(1100)
 await say('J|I can feel it in my feet.','T|His heart. He’s still alive.','C|Tie the rope off here. Leave it for the men coming after us.')
 }else if(S.m===4){moveTo(5,62,296);face=3;await wait(600)}
 break
 case 'boat':await say('J|The name’s been scraped off. No one underneath.','T|Look up the beach. See where the keel dragged?');break
 case 'reveal':
 face=1;await say('J|Is that the cliff?','T|There was open water here this morning.')
 await wait(850);S.see=true;thunder();await wait(2600)
 await say('T|Oh, merciful Father.','J|Leviathan.','C|Tallis, what happened to him?','T|I don’t know. I’ve seen him out beyond the islands in every storm since I was a girl. I’ve never seen him come in.','J|His eye moved. Sir, he’s looking at us.','C|Get the lantern up. We need to see how far he’s come ashore.')
 S.step=4;break
 case 'eye':await say('T|My father used to take me out to see him sound. For a minute you’d have the whole boat in his shadow.');break
 case 'wreck':
 if(!S.wreck){S.wreck=true;S.bottle++;await say('J|Green paint on the bow. The Grebe.','T|The locker’s still shut. There’s a dry medical kit in here.','Recovered|One tonic.')}
 else await say('J|This boat’s broken clear in two.');break
 case 'fin':
 if(S.line){await say('Hal|We’re all here. Go on, we’ve got the rope.');break}
 await say('Hal|Over here! We’ve got a man with a broken leg. We can’t get him over the rocks.','C|How many of you are there?','Hal|Five. Both crews. Is Mara all right?','C|She sent us. Tallis, get that rope across.')
 await rescue()
 S.line=true
 await say('T|All five across. The harbor guard have them.','Hal|Commander, you should see what’s round that bend before you go back. There’s blood running into the sea. Enough to turn the whole bay red.')
 break
 case 'horror':
 S.heard=true;face=1;thunder();await wait(1800)
 await say('T|That’s a wound.','J|How could anything cut that deep?','T|Who would do this to him? Who would try to kill a god?','C|Look at the water.','J|They’re drinking it. God help us, they’re tearing pieces off him.','T|There! In the cut, just above the stream. I saw fingers.','C|Get those things away from him!')
 break
 case 'fight':
 if(!S.heard){locked=false;return encounter('horror')}
 await battle();break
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
 await say('J|Steps.','T|There’s a handrail. It’s worn smooth.','C|How long have people been coming in here?','T|That lamp’s still burning.')
 S.door=true;S.step=7;break
 case 'look':
 face=1;signal=clock;S.view=true
 await wait(4900)
 await say('J|Oh…')
 await wait(1800)
 await say('T|All my life. We sailed right alongside him.','T|There were people in there. All that time.','C|How far does it go?','J|I can’t see the other side. I can’t even see the bottom.','T|Those are houses. There must be tens of thousands of people down there.','C|Jory, back to the harbor. Wake the whole garrison. Send every surgeon they have.','J|Sir, look. Across the bridge. Someone’s flashing a lamp.')
 S.lamp=true;await wait(2400)
 await say('C|Answer them, Tallis. Let them know we’re coming.')
 S.done=true;S.step=8;break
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
async function brace(){
 return new Promise(resolve=>{
 foot.innerHTML='<b>Holdfast · Commander</b><p>Brace when the marker hits gold.</p><div style="height:13px;background:linear-gradient(90deg,#07121e 37%,#eda949 37% 63%,#07121e 63%)"><div id=pin style="height:100%;width:4px;background:white"></div></div><nav></nav>'
 let start=performance.now(),done=false,p=0
 function finish(v){if(done)return;done=true;foot.innerHTML='';resolve(v)}
 btn($('nav'),'Brace',()=>finish(Math.abs(p-.5)<.13))
 function run(){if(done)return;let f=(performance.now()-start)/1000;p=.5-.48*Math.cos(f*2.8);$('#pin').style.marginLeft=98*p+'%';if(f>=2.25)finish(false);else requestAnimationFrame(run)}
 run()
 })
}
async function battle(){
 let b=turn={hp:200,round:0,msg:'Tallis and Jory hold the bank.',at:-9},mark=false
 while(b.hp>0){
 let rush=++b.round%2===0,dmg=rush?45:18
 let i=await choice('Reef crabs　'+b.hp+' HP　·　Party '+S.health,'<small>'+b.msg+'</small>'+(rush?'The swarm gathers to rush.':'A straggler lunges.')+'　−'+dmg,
 ['Strike<small>'+(mark?'80 · flanked':'36 damage')+'</small>','Holdfast<small>Block + counter</small>',S.bottle?'Tonic × '+S.bottle+'<small>Heal 45</small>':'Flank<small>Boost strike</small>'])
 let hit=0
 if(i===0){hit=mark?80:36;mark=false;b.msg='The swarm takes '+hit+'.'}
 if(i===1){if(await brace()){dmg=0;hit=31;mark=true;b.msg='Blocked. Tallis flanks the pack!'}else{hit=8;b.msg='Late guard. The line buckles.'}}
 if(i===2){if(S.bottle){S.health=Math.min(120,S.health+45);S.bottle--;b.msg='Jory passes you a tonic.'}else{mark=true;b.msg='Tallis circles behind.'}}
 b.hp-=hit;b.at=clock;tone(180,.35,.18,'triangle',0,45);await wait(430)
 if(b.hp>0){S.health-=dmg;if(dmg){tone(96,.3,.18);b.msg+=' Lost '+dmg+'.'}}
 if(S.health<=0){await say('T|Fall back! Let them come to us one at a time.');b.hp=200;b.round=0;S.health=120}
 }
 turn=null;S.crabs=true;await say('J|They’re scattering!','T|Quick, help me get him out.')
}

function walk(x,y,p=null){
 action=p;path=route(x,y)
 if(p&&dist(x,y)<23)encounter(p.id)
}
function target(e){
 let r=canvas.getBoundingClientRect()
 return [X+(e.clientX-r.left)*W/r.width,Y+(e.clientY-r.top)*H/r.height]
}
canvas.onpointerdown=e=>{
 if(locked)return
 let [a,b]=target(e),d=points().map(o=>[dist(o.x,o.y-(o.idle?12:3),a,b),o]).sort((u,v)=>u[0]-v[0])[0]
 if(d&&d[0]<24){walk(d[1].x,d[1].y,d[1]);return}
 drag={e,start:clock};canvas.setPointerCapture(e.pointerId);walk(a,b)
}
canvas.onpointermove=e=>{if(drag)drag.e=e}
canvas.onpointerup=canvas.onpointercancel=()=>{if(drag&&clock-drag.start>.31)path=[];drag=null}
let keys=new Set()
addEventListener('keyup',e=>keys.delete(e.key))
addEventListener('blur',()=>{keys.clear();drag=null})
addEventListener('keydown',e=>{
 if(e.key.startsWith('Arrow')){e.preventDefault();keys.add(e.key)}
 if(e.key==='Enter'||e.key===' '){
 if(dialogue){e.preventDefault();foot.click();return}
 if(!locked&&!modal.open){let p=points().find(p=>dist(p.x,p.y)<34);if(p)encounter(p.id)}
 }
})
function tick(dt){
 running=false
 if(locked||modal.open)return
 if(drag&&clock-drag.start>.31){
 let [x,y]=target(drag.e),d=dist(x,y)
 if(d>5){let a=S.x+6*(x-S.x)/d,b=S.y+6*(y-S.y)/d
 path=ok(a,b)?[[a,b]]:ok(a,S.y)?[[a,S.y]]:ok(S.x,b)?[[S.x,b]]:[]}
 }
 if(keys.size){
 let a=S.x+4*(keys.has('ArrowRight')-keys.has('ArrowLeft')),b=S.y+4*(keys.has('ArrowDown')-keys.has('ArrowUp'))
 if(ok(a,b))path=[[a,b]]
 }
 if(path.length){
 let [x,y]=path[0],d=dist(x,y),f=Math.min(1,dt*59/(d||1))
 if(!trail.length||dist(...trail[0])>=3){trail.unshift([S.x,S.y,face]);if(trail.length>24)trail.pop()}
 face=Math.abs(x-S.x)>Math.abs(y-S.y)?x>S.x?3:2:y>S.y?0:1
 S.x+=(x-S.x)*f;S.y+=(y-S.y)*f
 running=true
 if(f===1)path.shift()
 if(S.m===1&&!S.see&&S.x>=193)return encounter('reveal')
 if(S.m===3&&!S.heard&&S.x>=103)return encounter('horror')
 if(!path.length||action&&dist(action.x,action.y)<19){
 if(action&&dist(action.x,action.y)<29)return encounter(action.id)
 action=null
 save()
 }
 }
}
function glow(x,y,r,col){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function drawPerson(id,x,y,d=0,moving=false,fallen=false){
 let pose=moving?[1,0,2,0][Math.floor(clock*9)%4]:0,a=ValeArt.hero(id,d,pose,null,clock),size=S.m===0?32:S.m===5?22:27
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
function draw(){
 let m=S.m,t=clock,view=S.view?clamp((t-signal)/4,0,1):0
 let R=canvas.width/canvas.height
 let base=m===0?232:m===4?244:285
 if(opening)base=320
 if(m===5)base=172+view*148
 if(turn)base=160
 H=Math.min(base,480/R);W=H*R
 let center=opening?215:S.x,cy=opening?140:S.y-(m>=1&&m<=3?63:16)
 if(m===1&&!S.see)center=S.x-25
 if(m===0&&S.step===3&&locked)center=145
 if(m===1&&S.see&&locked&&S.step===3){center=238;cy=137}
 if(m===3&&locked&&S.heard&&!S.crabs){center=180;cy=149}
 if(turn){center=192;cy=188}
 if(m===5)cy=267-view*115
 X=clamp(center-W/2,0,480-W);Y=clamp(cy-H/2,0,320-H)
 c.setTransform(canvas.width/W,0,0,canvas.height/H,-X*canvas.width/W,-Y*canvas.height/H)
 c.imageSmoothingEnabled=true;c.drawImage(images[names[m]],0,0,480,320)
 if(m===1&&!S.see){
 let g=c.createLinearGradient(0,90,0,254);g.addColorStop(0,'#030917fc');g.addColorStop(.5,'#050c19ed');g.addColorStop(1,'#08112a40');c.fillStyle=g;c.fillRect(0,0,480,320)
 }
 if(m===1&&S.see){glow(267,87,14+Math.sin(t*2)*3,'#a3ecffac');glow(226,115,22,'#ffb1304b')}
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
 if(!S.body)drawPerson('sera',232,170,1,false,true)
 if(!S.crabs)for(let j=0;j<10;j++){
 let a=t*(j%2?1:-1)+j*12.4,r=turn?25:10+j*4,u=204+Math.sin(a)*r,v=193+Math.cos(a)*r*.4,b=turn?30:j%3?13:21
 if(turn&&t-turn.at<.3)u+=9
 c.drawImage(images.foes,0,256,128,128,u-b*.5,v-b*.76,b,b)
 }
 }
 if(m===4){drawPerson('brann',244,212,0,false,true);drawPerson('sera',128,114,0,false,true);glow(384,49,27,'#ff9f3977')}
 if(m===5&&view<1){let f=c.createLinearGradient(0,110,0,281);f.addColorStop(0,'#020a16');f.addColorStop(.82,'#031022df');f.addColorStop(1,'#04102400');c.globalAlpha=1-view;c.fillStyle=f;c.fillRect(0,0,480,286);c.globalAlpha=1}
 if(m===5&&S.lamp&&Math.sin(t*5)>.15){glow(270,177,17,'#ffc14ef0');c.fillStyle='#fff';c.fillRect(269,176,2,2)}
 if(S.line&&m===2||m===2&&S.pulling){
 c.strokeStyle='#ffd595';c.lineWidth=1;c.beginPath();c.moveTo(33,214);c.lineTo(93,161);c.stroke()
 if(S.pulling){let u=92-S.pulling*17,v=166+S.pulling*14;drawPerson('brann',u,v,0,false,true)}
 }
 let actors=[]
 if(m===0){
 for(let o of points())if(o.idle)actors.push([o.idle,o.x+(o.id==='mara'&&locked?Math.max(0,167-(t-signal)*110):0),o.y,o.id==='soup'?3:0])
 actors.push(['sera',310+Math.sin(t*.52)*33,128,Math.cos(t*.52)>0?3:2,true],['brann',391,152,1],['mira',140+Math.cos(t*.32)*13,115,0,true])
 }
 if(m===2&&!S.line&&!S.pulling)actors.push(['brann',90,165,0],['sera',70,171,3])
 if(!opening){
 for(let j=2;j>=0;j--){
 let p=j&&trail[j*6-1],x=p?p[0]:S.x-j*14,y=p?p[1]:S.y+j*3,d=p?p[2]:face
 if(j&&!p&&!ok(x,y)){x=S.x+j*12;y=S.y}
 if(m===5&&S.view){x=S.x-j*17;y=S.y-3*j;d=1}
 if(turn){x=164-j*14;y=213+j*4;d=3}
 actors.push([['captain','tallis','jory'][j],x,y,d,running])
 }
 }
 actors.sort((a,b)=>a[2]-b[2]);for(let a of actors)drawPerson(...a)
 if(!locked){
 let goal=[['pilot','soup','soup','east'][S.step],S.see?'east':null,S.line?'east':'fin',S.crabs?S.body?'east':'body':'fight',S.door?'east':S.checked||S.woman?'rail':'dead',S.done?null:'look'][m]
 let p=points().find(o=>o.id===goal)
 if(p&&(p.x<X+5||p.x>X+W-5||p.y<Y+5||p.y>Y+H-5)){
 let a=clamp(p.x,X+11,X+W-11),b=clamp(p.y,Y+12,Y+H-12)
 c.save();c.translate(a,b);c.rotate(Math.atan2(p.y-b,p.x-a));glow(0,0,12,'#110f1be0');c.fillStyle='#ffe190';c.font='bold 17px sans-serif';c.fillText('›',-4,5);c.restore()
 }
 c.fillStyle='#fff1b689';path.forEach(([x,y],i)=>{if(i%3===0)c.fillRect(x,y,2,2)})
 for(let p of points())marker(p.x,p.y-(p.idle?37:p.id==='east'?0:12),p.id==='east'||p.id==='pilot'&&!S.step||p.id==='soup'&&S.step===1?'#ffdb74':'#b0f7ff',p.id==='east')
 }
 if(m<4){
 c.strokeStyle='#cdeaff49';c.lineWidth=.48;c.beginPath()
 for(let i=0;i<(m?340:135);i++){let x=(i*97.14+480-t*41%480)%480,y=(i*71.8+t*(145+i%45))%320
 c.moveTo(x,y);c.lineTo(x-1.8,y+6)}
 c.stroke()
 if(t-bolt<.46){c.fillStyle='rgba(194,220,255,'+(.7*Math.exp(-(t-bolt)*7))+')';c.fillRect(0,0,480,320)}
 }
}
function frame(ms){
 let dt=Math.min(.06,(ms-last)/1000);last=ms;clock=ms/1000
 tick(dt);draw();requestAnimationFrame(frame)
}
function resize(){
 let r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1)
 canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)
}
function begin(state){
 audio();opening=false;$('aside').hidden=true;$('header').hidden=foot.hidden=false;S=state||init();resize()
 if(S.done)signal=-10
 hud()
}
async function boot(){
 S=init()
 await Promise.all([...names,'faces','foes'].map(async k=>{
 let a=images[k]=new Image();a.src='../hollow-bell/'+(k==='foes'?'art/':'fallow/')+k+'.webp';await a.decode()
 }))
 let root=$('#buttons'),state=read();root.innerHTML=''
 if(state)btn(root,'Continue',()=>begin(state))
 btn(root,'Begin',()=>{if(state&&!confirm('Start again from the ferry quay?'))return;begin()})
 resize();new ResizeObserver(resize).observe(canvas);requestAnimationFrame(frame)
}
boot().catch(e=>{$('#buttons').textContent='The harbor artwork could not load. Reload to retry.';console.error(e)})
})()

