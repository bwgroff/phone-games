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
  // A row is a shared masonry plinth with independently stepped bays above.
  function row(x,y,h,...widths){
   const w=widths.reduce((a,b)=>a+b)
   rect(x,y-h+1,w,h,'&')
   q.homes.push({x,y,w,h,widths})
  }
  const points=(ch,...coords)=>{for(const [x,y] of coords)a[y][x]=ch}
  const lamps=(...coords)=>points(port?'i':'l',...coords)
  if(snow){
   // Both terrace walls run from cliff to cliff. Every flight has a landing on each end.
   wall(1,10,37,2,2,15,29)
   wall(1,20,37,2,9,17,31)
   row(1,7,6,3,3,2);row(16,7,5,3,4)
   const high=house(23,7,5,4,'night','Valve room')
   row(28,7,5,3,2,3);prop('tank',36,7,2)
   row(1,16,4,3);row(9,16,4,3,3)
   rect(19,12,9,6,'*')
   row(28,16,4,3,3);row(34,17,5,4)
   prop('boiler',18,16,2,2);prop('tank',26,16,2)
   prop('cart',4,18,2);prop('boiler',34,19,2,2)
   row(1,27,5,3,3);prop('tank',9,26,2,2)
   const low=house(11,27,4,3,'night','Pump house')
   row(25,26,4,3,3);row(33,27,5,2,3)
   prop('winch',31,26,2,2)
   row(1,34,5,3,2,3);row(9,33,4,4);row(23,33,4,3,4);row(30,34,5,3,2,3)
   rect(13,30,3,5,'^');rect(20,30,3,5,'^')
   q.decks.push([14,29,6,'pipe'],[14,17,5,'pipe'],[22,8,6,'pipe'])
   q.vapour.push([19,14],[35,17],[10,23],[27,13],[37,4])
   line(1,10,6,10,'pipe');line(17,10,29,10,'pipe')
   line(11,20,17,20,'pipe');line(19,20,30,20,'pipe')
   lamps([8,8],[14,9],[18,8],[24,8],[31,9],[5,12],[11,18],[17,13],[20,18],[28,18],[8,22],[16,22],[19,27],[25,28],[37,22],[16,32],[19,32])
   points('^',[1,9],[36,9],[37,9],[36,28],[37,28],[1,28],[2,28])
   resident('Heater crew',15,25,'See the copper pipes? Follow them west to the pump house. The service tunnel comes out above the second flight of stairs.')
   resident('Miner',32,19,'My brother works the hoist. Twelve hours a day pulling baskets of coal up that shaft, and he still walks home uphill.')
   connect('Steam tunnels',low,high,'Fitter','The stairs at the far end come out above the old fountain. Mind the hot pipes.','ether')
  }else if(wood){
   // Millrace descends from the north spillway past the wheel into the lower canal.
   wall(1,7,8,2,4);wall(13,7,8,2,16);wall(30,7,8,2,31)
   wall(1,28,15,2,6,10);wall(19,28,19,2,22,33)
   rect(21,0,6,6,'m');rect(9,0,4,17,'~');rect(10,17,4,1,'~');rect(12,18,4,1,'~')
   rect(13,19,4,1,'~');rect(14,20,4,2,'~');rect(15,22,4,6,'~');rect(16,28,3,8,'~')
   rect(9,15,4,2,'|');rect(15,24,4,2,'|');rect(16,31,3,2,'|')
   q.falls=[[9,7,4,2],[9,11,2,3],[16,28,3,2]]
   row(1,5,4,3,3);row(13,5,4,3,2,3);row(27,5,4,4,3,3)
   row(1,13,4,3);row(15,13,3,3,3)
   row(27,10,4,3);row(31,14,4,3,2,2)
   row(28,19,4,3,3);row(34,20,5,2,2)
   const low=house(2,22,3,4,'temple','Dye shop')
   row(10,23,4,2,2)
   const high=house(28,26,4,4,'temple','Laundry')
   row(32,26,4,2,3)
   row(1,34,4,3,2,2);row(25,34,4,3,4);row(32,33,3,3,3)
   rect(1,25,4,3,'m');rect(20,22,3,4,'g')
   points('m',[7,4],[8,5],[7,6],[14,12],[1,16],[2,16],[3,17],[35,6],[36,6],[21,23],[20,24],[19,33],[20,34],[13,34],[14,34],[15,34],[37,26])
   prop('rice',19,23,2,2);prop('bales',28,13,2)
   q.decks.push([9,32,4,'arch'],[18,16,4,'arch'])
   line(4,24,12,25,'lamp');line(8,16,13,16,'lamp');line(20,12,28,12,'lamp')
   line(23,28,32,28,'ivy');line(1,7,3,7,'ivy')
   lamps([8,25],[13,26],[5,14],[20,16],[19,14],[23,11],[28,21],[4,17],[21,20],[9,30],[12,30],[15,9],[30,14],[24,31],[30,6])
   resident('Dyer',2,23,'We dry the cloth on the sunny bank. The dye shop has a passage under the canal to the laundry.')
   resident('Ferryman',19,19,'I used to ferry people across here. Then they built the second bridge.')
   connect('Old aqueduct',low,high,'Weaver','The stairs to the north lead out to the laundry on the east bank. My first week here I hauled everything over the bridge.','hipotion')
  }else{
   // A continuous quay wall along the market, with piers out over open water.
   for(let y=1;y<35;y++)path(1,y,y<7?19:y<13?21:y<17?20:y<23?18:y<28?11:10,1)
   row(1,5,4,3,3,3);row(10,5,4,2,3)
   const high=house(15,5,5,3,'slate','Customs')
   row(1,11,4,3,3,2);row(18,12,5,2,2)
   row(1,19,5,3);row(9,19,5,3)
   const low=house(3,24,4,3,'blue','Net loft')
   row(1,31,5,3,3)
   rect(1,32,5,3,'t');rect(1,22,2,5,'t');rect(10,31,1,4,'t')
   rect(19,18,14,3,'|');rect(21,14,10,2,'|')
   rect(29,13,2,3,'|');rect(26,13,4,2,'|')
   rect(11,22,11,2,'|');rect(11,23,3,5,'|');rect(12,23,2,8,'|');rect(12,29,7,2,'|')
   rect(31,18,2,9,'|');rect(30,24,5,3,'|')
   prop('crane',22,15,2);prop('crane',33,26,2)
   prop('bales',15,22,2);prop('bales',21,18,2)
   prop('fish',13,21,2);prop('fish',12,16,3);prop('fish',15,16,2)
   prop('bales',17,30,2)
   line(6,22,16,22,'flag');line(11,15,18,15,'flag');line(20,18,30,18,'flag')
   q.decks.push([7,32,4,'sail'])
   lamps([7,27],[10,28],[9,20],[12,17],[19,17],[24,15],[28,19],[17,7],[2,13],[11,7],[18,13],[14,29],[7,33])
   points('j',[1,21],[2,21],[3,25],[10,25],[17,21],[20,22],[30,25])
   resident('Dockhand',11,24,'Looking for Customs? Go through the net loft on the west side of the docks. You can skip the market.')
   resident('Fishmonger',16,17,'The red flags mean the boats are in. Give me ten minutes and I’ll have these cleaned.')
   connect('Bonded warehouse',low,high,'Clerk','Those steps lead to Customs. If you’ve got anything to declare, do it before you open that door.','ether')
  }
  for(const {x,y,size,cell} of m.spots){
   if(cell===11)continue
   const h=cell===10?2:cell===7?3:cell===2?4:size
   rect(x-(size>>1),y-h+1,cell===2?3:size,h,'Z')
  }
  const sx=MAPS.world.doors[base][0]
  if(port){rect(1,1,14,1,'~');rect(15,1,5,2,'~');rect(11,28,1,3,'|')
   // Shoal continues inland to the west. The three dock mouths face open sea.
   rect(0,0,1,36,'t');rect(0,0,15,2,'t');rect(0,35,8,1,'t')
   for(let x=15;x<=19;x++)rect(x,0,1,3-((x-15)>>1),'t')
   rect(20,5,2,2,'t');rect(22,7,1,3,'t')
   rect(10,35,1,1,'t')}
  if(snow){
   rect(1,1,8,1,'#');rect(1,22,2,1,'^');rect(1,17,2,3,'^');rect(1,12,1,1,'^');rect(34,12,4,1,'^')
   rect(1,29,3,1,'^');rect(35,29,3,1,'^');rect(16,1,22,2,'#');rect(23,3,5,1,'#')
   rect(36,3,2,4,'#');rect(36,18,2,2,'^');rect(9,34,4,1,'^');rect(23,34,7,1,'^')}
  if(wood){rect(1,1,8,1,'m');rect(13,1,25,1,'m')
   rect(7,2,2,5,'m');rect(37,2,1,5,'m');rect(27,6,3,1,'m')
   rect(32,34,6,1,'m');rect(19,34,1,1,'m')
   rect(1,22,1,3,'m');rect(1,30,5,1,'m');rect(35,30,3,1,'m');rect(1,14,2,2,'m')
   rect(35,21,3,2,'m');rect(37,23,1,3,'m');rect(23,22,2,2,'g')
   points('m',[23,22],[24,23],[26,25],[26,26],[25,25],[22,33],[23,33],[23,34])}
  path(sx,30,2,5);rect(sx,35,2,1,'+')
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
  for(const key in m.chests){const [x,y]=key.split(',').map(Number);if(a[y][x]!=='|')a[y][x]=road}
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
  const [cv,c]=GFX.canvas(624,576),{b,panel,rand,pipe,lantern}=brush(c,q.i+73)
  const at=(x,y)=>m.rows[y]?.[x]||' '
  const road=port?'d':'.'
  const rock=snow?['#13192c','#252b49','#353d62','#465883','#718ab5','#a4c3dd','#deedf6']:['#211927','#3d2937','#593743','#845245','#ae7352','#df9b68','#ffd38b']
  const green=snow?'#a5b9d2':port?'#b1b147':'#8e8936'
  const lamps=q.lamps=[]
  for(let y=0;y<36;y++)for(let x=0;x<39;x++){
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
  
  // Tide marks, capped pilings and shadows tie the warehouses to their quay.
  if(port)for(let y=1;y<35;y++)for(let x=1;x<38;x++){
   if(at(x,y)!=='~')continue
   const u=x*16,v=y*16
   for(const d of [-1,1])if('d&Zjti'.includes(at(x+d,y))){
    const edge=u+(d<0?0:12)
    b(edge,v,4,16,ink);b(edge+1,v,2,16,'#865542');b(edge+1,v,1,16,'#e4ad65')
    if(y%2)panel(edge-1,v+4,6,7,'#68453a',lit)
   }
   if('d&Zjti'.includes(at(x,y-1))){
    b(u,v,16,8,'#111c3999');b(u,v,16,5,ink);b(u,v,16,2,'#aa7051')
    b(u,v,15,1,'#edc28c');panel(u,v,4,7,'#7f5141',lit)
    b(u+rand(6),v+8,7,1,'#96ddd9')
   }
   if(at(x,y-1)==='|'&&x%2===0)panel(u+6,v-3,5,9,'#895945',lit)
  }
  // Shopfronts cast shadows into the street.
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
  if(o.widths){
   // A shared cornice, balconies and shop bays. The silhouette changes by district.
   const eave=base-29,depth=o.h*16-30
   const tops=snow?['#344766','#39425b','#46516b']:port?['#315977','#34685e','#933e35']:['#473549','#3d4852','#524045']
   const walls=snow?['#605463','#515469','#554454']:port?['#df995c','#e7b979','#ca7d58']:['#b47155','#995244','#c18c62']
   const trim=snow?'#a2bed3':port?'#f3d48b':'#d99352',dark=snow?'#25273a':'#502735'
   let x=0
   for(const [i,w] of o.widths.entries()){
    const width=w*16,mid=x+width/2
    const roof=tops[rand(3)],wall=walls[rand(3)],hi=base-o.h*16+rand(7)
    const edge=depth>40||depth>30&&rand(2)?eave-18:eave
    panel(x,edge,width,base-edge,wall,trim)
    for(let y=edge+1;y<base-2;y+=4){
     b(x+1,y,width-2,1,'#25183142')
     for(let k=x+2+(y%8);k<x+width-1;k+=9)b(k,y,1,4,'#21102444')
    }
    // Slate courses and a shaded party wall.
    b(x,hi,width,edge-hi,ink)
    for(let y=hi+2;y<edge;y+=4){
     b(x+1,y,width-2,3,roof)
     b(x+1,y,width-2,1,'#e4e3fa38')
     for(let k=x+2+y%7;k<x+width-2;k+=7)b(k,y,1,3,'#17152588')
    }
    b(x,hi,width,2,snow?'#c7dfea':trim)
    if(rand(3)===0){
     const u=x+width-11
     panel(u,hi-6,7,14,dark,trim);panel(u-1,hi-7,9,4,iron,trim)
     b(u+1,hi-2,2,9,wall)
    }
    if((i+o.x+o.y)%3===0){
     const y=edge-13
     panel(mid-7,y,14,13,dark,trim)
     for(let j=-4;j<6;j+=4)b(mid+j,y+2,2,7,rand(3)?lit:zinc)
     for(let k=0;k<=9;k++){
      b(mid-k,y-9+k,2*k+1,1,ink)
      b(mid-k,y-9+k,k,1,k%3?roof:trim)
      b(mid+k,y-9+k,2,1,snow?'#d3e0ec':copper)
     }
    }
    for(let y=edge;y<base-14;y+=18){
     const shop=y+18>=base-14
     panel(x,y,width,4,dark,trim)
     b(x,y+4,width,4,'#22162c66')
     for(let k=x+4;k<x+width-6;k+=10){
      const on=rand(5)
      panel(k,y+5,8,11,dark,trim)
      for(let t of [1,5]){
       b(k+t,y+6,2,8,on?(snow?'#e7873f':'#ffa94a'):iron)
       b(k+t,y+7,2,4,on?lit:zinc)
      }
      b(k-1,y+15,10,1,trim)
     }
     if(shop){
      panel(x,y+16,width,12,dark,trim)
      for(let j=2;j<width-5;j+=8)panel(x+j,y+18,7,9,rand(4)?wall:iron,trim)
      if(port&&(i+o.y)%3!==0){
       for(let j=0;j<width;j+=4){
        b(x+j,y+13,4,6,j%8?'#f6dba6':roof)
        b(x+j,y+19,3,1,dark)
       }
      }else{
       for(let j=2;j<width;j+=4)b(x+j,y+12,1,7,ink)
       b(x,y+12,width,1,trim);b(x,y+13,width,1,dark)
      }
     }
    }
    // Projecting guild bays and covered shop doors break up the shared frontage.
    const style=(o.x+o.y+i)%4
    if(style===1||style===2){
     const u=mid+(style===1?-4:3)
     panel(u-8,base-22,16,21,dark,trim)
     for(let k=-5;k<=5;k+=3)b(u+k,base-18,2,16,snow?iron:'#884537')
     b(u-6,base-18,12,3,lit);b(u-5,base-7,2,2,gold)
     panel(u-10,base-24,20,5,roof,trim)
     if(!port)lantern(u-14,base-20)
    }
    if(style===3){
     for(let j=0;j<16;j++){
      b(mid-j,edge-14+j,2*j+1,1,ink)
      b(mid-j,edge-15+j,j,1,j%4?roof:trim)
      b(mid+j-1,edge-15+j,2,1,trim)
     }
     panel(mid-9,edge,18,17,wall,trim)
     for(const k of [-6,-1,4])panel(mid+k,edge+3,4,10,lit,trim)
    }
    if(snow){
     for(let k=x+1;k<x+width-3;k+=3){
      b(k,edge,3,1+rand(3),'#b8d5e9')
      if(!rand(3))b(k,edge+2,1,rand(5)+1,'#cedeea')
     }
     if(style===0)pipe(x+5,hi+1,7,base-hi-5,true)
    }else if(!port){
     for(let j=0;j<6;j++){
      b(x+j,edge-6+j,width-2*j,2,j===0?trim:ink)
      b(x+1+j,edge-5+j,width-2*j-2,1,roof)
     }
     if(style===0)for(let k=x+6;k<x+width-6;k+=9)lantern(k,edge+1)
    }
    b(x+width-5,hi,5,base-hi,'#120e244c')
    b(x+1,edge,2,base-edge,trim)
    if(snow&&style%2===0)pipe(x+3,base-12,width-4,7)
    else if(!rand(3))lantern(x+3,base-16)
    x+=width
   }
   panel(0,base-4,W,4,iron,trim)
   return cv
  }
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
  c.drawImage(q.base,-Math.round(ox),-Math.round(oy),624*s,576*s)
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
  // Foam follows the current downstream, including the tailrace under the wheel.
  if(q.falls){
   const {b}=brush(c)
   for(const [x,y,w] of [[9,9,4],[16,30,3],[9,14,2]]){
    const left=x*T-Math.round(ox),top=y*T-Math.round(oy)
    for(let j=0;j<w*16;j++){
     const d=5+Math.round(2*Math.sin(j*.6+t*4)+2*Math.sin(j*.27-t))
     b(left+j*s,top,s,d*s,'#b6e3c95e')
     if(j%3===0)b(left+j*s,top+d*s,2*s,s,'#d0ffee98')
     if(j%7===1)b(left+j*s,top+Math.floor((j*5+t*12)%15)*s,3*s,s,'#93dbc3aa')
    }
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
   const x=k*101%624,y=(k*43+Math.floor(k/8)*7)%576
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
