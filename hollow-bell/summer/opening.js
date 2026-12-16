// The Gods of Summer • opening campaign. Reuse the Reach art and town planners.
Main.boot=function(){
prepare(4103)
const $=k=>document.querySelector(k),cv=$('canvas'),c=cv.getContext('2d'),top=$('header'),bar=$('footer'),box=$('article')
const pine=MAPS.monastery,world=WorldGen.generate(4103),move=WorldGen.access(world)
const levels=['Fallow Harbor','Leviathan  ·  The wound','Leviathan  ·  Lamp Street','Pinefield','Hollow Wood  ·  Crown','Hollow Wood  ·  Deep roots','The summer road']
const C='Commander',T='Tallis',J='Jory',O='Orin',L='Linn',R='Rook'
const cast={[C]:'kael',[T]:'mira',[J]:'brann',[O]:'brann',[L]:'sera',[R]:'kael'}
const key='summer.opening.1',musicPlayer=new Audio(),musicSrc=Array.from({length:6},(_,i)=>art+'score'+i+'.mp3')
const arenas=[0,1,2,3].map(i=>sheet('arena'+i))
let s,t=0,stage='',busy=true,path=[],tail=[],dir=0,step=0,sceneTime=0,battle=null,sound,track=-1,muted=false,saved=true
let W,H,ox=0,oy=0,frame=0,atlasPic,landscape,doing,hit=0,flash=0
function song(n){
 if(s?.silent&&s.m===2&&stage!=='title')return
 if(n!==track){track=n;musicPlayer.src=musicSrc[n];musicPlayer.loop=true}
 if(!muted&&musicPlayer.paused)musicPlayer.play().catch(()=>{})
}
function note(f=550,d=.14,v=.06){
 if(!sound||muted)return
 const osc=sound.createOscillator(),g=sound.createGain(),now=sound.currentTime
 osc.frequency.value=f;g.gain.setValueAtTime(v,now);g.gain.exponentialRampToValueAtTime(.0001,now+d)
 osc.connect(g);g.connect(sound.destination);osc.start();osc.stop(now+d)
}
function unlock(){
 try{sound??=new AudioContext();sound.resume()}catch{}
 if(track>=0&&!(s?.silent&&stage!=='title'&&s.m===2))song(track)
}
document.addEventListener('pointerdown',unlock)
document.addEventListener('visibilitychange',()=>{if(document.hidden)musicPlayer.pause();else if(track>=0&&!(s?.silent&&stage!=='title'&&s.m===2))song(track)})
setInterval(()=>{if(s&&[1,2].includes(s.m)&&!s.silent&&!document.hidden){note(63,.43,.14);setTimeout(()=>note(51,.34,.11),210)}},1520)
const sleep=n=>new Promise(r=>setTimeout(r,n))
function button(label,fn,root=box,off=false){
 let b=document.createElement('button');b.innerHTML=label;b.disabled=off;b.onclick=()=>{note(650);fn()};root.append(b);return b
}
function choose(title,desc,opts,away=false){
 return new Promise(resolve=>{
 box.className='';box.innerHTML='<section><b>'+title+'</b><p>'+desc+'</p><div class=row></div></section>'
 const finish=i=>{box.innerHTML='';doing=null;resolve(i)}
 opts.forEach((o,i)=>button(o,()=>finish(i),box.querySelector('.row'),!o))
 if(away)doing=()=>finish(opts.length-1)
 })
}
async function say(...lines){
 for(let line of lines){
 let [name,txt]=line.split('|')
 await new Promise(resolve=>{
 box.innerHTML='<section><b>'+name+'</b><p>'+txt+'</p><small style="text-align:right">◆ &nbsp; Continue</small></section>'
 box.firstChild.onclick=()=>{note(440,.07);box.innerHTML='';resolve()}
 })
 }
}
function show(k){stage=k;sceneTime=t}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{saved=false}}
function read(){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function member(id,hp,atk){return {id,max:hp,hp,atk,mp:10}}
function start(){return {m:0,x:4,y:23,k:0,party:[member(C,135,25),member(T,95,19),member(J,104,18)],pot:3,bomb:2,stock:0,xp:0,lv:1,notes:0,flags:{},coins:0}}
const areas=[
[[4,23,3,12,20,2,9,15,2,17,12,2,22,6,3],[9,15,1,4,11,2],[12,20,1,19,22,2]],
[[5,29,3,12,26,2,10,20,3,5,17,2,7,10,3,15,8,1,22,10,3,26,5,2],[12,26,1,20,25,3,24,20,2],[7,10,1,4,4,2],[22,10,1,21,17,2]],
[[4,27,2,12,27,2,12,19,2,22,19,3,26,12,2,20,6,3],[12,19,1,5,16,2,6,8,3,13,5,2],[22,19,1,25,26,2],[20,6,1,13,5,1]],
[],
[[6,31,3,12,25,2,21,27,3,26,21,2,18,17,3,10,18,2,6,12,3,14,7,2,23,6,3],[12,25,1,5,23,2],[26,21,1,30,13,2],[14,7,1,10,3,2],[18,17,1,20,13,1]],
[[16,32,3,16,26,2,7,23,2,4,15,3,11,10,2,17,14,2],[16,26,1,24,23,3,29,17,2,27,9,3,21,5,2,16,6,2],[7,23,1,5,30,2],[17,14,1,16,6,2],[24,23,1,28,29,2]]
]
function plan(a){
 let cells=new Set()
 for(let line of a)for(let i=3;i<line.length;i+=3){
 const [x,y,r,u,v,z]=line.slice(i-3,i+3)
 for(let j=0;j<=40;j++){
 let f=j/40,h=Math.round(x+(u-x)*f),k=Math.round(y+(v-y)*f)
 for(let b=-3;b<=3;b++)for(let d=-3;d<=3;d++)if(Math.hypot(b,d)<=r+(z-r)*f+.22*Math.sin((h+b)*31+(k+d)*14))cells.add([h+b,k+d]+'')
 }
 }
 return cells
}
const masks=areas.map(plan)
function floor(m,x,y){return m===3?pine.leg[pine.rows[y]?.[x]]?.walk:m===6?move(y*94+x).length:masks[m].has(x+','+y)}
function route(x,y){
 const q=[[s.x,s.y,[]]],seen=new Set([s.x+','+s.y])
 for(let [a,b,p] of q){
 if(a===x&&b===y)return p
 for(let [u,v] of s.m===6?move(b*94+a).map(i=>[i%94,i/94|0]):[[a-1,b],[a+1,b],[a,b-1],[a,b+1]]){
 let k=u+','+v
 if(s.m===5&&u>=14&&u<=19&&v<=15&&!(s.West&&s.East))continue
 if(!seen.has(k)&&floor(s.m,u,v)){seen.add(k);q.push([u,v,p.concat([[u,v]])])}
 }
 }
}
function warp(m,x,y){Object.assign(s,{m,x,y});path=[];tail=[];landscape=null;dir=1;theme()}
function theme(){song([1,4,4,2,0,4,0][s.m])}
const loot=[
 [0,4,11,'A corked flask',1],[0,19,22,'A sailor’s kit',1],[1,24,20,'Sealed crate',2],[1,4,4,'A dry satchel',1],[1,21,17,'Blue glass',0],[2,25,26,'Orin’s instruments',-1],[2,13,5,'Ward cabinet',1],
 [3,11,18,'Pip',-2],[3,23,14,'The baker',-3],[3,6,8,'Mill hand',-4],[3,26,24,'Apothecary',-5],[3,16,8,'Aunt May',-6],
 [4,5,23,'Honeycomb',1],[4,30,13,'Resin flask',0],[4,10,3,'Pilgrim purse',2],[5,5,30,'Wild pears',1],[5,28,29,'Spring water',0]
]
function extras(){return loot.filter(([m,x,y,n])=>s.m===m&&!s.flags[n]&&(m!==2||n!=='Orin’s instruments'||s.rescue)&&(m!==3||!s.night))}
async function take([m,x,y,n,v]){
 if(v===-5){
 if(!await choose(n,'A tonic restores 55 HP. I’ll take six pennies for one. You have '+s.coins+'.',[s.coins>=6?'Buy tonic':'','Leave'],true)){s.coins-=6;s.pot++}return
 }
 if(v===-1){s.case=true;await say('Orin|That’s my case! Give it here.','Tallis|You went back for a box?','Orin|My mother made the instruments. Her name’s on every handle.')}
 else if(v===-2){await say('Pip|Rook, you said I could wear your old coat.','Rook|You can. Once you’re taller than the coat.','Pip|I measured this morning. I am.');s.pip=true}
 else if(v===-3){await say('Baker|Take the split ones. They won’t sell.','Linn|You split those just now.','Baker|Terrible luck.');s.pot+=2}
 else if(v===-4)await say('Mill hand|My father saw the King last summer from the roof. A whole flock of starlings flew out of his crown.')
 else if(v===-6)await say('May|Your mother saved a place on the bridge. I’d hurry. Last year we saw nothing but the back of a very tall hat.')
 else {if(v)s.pot+=v;else s.party.forEach(a=>a.mp=10);await say(n+'|'+(v?'Packed '+v+' tonic'+(v>1?'s':'')+'. Each restores 55 HP.':'The party recovers all focus.'))}
 s.flags[n]=true
}
const tasks=[]
const add=(x,y,name,act)=>tasks.push({x,y,name,act})
function foe(x,y,name,id,hp,power,boss=false){add(x,y,name,()=>fight(name,id,hp,power,boss));Object.assign(tasks.at(-1),{enemy:id,big:boss})}
const line=(x,y,name,...lines)=>add(x,y,name,()=>say(...lines))
line(12,20,'Inspect the wreckage','Tallis|No nails. No pitch. What kind of ship is held together with bone?','Commander|There’s a light past the rocks. Keep going.')
add(17,12,'Climb the headland',async()=>{
 show('eye');note(48,2,.25)
 await say('Jory|That light just blinked.','Tallis|Leviathan.','Commander|Watch the water by his mouth. Count how long it takes to come back in.','Jory|Eight. Nine. Ten…','Commander|Still breathing. Get the ropes.')
 show('')
})
add(22,6,'Enter the wound',async()=>{await say('Tallis|Sir, somebody’s knocking. Three, then two.','Commander|Knock back.');warp(1,5,29)})
foe(12,26,'Reef scavenger',8,156,24)
line(10,20,'Trace the knocking','Jory|Got the line tied off. I could use some more rope.','Tallis|That’s two hundred yards already.','Jory|I know how much rope I had, Tallis.')
foe(5,17,'Brine eel',9,205,29)
line(7,10,'Climb the steps','Commander|Mind the third step. It’s loose.','Tallis|I’m holding a handrail.','Commander|Good.','Tallis|Sir. Who put a handrail in here?')
add(22,10,'Follow the railing',async()=>{
 show('city');await say('Jory|I grew up on a street like this. We had the very same lamps.','Tallis|How many do you reckon?','Jory|People?','Tallis|Streets.');show('')
})
add(26,5,'Descend to Lamp Street',async()=>warp(2,4,27))
foe(12,27,'Glass siphon',14,236,32)
line(12,19,'Search the infirmary','Orin|Set that lamp down. You’ll wake the little one.','Tallis|You’re a doctor?','Orin|Yes. Are you the night ferry? I rang an hour ago.','Commander|We came in from the beach. How many can walk?','Orin|None. Six to carry. The taps are running salt. Get me fresh water from the cistern, up the west lane.')
add(6,8,'Fill six bottles',async()=>{await say('Jory|There’s a school across the way. All their little boots lined up outside.','Commander|We’ll send a second party as soon as we’re out. Bring the water.')})
add(12,19,'Brew with Orin',async()=>{
 await say('Orin|Two drops in each. If it turns white, throw it out.','Tallis|And if it turns blue?','Orin|Then take a swig yourself. You’re shaking.')
 await choose('Orin  ·  Apothecary','Mix the six clear doses with the fresh water.',['Brew medicine'])
 s.party.push(member(O,85,14));s.pot+=2
 await say('Orin joined|Two spare tonics. Orin also carries two cinder bombs. A new bomb takes 120 walking steps to brew.','Commander|Tallis, take the first pair. Jory, send the stretcher crews down the line. I’ll clear the way.')
})
foe(22,19,'The pale maw',11,595,42,true)
add(26,12,'Brace the arch',async()=>{
 await say('Commander|When the arch lifts, get them through. Don’t wait for me.')
 while(!await trial('Holdfast'))await say('Tallis|Wait for the gold. We’ll go on the next breath.')
 s.rescue=true;s.party=s.party.filter(a=>a.id!==C);tail=[]
 await say('Tallis|Two through. Four… six. Doctor, move!','Orin|My instruments are still in surgery. Down the south lane.','Tallis|We get one trip. Then we’re out.','Lead as Tallis|Use Explore in the menu to recover the case, or follow the gold marker to leave it behind.')
})
add(20,6,'Lead six patients out',async()=>{
 s.silent=true;musicPlayer.pause()
 await say('Orin|Wait.','Tallis|What is it?','Orin|I’ve heard that sound every minute of my life. I used to put my pillow over my head.','Tallis|…','Orin|It’s stopped.')
 show('shard');await say('Orin|There’s something in the cut. Look at the gold running through it.','Tallis|Keep that little piece. I’ll get a cloth for the rest.')
 show('eye');await say('Orin|Where’s the ceiling?','Tallis|That’s the sky. Here. Hold on to me.','Tallis|Commander. We found this in the wound. It went straight through three streets.','Commander|Wrap it up again. Get the doctor somewhere warm.')
 show('title');song(0);await choose('Fallow Harbor   ◆   Dawn','Six survivors carried ashore. '+(s.case?'Orin kept his mother’s instruments.':'The instruments went down with the city.'),['Several days later'])
 show('memory');await say('Boy|Don’t touch it. It’s just my lip. I fell coming down the bank.','Boy|Can you see my hand? How many fingers?','Linn|Red.','Boy|Well, that’s blood. How many red fingers?')
 warp(3,7,24);s.party=[member(L,85,16),member(R,110,21)];Object.assign(s,{pot:3,coins:14,xp:0,lv:1,notes:0})
 show('home');await say('Rook|How many fingers?','Linn|Four. And a thumb through the lining. Take it off.','Rook|You said I needed a good coat for the tournament.','Linn|You needed the entry fee more. Hold still while I finish the gold.','Mother|Breakfast first. Then you can both go down to the bridge. I’ve been saving you a place since five.')
 show('')
})
line(7,15,'Visit the mask stall','Rook|Two, please. One with the little bells.','Linn|You’ve got the antlers on backwards.','Rook|It’s so the people behind me get a good view.')
add(17,15,'Find Mother on the bridge',async()=>{
 show('king');note(65,3,.18)
 await say('Mother|There. Above the roofs.','Linn|What happened to his crown?','Rook|He’s missing half an antler. Look at all these masks. Every last one’s wrong.','Mother|Linn?','Rook|He’s looking straight at you.')
 show('night');s.night=true;song(1)
 await say('That night|The last of the bells fade up the north road.','   |Why does bread smell so much better than flour?','Linn|I don’t know. Who are you?','   |I saw you too.','   |Will you go with him? I want to see what’s north of here.')
 show('home')
 await say('Linn|Rook. There’s a tree in my dream. With a hole under it big enough to stand in.','Rook|If it’s the one above the mill, I can see it from here.','Linn|That was a field yesterday.','Rook|I know. Get your boots.')
 show('');s.night=false;theme()
})
add(5,9,'Enter the new tree',async()=>{await say('Rook|That’s fresh earth. See the fence caught up in the roots?','Linn|I know where this goes.','Rook|All right. But I go first.');warp(4,6,31)})
foe(12,25,'Thorn cub',3,98,18)
line(21,27,'Follow the pollen','Rook|I thought you said you knew where we were going.','Linn|I do. You keep walking in front of me.')
foe(26,21,'Briar lynx',6,147,23)
add(18,17,'Catch the light',async()=>{await say('Linn|If I shine it on the leaves they fold up. Put your hand here.','Rook|You’re cold.','Linn|I’m fine. Hold on.');s.link=true;await say('Learned  ·  Afterglow|Afterglow costs 3 notes. Strike to earn notes, then spend them to cancel a charged attack and heal both of you.')})
foe(6,12,'Pollen moth',5,164,23)
add(23,6,'Slip under the roots',async()=>warp(5,16,32))
add(16,26,'Read the fallen arch',async()=>{
 await say('Rook|Somebody carved the sun here. Three pictures underneath. A seed, a leaf and a flower.','Linn|There’s a beam coming out of each side of the pool. We need to turn the mirrors so they meet here.')
})
foe(7,23,'Night runner',2,178,24)
async function mirror(side,correct){
 let k=await choose(side+' mirror','Follow the carving from seed to flower. '+(correct===0?'Where does the morning begin?':'Where does the evening end?'),['Seed','Leaf','Flower','Back'],true)
 if(k===3)return false
 if(k!==correct){await say('Linn|The light goes straight into the ground. Try the other end of the carving.');return false}
 note(880,.7);s[side]=true
 await say('Rook|That did it. Look at the water.');return true
}
add(4,15,'Turn the west mirror',()=>mirror('West',0))
foe(24,23,'Hollow thorn',3,213,28)
add(27,9,'Turn the east mirror',()=>mirror('East',2))
add(17,14,'Look into the pool',async()=>{
 show('pool');await say('Linn|There are two moons.','Rook|That’s us. Lean over a bit and you’ll see.','Linn|Then why aren’t they moving?','Rook|Linn, get back.');show('')
})
foe(16,6,'Keeper of the roots',15,510,36,true)
add(16,6,'Listen at the pool',async()=>{
 show('pool')
 await say('   |If you go, I can see it.','Linn|See what?','   |Everything.','Linn|Rook, I want to follow the King.','Rook|How far?','Linn|I don’t know.','Rook|Well, the pilgrimage goes right through Rookfield. I’ve got a very good coat for Rookfield.')
 warp(3,7,24);show('home')
 await say('Mother|There’s bread in the blue bag. Rook, don’t eat the whole loaf before the first hill.','Rook|Yes, Mum.','Mother|And bring your sister home.','Linn|I can hear you.','Mother|Good. You bring him home too.')
 if(s.pip)await say('Pip|It fits! Look!','Rook|Roll up the sleeves till autumn.')
 show('');s.pot+=2;s.party.forEach(a=>{a.hp=a.max;a.mp=10})
})
add(10,33,'Leave with the pilgrims',async()=>{warp(6,30,53);await say('The summer road|The pilgrimage sets out for Glenfell. Explore the world map freely. The next chapter begins beyond this build.')})
// Timed skills only start after an explicit tap. A missed cue ends the streak.
async function trial(kind){
 const hold=kind==='Holdfast',hue=kind==='Prism'
 await choose(kind,hold?'Tap when the moving mark reaches the gold band. A hit blocks the enemy turn.':hue?'Tap the exact color in the nine squares. Five seconds. A miss ends the streak. Four matches pierce armor.':'Find the bright stroke anywhere on the board. Tap its angle below. Five seconds. Three hits interrupt a charge.', ['Ready'])
 return new Promise(resolve=>{
 let start=performance.now(),duration=hold?2500:5000,n=0,target,done=false,phase=0
 box.innerHTML='<section style="text-align:center"><b></b><i></i><div id=cue></div><div class=grid></div><div class=grid></div></section>'
 const [grid,keys]=box.querySelectorAll('.grid'),cue=box.querySelector('#cue'),meter=box.querySelector('i')
 function end(){if(done)return;done=true;box.innerHTML='';note(n?880:115,.32);resolve(n)}
 function press(i){if(done)return;if(i!==target||performance.now()-start>duration)return end();n++;next()}
 function next(){
 grid.innerHTML='';box.querySelector('b').textContent=kind+'   × '+n
 target=Math.floor(Math.random()*(hue?9:3))
 let pos=Math.floor(Math.random()*9),color=Math.random()*360
 if(hue)cue.innerHTML='<div style="height:46px;background:hsl('+color+',74%,60%);border-radius:6px"></div>'
 const shifts=[-4,-3,-2,-1,1,2,3,4]
 for(let i=0;i<9;i++){
 if(hue){
 let b=button('',()=>press(i),grid),h=i===target?color:color+shifts.splice(Math.floor(Math.random()*shifts.length),1)[0]*Math.max(10,23-n*2)
 b.style.background='hsl('+h+',74%,60%)';b.setAttribute('aria-label','Color '+(i+1))
 }else{
 const cell=document.createElement('div')
 cell.style='position:relative;height:clamp(32px,7vh,62px);background:#0b1223;border-radius:4px'
 cell.innerHTML=[-45,0,45].map((a,j)=>'<span style="position:absolute;top:47%;left:28%;width:44%;height:4px;transform:rotate('+a+'deg);background:'+(i===pos&&target===j?'#ffde70;z-index:1;box-shadow:0 0 8px orange':'#364665')+'"></span>').join('')
 grid.append(cell)
 }
 }
 }
 if(hold){
 cue.innerHTML='<div style="height:34px;background:linear-gradient(90deg,#10162a 36%,#ffd064 36% 64%,#10162a 64%)"><div style="width:4px;height:100%;background:white;box-shadow:0 0 3px black"></div></div>'
 button('Brace',()=>{n=+(Math.abs(phase-.5)<.14);end()},box.firstChild).style.width='100%'
 }else{next();if(!hue)['╱','━','╲'].forEach((v,i)=>button(v,()=>press(i),keys))}
 function tick(){
 if(done)return
 let elapsed=performance.now()-start
 if(elapsed>=duration)return end()
 meter.style.width=(1-elapsed/duration)*100+'%'
 if(hold){phase=.5-.49*Math.cos(elapsed/320);cue.firstChild.firstChild.style.marginLeft=phase*98+'%'}
 requestAnimationFrame(tick)
 }
 tick()
 })
}
function restore(a,h){let x=a.hp;a.hp=Math.min(a.max,a.hp+h);return a.hp-x}
const skill={[C]:'Holdfast',[T]:'Cover',[J]:'Pike',[O]:'Cinder bomb',[L]:'Prism',[R]:'Duel'}
function stats(a){return a.id+'  '+a.hp+'/'+a.max+' HP · '+a.mp+' FP'}
function rows(){return s.party.map(a=>'<small>'+stats(a)+'</small>').join('')}
async function tonic(){
 let i=await choose('Tonics  × '+s.pot,'Restore 55 HP, even to a fallen ally.',[...s.party.map(a=>a.hp<a.max?stats(a):''),'Back'],true)
 if(!s.party[i])return false
 s.pot--;restore(s.party[i],55);note(880);return true
}
async function fight(name,id,hp,power,boss){
 let backup=JSON.stringify(s)
 for(;;){
 battle={name,id,hp,max:hp,boss,round:1,log:'Choose an action for each ally.',actor:''}
 song(boss?5:3)
 let b=battle
 while(b.hp>0&&s.party.some(a=>a.hp)){
 const alive=s.party.filter(a=>a.hp),victim=alive[(b.round-1)%alive.length]
 let heavy=b.round%3===2,blocked=false,cover=false,weak=false
 b.intent=heavy?'Charging · '+power+' to all':victim.id+' • '+Math.round(power*.74)+' damage'
 for(const a of alive){
 if(b.hp<=0)break
 b.actor=a.id
 let cmd,damage=0,tag='',cost=a.id===O?0:3
 for(;;){
 const desc={[C]:'Time a block for all',[T]:'Halve incoming damage',[J]:'Pierce armor',[O]:'145 damage · '+s.bomb+' left',[L]:'Match hues · pierce at 4',[R]:'Match strokes · stop at 3'}
 const link=s.link?'Afterglow':'Rally'
 cmd=await choose(a.id+'  ·  '+a.hp+' HP  ·  '+a.mp+' FP','<small>'+b.log+'</small>'+rows(),[
 'Strike<small>+3 FP · +1 note</small>',(a.mp>=cost&&(a.id!==O||s.bomb))?skill[a.id]+'<small>'+desc[a.id]+(cost?' · 3 FP':'')+'</small>':'',
 s.notes>=3?link+'<small>'+(s.link?'Stop + heal 22':'Team hit + heal 12')+' · 3 notes</small>':'',s.pot?'Tonic × '+s.pot+'<small>Heal 55</small>':''])
 if(cmd===3&&!await tonic())continue
 break
 }
 if(cmd===0){damage=a.atk;a.mp=Math.min(10,a.mp+3);s.notes=Math.min(6,s.notes+1)}
 if(cmd===1){
 a.mp-=cost
 if([C,R,L].includes(a.id)){
 const n=await trial(skill[a.id])
 tag=skill[a.id]+' × '+n
 if(a.id===C){damage=n?34:8;blocked||=!!n}
 else{damage=Math.round(a.atk*(.65+.54*n+(a.id===L&&n>=4?1.1:0)));if(a.id===R&&n>=2&&s.style==='Footwork')s.notes=Math.min(6,s.notes+1)
 if(a.id===R&&n>=3&&heavy){blocked=true;if(s.style==='Riposte')damage+=32}
 if(a.id===L&&n){if(n>=4){weak=true;damage+=boss?25:6}if(s.talent==='Warmth')restore(a,10);if(s.talent==='Brilliance')damage+=12}}
 }else if(a.id===O){damage=145;s.bomb--}
 else if(a.id===T){cover=true;damage=10}
 else damage=39
 }
 if(cmd===2){s.notes-=3;blocked||=!!s.link;damage=s.link?12:52;for(const u of alive)restore(u,s.link?22:12)}
 if(boss&&!weak&&cmd===0)damage=Math.ceil(damage*.74)
 b.hp=Math.max(0,b.hp-damage);b.log=(tag||a.id)+(damage?'  ·  '+damage+' damage':'  ·  Healed')+(blocked?' · Stopped':cover?' · Guarded':'')
 hit=t;note(damage?140:770,.28,.1);await sleep(480)
 }
 if(!b.hp)break
 b.actor=''
 if(!blocked){
 let d=Math.ceil((heavy?power:Math.round(power*.74))*(cover?.5:1))
 for(const a of heavy?alive:[victim])a.hp=Math.max(0,a.hp-d)
 b.log=(heavy?'All allies':victim.id)+' lost '+d+' HP.';flash=t;note(73,.5,.13)
 }else b.log='Enemy attack stopped.'
 b.round++;await sleep(570)
 }
 if(!b.hp)break
 s=JSON.parse(backup)
 if(await choose('The party fell','Supplies restored to the start of this encounter.',['Try again','Regroup'])){battle=null;theme();return false}
 }
 battle=null;theme()
 const xp=Math.ceil(hp/5),coins=Math.ceil(hp/37)
 s.xp+=xp;s.coins+=coins
 for(const a of s.party)if(!a.hp)a.hp=1
 let msg=xp+' XP  ·  '+coins+' pennies'
 if(s.xp>=s.lv*55){
 s.xp-=s.lv*55;s.lv++
 for(const a of s.party){a.max+=11;restore(a,11);a.atk+=3;a.mp=Math.min(10,a.mp+3)}
 msg+=' · Level '+s.lv+'! +11 HP, +3 attack.'
 }
 await say('Victory  ·  '+name+'|'+msg)
 if(s.m===5&&!s.style){
 const i=await choose('Rook  ·  A practiced hand','Choose a lasting dueling technique.',['Riposte<small>Stopping a charge deals 32 more damage</small>','Footwork<small>Earn a note for a streak of 2+</small>'])
 s.style=i?'Footwork':'Riposte'
 }
 if(s.m===4&&!s.gift){
 s.gift=1
 const i=await choose('Linn  ·  First light','Choose a lasting talent.',['Warmth<small>Prism heals Linn 10</small>','Brilliance<small>Prism deals +12</small>'])
 s.talent=i?'Brilliance':'Warmth'
 }
 return true
}
// Scene art uses the same sixteen pixel foot grid as pathfinding.
let ctx=c
function rect(x,y,w,h,k){ctx.fillStyle=k;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function oval(x,y,w,h,k){
 for(let j=-h;j<=h;j++){let a=Math.round(w*Math.sqrt(1-(j/h)**2));rect(x-a,y+j,2*a+1,1,k)}
}
function stroke(x,y,u,v,r,k){
 let n=Math.max(Math.abs(u-x),Math.abs(v-y),1)
 for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(v-y)*j/n,r,r,k)
}
function glow(x,y,r,k){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,g)
}
function sprite(id,x,y,d=0,f=0,z=.76,pose=null){
 const a=ValeArt.hero(cast[id],d,f,pose,t)
 ctx.save();if(id===C||id===J)ctx.filter=id===C?'hue-rotate(180deg) saturate(.5)':'grayscale(.8)'
 oval(x,y,Math.ceil(9*z),2,'#080b1c72')
 ctx.drawImage(a,Math.round(x-a.width*z/2),Math.round(y-a.height*z),Math.round(a.width*z),Math.round(a.height*z));ctx.restore()
}
const noise=(x,y)=>Math.abs(Math.sin(x*78.13+y*323.29)*7231)%1
function makeField(m){
 if(m===6)return atlasPic??=atlas(world,world).cv
 if(m===3){
 const [pic,g]=GFX.canvas(624,576)
 Object.assign(Field,{map:pine,px:-4,py:-4,forceS:1,cam:()=>({x:0,y:0}),update(){},npcs:()=>[],path:[],t:0,chestAt:()=>null})
 guide=()=>{}
 localDraw.call(Field,g,624,576,.016)
 return pic
 }
 const [pic,g]=GFX.canvas(768,1088);ctx=g;g.translate(96,272)
 const woods=m>=4,coast=!m,street=m===2
 rect(-96,-272,768,1088,coast?'#173454':woods?'#111830':'#120f22')
 for(let i=0;i<5800;i++){
 let x=noise(i,3)*768-96,y=noise(i,7)*1088-272
 rect(x,y,2+i%17,1+i%2,coast?['#365a78','#819ab5','#122842'][i%3]:woods?'#1c3256':'#2d1a34')
 }
 for(let y=-17;y<51;y++)for(let x=-6;x<42;x++){
 let u=x*16,v=y*16,n=noise(x,y)
 if(floor(m,x,y))continue
 if(woods){
 for(let j=0;j<3;j++){
 let a=u+noise(x+j,y)*13,b=v+noise(x,y-j)*13
 oval(a,b,13,10,'#0a1125');oval(a,b-3,11,9,m===4?'#23434a':'#322852')
 oval(a-2,b-6,8,5,m===4?'#387265':'#535080')
 for(let i=0;i<10;i++)rect(a-7+noise(i,a)*12,b-11+noise(b,i)*7,2,2,i%3?'#83c59099':'#ffb886')
 }
 }else if(!coast){
 if(street){
 rect(u,v,15,15,'#24243c');rect(u,v,15,2,'#555473');rect(u+3,v+3,9,12,'#14132a')
 for(let i=0;i<2;i++)rect(u+4+i*5,v+5,3,6,n>.85?'#c3825a':'#403954')
 }else{
 oval(u,v,11,10,'#43223d');oval(u,v-3,10,6,'#653049')
 stroke(u-5,v-6,u+6,v-2,2,'#a34c57')
 }
 }
 }
 for(let k of masks[m]){
 let [x,y]=k.split(',').map(Number),u=x*16,v=y*16
 if(!floor(m,x,y+1)){
 rect(u,v+16,16,12,coast?'#b7d5de':'#090f23')
 for(let j=0;j<16;j++)rect(u+j,v+16,1,5+noise(x+j,y)*7,coast?'#45627b':woods?'#31403e':'#4b2c40')
 }
 }
 for(let k of masks[m]){
 let [x,y]=k.split(',').map(Number),u=x*16,v=y*16
 let pal=coast?['#746175','#78697a','#61556b']:woods?(m===4?['#81735c','#82755f','#8f805e']:['#56526d','#665975','#595672']):street?['#646078','#605771','#726578']:['#864556','#783e50','#904856']
 rect(u,v,16,16,pal[Math.floor(noise(x,y)*3)])
 for(let j=0;j<35;j++)rect(u+noise(u+j,v)*15,v+noise(u,v+j)*15,1+j%3,1,j%2?'#ffeac12c':'#12153430')
 if(street||m===1&&y===10&&x<12){for(let h=0;h<16;h+=street?8:4){rect(u,v+h,16,1,'#19162970');rect(u,v+h+1,16,1,'#ffdfbf44');rect(u+h,v+h,1,8,'#24183277')}}
 for(let [a,b] of [[-1,0],[1,0],[0,-1],[0,1]])if(!floor(m,x+a,y+b)){
 for(let j=0;j<16;j++){
 let A=u+(a?a>0?15:0:j),B=v+(b?b>0?15:0:j),r=2+noise(A,B)*4
 rect(A-a*r,B-b*r,2,2,woods?'#a3be79':coast?'#a9979a':'#df9875')
 rect(A,B,2,2,woods?'#35503f':coast?'#d9ede7':'#3b2132')
 }
 }
 }
 for(let k of masks[m]){
 let [x,y]=k.split(',').map(Number),u=x*16,v=y*16
 if(floor(m,x,y-1)||noise(x,y)<.76)continue
 if(coast){
 for(let j=0;j<3;j++)stroke(u+j*2,v,u+14,v-5-j*3,3,j===2?'#b2876e':'#583941')
 }else if(street){
 rect(u+7,v-23,2,25,'#15182a');rect(u+4,v-24,8,10,'#0d1120');rect(u+6,v-23,4,7,'#997c69')
 }else{
 for(let j=0;j<24;j++){
 let side=noise(x,y+5)>.5?1:-1,span=18+noise(x,y+3)*40,a=u+side*span*(1-j/24),b=v-span+span*(j/24)**2
 oval(a,b,6,5,woods?'#362d3c':'#503044');oval(a,b-2,4,4,woods?'#936442':'#bf8476');rect(a,b-4,2,3,woods?'#ffca75':'#ffe4ae')
 }
 glow(u,v-3,31,woods?'#b3ff9b79':'#ff744972')
 }
 }
 ctx=c;return pic
}
function motes(rain=false){
 for(let i=0;i<(rain?140:56);i++){
 let x=(i*103+W*3+Math.sin(i+t)*6-(rain?t*42%W:0))%W,y=(i*71+t*(rain?165:6))%H
 if(rain)stroke(x,y,x-2,y+7,1,'#adccee80')
 else rect(x,y,2,1+i%2,i%2?'#ffdb77aa':'#ffe8d2b0')
 }
}
function field(){
 const m=s.m,z=m===6?32:16,off=m===3||m===6?0:96
 landscape??=makeField(m)
 const dx=path.length?(path[0][0]-s.x)*step:0,dy=path.length?(path[0][1]-s.y)*step:0
 ox=Math.round((s.x+.5+dx)*z-W/2);oy=Math.round((s.y+.5+dy)*z-H*.49)
 rect(0,0,W,H,!m?'#173454':'#0c1221')
 c.drawImage(landscape,-ox-off,-oy-(off?272:0))
 c.save();c.translate(-ox,-oy)
 if(m===3){
 for(let j=0;j<6;j++){
 let x=62+j*67,y=229+Math.sin(j)*6
 for(let a=0;a<65;a++){
 let b=y+Math.sin(a/65*Math.PI)*9;rect(x+a,b,1,1,'#4b2833')
 if(a%10===0)for(let h=0;h<6;h++)rect(x+a+h*.5,b+h,6-h,1,a%20?'#ffba42':'#eb515a')
 }
 sprite([O,T,J][j%3],x+15,269+Math.sin(t+j),j%2)
 }
 }
 if(m===5){
 if(!s.West||!s.East){
 for(let j=0;j<20;j++){
 let y=86+j*9
 stroke(224,y,314,y+13,7,'#452938');stroke(224,y,314,y+13,3,'#b86937')
 }
 }
 for(const [k,x,y] of [['West',4,15],['East',27,9]])if(s[k])stroke(x*16+8,y*16+8,280,230,2,'#fff8a8b0')
 }
 if(m===6)for(const city of world.towns){
 let x=(city.i%94+.5)*32,y=(city.i/94|0)*32
 c.textAlign='center';c.font='bold 9px sans-serif';rect(x-29,y-22,58,12,'#101128ce');c.fillStyle='#ffecbe';c.fillText(city.name,x,y-13)
 }
 for(const [x,y] of path)rect((x+.5)*z-1,(y+.5)*z-1,3,3,'#ffefa1')
 for(const [a,x,y,n,v] of extras()){
 if(m===3)sprite(v===-2?R:T,x*z+8,y*z+15,0,0,v===-2?.55:.72)
 else{rect(x*z+1,y*z+4,14,11,'#2d172d');rect(x*z+2,y*z+5,12,8,'#ae6639');rect(x*z+2,y*z+8,12,2,'#ffce68')}
 diamond(x*z+8,y*z-(m===3?19:6),'#83fafa')
 }
 if(m===2){
 if(s.rescue)sprite(C,26*16+8,12*16+13,2,0,1,'cast')
 else if(!s.party.some(a=>a.id===O))sprite(O,12*16+21,19*16+15)
 if(!s.rescue)for(let i=0;i<6;i++){
 let x=12*16-17+i%3*16,y=19*16+18+(i>>1)*6
 rect(x,y,14,9,'#70423a');rect(x+1,y+1,12,6,'#edceab');rect(x+2,y+1,4,4,'#a46548')
 }
}
if(s.rescue&&m===2)for(let j=0;j<6;j++){
 let p=tail[j+2];if(!p)continue
 rect(p[0]*16+1,p[1]*16+5,14,9,'#784738');rect(p[0]*16+3,p[1]*16+3,10,9,'#e7d6b0');rect(p[0]*16+6,p[1]*16+2,5,4,'#a35a46')
 }
 for(let i=(m===6?0:s.party.length-1);i>=0;i--){
 let p=i?tail[i-1]:[s.x,s.y],next=i>1?tail[i-2]:[s.x,s.y]
 if(!p)continue
 const a=i?(next[0]-p[0])*step:dx,b=i?(next[1]-p[1])*step:dy
 sprite(s.party[i].id,(p[0]+a+.5)*z,(p[1]+b+.9)*z,dir,path.length?1+(frame%2):0,m===6?.95:.79)
 }
 let o=tasks[s.k]
 if(m===1){
 for(let i=0;i<5;i++){let x=75+i*16;rect(x,148,3,19,'#39223a');rect(x+1,148,1,17,'#ffd187')}
 rect(75,148,67,4,'#452434');rect(75,148,67,1,'#ffd187')
 }
 if(m===5)for(let [x,y] of [[4,15],[27,9]]){
 oval(x*16+8,y*16,9,14,'#bf7934');oval(x*16+8,y*16,7,12,'#a7efff')
 }
 if(o){
 if(o.enemy!==undefined&&beasts?.naturalWidth)stamp(c,beasts,o.enemy,o.x*z+8,o.y*z+15+Math.sin(t*3)*2,o.big?52:32)
 diamond(o.x*z+8,o.y*z-(o.big?44:o.enemy!==undefined?24:12),'#ffdb62')
}
 c.restore()
 if(m!==6)motes(!m)
}
function diamond(x,y,k){
 y+=Math.sin(t*4)*2;glow(x,y,16,k+'a0')
 for(let j=-6;j<=6;j++){let w=6-Math.abs(j);rect(x-w-1,y+j,2*w+3,1,'#392337');if(w)rect(x-w,y+j,2*w+1,1,k)}
}
function scenic(k){
 const x=W/2,y=H*(k==='cover'?.5:.36)
 let sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#192342');sky.addColorStop(.54,'#cd8265');sky.addColorStop(1,'#15333c')
 rect(0,0,W,H,sky)
 if(k==='king'||k==='cover'){
 glow(x,y,128,'#ffce77ce');oval(x,y,64,64,'#ffeaaa')
 for(let j=0;j<5;j++)for(let a=0;a<W;a+=4){
 let b=y+5+j*22+Math.sin(a/29+j)*19+noise(a,4)*12
 rect(a,b,5,H,['#c47759','#995054','#673d4a','#3d3042','#171d30'][j])
 }
 c.save();c.translate(x,y+Math.sin(t)*2)
 for(let side of [-1,1]){
 c.save();c.scale(side,1)
 for(let i=0;i<60;i++){
 let a=11+i,b=-13-i*i/72
 if(k==='king'&&side===1&&i>25)break
 oval(a,b,7,6,'#532437');oval(a,b-2,6,4,'#e79546');rect(a,b-5,2,2,'#fff19d')
 if(i%14===0){
 stroke(a,b,a-8,b-20,4,'#80422f');stroke(a,b,a-7,b-24,2,'#ffc94a')
 for(let j=0;j<26;j++){
 let h=a-22+noise(i,j)*32,l=b-17-noise(j,i)*19
 oval(h,l,5,4,['#9f3435','#d56129','#ffb334','#fbe07a'][j%4])
 }
 }
 }
 for(let j=0;j<30;j++){rect(15+j,-10-j*.45,2,14-j*.45,'#553039');rect(16+j,-11-j*.45,1,3,'#e08b42')}
 c.restore()
 }
 for(let i=0;i<95;i++){
 let w=16+i*.42+noise(i,8)*6
 rect(-w,i,w*2,1,'#392439');rect(-w+2,i,w*.55,1,'#894035');rect(w*.5,i,w*.34,1,'#bb6339')
 }
 for(let i=-20;i<42;i++){
 let w=Math.round(23-13*Math.max(0,i)/42+Math.sin(i/7)*2)
 rect(-w,i,w*2,1,'#ec9a4c');rect(-w,i,w*.55,1,'#ab4a30');rect(w*.48,i,w*.5,1,'#743238');rect(-3,i,6,1,'#ffe192')
 }
 oval(0,37,10,6,'#402334')
 for(let h of [-1,1]){oval(13*h,7,6,4,'#341e30');oval(13*h,7,4,2,'#fff4a1');glow(13*h,7,14,'#ffce37aa')}
 c.restore();motes()
 }else if(k==='eye'){
 rect(0,0,W,H,'#15192c')
 for(let i=0;i<390;i++)oval(noise(i,1)*W,noise(i,4)*H,10,5,['#1c354e','#29465d','#152338'][i%3])
 oval(x,y,86,44,'#0e1122');oval(x,y,75,35,'#88bfc1')
 for(let i=34;i>0;i--)oval(x,y,i,i,['#4a463c','#916642','#c0934d','#eebe64'][i%4])
 oval(x,y,14,32,'#12142b');oval(x-13,y-17,8,5,'#fffee0');glow(x,y,100,'#ffd66459')
 if(s.silent)rect(0,y-48,W,99,'#172436ed')
 motes(true)
 }else if(k==='home'||k==='memory'){
 rect(0,0,W,H,'#261b2c')
 for(let i=0;i<W;i+=11){rect(i,0,10,H,'#66353a');rect(i,0,2,H,'#864532')}
 rect(x-49,y-88,98,88,'#36182a')
 for(let j=0;j<4;j++)rect(x-44+j%2*46,y-83+(j>>1)*39,42,35,'#ffdc8d')
 glow(x,y-40,110,'#ffb448ae');sprite(R,x+27,y+36,2,0,2.15);sprite(L,x-36,y+51,3,0,2)
 rect(0,y+26,W,H,'#462338');rect(0,y+25,W,5,'#c57c49')
 for(let j=-1;j<=1;j+=2){oval(x+j*36,y+43,22,9,'#e4c393');oval(x+j*36,y+41,13,6,'#a5552e')}
 if(k==='memory'){rect(0,0,W,H,'#080919');sprite(R,x,y+83,0,0,5);glow(x,y,105,'#ffb35363')}
 }else{
 rect(0,0,W,H,'#10152a')
 for(let i=0;i<225;i++)rect(noise(i,1)*W,noise(i,2)*H,1,1,i%3?'#5090b2':'#fffad4')
 if(k==='city'){
 for(let i=0;i<70;i++){
 let a=noise(i,4)*W,b=y-44+noise(i,8)*70+i
 rect(a,b,21,180,'#0c1123');rect(a,b,21,2,'#4b617a')
 for(let j=0;j<30;j++)rect(a+2+j%4*5,b+4+(j>>2)*7,2,3,j===5&&i%5===1?'#ffc064':'#23354f')
 }
 }else if(k==='pool'){for(let j of [-1,1]){oval(x+j*29,y+j*12,16,16,'#d8ffff');glow(x+j*29,y+j*12,64,'#7bcaffaa')}
 for(let i=0;i<45;i++)rect(x+Math.sin(i+t)*65,y+30+i*2,22,1,'#7be6ff7b')
 }else if(k==='shard'){for(let i=0;i<76;i++){let w=Math.min(i/3,(76-i)*2);rect(x-w,y-42+i,w*2,1,'#ffe7c0');rect(x+Math.sin(i/7)*w,y-42+i,3,1,'#cc7e25')}glow(x,y,85,'#ffbc5555')}
 else if(k==='title'){c.textAlign='center';c.fillStyle='#ffe3a2';c.font='22px Georgia';c.fillText('The Gods of Summer',x,y)}
 }
}
function arena(){
 const b=battle,y=Math.min(H*.32,H-130),a=arenas[s.m===1?1:s.m===2?3:s.m===4?0:2]
 if(a.naturalWidth){const scale=Math.max(W/a.width,H/a.height);c.drawImage(a,(W-a.width*scale)/2,0,a.width*scale,a.height*scale)}
 rect(0,0,W,H,'#0c13264a')
 if(beasts.naturalWidth)stamp(c,beasts,b.id,W*.27+(t-hit<.22?-4:0),y+24+Math.sin(t*3)*3,b.boss?114:84)
 s.party.forEach((u,i)=>sprite(u.id,W*.82-i%2*22-(b.actor===u.id?9:0),y-32+i*28,2,0,1.1,!u.hp||t-flash<.2?'hurt':u.id===b.actor&&t-hit<.24?'attack':'idle'))
 rect(6,8,W-12,45,'#0b1227e8');rect(12,29,W-24,3,'#603348');rect(12,29,(W-24)*b.hp/b.max,3,'#ff8861')
 c.textAlign='center';c.font='bold 9px sans-serif';c.fillStyle='#ffe7b0';c.fillText(b.name+'   '+b.hp+' / '+b.max,W/2,23);c.fillStyle='#fbfbef';c.fillText(b.intent+'   ◆ '+s.notes,W/2,45)
 if(t-hit<.45){c.fillStyle='#fff';c.fillText(b.log,W/2,y+46)}
}
function loop(ms){
 let dt=Math.min(.09,ms/1000-t);t=ms/1000
 if(!busy&&path.length){
 step+=dt*7
 if(step>=1){
 const [x,y]=path.shift()
 dir=x<s.x?2:x>s.x?3:y<s.y?1:0;tail.unshift([s.x,s.y]);tail.length=Math.min(tail.length,9)
 s.x=x;s.y=y;step=0;frame++
 if(s.party.some(a=>a.id===O)&&++s.stock>=120){s.bomb=Math.min(3,s.bomb+1);s.stock=0}
 if(!path.length||tasks[s.k]?.enemy!==undefined&&tasks[s.k].x===s.x&&tasks[s.k].y===s.y)arrive()
 }
 }
 if(stage)scenic(stage);else if(battle)arena();else if(s)field()
 requestAnimationFrame(loop)
}
function resize(){
 W=cv.width=216;H=cv.height=Math.round(W*(cv.clientHeight/cv.clientWidth));c.imageSmoothingEnabled=false
}
function hide(){busy=true;bar.innerHTML=top.innerHTML='';path=[];step=0}
function hud(){
 busy=false;save();theme()
 top.innerHTML='<div><b>'+levels[s.m]+'</b><small>Lv '+s.lv+' · '+s.pot+' tonics · '+s.coins+' p</small></div>'
 button('Menu',menu,top);bar.innerHTML=''
 let o=tasks[s.k]
 button(o?'◆  '+o.name+(s.rescue&&s.m===2&&!s.case?'<small>Optional · Orin’s instruments ↓ via Explore</small>':''):'◆  '+(world.towns.find(v=>v.i===s.y*94+s.x)?.name||'Road to Glenfell'),()=>o?walk(o.x,o.y):menu(),bar)
}
async function arrive(){
 hide()
 let o=tasks[s.k],extra=extras().find(([,x,y])=>x===s.x&&y===s.y)
 if(o&&s.x===o.x&&s.y===o.y){if(await o.act()!==false)s.k++}
 else if(extra)await take(extra)
 hud()
}
function walk(x,y){
 let p=route(x,y)
 if(!p)return note(110)
 path=p;step=0
 if(!p.length)arrive()
}
cv.onclick=e=>{
 if(busy)return doing?.()
 let r=cv.getBoundingClientRect(),z=s.m===6?32:16,a=((e.clientX-r.left)*W/r.width+ox)/z,b=((e.clientY-r.top)*H/r.height+oy)/z,o=tasks[s.k]
 for(let [x,y] of [...(o?[[o.x,o.y]]:[]),...extras().map(v=>v.slice(1,3))])if(Math.abs(a-x-.5)<.87&&b-y>=-1.75&&b-y<1.1)return walk(x,y)
 walk(Math.floor(a),Math.floor(b))
}
async function menu(){
 hide()
 for(;;){
 let opts=extras(),o=tasks[s.k]
 let k=await choose(levels[s.m],rows()+'<small>XP '+s.xp+'/'+s.lv*55+' · '+s.notes+' notes · '+[s.talent,s.style].filter(Boolean).join(' · ')+' '+(saved?'Autosaved':'Save unavailable')+'</small>',[s.pot?'Tonic × '+s.pot:'',muted?'Sound off':'Sound on','Help',s.m===6?'Walk to Glenfell':'Explore','Close'],true)
 if(k===0)await tonic()
 else if(k===1){muted=!muted;if(muted)musicPlayer.pause();else unlock()}
 else if(k===2)await say('Field|Tap the ground to walk. Tap a gold objective or the bottom button to follow it. Blue markers are optional. Explore lists nearby stops.','Battle|A round gives each ally one action. Strike restores focus and builds notes. Watch the enemy’s target above. A charge hits the whole party.')
 else if(k===3){
 if(s.m===6){hud();walk(3885%94,Math.floor(3885/94));return}
 const a=await choose('Explore','Choose a destination.',[...opts.map(v=>v[3]),'Back'],true)
 if(opts[a]){hud();walk(opts[a][1],opts[a][2]);return}
 }else break
 }
 hud()
}
async function begin(old){
 unlock();hide();show('');box.className='';box.innerHTML=''
 s=old||start();theme()
 if(!old)await say('Fallow Harbor  ·  Midnight|The harbor bell has been ringing for an hour. No ships have come in.','Commander|Tallis, take the high side. Jory, stay close to the water. If it moves, call out.','Jory|It’s the sea, sir.','Commander|Then use your judgment.','On foot|Tap to walk. The gold button follows your objective. Look for blue supplies or choose Explore in the menu.')
 hud()
}
function title(){
 show('cover');box.className='cover'
 box.innerHTML='<div><small>✦　 THE OPENING　 ✦</small><h1>The Gods<br>of Summer</h1></div><div></div>'
 const old=read(),root=box.lastChild
 if(old)button('Continue · '+levels[old.m],()=>begin(old),root)
 button('New journey',async()=>{unlock();if(old&&await choose('New journey','Replace your saved journey?',['Start over','Back']))return title();begin()},root)
}
resize();addEventListener('resize',resize);title();requestAnimationFrame(loop)
}
