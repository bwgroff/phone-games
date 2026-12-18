// Small gesture exercises share the command panel, clock and practice lifecycle.
;((E,D)=>{
 const gold='#ffda84',teal='#80f1d6',ice='#c5e5ff',red='#ff8776',navy='#0e2032',dim='#45637b'
 const tau=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
 const rand=n=>Math.floor(Math.random()*n)
 const near=(distance,perfect,falloff)=>clamp(1-(Math.abs(distance)-perfect)/falloff)
 const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
 function game(key,title,hint,ms,setup){
  E.register(key,hint,ms,(el,finish,time)=>{
   const cv=document.createElement('canvas')
   cv.style.cssText='display:block;width:100%;height:100%;touch-action:none;border-radius:8px'
   cv.setAttribute('aria-label',hint)
   el.append(cv)
   const g=cv.getContext('2d')
   const width=330,height=148
   let live=true,held=null,frameTime=0
   function size(){
    const r=cv.getBoundingClientRect()
    cv.width=Math.round(r.width*2);cv.height=Math.round(r.height*2)
    g.setTransform(cv.width/width,0,0,cv.height/height,0,0)
    g.lineCap=g.lineJoin='round'
   }
   size()
   function path(pts,color,w=2,fill=false){
    g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
    if(fill){g.fillStyle=color;g.fill()}else{g.lineWidth=w;g.strokeStyle=color;g.stroke()}
   }
   function ring(x,y,r,c,w=2,start=0,end=tau){
    g.beginPath();g.arc(x,y,Math.max(0,r),start,end)
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.fillStyle=c;g.fill()}
   }
   function gem(x,y,r,c){path([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],c,0,true)}
   function arrow(x,y,a,c){
    path([a+2.45,a,a-2.45].map((v,i)=>[x+Math.cos(v)*(i===1?0:10),y+Math.sin(v)*(i===1?0:10)]),c,3)
   }
   function pip(n,total){for(let i=0;i<total;i++)gem(165+(i-(total-1)/2)*16,137,5,i<n?teal:dim)}
   function target(x,y,r=16,c=gold){
    ring(x,y,r,c);ring(x,y,r*.56,c,1.5);ring(x,y,3,c,0)
   }
   function point(e){
    const r=cv.getBoundingClientRect()
    return [clamp((e.clientX-r.left)/r.width)*width,clamp((e.clientY-r.top)/r.height)*height]
   }
   const done=q=>{if(live){live=false;finish(clamp(q))}}
   const fx=ok=>AUD.sfx(ok?'ok':'miss')
   const state=setup({path,ring,gem,arrow,pip,target,done,fx})
   function send(type,e){
    if(!live)return
    const t=time()
    if(t>=1){done(state.score());return}
    state[type]?.(...point(e),t)
   }
   cv.onpointerdown=e=>{
    if(!live||held!==null||e.button!==0)return
    e.preventDefault();held=e.pointerId;cv.setPointerCapture(held);send('down',e)
   }
   cv.onpointermove=e=>{if(held===e.pointerId)send('move',e)}
   cv.onpointerup=e=>{if(held===e.pointerId){held=null;send('up',e)}}
   cv.onlostpointercapture=cv.onpointercancel=e=>{if(held===e.pointerId){held=null;send('cancel',e)}}
   return t=>{
    if(!live)return
    g.fillStyle=navy;g.fillRect(0,0,width,height)
    for(let x=15;x<330;x+=25)for(let y=12;y<148;y+=25)ring(x,y,.8,'#254159',0)
    state.draw(t,t-frameTime);frameTime=t
    if(t>=1)done(state.score())
   }
  })
  E.tasks[key].title=title
 }
 // Protection · sweep the shield under staggered attacks.
 game('bulwark','Shield wall','Slide the shield under each falling arrow. Keep your finger down between blocks.',3200,({path,arrow,pip,done,fx})=>{
  const first=rand(3),lanes=[first,(first+1+rand(2))%3]
  lanes.push((lanes[1]+1+rand(2))%3)
  const shots=lanes.map((lane,i)=>({x:60+lane*105,at:.36+i*.29}))
  let x=165,n=0,hit=0,flash=0,engaged=false
  function move(px){engaged=true;x=clamp(px,36,294)}
  return {down:move,move,score:()=>hit/3,draw(t){
   for(const s of shots){
    const y=103+310*(t-s.at)
    if(y>=103&&!s.spent){
     const ok=engaged&&Math.abs(s.x-x)<=42;s.spent=true;n++;hit+=+ok;fx(ok);flash=ok?1:-1
    }
    if(y>0&&!s.spent){path([[s.x,y-35],[s.x,y]],red,4);arrow(s.x,y,Math.PI/2,gold)}
   }
   const c=Math.abs(flash)>.05?(flash>0?teal:red):gold
   flash*=.87
   path([[x-39,113],[x,103],[x+39,113],[x,132]],'#355b72',0,true)
   path([[x-39,113],[x,103],[x+39,113]],c,5);arrow(x-50,115,Math.PI,ice);arrow(x+50,115,0,ice)
   pip(hit,3);if(n===3)done(hit/3)
  }}
 })
 // Command · send each column forward as its standard crosses the line.
 game('salvo','Fire in formation','Tap each column as its arrowhead reaches the gold line. You get one shot per column.',2850,({path,arrow,ring,done,fx})=>{
  const offset=rand(3),dir=rand(2)?1:2
  const beats=[0,1,2].map(i=>.37+((offset+dir*i)%3)*.255)
  const scores=[null,null,null]
  const score=()=>scores.reduce((a,b)=>a+(b||0),0)/3
  return {score,down(x,y,t){
   const i=Math.min(2,Math.floor(x/110))
   if(scores[i]!=null)return
   scores[i]=near(t-beats[i],.046,.094);fx(scores[i]>.6)
   if(!scores.includes(null))done(score())
  },draw(t){
   path([[10,41],[320,41]],gold,3)
   beats.forEach((beat,i)=>{
    const x=55+110*i,y=41+(beat-t)*148
    path([[x,15],[x,133]],dim,1)
    ring(x,41,16,scores[i]==null?gold:scores[i]>.6?teal:red,3)
    if(scores[i]==null){arrow(x,y,-Math.PI/2,ice);path([[x,y],[x,y+22]],ice,4)}
   })
  }}
 })
 game('lensAim','Bend light','Drag up or down to aim. Move left to spread the rainbow or right to narrow it. Line up all three colors until the rings fill.',5000,({path,ring,gem,arrow,done})=>{
  // A fixed angular dispersion in slope space. All three targets share a
  // reachable solution, even at the widest spacing and the edge of the field.
  const wall=300,gap=20+rand(27),center=74+(rand(2)?1:-1)*(10+rand(50-gap))
  const colors=['#ff554c','#54ff86','#649bff']
  let x=gap<33?82:203,y=center<74?91:57,active=false,lock=0
  const aim=()=>74+(y-74)*1.5
  const spread=()=>.2*(wall-x)
  const error=i=>aim()-center+(i-1)*(spread()-gap)
  const matches=()=>colors.filter((_,i)=>Math.abs(error(i))<=7).length
  const score=()=>active?matches()/3:0
  function move(px,py){
   active=true;x=clamp(px,43,229);y=clamp(py,37,111)
   if(matches()<3)lock=0
  }
  return {score,down:move,move,draw(t,dt){
   const mid=aim(),fan=spread(),slope=(mid-y)/(wall-x)
   const tip=wall+31
   const end=v=>mid+31*slope+v*(tip-x)*.2
   // Overlap adjacent spectral bands so the expanding fan has no dark seams.
   for(let j=0;j<144;j++){
    const v=j/64-1.125,h=clamp((v+1)/2)*232
    path([[x,y],[tip,end(v)],[tip,end(v+.032)]],'hsl('+h+',95%,58%)',0,true)
   }
   for(const [i,c] of colors.entries()){
    const fy=mid+(i-1)*fan
    path([[x,y],[wall,fy]],c,3)
    path([[x,y],[wall,fy]],'#ffffff82',1)
   }
   path([[0,y],[x,y]],'#b6eeff40',12);path([[0,y],[x,y]],'#eaffff',4)
   const a=Math.atan(slope)
   const vertices=[-Math.PI/2,Math.PI/6,5*Math.PI/6].map(v=>[x+24*Math.cos(v+a),y+24*Math.sin(v+a)])
   const tri=[...vertices,vertices[0]]
   path(tri,'#315178',0,true)
   vertices.forEach(([u,v],i)=>path([[u,v],[x,y],tri[i+1]],['#bdefff','#4887a6','#7f9dd5'][i],0,true))
   path(tri,'#e4fbff',2);gem(x,y,5,'#ffffff')
   for(let k=0;k<4;k++)arrow(x+31*Math.cos(k*tau/4),y+31*Math.sin(k*tau/4),k*tau/4,ice)
   lock=score()===1?Math.min(1,lock+dt/.055):0
   colors.forEach((c,i)=>{
    const ty=center+(i-1)*gap,hit=Math.abs(error(i))<=7
    ring(wall,ty,10,navy,0);ring(wall,ty,8,c,2.5)
    if(hit){
     ring(wall,ty,7,c,0)
     path([[wall-4,ty],[wall-1,ty+3],[wall+4,ty-3]],navy,2)
     if(lock)ring(wall,ty,10,'#fff',2,-tau/4,tau*(lock-.25))
    }else gem(wall,ty,3,c)
   })
   if(lock===1)done(1)
  }}
 })
 game('echo','Find the original','Follow the gold diamond as the three copies trade places. Tap it after the shuffle.',3900,({ring,gem,done})=>{
  const real=rand(3),spots=[0,1,2],moves=[]
  for(let i=0;i<3;i++){
   const a=rand(2),before=spots.slice()
   ;[spots[a],spots[a+1]]=[spots[a+1],spots[a]]
   moves.push([before,spots.slice()])
  }
  return {score:()=>0,down(x,y,t){if(t>=.68)done(Math.abs(x-(65+spots[real]*100))<=48?1:0)},draw(t){
   const s=clamp((t-.17)/.51)*3,[a,b]=moves[Math.min(2,Math.floor(s))]
   const p=clamp(s-Math.min(2,Math.floor(s))),q=(1-Math.cos(p*Math.PI))/2
   for(let i=0;i<3;i++){
    const x=65+100*(a[i]+q*(b[i]-a[i])),y=74+Math.sin(p*Math.PI)*(b[i]-a[i])*31
    ring(x,y,26,navy,0);ring(x,y,26,t>=.68?gold:dim,3)
    gem(x,y,16,i===real&&t<.17?gold:ice);gem(x,y,8,navy)
   }
  }}
 })

 game('windUp','Wind the clock','Trace clockwise around the dial to wind it one full turn. Start anywhere on the rim.',2400,({ring,arrow,done})=>{
  let a=null,travel=0
  function move(x,y){
   if(Math.hypot(x-165,y-74)<17){a=null;return}
   const v=Math.atan2(y-74,x-165)
   if(a!==null){
    const d=angle(v,a)
    if(Math.abs(d)<1.5)travel=Math.max(0,travel+d)
   }
   a=v
   if(travel>=tau-.15)done(1)
  }
  return {score:()=>travel/tau,down(x,y){a=null;move(x,y)},move,draw(t){
   ring(165,74,56,dim,8);ring(165,74,56,teal,8,-Math.PI/2,travel-Math.PI/2)
   for(let i=0;i<4;i++){
    const v=t*4+i*Math.PI/2
    arrow(165+56*Math.cos(v),74+56*Math.sin(v),v+Math.PI/2,gold)
   }
   if(a!==null)ring(165+56*Math.cos(a),74+56*Math.sin(a),7,ice,0)
  }}
 })
 game('brake','Stop time','Press and hold to brake the moving star. Let it coast into the gold ring. Release early to speed up again.',2700,({path,gem,target,done})=>{
  let x=28,v=255,brake=false
  const goal=216+rand(65),score=()=>near(x-goal,12,54)
  return {score:()=>v<=0?score():0,down(){brake=true},up(){brake=false},cancel(){brake=false},draw(t,dt){
   const next=clamp(v+(brake?-620:330)*dt,0,255)
   x+=dt*(v+next)/2;v=next
   path([[18,74],[310,74]],dim,3);target(goal,74,22)
   for(let i=1;i<5;i++)gem(x-i*11,74,7-i,dim)
   gem(x,74,12,brake?teal:ice)
   path([[x,104],[x+v*v/1240,104]],brake?teal:gold,4)
   if(x>321)done(0);else if(v<=0)done(score())
  }}
 })
 game('rewind','Reverse the sequence','Watch three flashes. Tap the same three positions in reverse order.',3750,({ring,gem,arrow,pip,done,fx})=>{
  const seq=[rand(3)];while(seq.length<3)seq.push((seq.at(-1)+1+rand(2))%3)
  let i=0,hits=0
  return {score:()=>hits/3,down(x,y,t){
   if(t<.43)return
   const ok=Math.min(2,Math.floor(x/110))===seq[2-i]
   fx(ok);hits+=+ok;if(++i===3)done(hits/3)
  },draw(t){
   const p=t/.14
   for(let j=0;j<3;j++){
    const hot=t<.42&&p%1<.8&&seq[Math.floor(p)]===j
    ring(55+110*j,77,34,t>=.43?gold:dim,3);gem(55+110*j,77,hot?25:12,hot?teal:dim)
   }
   if(t>=.43){arrow(160,19,Math.PI,gold);arrow(174,19,Math.PI,gold)}
   pip(i,3)
  }}
 })
 game('lob','Set the arc','Pull back from the bomb to aim the dotted arc. Release to land on the target.',3200,({path,ring,target,done})=>{
  let range=18
  const goal=202+rand(92),score=()=>near(100+range-goal,15,60)
  const move=x=>range=clamp((100-x)*2.55,18,210)
  return {score,down:move,move,up(x){move(x);done(score())},draw(){
   path([[8,112],[322,112]],dim,3);target(goal,112,19)
   for(let i=1;i<=16;i++)ring(100+range*i/16,112-300*(i/16)*(1-i/16),i===16?6:2,score()===1?teal:ice,0)
   const x=100-range/2.55
   path([[100,93],[x,101],[100,119]],gold,3)
   ring(x,101,11,red,0);ring(x-3,97,3,gold,0)
  }}
 })
 game('dose','Measure a dose','Hold anywhere to pour. Release when the liquid reaches the gold marks. You can top it up.',2700,({path,ring,done})=>{
  let down=false,amount=0
  const goal=.42+Math.random()*.42,score=()=>near(amount-goal,.05,.3)
  return {score,down(){down=true},up(){down=false;if(amount>=goal-.05)done(score())},cancel(){down=false},draw(t,dt){
   if(down)amount=clamp(amount+dt*1.8)
   const y=132-116*amount,mark=132-116*goal
   path([[126,y],[126,131],[204,131],[204,y]],amount>goal+.05?red:teal,0,true)
   path([[115,14],[124,14],[124,133],[206,133],[206,14],[215,14]],ice,3)
   for(let i=0;i<10;i++)path([[126,22+11*i],[135,22+11*i]],dim)
   for(const x of [89,195])path([[x,mark],[x+46,mark]],gold,5)
   if(down)ring(165,6+t*800%Math.max(y,1),4,teal,0)
   if(amount>=1)done(0)
  }}
 })
 game('bind','Bind the elements','Trace the glowing path in one drag. Start on the gold jewel and follow the arrows.',3000,({path,ring,gem,arrow,done,fx})=>{
  const flip=rand(2),reverse=rand(2)
  const pts=[38,122,208,292].map((x,i)=>[x,(i+flip)%2?110:38])
  if(reverse)pts.reverse()
  let n=0
  function move(x,y){
   const [px,py]=pts[n]
   if(Math.hypot(x-px,y-py)<=33){fx(true);if(++n===4)done(1)}
  }
  return {score:()=>n/4,down(x,y){n=0;move(x,y)},move,draw(){
   path(pts,dim,4)
   pts.forEach(([x,y],i)=>{
    if(i){
     const [a,b]=pts[i-1];arrow((x+a)/2,(y+b)/2,Math.atan2(y-b,x-a),gold)
    }
    ring(x,y,22,i===n?gold:dim,3);gem(x,y,14,i<n?teal:i===n?gold:ice)
   })
  }}
 })

 game('break','Break the seals','Smash the three glowing seals before they cool. Tap each cracked seal twice.',2550,({ring,path,gem,pip,done,fx})=>{
  const points=[48,126,204,282],locks=[rand(4)]
  while(locks.length<3)locks.push((locks.at(-1)+1+rand(3))%4)
  let taps=0
  return {score:()=>taps/6,down(x){
   if(Math.abs(x-points[locks[Math.floor(taps/2)]])>40)return
   fx(true);if(++taps===6)done(1)
  },draw(t){
   points.forEach((x,i)=>{
    const lit=i===locks[Math.floor(taps/2)]
    ring(x,73,31,lit?red:dim,3);gem(x,73,lit?22+Math.sin(t*36)*3:13,lit?gold:dim)
    if(lit&&taps%2)path([[x,48],[x-7,75],[x+5,70],[x-2,98]],navy,5)
   });pip(taps,6)
  }}
 })
 game('pulse','Heartbeats','Tap twice as the two peaks pass the gold line. The second follows close behind the first.',2000,({path,ring,done,pip,fx})=>{
  const beats=[.42+Math.random()*.12];beats.push(beats[0]+.24+Math.random()*.1)
  let n=0,q=0
  return {score:()=>q/2,down(x,y,t){
   const v=near(t-beats[n],.055,.1);q+=v;fx(v>.6)
   if(++n===2)done(q/2)
  },draw(t){
   const points=[[0,82]]
   for(const b of beats){
    const x=100+(b-t)*390
    points.push([x-36,82],[x-25,69],[x-13,86],[x,25],[x+12,115],[x+23,82])
   }
   points.push([Math.max(330,points.at(-1)[0]),82])
   path([[100,10],[100,123]],gold,3);path(points,red,4)
   ring(100,82,19,Math.abs(t-beats[n])<.055?teal:gold,3);pip(n,2)
  }}
 })
 // Each assignment names the actual technique; passive and instant actions stay instant.
 function link(key,ids,text='',bonus){
  for(const id of ids.split(' ')){
   const a=D.skills[id]
   if(!a?.use||!E.tasks[key])throw Error('Unregistered exercise '+id)
   a.drill=key
   if(text)a.text+=' '+text
   if(bonus){
    const base=a.use
    a.use=async(u,t,q)=>{await base(u,t,q);await bonus(u,t,q,id)}
   }
  }
 }
 link('bulwark','rampart citadel','Each arrow blocked adds 3% HP to each shield.',(u,t,q)=>D.ally().forEach(p=>D.shield(p,.09*q*p.mhp)))
 link('salvo','volley','Accurate volleys add up to 45% of your attack.',(u,t,q)=>!t.ko&&q>0&&D.physical(u,t,.45*q))
 link('lensAim','ray pinpoint lens')
 link('echo','haze vanishingact')
 link('windUp','quickstep flashpoint')
 link('brake','stall standstill deadhour')
 link('rewind','backlash')
 link('rewind','secondchance','Each correct flash restores 4% extra HP.',(u,t,q)=>D.ally().forEach(p=>D.heal(p,p.mhp*.12*q)))
 link('lob','firepot scatterbomb starbomb','Land on target for up to 25% extra damage.',(u,t,q,id)=>{
  const base={firepot:94,scatterbomb:178,starbomb:335}
  // The recipe determines the extra damage, independent of level.
  const extra=Math.round(base[id]*.25*q)
  if(extra)for(const p of D.enemy())Battle.dmg(p,extra,'#ffd687')
 })
 link('dose','tonic elixir silvermist','An accurate dose adds up to 80 HP.',(u,t,q,id)=>{
  for(const p of id==='silvermist'?D.ally():[t])D.heal(p,80*q)
 })
 link('bind','goldleaf philosopherstone','Trace the path for up to 65 extra shield per ally.',(u,t,q)=>D.ally().forEach(p=>D.shield(p,65*q)))
 link('break','crush avalanche','Break all three seals to recover 2 Rage.',(u,t,q)=>{if(q>=1)u.rage=Math.min(5,(u.rage||0)+2)})
 link('pulse','cleavesoul finalhunger','Recover up to 12% HP on the beats.',(u,t,q)=>D.heal(u,u.mhp*.12*q))
})(Exercises,Disciplines)

