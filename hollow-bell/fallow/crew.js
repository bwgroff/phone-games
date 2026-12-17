// Art for the Vale. Draw on a 24 by 36 grid with a common foot anchor.
const ValeArt=(()=>{
 const frames=new Map()
 const palettes={
  captain:'242438 50566c 8292a6 b8c4c8 e6e3d2 141a36 1c3359 325578 90a5b3',
  tallis:'371933 642439 983744 cf6249 f69751 132237 195557 247575 65b5ae',
  jory:'19192d 343451 575e7c 8192a5 b1bfce 21182f 463443 785052 b8925a',
  sera:'154353 227580 40b4ad 86ede0 d6fff8 37244c 622e74 a74b9b e87cab',
  kael:'541f30 902e2e ce462c ff8341 ffc06e 182036 25395d 3c6386 68a1ba',
  mira:'713329 b95b28 ec913c ffca60 fff2a7 14283d 225453 308279 72d0a2',
  brann:'27182b 422134 663843 975238 bc7552 142b35 15544d 198966 79cb74'
 }
 function hero(id,dir,f,pose,t){
  const cap=id==='captain',lt=id==='tallis',guard=id==='jory'
  const side=dir>=2,back=dir===1,L=id==='sera',R=id==='kael'||cap,N=id==='mira'||lt,O=id==='brann'
  const hurt=pose==='hurt',cast=pose==='cast',attack=pose==='attack'
  const tick=(Math.floor(t*5)||0)%8,key=[id,dir,f,pose,tick].join()
  if(frames.has(key))return frames.get(key)
  const w=pose?48:24,h=pose?39:36,[cv,c]=GFX.canvas(w,h)
  const colors=('18152a 352238 784331 bb6b38 eeaa48 ffe18d fff7ce '+(O?'66303a a64e32 d47c44 f2b569':'973f41 d87554 f6aa75 ffda9a')+' '+palettes[id]+' a52136 f54836 478bbb 7de6ef f2ffff').split(' ').map(x=>'#'+x)
  const px=Array.from({length:h},()=>Array(w).fill(-1))
  const X=pose?12:0,Y=pose?2:0
  let dy=0,dx=0
  function b(x,y,a,d,k){
   for(let j=0;j<d;j++)for(let i=0;i<a;i++){
    const u=x+i+X+dx,v=y+j+Y+dy
    if(px[v]&&u>=0&&u<w)px[v][u]=k
   }
  }
  function dot(x,y,k){b(x,y,1,1,k)}
  function rows(x,y,k,...pairs){for(let j=0;j<pairs.length;j+=2)b(x+pairs[j],y+j/2,pairs[j+1],1,k)}
  const wave=i=>Math.round(Math.sin(tick*Math.PI/4-i*.53))
  const step=pose?0:f===1?1:f===2?-1:0
  for(const a of [-1,1]){
   const u=12+a*(R&&pose?4:side?2:O?4:3)-2+step*a*(side?3:1),v=step*a>0?2:0
   b(u,25,4,8-v,16);b(u,28-v,4,2,3);b(u,30-v,4,3,1)
   b(u-1,32-v,5,2,2);b(u-1,34-v,5,1,0);b(u,32-v,2,1,4)
  }
  dy=hurt?2:step?-1:pose&&tick<3?-1:0
  dx=hurt?2:attack?-2:0
  const coat=O?8:R?7:6
  for(let j=0;j<14;j++){
   const r=coat-(j>2&&j<8?2:0)+(j>9&&L?2:0),x=12-r+(side&&j>6?1:0)
   b(x,j+15,r*2,1,16);b(x+1,j+15,r*2-4,1,17)
   if(j<9||j%3)b(x+2,j+15,3,1,18)
   if(j===12)b(x+1,j+15,r*2-2,1,4)
  }
  if(L){
   for(let j=0;j<8;j++){
    const x=5-(j>>2),r=14+(j>>2)*2
    b(x,23+j,r,1,16);b(x+1,23+j,r-2,1,17)
    b(x+2,23+j,3,1,18);dot(x+6,23+j,19)
    if(j===6)b(x+1,23+j,r-2,1,5)
   }
  }
  if(R&&side)for(let j=0;j<10;j++){
   b(15+(j>>1),18+j,4,1,16);dot(18+(j>>1),18+j,4)
  }
  if(O){
   b(6,17,12,12,2);b(7,17,9,11,3);b(8,17,4,10,4)
   b(9,18,6,3,2);b(10,18,4,1,5)
  }
  if(!back){
   const x=side?8:11
   b(x,17,2,10,2);b(x,17,1,10,5)
   for(let j=0;j<3;j++)b(x+1,18+j*2,2,1,4)
   if(L){b(x-1,17,4,3,3);b(x,17,2,2,23);dot(x,17,24)}
   if(N||O)for(let j=0;j<7;j++)b(16-j,16+j,2,2,2)
  }
  b(12-coat,22,coat*2,2,1);b(13-coat,22,coat*2-2,1,3)
  b(side?7:10,22,4,2,5);b(side?8:11,22,2,1,2)
  if((N||O)&&!back){
   b(14,21,6,6,1);b(15,21,5,5,2);b(15,21,5,2,4);dot(17,23,5)
   if(O)for(let i=0;i<2;i++){b(6+i*4,23,3,3,i?23:19);dot(7+i*4,22,5);dot(6+i*4,23,24)}
  }
  if(O&&back){
   b(6,15,12,12,1);b(7,16,10,9,2);b(7,16,10,3,4)
   for(let u of [8,13]){b(u,19,3,6,17);b(u,21,3,3,u===8?19:23);dot(u+1,19,5)}
  }
  if(R){
   for(let j=0;j<(pose?16:7);j++){
    const y=15+wave(j)+Math.floor(j*(attack?-.25:.32))
    b(15+j,y,1,4,11);b(15+j,y,1,2,20);dot(15+j,y,21)
   }
  }
  function arm(x,y,near){
   b(x,y,5,6,16);b(x+1,y,3,4,18);b(x,y+1,4,1,19)
   b(x,y+4,5,2,2);b(x,y+4,5,1,4)
   b(x+1,y+6,3,2,8);b(x+1,y+6,2,1,10)
   if(R&&near){b(x,y,5,3,17);b(x,y,4,1,5);dot(x+4,y+1,4)}
  }
  if(L&&!side&&!back){b(6,16,11,1,5);b(9,16,4,3,3);b(10,16,2,2,23)}
  if(!back||!L)arm(10-coat,17+step,true)
  arm(9+coat,17-step,false)
  if(R){b(5,14,13,3,11);b(6,14,11,2,20);b(8,16,6,2,20);b(6,14,9,1,21);b(14,15,2,2,5)}
  if(side){
   const castY=cast?9:attack?15:20
   if(cast||attack){
    b(1,castY,5,4,17);b(0,castY,2,4,4);b(-2,castY+1,3,2,10)
    if(cast)b(3,12,3,6,18)
   }
   arm(11,17-step,true)
   if(O||N){b(11,22,6,3,16);b(12,22,4,2,18);b(10,21,2,3,4)}
   if(pose&&attack){
    if(L){
     for(let i=0;i<12;i++){b(-3,10+i,2,1,2);dot(-3,10+i,5)}
     b(-5,8,6,4,4);b(-4,7,4,6,12);b(-3,8,2,4,23);dot(-4,9,24)
    }else if(O){
     b(-6,13,5,6,17);b(-5,12,3,2,4);b(-5,15,3,3,21);dot(-5,14,24)
    }else if(N){
     b(-8,13,7,6,2);b(-7,12,5,8,4);b(-7,14,5,4,6);b(-5,14,1,3,1);b(-5,16,2,1,1)
    }else{
    for(let i=0;i<10;i++){b(-1-i,16-(i>>2),1,2,22);dot(-1-i,16-(i>>2),24)}
    b(-2,14,1,6,4)}
   }
   if(pose&&(cast||O||N)&&!attack&&!hurt){
    const a=cast?-4:6,z=cast?6:18
    b(a-2,z,5,4,22);b(a-1,z-1,3,6,O?19:23);b(a-1,z,2,2,24)
    if(O){b(a-1,z-2,3,2,4);b(a-2,z+3,5,1,17)}
    if(N){b(a-2,z,5,4,4);b(a-1,z,3,3,6);dot(a,z+1,1)}
    if(cast)for(let i=0;i<5;i++)dot(a+((i*5+tick)%11)-5,z+((i*7+tick)%11)-5,6)
   }
  }
  if(L||N){
   for(let j=0;j<(L?20:14);j++){
    const x=(side?15:back?7:16)+(j>>2)+wave(j>>1)
    b(x-1,4+j,back?9:4,1,11);b(x,4+j,back?6:2,1,12);dot(x,4+j,13)
    if(L&&!side&&!back)b(4+wave(j),5+j,2,1,12)
   }
  }
  if(hurt){dy+=1;dx-=1}
  if(N&&!side){b(4,7,3,6,12);b(3,12,4,3,13);dot(3,13,14)}
  if(L&&side){for(let j=0;j<11;j++){const u=17+(j>>1)+wave(j);b(u,11+j,3,1,11);dot(u+1,11+j,13)}}
  
  const a=side?3:5
  rows(a,3,7,3,8,1,12,0,14,0,14,0,14,0,14,0,14,0,14,0,13,1,11,2,9,4,5)
  rows(a,6,9,1,10,0,12,0,12,0,12,0,12,1,10,1,10,2,8)
  if(!back){
   b(a+1,8,9,4,10);b(a+2,12,7,1,9)
   for(const x of side?[a+3]:[a+2,a+9]){
    b(x-1,8,4,1,O?0:11);b(x,9,2,3,0)
    if(hurt||tick===7&&pose==='idle'){b(x,10,2,2,9)}
    else{dot(x,9,24);dot(x,11,L?13:22)}
    b(x-1,12,2,1,8)
   }
   if(side){b(a-1,11,2,1,10);b(13,9,3,3,8);b(13,9,2,2,9);dot(13,12,5)}
   b(a+(side?2:5),13,2,1,7)
  }
  if(O){
   rows(a,2,9,4,7,2,10,1,12,0,13,0,14,0,14)
   b(a+3,3,5,1,10);b(a+1,5,2,1,10)
   if(back)b(a,7,14,6,8)
   else{
    b(a,11,2,3,11);b(a+10,11,3,4,11)
    rows(a,13,11,0,12,1,11,2,9,3,7,4,5)
    b(a+2,13,6,1,12);b(a+3,14,3,1,9);b(a+3,16,3,1,13)
    for(let x of side?[a+1]:[a+1,a+8]){b(x,8,5,4,1);b(x+1,9,3,2,22);dot(x+1,9,24);dot(x+3,11,4)}
    b(a+5,9,side?7:3,1,4)
   }
  }else{
   const x=side?3:4
   rows(x,1,11,5,7,2,12,1,14,0,16,0,16,0,16,0,15)
   rows(x,1,13,5,6,3,10,1,13,0,14,0,12,0,7)
   b(x+2,3,6,1,14);b(x+4,2,4,1,14);b(x+2,4,2,1,15);b(x+9,3,2,1,14)
   if(back){
    for(let j=0;j<7;j++){b(x+(j>>1),7+j,16-(j>>1)*2,1,12);for(const u of [2,6,11])dot(x+u+wave(j),7+j,13)}
   }else{
    for(let i=0;i<3;i++){
     const u=x+2+i*4
     b(u,5,3,2,13);b(u-1,6,2,2,12);dot(u,6,14);dot(u-2,8,12)
    }
    b(x+13,6,3,6,12);b(x+14,7,1,4,13);b(x+12,10,1,4,11)
    if(!side)b(4,7,2,5,12)
   }
   if(R)for(let [u,v] of [[1,3],[4,1],[9,0],[14,2],[15,5]]){
    b(x+u-1,v,3,3,13);b(x+u,v,3,1,14);dot(x+u+2,v-1,13);b(x+u,v+3,2,1,12)
   }
   if(L){b(x+11,4,5,2,3);b(x+12,3,3,4,4);b(x+12,4,2,2,6);b(x+13,8,1,4,5)}
   if(N&&!lt){
    b(x,4,16,2,1)
    for(let u of [x+1,x+8]){b(u,2,6,5,2);b(u+1,2,4,5,4);b(u+1,3,4,3,16);b(u+2,3,2,2,22);dot(u+2,3,24)}
    if(!back){b(a+1,8,5,4,1);b(a+2,9,3,2,23);dot(a+2,9,24);b(a+5,9,5,1,2)}
   }
  }

  if(cap||lt||guard){
   if(cap&&!back){
    rows(a,12,11,0,2,0,11,1,10,2,8,3,5)
    b(a+2,13,7,1,12);b(a+3,14,3,1,8);b(a+4,16,3,1,13)
    b(a+12,7,2,6,14)
   }
   if(guard){
    rows(a-1,1,12,4,8,2,12,1,14,0,16,0,16,0,16,0,16)
    b(a,4,10,2,13);b(a+2,3,6,1,14);b(a+4,1,2,6,15);b(a-2,7,18,1,4);b(a+11,8,4,7,13)
    if(!side)b(a-1,8,3,6,13)
   }
   if(lt){b(a+3,4,5,2,11);b(a+9,3,6,2,4);dot(a+11,4,6)}
   if(back||side){
    for(let j=0;j<15;j++){
     let x=side?15+(j>>2):5-(j>>3),w=side?6:14+(j>>3)*2
     b(x,16+j,w,1,16);b(x+1,16+j,w-2,1,17);b(x+2,16+j,2,1,18)
     if(j===13)b(x,16+j,w,1,4)
    }
    if(back){b(11,18,2,8,4);b(9,20,6,1,5);dot(11,22,6)}
   }
   for(let q of side?[11]:[2,16]){
    b(q,17,6,4,1);b(q,17,6,2,4);b(q+1,16,4,1,5);b(q+1,19,4,1,14);b(q+1,20,3,1,13)
   }
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=px[y][x]
   if(i<0&&![px[y-1]?.[x],px[y+1]?.[x],px[y][x-1],px[y][x+1]].some(v=>v>=0))continue
   c.fillStyle=colors[Math.max(i,0)];c.fillRect(dir===3?w-1-x:x,y,1,1)
  }
  frames.set(key,cv);return cv
 }
 return {hero}
})()
