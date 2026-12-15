// Plans use street coordinates. Facades, passages, gates and collision are built together.
const Quarters=(()=>{
 function build(m,i){
  const snow=i===2,port=i===3,wood=i===1,base=m.id
  const q=m.quarter={i,homes:[],props:[],lines:[],decks:[],vapour:[]}
  const a=m.rows.map(s=>Array.from(s)),road=port?'d':'.'
  Object.assign(m.leg,{':':L('stone'),'%':L('stone',1),'@':L('door',0,{door:1}),'&':L('stone')})
  const rect=(x,y,w,h,ch)=>{for(let j=y;j<y+h;j++)a[j].fill(ch,x,x+w)}
  const path=(x,y,w,h)=>rect(x,y,w,h,road)
  function wall(x,y,w,h,...stairs){
   rect(x,y,w,h,':')
   for(const k of stairs)rect(k,y,2,h,'%')
  }
  function prop(kind,x,y,w=1,h=1,solid=true){
   if(solid)rect(x,y-h+1,w,h,'&')
   q.props.push({kind,x,y,w})
  }
  function house(x,y,w,h,roof,name){
   rect(x,y-h+1,w,h,'&')
   q.homes.push({x,y,w,h,roof,name})
   const dx=x+(w>>1)
   if(name){a[y][dx]='@';a[y+1][dx]=road}
   return [dx,y]
  }
  const line=(x,y,u,v,kind)=>q.lines.push({x,y,u,v,kind})
  function resident(id,x,y,text,c='#bc6f41'){
   a[y][x]=road;m.npcs.push(person(id,x,y,c,[say(id,text)]))
  }
  function connect(name,from,to,actor,words,loot){
   const key=base+'Hall',indoor=port?'d':snow?'n':'s'
   const r=grid(23,15,(x,y)=>'#')
   function box(x,y,w,h,k=','){for(let j=y;j<y+h;j++)r[j].fill(k,x,x+w)}
   box(1,7,8,7);box(7,9,10,3);box(14,3,8,10);box(10,3,5,3)
   box(1,6,8,1,'U');box(10,2,12,1,'U')
   box(3,9,16,1,'r');box(4,9,1,5,'r');box(18,4,1,8,'r')
   for(const [x,y,t] of [[1,7,'R'],[2,7,'x'],[8,7,'o'],[8,13,'b'],[7,13,'x'],[12,3,'S'],[15,3,'A'],[20,3,'S'],[21,3,'S'],[20,12,'b'],[21,12,'R'],[15,11,'t'],[6,8,'t'],[4,14,'D'],[18,2,'D']])r[y][x]=t
   if(port){
    box(14,5,3,2,'x');box(20,6,2,5,'b');box(1,10,2,3,'x');r[3][15]='k'
   }else if(snow){
    for(const x of [2,7]){r[6][x]='H';r[7][x]='h'}
    for(const x of [14,16,20]){r[2][x]='H';r[3][x]='h';r[4][x]='A'}
   }else{
    for(const x of [3,7,14,20])for(const y of [7,11])r[y][x]='I'
    r[3][15]='o';r[3][20]='o';r[3][21]='Z'
   }
   const links={}
   for(const [[x,y],u,v,dir] of [[from,4,14,1],[to,18,2,0]]){
    m.links[[x,y]]=[key,u,v+(dir?-1:1),dir]
    links[[u,v]]=[base,x,y+1,0]
   }
   map(key,r,{...ILEG(indoor),D:L('stairs',1,{door:1})},{name,inside:indoor,music:m.music,amb:port?'birds':snow?'drip':'hearth',links,passage:base,
    npcs:[person(actor,5,8,'#43928d',[say(actor,words)])],chests:{'10,3':{item:loot,n:1}},canSave:true})
  }
  if(snow){
   // Three levels of the hillside, with offset stairs and a ravine east of the works.
   wall(1,10,10,2,6);wall(11,11,10,2,13);wall(21,10,13,2,28)
   wall(1,20,14,3,10);wall(15,21,6,2,15);wall(21,21,13,1,28)
   wall(1,28,12,2,9);wall(23,29,10,2,27)
   path(10,23,9,2);path(15,19,3,2);path(17,25,2,5)
   path(3,17,16,2);path(9,8,17,2);path(28,8,2,13);rect(28,10,2,2,'%')
   path(13,13,2,6);path(13,14,7,1)
   rect(20,18,8,2,'|');rect(19,16,2,2,'~');rect(20,20,7,1,'~')
   rect(21,27,7,2,road);rect(26,23,4,2,road)
   const low=house(11,27,4,3,'night','Pump house')
   const high=house(18,7,5,4,'night','Valve room')
   house(2,26,5,3,'night');house(25,6,4,3,'night')
   house(30,18,3,4,'night');house(10,16,3,3,'night')
   prop('boiler',18,17,2,2);prop('boiler',26,26,2,2)
   prop('tank',8,27,2,2);prop('tank',23,6,2,2)
   prop('winch',30,26,2,2);prop('cart',5,19,2)
   for(const [x,y] of [[9,17],[12,23],[17,20],[25,9],[27,12],[19,8],[17,13],[3,27],[11,8]])a[y][x]='l'
   q.decks.push([14,27,6,'pipe'],[12,17,6,'pipe'],[24,8,6,'pipe'])
   q.vapour.push([9,25],[18,15],[27,24],[7,13],[21,22],[24,4],[30,24],[14,24])
   line(3,21,9,21,'pipe');line(17,22,28,21,'pipe');line(17,11,27,10,'pipe')
   resident('Heater crew',15,25,'See the copper pipes? Follow them west to the pump house. The service tunnel comes out above the second flight of stairs.')
   resident('Miner',31,20,'My brother works the hoist. Twelve hours a day pulling baskets of coal up that shaft, and he still walks home uphill.')
   connect('Steam tunnels',low,high,'Fitter','The stairs at the far end come out by the cathedral. Mind the hot pipes.','ether')
  }else if(wood){
   // Canal town. The old millrace cuts through a hillside of stepped orchards.
   wall(1,6,14,2,5,11);wall(19,4,14,2,28)
   wall(1,16,11,1,5,9);wall(22,21,11,2,22,29)
   wall(1,27,8,2,4);wall(13,27,4,2);wall(22,28,11,2,25)
   rect(14,13,3,2,'~');rect(14,15,4,2,'|');rect(16,23,4,2,'~')
   rect(16,25,5,2,'|');rect(16,20,4,2,'~');rect(16,22,3,1,'~')
   
   for(const [x,y] of [[15,11],[16,11],[17,11],[15,12],[16,12],[17,12],[16,27],[17,27],[18,27]])a[y][x]='~'
   q.falls=[[15,11,3,2],[16,27,3,1]]
   path(5,8,1,8);path(8,14,6,2);path(7,24,9,2)
   path(21,12,2,9);path(22,23,10,2);path(29,13,2,8)
   const low=house(2,22,3,4,'temple','Dye shop')
   const high=house(25,27,5,3,'temple','Laundry')
   house(8,5,5,3,'temple');house(18,9,4,4,'temple')
   house(27,10,4,3,'temple');house(28,18,4,3,'temple')
   house(10,22,3,4,'temple')
   path(13,17,2,7);path(3,23,2,3);path(24,28,6,1)
   prop('rice',3,12,2,2);prop('rice',20,24,2,2)
   prop('bales',28,14,2);
   q.decks.push([9,30,4,'arch'],[19,15,4,'arch'])
   line(4,23,12,24,'lamp');line(13,15,20,15,'lamp');line(20,12,28,12,'lamp')
   line(22,21,31,21,'ivy');line(1,16,8,16,'ivy')
   q.vapour.push([6,19],[28,7],[9,2],[29,15],[26,24])
   for(const [x,y] of [[11,14],[20,16],[19,14],[23,11],[28,23],[4,17],[21,20],[8,29],[13,29]])a[y][x]='l'
   resident('Dyer',4,24,'We dry the cloth on the sunny bank. The dye shop has a passage under the canal to the laundry.')
   resident('Ferryman',19,19,'Keep an eye on the spray where the water drops. I lost my hat down there last spring.')
   connect('Old aqueduct',low,high,'Weaver','The stairs to the north lead out to the laundry on the east bank. My first week here I hauled everything over the bridge.','hipotion')
  }else{
   // Customs hill descends to the open market, with a second way out above the tide line.
   wall(2,9,8,2,6);wall(11,6,10,2,16)
   wall(2,25,6,2,5)
   path(5,11,7,2);path(10,10,2,12);path(7,20,3,3)
   path(8,22,3,7);rect(11,22,8,2,'|')
   path(9,14,10,2);path(12,17,7,2);path(17,14,2,9)
   rect(19,18,11,2,'|');rect(20,14,11,2,'|')
   rect(29,14,2,11,'|');rect(26,13,3,2,'|')
   rect(11,26,5,2,'|');rect(12,23,2,5,'|')
   const low=house(3,24,4,3,'blue','Net loft')
   const high=house(15,5,5,3,'slate','Customs')
   house(8,6,4,4,'green');house(3,5,4,3,'blue')
   house(18,11,3,3,'green')
   path(5,25,2,2);path(5,26,4,1);path(16,6,2,2);path(12,6,5,2);path(12,8,1,6)
   prop('crane',22,15,2);prop('crane',30,23,2)
   prop('bales',15,24,2);prop('bales',21,20,2)
   prop('fish',13,21,2);prop('fish',12,16,3);prop('fish',15,16,2)
   prop('bales',8,11,2);prop('bales',20,13,2)
   line(6,20,16,20,'flag');line(11,15,18,15,'flag');line(3,10,9,10,'ivy')
   line(20,18,30,18,'flag')
   q.decks.push([7,30,4,'sail'])
   for(const [x,y] of [[7,27],[10,28],[9,20],[11,16],[19,17],[24,15],[28,20],[17,8]])a[y][x]='i'
   resident('Dockhand',11,24,'Looking for Customs? Go through the net loft on the west side of the docks. You can skip the market.');
   resident('Fishmonger',16,17,'The red flags mean the boats are in. Give me ten minutes and I’ll have these cleaned.')
   connect('Bonded warehouse',low,high,'Clerk','Those steps lead to Customs. If you’ve got anything to declare, do it before you open that door.','ether')
  }
  for(const [j,n] of m.npcs.entries()){
   if(a[n.y][n.x]!=='|')a[n.y][n.x]=road
   if(typeof n.spr==='object')Object.assign(n.spr,{
    hair:['#753640','#37263c','#d9924b','#543534','#c8b9a4','#242135','#94502b','#513329'][j%8],
    hairStyle:['long','spiky','pony','short','bald'][j%5],
    skin:['#e6b485','#bb7851','#ffd8ae','#e1a670'][j%4],
    hood:snow&&j%3===0?'#48517c':undefined,band:port&&j%2===1,beard:j===4?'#98847c':j===7?'#513329':undefined,
    cape:!port&&j%2===0?'#863441':undefined,robe:wood&&j%2===0,accent:gold
   })
  }
  for(const key in m.chests){const [x,y]=key.split(',').map(Number);a[y][x]=road}
  // Protect old saved landmarks and service door approaches.
  for(const k in m.links){const [x,y]=k.split(',').map(Number);a[y][x]='@';a[y+1][x]=road}
  m.rows=a.map(row=>row.join(''))
 }
 // All static paint is rasterised once at field resolution. Depth-sorted roofs
 // and steam are separate so the party can move under pipes and gateways.
 const ink='#19182b',iron='#344059',zinc='#7085a0',copper='#a44f27',gold='#eb9f46',lit='#ffe299',pine='#314542',wine='#842f33'
 function brush(c,seed=3){
  const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>9)%n
  const b=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
  const panel=(x,y,w,h,color,top=gold)=>{
   b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,color);b(x+1,y+1,w-2,1,top)
   b(x+w-3,y+2,2,h-3,'#160f2955')
  }
  const pipe=(x,y,w,h,vert=false)=>{
   const a=vert?h:w
   for(let i=0;i<7;i++)b(x+(vert?i:0),y+(vert?0:i),vert?1:w,vert?h:1,[ink,'#753932','#f8b859','#b97143','#995535','#472635',ink][i])
   for(let i=1;i<a;i+=17)panel(x+(vert?-1:i),y+(vert?i:-1),vert?9:4,vert?4:9,iron,zinc)
  }
  const lantern=(x,y)=>{
   panel(x,y,8,11,wine);b(x+1,y+2,6,6,'#fc7726');b(x+2,y+2,3,5,lit)
   b(x-1,y+1,10,1,ink);b(x-1,y+8,10,1,ink);b(x+3,y+10,2,3,gold)
  }
  const crate=(x,y)=>{
   panel(x,y,15,14,'#7c4232','#e59650')
   for(let i=2;i<13;i+=4)b(x+i,y+2,1,10,'#43293a')
   for(let k=1;k<12;k++)b(x+k,y+12-k,2,2,'#c37c43')
   for(let j of [1,10])b(x+1,y+j,13,2,beam)
  }
  const beam='#874c34'
  return {b,panel,pipe,rand,lantern,crate}
 }
 function terrain(m){
  const q=m.quarter,snow=q.i===2,port=q.i===3
  const [cv,c]=GFX.canvas(560,512),{b,panel,rand,pipe,lantern}=brush(c,q.i+73)
  const at=(x,y)=>m.rows[y]?.[x]||' '
  const road=port?'d':'.'
  const rock=snow?['#13192c','#252b49','#353d62','#465883','#718ab5','#a4c3dd','#deedf6']:['#211927','#3d2937','#593743','#845245','#ae7352','#df9b68','#ffd38b']
  const green=snow?'#a5b9d2':port?'#b1b147':'#8e8936'
  const lamps=q.lamps=[]
  for(let y=0;y<32;y++)for(let x=0;x<35;x++){
   const a=at(x,y),u=x*16,v=y*16
   if('li'.includes(a))lamps.push([u+8,v-3])
   if(a===':'){
    b(u,v,16,16,rock[0])
    for(let j=-2;j<16;j+=6){
     for(let i=-(rand(4));i<16;){
      const w=5+rand(9),h=5+rand(5),k=rand(2)+1
      for(let t=0;t<h;t++){
       const left=Math.max(0,i+(t<2?2:t>=h-2?1:0)),right=Math.min(16,i+w-1-rand(2))
       if(left>=right||j+t<0||j+t>=16)continue
       b(u+left,v+j+t,right-left,1,rock[t<2?k+2:t>h-3?1:k+1])
       b(u+right-2,v+j+t,2,1,rock[k]);if(t<h-2)b(u+left,v+j+t,1,1,rock[4])
      }i+=w
     }
    }
    if(at(x,y-1)!==':'){
     b(u,v,16,4,rock[0]);b(u,v-2,16,3,snow?rock[6]:green)
     for(let j=0;j<16;j+=2){
      const h=rand(6)
      b(u+j,v-1,2,2+h,snow?rock[4]:'#555c2a')
      b(u+j,v-2,2,h,snow?rock[6]:'#a19a40')
     }
     if(x%3===0){
      const l=at(x,y+1)===':'?32:16
      panel(u+4,v+1,7,l-1,snow?iron:'#683936',rock[4]);panel(u+2,v,11,5,rock[2],rock[5])
      for(let j=6;j<l;j+=7)b(u+6,v+j,2,1,gold)
     }
    }
    if(at(x,y+1)!==':'){
     b(u,v+16,16,6,'#0e102553');b(u,v+16,16,2,'#06091c70')
     for(let j=0;j<14;j++){const w=rand(5)+1;b(u+rand(14),v+14+rand(5),w,2,rock[1+rand(3)])}
    }
   }else if(a==='%'){
    for(let j=0;j<16;j+=4){
     for(let k=0;k<4;k++)b(u,v+j+k,16,1,rock[[5,4,2,0][k]])
     b(u+rand(14),v+j,2,1,rock[6])
    }
    for(let d of [-1,1])if(at(x+d,y)!=='%'){
     const X=d===1?u+13:u
     b(X,v,3,16,rock[1]);b(X+1,v,1,16,gold)
     if(at(x,y-1)!=='%'||at(x,y+1)!=='%')panel(X-1,v+9,5,7,rock[2],rock[5])
    }
   }else if(a===road||a==='g'||a==='*'){
    if(a===road){
     // Offset paving stones, wear at the edges and occasional patched slabs.
     const colors=snow?['#576a87','#495c7a','#647a92','#51617a']:port?['#bf926b','#cea576','#dfbb8a','#cb9970']:['#896655','#9e8066','#947365','#815d56']
     b(u,v,16,16,colors[1])
     for(let j=0;j<16;j+=4){
      const y0=v+j,offset=((y0/4)%2)*5
      for(let k=-offset;k<16;k+=10){
       const start=Math.max(0,k),w=Math.min(16,k+10)-start
       const x0=u+start
       b(x0,y0,w,4,colors[rand(4)])
       b(x0,y0+3,w,1,'#201a332e')
       if(k>=0)b(x0,y0,1,3,'#201a332e')
       if(w>3)b(x0+1,y0,w-2,1,'#fffdea26')
       if(!rand(3))b(x0+rand(w),y0+2,1,1,'#27163256')
      }
     }
     for(const d of [-1,1])if(![road,'@','%','|'].includes(at(x+d,y))){
      for(let j=0;j<16;j++){
       const w=rand(4)+1
       b(u+(d<0?0:16-w),v+j,w,1,snow?'#adc2dd85':'#60433165')
      }
     }

    }
    if(at(x,y-1)==='Z'||at(x,y-1)==='&'){
     b(u,v,16,5,'#1b152a45');b(u,v,16,2,'#110f2566')
    }
    for(let [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
     const n=at(x+dx,y+dy)
     if(n===road&&a!==road){
      for(let k=0;k<7;k++){
       const X=u+(dx?(dx>0?14:0):rand(15)),Y=v+(dy?(dy>0?14:0):rand(15))
       b(X,Y,2,2,snow?'#e0eefa':'#524633');b(X,Y,1,1,green)
      }
     }
     if(n==='~'){
      const X=u+(dx>0?13:0),Y=v+(dy>0?13:0)
      b(X,Y,dx?3:16,dy?3:16,ink);b(X,Y,dx?1:16,dy?1:16,rock[5])
     }
    }
   }else if(a==='|'){
    for(let j=0;j<16;j+=4){
     b(u,v+j,16,4,'#412739');b(u,v+j,15,3,rand(3)?'#99593a':'#884839')
     b(u+1,v+j,13,1,'#d7955b');b(u+3+rand(7),v+j+1,4,1,'#663437')
    }
    if(at(x,y-1)==='~'||at(x,y+1)==='~'){
     const Y=v+(at(x,y-1)==='~'?0:13)
     b(u,Y,16,3,ink);b(u,Y,16,1,'#edaa64');if(x%2===0)panel(u,Y-3,6,7,'#59363b',gold)
    }
   }else if(a==='~'){
    const color=snow?'#193660':port?'#166584':'#1b514f'
    b(u,v,16,16,color)
    for(let j=0;j<8;j++)b(u+rand(13),v+rand(15),rand(5)+1,1,rand(2)?'#6cd0bc29':'#10163735')
    if(!'~ '.includes(at(x,y-1))){
     b(u,v,16,6,'#121b3199');b(u,v,16,2,ink)
     for(let k=0;k<3;k++)b(u+rand(13),v+4+rand(3),4,1,'#89d2d975')
    }
   }
  }
  // A warm, low shopfront on each block and shadows that reach the street.
  for(const h of [...q.homes,...m.spots.filter(s=>s.cell!==11).map(s=>({x:s.x-(s.size>>1),w:s.size,y:s.y}))]){
   const X=h.x*16,Y=h.y*16+16
   for(let j=0;j<10;j++)b(X+2+j,Y+j,h.w*16-3,1,j<4?'#140e275a':'#1b10282b')
   for(let j=0;j<2;j++)lamps.push([X+(j?h.w*16-12:12),Y-21])
  }
  for(const {x,y,u,v,kind} of q.lines){
   const n=(u-x)*16
   if(kind==='pipe'){pipe(x*16,y*16,n,7);pipe((u-1)*16,(y-1)*16,7,22,true);continue}
   for(let j=0;j<=n;j++){
    const X=x*16+j,Y=y*16+Math.round((v-y)*j*16/n+Math.sin(j*Math.PI/n)*9)-(kind==='ivy'?0:21)
    if(kind==='ivy'){
     const d=rand(12)
     for(let k=0;k<d;k+=3)b(X,Y+k,2,3,['#384129','#63743c','#86853b'][rand(3)])
     if(!rand(7))b(X,Y+d,2,2,'#ef964a')
    }else{
     b(X,Y,1,2,ink)
     if(kind==='flag'&&j%10===0)for(let k=0;k<7;k++)b(X-3+(k>>1),Y+k+1,7-2*(k>>1),1,['#ffd990','#db4740','#36a998'][j/10%3])
     if(kind==='lamp'&&j%22===9){lantern(X-3,Y+1);lamps.push([X,Y+6])}
    }
   }
  }
  // Patches of low light join the separate surfaces along the street.
  for(const {x,y,w,h} of [...q.homes,...m.spots.map(s=>({x:s.x-(s.size>>1),w:s.size,y:s.y,h:s.size}))]){
   for(let j=0;j<h*16;j++){
    let len=Math.floor(3+j/6)
    b((x+w)*16,(y+1)*16-j,len,1,'#170f2d4d')
    b((x+w)*16+len,(y+1)*16-j,4,1,'#170f2d22')
   }
  }
  return cv
 }
 function architecture(o,i){
  const snow=i===2,port=i===3,W=o.w*16
  const [cv,c]=GFX.canvas(W,128),{b,panel,pipe,lantern,rand,crate}=brush(c,o.x+o.y*313)
  const base=126
  if(o.roof){
   const h=snow?Math.max(2,o.h-1):o.h
   const art=GFX.house(o.w,h,o.roof,o.name?'house':'elder',o.w>>1)
   c.drawImage(art,0,base-art.height)
   const center=(o.w>>1)*16+8
   // Closed houses have a projecting window in place of the generic door.
   if(!o.name){
    panel(center-9,base-25,18,24,snow?iron:'#66373b','#c48757')
    for(let j=0;j<3;j++){b(center-7+j*5,base-22,4,12,'#fa953b');b(center-7+j*5,base-21,3,6,lit)}
    panel(center-11,base-10,22,4,'#632d2d','#dea466')
   }else{
    panel(center-10,base-23,20,23,'#39202e','#ffcc6c')
    b(center-7,base-19,14,19,ink);b(center-5,base-16,10,16,'#170e18')
    for(let k=0;k<3;k++)b(center-9,base-4+k*2,18,1,k===0?gold:'#ae8264')
    for(const k of [-15,8])lantern(center+k,base-20)
   }
   if(snow){
    pipe(3,base-28,W-6,6);pipe(5,base-26,6,26,true)
    if(o.w>=4){
     const X=W-17,Y=base-o.h*16-17
     panel(X,Y,11,37,iron,zinc);panel(X-2,Y-2,15,6,iron,'#e6fbff')
     for(let j=0;j<4;j++)b(X,Y+6+j*7,11,2,zinc)
    }
   }else if(port){
    for(let j=1;j<W-4;j+=6){b(j,base-29,6,8,j%12===1?'#994044':'#ffe29e');b(j,base-21,5,2,j%12===1?'#6b2938':'#c38e69')}
   }else{
    for(let j=1;j<W-4;j+=12)b(j,base-31,8,2,'#f09e49')
   }
   for(const k of [0,W-3])b(k,base-40,3,40,'#180f244f')
  }else if(o.kind==='tank'||o.kind==='boiler'){
   const h=o.kind==='tank'?52:35
   panel(3,base-h,26,h,iron,zinc)
   for(let j=0;j<9;j++)b(4+j*3,base-h+3,2,h-4,['#4e5066','#72717b','#c69a74','#977562','#6b5350','#664644','#503942','#392b37','#2b2335'][j])
   for(let y=base-h;y<base;y+=13){
    panel(1,y,30,5,'#50322e','#d69853');for(let x=4;x<29;x+=6)b(x,y+2,2,1,lit)
   }
   pipe(18,base-h-9,7,16,true)
   if(snow)b(2,base-h-1,27,2,'#d6e5fa')
   if(h===35){panel(7,base-17,18,16,wine);for(let x=10;x<24;x+=4)b(x,base-15,2,12,gold)}
  }else if(o.kind==='winch'||o.kind==='crane'){
   const cold=o.kind==='winch'
   for(let j=0;j<2;j++){
    const x=j?22:4
    panel(x,base-54,6,54,iron,cold?zinc:gold)
    for(let k=0;k<46;k+=3)b(x+(j?-1:1)*Math.floor(k/3),base-k-6,4,4,cold?zinc:'#ac6d43')
   }
   panel(0,base-56,32,7,'#603741',cold?'#d5dff0':gold)
   for(let x of [12,19])b(x,base-50,1,38,ink)
   crate(9,base-20)
  }else if(o.kind==='bales'||o.kind==='cart'){
   crate(2,base-16);crate(16,base-15);crate(9,base-29)
   if(o.kind==='cart'){panel(0,base-14,32,11,iron,zinc);for(let x of [3,21])panel(x,base-7,7,7,ink,zinc)}
  }else if(o.kind==='fish'){
   for(let x of [2,W-5])panel(x,base-30,4,29,copper)
   for(let j=0;j<W;j+=5){
    const col=j%2?'#edc587':o.w===2?'#247785':'#c14136'
    b(j,base-33,5,12,col);b(j,base-22,4,3,col);b(j,base-30,5,2,'#fff4db33')
   }
   panel(0,base-10,W,10,'#855039','#e5a653')
   for(let j=3;j<W-5;j+=7){b(j,base-12,5,3,zinc);b(j,base-12,4,1,'#aee5db');b(j+4,base-13,1,5,'#779894')}
  }else if(o.kind==='rice'){
   for(let k=0;k<4;k++){const x=k%2*16,y=base-18-14*(k>>1);panel(x,y,15,18,'#a3883d',lit);b(x+7,y,2,18,ink);b(x,y+8,15,2,ink)}
  }
  return cv
 }
 function draw(c,m,T,ox,oy,t,tall){
  const q=m.quarter,s=T/16
  q.base??=terrain(m)
  c.drawImage(q.base,-Math.round(ox),-Math.round(oy),560*s,512*s)
  for(const row of q.falls||[]){
   const [x,y,w,h]=row
   const {b,panel}=brush(c)
   const left=x*T-Math.round(ox),top=y*T-Math.round(oy)
   for(const end of [left-5*s,left+w*T-2*s]){
    panel(end,top-3*s,7*s,h*T+5*s,'#654046','#d99158')
    for(let j=0;j<h*16;j+=6)b(end,top+j*s,7*s,s,ink)
   }
   b(left,top-2*s,w*T,2*s,'#7fbcba')
   for(let j=0;j<w*16;j++){
    const X=x*T+j*s-Math.round(ox),Y=y*T-Math.round(oy)
    c.fillStyle=['#5b9fa2','#74bdbe','#b4e6d6','#e3f4d9'][(j*j+Math.floor(j/3))%4]
    c.fillRect(X,Y,s,h*T);c.fillStyle='#e3fff7'
    c.fillRect(X,Y+((t*38+j*19)%(16*h))*s,s,3*s)
    const foot=Y+h*T
    b(X,foot-2*s,s,(4+Math.round(2*Math.sin(t*6+j*.67)))*s,'#a7e5da')
    b(X,foot+(Math.floor(Math.sin(j+t*3)*2)+3)*s,s,s,'#e2fffa')
   }
  }
  for(const o of [...q.props,...q.homes]){
   o.pic??=architecture(o,q.i)
   tall.push({x:o.x,y:o.y,district:o})
  }
  for(const [x,y,w,kind] of q.decks)tall.push({x,y,district:{kind,w}})
 }
 function paint(c,tile,x,y,T,t){
  const o=tile.district,s=T/16
  if(o.pic){c.drawImage(o.pic,x,y+T-128*s,o.pic.width*s,128*s);return}
  c.save();c.translate(x,y);c.scale(s,s)
  const {b,panel,lantern,pipe}=brush(c)
  const w=o.w*16
  const near=Field.py>=tile.y-2&&Field.py<=tile.y&&Field.px>=tile.x&&Field.px<tile.x+o.w
  if(near)c.globalAlpha=.45
  if(o.kind==='pipe'){
   pipe(0,-12,w,7)
   for(let k of [2,w-7]){panel(k,-14,6,29,iron,zinc);b(k+1,-13,3,2,lit)}
   panel(0,-4,w,4,iron,zinc)
  }else{
   for(let k of [4,w-10]){panel(k,-21,6,34,wine,gold);panel(k-2,6,10,8,iron,zinc)}
   panel(0,-19,w,6,wine,gold)
   if(o.kind==='arch'){
    for(let j=0;j<7;j++)b(j,-29+j,w-j*2,2,j%3?pine:ink)
    b(0,-30,w,1,gold);panel(3,-10,w-6,4,wine,gold)
    lantern(11,-7);lantern(w-19,-7)
   }else for(let j=10;j<w-14;j+=6)b(j,-14,6,10-(j%4),j%12<6?lit:'#20828a')
  }
  c.restore()
 }
 function air(c,m,T,ox,oy,t){
  const q=m.quarter,s=T/16
  c.save();c.translate(-Math.round(ox),-Math.round(oy));c.scale(s,s)
  const {b}=brush(c)
  for(let k=0;k<650;k++){
   const x=k*101%560,y=(k*43+Math.floor(k/8)*7)%512
   if(m.rows[y>>4]?.[x>>4]==='~')b(x,y,2+Math.round(2*Math.sin(k+t*2)),1,'#93e4cb70')
  }
  for(const [x,y] of q.vapour)for(let j=0;j<6;j++){
   const f=(t*.46+j/6+x*.71)%1
   c.globalAlpha=(1-f)*.37
   const d=Math.floor(2+f*6),X=x*16+f*12+Math.sin(t*2-f*5)*4,Y=y*16-f*38
   b(X,Y,d*2,d,'#c2c6dc');b(X+2,Y-2,d,d,'#fff7ef')
  }
  c.globalCompositeOperation='lighter'
  const glow=Field.glow('255,140,50',25,.31)
  for(const [x,y] of q.lamps){
   c.globalAlpha=(q.i===3?.23:.8)+Math.sin(t*3+x)*.08;c.drawImage(glow,x-25,y-25)
  }
  c.restore()
 }
 function landing(m,x,y){
  // Old saves can point into new masonry. Relocate only invalid field positions.
  const safe=(u,v)=>{
   const l=m.leg[m.rows[v]?.[u]]
   return l?.walk&&!l.door&&!l.exit&&!m.chests[[u,v]]&&!m.npcs.some(n=>n.x===u&&n.y===v)
  }
  if(safe(x,y)){
   if(!m.quarter.reachable){
    const seen=m.quarter.reachable=new Set(),todo=[MAPS.world.doors[m.id]]
    while(todo.length){
     const [u,v]=todo.pop(),k=u+','+v
     if(seen.has(k)||!safe(u,v))continue
     seen.add(k);todo.push([u+1,v],[u-1,v],[u,v+1],[u,v-1])
    }
   }
   if(m.quarter.reachable.has(x+','+y))return [x,y]
  }
  return MAPS.world.doors[m.id].slice(0,2)
 }
 return {build,draw,paint,air,landing}
})()
