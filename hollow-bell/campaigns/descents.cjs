// Authoring helpers. All coordinates and terrain are compiled before publication.
function plan(name,w,h,start,down,landing,rate){
 const a=Array.from({length:h},()=>Array(w).fill('#'))
 const p={name,start,down,landing,rate,loot:[],rows:a}
 function dot(x,y,ch){if(!a[y]||x<0||x>=w)throw Error(name+' '+[x,y]);a[y][x]=ch}
 function room(x,y,u,v,ch='.'){for(let j=y;j<=v;j++)for(let i=x;i<=u;i++)dot(i,j,ch)}
 function blob(x,y,rx,ry,ch='.'){
  for(let j=-ry;j<=ry;j++)for(let i=-rx;i<=rx;i++)if((i/rx)**2+(j/ry)**2<=1.06)dot(x+i,y+j,ch)
 }
 function path(width,ch,...points){
  let [x,y]=points[0]
  for(const [u,v] of points){
   while(true){
    blob(x,y,width,width,ch)
    if(x===u&&y===v)break
    x+=Math.sign(u-x);y+=Math.sign(v-y)
   }
  }
 }
 function finish(exit,props,loot,mark){
  for(const [x,y,ch] of props)dot(x,y,ch)
  if(exit[1]+1<h)room(0,exit[1]+1,w-1,h-1,'#')
  dot(...exit,'+');dot(...down,'>');dot(...mark)
  p.exit=exit;p.loot=loot;p.mark=mark.slice(0,2)
  p.rows=a.map(r=>r.join(''))
  return p
 }
 return {room,blob,path,finish}
}
function quarry(){
 const {blob,path,finish}=plan('Orchard cut',39,26,[7,22],[34,6],[33,6],[24,30])
 // Long winding ledge around a sinkhole, with a high fork to an abandoned store.
 path(1,'.',[7,24],[7,20],[3,16],[4,12],[10,6],[18,6],[23,11],[23,15],[28,20],[34,17],[35,12],[31,8],[34,5])
 for(const [x,y,w,h] of [[7,21,5,3],[6,11,4,3],[15,6,6,4],[22,12,3,4],[29,19,5,3],[34,6,3,4]])blob(x,y,w,h)
 path(1,'.',[13,6],[12,11],[15,14],[14,17])
 blob(14,17,4,2)
 path(1,'b',[24,13],[30,13])
 blob(30,13,2,2)
 return finish([7,24],[[4,20,'c'],[16,3,'c'],[24,11,'c'],[27,21,'c'],[33,4,'c']],[[12,17,'potion',2],[30,12,'ether',1]],[10,21,'@'])
}
function shaft(){
 const {blob,path,finish}=plan('Blind shaft',29,39,[22,35],[6,4],[7,4],[19,24])
 path(1,'.',[22,37],[20,32],[13,32],[8,27],[4,27],[4,22],[9,17],[10,11],[15,6],[20,6],[24,10],[24,17])
 path(1,'.',[24,17],[22,23],[18,26],[14,23],[14,20])
 path(1,'b',[10,12],[22,12])
 path(1,'.',[12,9],[8,5],[5,4])
 for(const [x,y,w,h] of [[21,34,4,3],[6,26,4,4],[10,15,3,4],[16,7,4,3],[23,14,3,5],[18,25,4,3],[6,5,4,3]])blob(x,y,w,h)
 return finish([22,37],[[7,24,'c'],[12,16,'c'],[16,5,'c'],[24,15,'c'],[4,5,'c'],[9,14,'P']],[[22,8,'ether',2],[18,26,'hipotion',1]],[23,18,'!'])
}
function customs(){
 const {room,path,finish}=plan('Counting house',43,23,[20,19],[38,4],[37,4],[21,27])
 room(15,16,25,21);room(2,12,9,19);room(4,3,13,8);room(19,4,24,10);room(34,2,40,7)
 room(9,16,16,18,'G');room(5,8,7,12,'G');room(13,5,19,6,'G')
 room(24,8,35,9,'G');room(34,6,36,9,'G')
 room(28,14,39,19);room(30,10,32,14,'G')
 path(1,'r',[20,20],[20,17]);room(37,11,39,15)
 // One-way pass issued in Shoal opens a loading ramp. Rime provides an office key.
 room(25,17,28,18,'s');room(20,11,21,15,'n')
 return finish([20,21],[[7,4,'m'],[3,15,'m'],[22,6,'m'],[34,18,'m'],[39,3,'m']],[[4,5,'hipotion',1],[38,12,'ether',2]],[16,19,'@'])
}
function rolling(){
 const {room,finish}=plan('Rolling mill',37,31,[5,27],[31,25],[30,25],[17,21])
 room(2,23,8,29);room(4,8,6,22,'G');room(2,3,10,8)
 room(10,5,15,6,'G');room(15,3,20,12)
 room(11,12,17,14,'G');room(10,14,16,21)
 room(16,18,23,19,'G');room(23,10,27,23)
 room(27,11,33,12,'G');room(30,4,34,11)
 room(24,23,26,26,'G');room(26,24,34,28)
 room(13,16,13,20,'r');room(18,4,18,11,'r')
 return finish([5,29],[[2,7,'m'],[6,25,'m'],[20,9,'m'],[24,14,'m'],[32,5,'m'],[33,24,'m'],[11,17,'P']],[[30,5,'hipotion',1],[10,4,'ether',1]],[33,8,'!'])
}
function cloister(){
 const {blob,path,room,finish}=plan('Sunken cloister',41,37,[20,33],[20,17],[20,18],[19,23])
 // Broken concentric gallery. The outer ring curls inward through the west transept.
 path(1,'.',[20,35],[20,32],[11,32],[4,25],[4,12],[12,4],[28,4],[36,12],[36,24],[30,30],[27,30])
 for(const [x,y] of [[20,32],[4,18],[20,4],[36,18],[29,29]])blob(x,y,3,3)
 room(24,28,25,33,'#')
 path(1,'b',[27,29],[27,23])
 path(1,'.',[27,22],[30,19],[30,15],[25,10],[15,10],[10,15],[10,21],[14,25],[18,25])
 path(1,'b',[18,24],[18,20])
 blob(20,18,4,3)
 
 room(20,21,21,29,'j')
 const floor=finish([20,35],[[5,17,'c'],[35,17,'c'],[20,3,'c'],[19,18,'c'],[29,29,'c']],[[12,5,'ether',1],[27,31,'hipotion',1]],[23,32,'@'])
 floor.returnBridge='cloister'
 floor.rate=[29,34]
 return floor
}
function crossing(){
 const {blob,path,finish}=plan('Isles of remembrance',45,31,[21,27],[5,6],[6,6],[16,20])
 for(const points of [[[20,26],[10,22]],[[23,26],[34,24],[39,14],[29,7],[21,14]],[[9,21],[19,14]],[[20,14],[7,6]],[[17,13],[16,4]]])path(1,'b',...points)
 path(1,'.',[21,29],[21,27])
 for(const [x,y,u,v] of [[21,26,4,3],[9,22,4,3],[34,24,4,3],[39,14,3,4],[29,7,3,3],[20,14,5,4],[5,6,4,3],[16,4,2,2]])blob(x,y,u,v)
 return finish([21,29],[[35,24,'c'],[8,21,'c'],[23,13,'c'],[3,6,'c'],[19,15,'P'],[30,6,'c']],[[16,4,'ether',2],[40,14,'hipotion',2]],[31,8,'!'])
}
module.exports={mine:[quarry(),shaft()],spire:[customs(),rolling()],ruins:[cloister(),crossing()]}
