// Town architecture uses the same 16-pixel grid, roof and facade tiles as the field.
const District = (() => {
 const cache=new Map()
 const ink='#211b30', wood='#714034',beam='#a66138',brass='#e6ac50',ivory='#ffe7ac',slate='#475878',ice='#b6d8e3'
 function make(n,size,phase){
  const W=size*16,X=W/2,H=W+16,Y=H-3
  const [cv,g]=GFX.canvas(W,H)
  g.imageSmoothingEnabled=false
  const r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),w,h)}
  const box=(x,y,w,h,color,edge=ink)=>{r(x,y,w,h,edge);r(x+1,y+1,w-2,h-2,color)}
  const disc=(x,y,radius,color)=>{for(let j=-radius;j<=radius;j++){const a=Math.floor(Math.sqrt(radius*radius-j*j));r(x-a,y+j,2*a+1,1,color)}}
  const pole=(x,y,h)=>{r(x,y,4,h,ink);r(x+1,y,2,h,wood);r(x+1,y,1,h,beam)}
  const house=(roof,w,h,x,y,kind='house')=>{
   const pic=GFX.house(w,h,roof,kind,w>>1)
   g.drawImage(pic,x,y-pic.height)
  }
  const lamp=(x,y)=>{
   box(x,y,6,9,'#db5129');r(x+2,y+2,2,5,'#ffb535');r(x,y+4,6,1,brass);r(x+2,y+9,2,2,ink)
  }
  const steps=(x,w)=>{r(x-w/2,Y-1,w,4,ink);r(x-w/2+1,Y-1,w-2,1,'#d9bf93');r(x-w/2,Y+1,w,1,'#968572')}
  const roof=(x,y,w,h,color,light)=>{
   for(let j=0;j<h;j++){
    const a=2+Math.floor((w/2-2)*j/h)
    r(x-a,y+j,a*2,1,ink)
    r(x-a+1,y+j,a*2-2,1,j%5?color:ink)
    r(x-a+1,y+j,a-1,1,j%5?light:color)
    if(j%5===1)r(x-a+1,y+j,a,1,ice)
   }
   r(x-w/2,y+h,w,2,ink);r(x-w/2+1,y+h,w-2,1,light)
  }
  const sign=(word,x,y)=>{
   const letters={I:'72227',N:'9db99',F:'f8e88',O:'69996',R:'e9ea9',G:'78b97',E:'f8e8f',M:'9ff99',A:'25755',T:'72222'}
   const width=word.length*5+4
   box(x-width/2,y,width,10,brass)
   r(x-width/2+1,y+1,width-2,1,ivory)
   ;[...word].forEach((ch,i)=>{
    const bits=letters[ch]
    for(let j=0;j<5;j++)for(let k=0;k<4;k++)if(parseInt(bits[j],16)&(8>>k))r(x-width/2+2+i*5+k,y+3+j,1,1,ink)
   })
  }
  if(n!==11)r(3,Y-3,W-6,5,'#180e2b66')
  if([0,1,4,5,8,9].includes(n)){
   const north=n===4||n===5, port=n>=8,inn=!(n%2)
   house(north?'night':port?inn?'blue':'green':'temple',5,north?3:5,0,Y)
   // Projecting dormers, deep eaves and different skyline profiles on the trade streets.
   const shade=north?'#26324c':port?'#324556':'#382333'
   const sun=north?'#afc6d4':port?'#d3a061':'#ba5940'
   const sill=Y-(north?30:32)
   r(1,sill,W-2,6,'#180f284a')
   r(1,sill-2,W-2,3,ink);r(1,sill-2,W-2,1,sun)
   for(let x=3;x<W-3;x+=9){
    r(x,sill,4,5,shade);r(x,sill,2,4,beam);r(x,sill+1,1,2,brass)
   }
   function dormer(cx,y,a){
    for(let k=0;k<9;k++)r(cx-a+k,y-16+k,a*2,16,'#150f2221')
    box(cx-a,y-17,a*2,18,shade)
    for(let x=cx-a+2;x<cx+a-2;x+=4){
     r(x,y-14,3,11,inn?'#dc6937':'#6394a2');r(x,y-12,2,6,inn?ivory:ice)
    }
    r(cx-a-1,y-9,a*2+2,2,ink)
    box(cx-a-2,y-2,a*2+4,4,beam)
    roof(cx,y-18-a,a*2+8,a+3,shade,north?slate:port?'#508293':'#73523d')
    r(cx-1,y-22-a,2,6,ink);r(cx-1,y-22-a,2,2,brass)
   }
   if(north)dormer(inn?22:23,sill-1,9)
   else if(port){dormer(19,sill-4,9);dormer(inn?60:44,sill-4,inn?9:7)}
   else{
    for(let x=1;x<78;x+=4){
     const d=Math.max(0,9-Math.min(x,80-x))
     r(x,sill-7-d,4,6+d,shade);r(x,sill-7-d,4,1,brass);r(x,sill-6-d,1,5+d,wood)
    }
    if(!inn)dormer(26,sill-7,13)
   }
   for(const x of [1,25,51,76]){
    r(x,Y-25,3,25,ink);r(x,Y-23,1,20,beam)
    box(x-1,Y-6,5,6,slate);r(x,Y-5,3,1,ice)
   }
   if(n===0){
    for(let j=0;j<5;j++){box(20+j*8,29,8,13,wood);r(21+j*8,30,6,10,'#ae3030');r(23+j*8,32,2,6,ivory)}
   }
   if(n===1||n===5){
    for(let j=0;j<6;j++){
     box(59,17+j*6,12,7,slate);r(60,18+j*6,3,5,'#9298ab')
    }
    box(57,14,16,5,north?ice:'#b08a6d')
    box(58,Y-17,16,16,slate)
    box(60,Y-14,12,12,'#be3820');r(62,Y-8,8,4,brass);r(64,Y-10,4,6,ivory)
   }
   if(port){
    for(let side of [2,52]){
     for(let k=0;k<6;k++){
      const col=k%2?ivory:inn?'#298787':'#c94d3d'
      r(side+k*4,Y-22,4,9,col);r(side+k*4,Y-14,4,2,ink);r(side+k*4,Y-14,3,3,col)
     }
     pole(side,Y-12,12);pole(side+20,Y-12,12)
    }
   }else for(const x of [24,50])lamp(x,Y-16)
   sign(inn?'INN':port?'MART':'FORGE',X,Y-29)
   steps(X,20)
  }else if(n===2||n===3){
   house('temple',n===2?3:5,4,0,Y)
   if(n===2){
    box(40,Y-29,40,7,beam)
    const x=56,y=Y-23
    for(const [a,col] of [[23,ink],[21,wood],[19,brass],[18,ink],[16,'#423340']])disc(x,y,a,col)
    for(let i=0;i<12;i++){
     const angle=i*Math.PI/6+phase*Math.PI/48
     for(let j=2;j<22;j++){
      const u=x+Math.sin(angle)*j,v=y+Math.cos(angle)*j
      r(u-1,v-1,3,3,wood);r(u,v,1,1,j>18?ivory:beam)
     }
    }
    disc(x,y,6,ink);disc(x,y,4,brass);disc(x,y,2,wood)
   }else{
    box(24,24,32,34,wood);roof(X,4,40,22,'#204240','#37645a')
    disc(X,42,15,ink);disc(X,42,13,brass);disc(X,42,11,ivory)
    for(let j=0;j<12;j++)r(X+9*Math.sin(j*Math.PI/6),42+9*Math.cos(j*Math.PI/6),1,2,wood)
    r(X-1,34,2,9,ink);r(X,41,7,2,ink)
   }
   steps(n===2?24:X,18)
  }else if(n===6){
   house('night',7,3,0,Y)
   const tower=(x,y,w)=>{
    box(x-w/2,y,w,Y-y,slate)
    for(let j=y+2;j<Y;j+=6){r(x-w/2+1,j,w-2,1,'#35405e');r(x-w/2+3+(j%12),j,1,6,'#35405e')}
    for(const a of [x-w/2+1,x+w/2-5]){
     r(a,y,4,Y-y,'#7f91ac');r(a,y,1,Y-y,ice)
     for(let j=y+8;j<Y;j+=17)box(a-1,j,6,4,ice)
    }
    for(let k of [-4,4]){
     box(x+k-3,y+7,6,20,brass);r(x+k-1,y+8,2,18,ivory);r(x+k-2,y+16,4,2,wood)
    }
    roof(x,y-30,w+4,30,'#263552','#536c8f')
    r(x-1,y-35,2,6,brass)
   }
   tower(14,54,24);tower(W-14,54,24);tower(X,40,36)
   disc(X,84,14,ink);disc(X,84,12,brass);disc(X,84,10,'#6a3967')
   for(let i=0;i<8;i++)disc(X+Math.sin(i*Math.PI/4)*7,84+Math.cos(i*Math.PI/4)*7,2,ice)
   disc(X,84,3,ivory)
   disc(X,109,10,ink);box(X-10,109,20,16,wood);r(X,107,1,17,ink);steps(X,30)
  }else if(n===7){
   for(let j=0;j<3;j++){
    const a=39-j*3
    box(X-a,Y-38-j*3,2*a,37,'#61869d');r(X-a+2,Y-37-j*3,2*a-4,2,ice)
   }
   // Drained, with a recessed stone floor, drain cover and windblown snow.
   box(11,Y-38,58,26,'#303649')
   for(let j=0;j<3;j++)for(let k=0;k<6;k++){
    const x=13+k*9,y=Y-33+j*6
    r(x,y,8,5,(k+j)%3?'#525a71':'#636c82');r(x,y,8,1,slate)
   }
   box(18,Y-24,11,8,ink);for(let i=0;i<4;i++)r(19+2*i,Y-23,1,6,slate)
   for(let k=0;k<20;k++){
    const x=46+(k*13)%18,y=Y-17-k%5
    r(x,y,5,3,ice);r(x,y,4,1,'#ecf9ff')
   }
   box(29,Y-29,22,6,slate);box(34,Y-62,12,35,slate)
   r(36,Y-60,2,30,ice);box(26,Y-64,28,6,slate)
   r(26,Y-65,26,2,'#e6f6fc');disc(X,Y-71,7,ink);disc(X,Y-71,6,slate)
   r(35,Y-77,10,2,ice);r(37,Y-78,6,2,'#e9faff')
   r(6,Y-9,68,5,ink);r(6,Y-8,68,2,beam);r(6,Y-8,68,1,brass)
   for(let x=10;x<74;x+=17)box(x,Y-10,4,7,slate)
  }else if(n===10){
   for(let i=0;i<5;i++){
    const a=11+i*2
    box(X-a,Y-55+i*11,2*a,12,i%2?'#a33933':'#e7d2a8')
    r(X+a-6,Y-54+i*11,5,10,i%2?'#742e33':'#b59880')
    r(X-2,Y-52+i*11,4,6,ink)
    r(X-a+2,Y-53+i*11,2,9,'#ffffff44');r(X-a+3,Y-52+i*11,6,1,'#50203a44')
    r(X+a-10,Y-49+i*11,6,1,'#50203a44')
   }
   for(const x of [4,60])box(x,Y-10,16,10,beam)
   box(23,Y-73,34,19,ink);box(20,Y-57,40,5,beam)
   for(let x=26;x<55;x+=6)r(x,Y-71,4,13,Math.abs(phase-4)*6+26===x?ivory:brass)
   roof(X,Y-88,36,15,'#893539','#c45440')
   box(34,Y-13,12,13,wood);steps(X,20)
  }else{
   for(let x=2;x<78;x+=8)r(x,70,7,1,'#95d8d6')
   for(let k=0;k<6;k++){
    const a=Math.max(0,k-1)*2
    r(5+a,53+k*3,70-a*2,3,ink);r(6+a,53+k*3,68-a*2,2,k===0?brass:k%2?wood:beam)
   }
   pole(36,12,42)
   for(let i=0;i<3;i++){disc(23+i*15,60,3,ink);disc(23+i*15,60,2,ice)}
   for(let i=0;i<22;i++)r(33-i,29+i,1+i,1,i%4?ivory:'#d4a272')
   for(let j=0;j<32;j++)r(40,16+j,2+j,1,j%5?ivory:'#deb784')
   r(39,12,17,6,'#d2533d')
  }
  return cv
 }
 return function(c,o,x,y,T,t){
  const p=[2,7,10].includes(o.cell)?Math.floor(t*6)%8:0,key=o.cell*10+p
  if(!cache.has(key))cache.set(key,make(o.cell,o.size,p))
  const pic=cache.get(key),s=T/16
  c.save();c.imageSmoothingEnabled=false
  c.drawImage(pic,Math.round(x+T/2-pic.width*s/2),Math.round(y+T-pic.height*s),pic.width*s,pic.height*s)
  c.restore()
 }
})()
