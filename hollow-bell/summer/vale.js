// Art for the Vale. Draw on a 24 by 36 grid with a common foot anchor.
const ValeArt=(()=>{
 const frames=new Map()
 const palettes={
  sera:'154353 227580 40b4ad 86ede0 d6fff8 37244c 622e74 a74b9b e87cab',
  kael:'541f30 902e2e ce462c ff8341 ffc06e 182036 25395d 3c6386 68a1ba',
  mira:'713329 b95b28 ec913c ffca60 fff2a7 14283d 225453 308279 72d0a2',
  brann:'27182b 422134 663843 975238 bc7552 142b35 15544d 198966 79cb74'
 }
 function hero(id,dir,f,pose,t){
  const side=dir>=2,back=dir===1,L=id==='sera',R=id==='kael',N=id==='mira',O=id==='brann'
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
   if(N){
    b(x,4,16,2,1)
    for(let u of [x+1,x+8]){b(u,2,6,5,2);b(u+1,2,4,5,4);b(u+1,3,4,3,16);b(u+2,3,2,2,22);dot(u+2,3,24)}
    if(!back){b(a+1,8,5,4,1);b(a+2,9,3,2,23);dot(a+2,9,24);b(a+5,9,5,1,2)}
   }
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=px[y][x]
   if(i<0&&![px[y-1]?.[x],px[y+1]?.[x],px[y][x-1],px[y][x+1]].some(v=>v>=0))continue
   c.fillStyle=colors[Math.max(i,0)];c.fillRect(dir===3?w-1-x:x,y,1,1)
  }
  frames.set(key,cv);return cv
 }
 // A single elevation field lets adjacent ridges share foothills and shadows.
 function relief(c,tile,rand,pen,plan=null){
  const w=c.canvas.width/2,h=c.canvas.height/2,n=w*h,heights=new Float32Array(n),ice=new Float32Array(n)
  const ridge=k=>k==='A'||k==='^'
  const {sin,cos,max,min,abs,floor}=Math
  const cl=v=>max(0,min(1,v))
  const soil=(x,y,fn)=>{
   const i=floor(x),j=floor(y),u=x-i,v=y-j
   return ((1-u)*fn(tile(i,j))+u*fn(tile(i+1,j)))*(1-v)+((1-u)*fn(tile(i,j+1))+u*fn(tile(i+1,j+1)))*v
  }
  const wooded=k=>'TYj'.includes(k),sea=k=>'~r|='.includes(k)
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*cl(t)))
  const data=c.getImageData(0,0,w*2,h*2),p=data.data
  const original=p.slice(),color=x=>[original[x],original[x+1],original[x+2]]
  // Vesper’s orchard spreads into mixed woods. Tint the ground and crowns
  // from the same field, with small individual differences between trees.
  const autumn=(x,y)=>{
   const grove=Math.hypot((x-153)/139,(y-251)/201)
   const bend=.20*sin(.049*x+.024*y)+.17*cos(.037*y-.025*x)
   const patch=.16*sin(.133*x-.074*y)+.11*cos(.176*y+.091*x)
   if(plan){
    const ix=x/16-.5,iy=y/16-.5
    const a=floor(ix),b=floor(iy),u=ix-a,v=iy-b
    const at=(i,j)=>(plan.autumn[j*plan.width+i]||0)/100
    return cl((1-v)*((1-u)*at(a,b)+u*at(a+1,b))+v*((1-u)*at(a,b+1)+u*at(a+1,b+1))+patch)
   }
   return cl(1.47-grove+bend+patch)
  }
  const peaks=[],trees=[]
  for(let y=0;y<(plan?.height||31);y++)for(let x=0;x<(plan?.width||39);x++){
   const k=tile(x,y),i=16*x+8,j=16*y+8
   if(ridge(k)||k==='h'){
    const alp=ridge(k),pass=tile(x,y-1)==='-',tall=alp?(11+rand()*10)*(pass?.91:1):3+rand()*3
    peaks.push([i+rand()*6-3,j+rand()*5-3+(pass?3:0),tall,alp?17+rand()*8:16,k==='A'])
    if(alp)peaks.push([i-8+rand()*16,j+rand()*12-5,tall*.68,13,k==='A'])
   }
  }
  for(const [i,j,z,r,snow] of peaks){
   for(let y=max(0,floor(j-r));y<min(h,j+r);y++)for(let x=max(0,floor(i-r));x<min(w,i+r);x++){
    const a=x-i+.7*sin(y*.7+x*.38)+1.3*cos(y*.27+x*.18),b=y-j+.9*sin(x*.4+y*.41),theta=Math.atan2(b,a)
    const d=Math.hypot(a,b*1.07)*(1+.09*sin(3*theta+i)+.055*cos(6*theta+j)+.04*sin(11*theta))
    const v=z*cl(1-d/r),l=y*w+x
    if(v>heights[l]){heights[l]=v;ice[l]=snow?1:0}
   }
  }
  const climate=plan&&((x,y,test)=>{
   const a=floor(x),b=floor(y),u=x-a,v=y-b,z=b*plan.width+a
   const at=l=>test(plan.biome[l],plan.form[l])?1:0
   return (1-v)*((1-u)*at(z)+u*at(z+1))+v*((1-u)*at(z+plan.width)+u*at(z+plan.width+1))
  })
  const mesa=(_,k)=>k==='plateau',dry=k=>k==='desert',veld=k=>k==='steppe',hot=k=>k==='tropics'
  const fields=new Set()
  if(plan)for(const t of plan.towns){
   const r=t.rank==='city'?3:t.rank==='outpost'?0:2
   for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const u=t.i+dy*plan.width+dx,tx=u%plan.width,ty=floor(u/plan.width)
    if(dx*dx+dy*dy<=r*r&&'.sSL'.includes(tile(tx,ty))&&sin(u*91)>.04)fields.add(u)
   }
  }
  const tops=new Int32Array(w)
  const roadLayer=pen.getImageData(0,0,w*2,h*2),road=roadLayer.data
  const depth=new Uint8Array(n)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x/16-.5,j=y/16-.5,l=y*w+x
   const k=tile(x>>4,y>>4),f=soil(i,j,wooded),snow=k==='Y'||k==='*'
   const v=(y*2*w*2+2*x)*4
   const wet=soil(i,j,sea),drift=sin(x*.38+y*.22)+cos(y*.52-x*.13)+sin(x*.14-y*.27)
   let rgb=color(v)
   // Channels get their own curved banks. Only ocean tiles suppress dry ground.
   const coast=plan&&wet>0?soil(i,j,k=>k==='~'):wet
   if(plan&&coast<.44){
    const a=i+.09*drift,b=j+.08*cos(x*.42+y*.16),sun=sin(.1*x+.077*y+sin(.17*x)*2)+.58*cos(y*.24-x*.27+cos(.21*y))+.7*sin(.16*y-x*.06)
    const dune=cl(climate(a,b,dry)+drift*.05-.04)
    const grass=cl(climate(a,b,veld)+.04*drift-.03)
    const jungle=climate(a,b,hot)
    const mask=cl((.43-coast)*7)
    if(grass>.01)rgb=mix(rgb,mix([147,116,62],[231,211,114],cl(.48+sun*.095+drift*.1+rand()*.13)),grass*mask)
    if(dune>.01){
     const wave=sin(y*.22+x*.069+2.4*sin(.053*x+.049*y)+1.7*cos(y*.074-x*.037)+.32*sin(x*.18-y*.14))
     const v=cl(.59+.085*sun+.18*wave-(wave<-.74&&sun<.7?.105:0)+rand()*.11)
     rgb=mix(rgb,mix([184,92,48],[255,228,148],v),dune*mask)
    }
    if(jungle>.01)rgb=mix(rgb,mix([20,118,89],[146,210,90],cl(.56+sun*.13+drift*.12)),jungle*mask)
    const cell=(y>>4)*plan.width+(x>>4)
    if(fields.has(cell)&&wet<.14){
     const u=x%16,v=y%16
     if(u>0&&v>0&&u<15&&v<15){
      const crop=cell%3===1?[175,183,67]:[225,177,77]
      rgb=mix(rgb,(cell%2?u:v)%3===0?[121,109,52]:crop,.73)
     }
    }
    const edge=climate(a,b,mesa)
    if(edge>.32){
     const north=climate(a,b-.7,mesa),south=climate(a,b+.35,mesa)
     const rim=cl((edge-.32)*7)
     const cliff=north>edge&&south<.85
     const band=floor((north-edge)*13+drift*.3)
     const value=cl(.55+.10*sun+.06*drift+(rand()-.5)*.13)
     const face=mix([53,32,52],[197,106,63],cl(value+.17*sin(band*2)+.15*cos(x*.7)))
     const top=mix([152,71,45],[255,180,94],value)
     rgb=mix(rgb,cliff?face:edge<.64?[255,205,130]:top,rim*mask)
    }
    const gorge=climate(a,b,(_,k)=>k==='canyon')
    if(gorge>.025&&gorge<.43&&edge>.24){
     const ledge=floor(gorge*21+drift*.21)
     rgb=mix(rgb,ledge<2?[248,186,103]:ledge%3?[103,53,53]:[172,86,53],cl((edge-.24)*4)*mask)
    }
   }
   const cover=cl((f-.13+drift*.044)*1.6)
   if(cover&&!sea(k))rgb=mix(rgb,snow?[102,148,160]:mix([27,82,67],[100,81,46],autumn(x,y)),cover*.84)
   if((f>.18||f>.06&&rand()<.025)&&rand()<.078*cover&&!sea(k)&&!ridge(k)&&!'-MFWRJI'.includes(k)){
    const palm=plan&&plan.biome[(y>>4)*plan.width+(x>>4)]==='tropics'
    trees.push([x,y,4+floor(rand()*6+cover*3),snow,palm])
   }
   const z=heights[l]*(1-cl(wet*2.3)),height=z*(1.04+.30*cl((z-4)/5))
   const py=Math.max(0,Math.round(y-height))
   if(z>0){
    const slope=(heights[l+1]-heights[l-1])*.24+(heights[l+w]-heights[l-w])*.08
    const shadow=heights[l-4*w-5]>z+5?.21:0
    const value=floor(cl(.44+slope*.63+drift*.035-shadow+rand()*.13)*7)/7
    const high=ice[l]||snow,rock=cl((z-2+drift*.4)/4),cap=cl((z+2.7*slope+drift*.64-(high?7:15))*.5)
    const shade=mix(high?[37,61,100]:[54,50,68],high?[165,194,211]:[208,167,112],value)
    const wall=mix(shade,mix([83,124,164],[255,253,235],cl(value*1.22)),cap)
    rgb=mix(rgb,mix(mix([48,77,64],[181,186,110],value),wall,high?1:rock),cl(z*.32)*(1-cl((wet-.25)*2)))
   }else if(wet<.26&&!snow&&rand()<.045){
    rgb=mix(rgb,drift>0?[244,224,135]:[49,107,73],.44)
   }else if(wet>.88&&drift>1.9&&rand()<.45)rgb=mix(rgb,[128,219,209],.32)
   for(let row=Math.min(py,tops[x]+1);row<=py;row++){
    depth[row*w+x]=y-row
    const off=(row*w*2+x)*8
    for(const p0 of [off,off+4,off+8*w,off+8*w+4]){p[p0]=rgb[0];p[p0+1]=rgb[1];p[p0+2]=rgb[2]}
   }
   tops[x]=py
  }
  c.putImageData(data,0,0)
  // Each relief pixel knows how far north its ground point projected.
  // Keep a soft verge on shallow slopes, then let the ridge hide the road.
  for(let i=0;i<depth.length;i++){
   if(depth[i]<2)continue
   const off=(i+floor(i/w)*w)*8+3
   const alpha=cl((7-depth[i])/4)
   road[off]*=alpha;road[off+4]*=alpha
   road[off+8*w]*=alpha;road[off+8*w+4]*=alpha
  }
  pen.putImageData(roadLayer,0,0)
  c.drawImage(pen.canvas,0,0)
  c.save();c.scale(2,2)
  const palettes=[
   ['#48322f','#77392a','#ad4c25','#da7826','#ffb53d','#ffdb68'],
   ['#1b383a','#1a5345','#277351','#52904d','#90b552','#c9d96d'],
   ['#23364a','#294e63','#366b81','#659ba4','#c2e0df','#fff5e2'],
   ['#193442','#254b48','#27615a','#3d8463','#72a667','#b4cb75'],
   ['#36392a','#615020','#927126','#bd9e33','#e7c644','#fff18e'],
   ['#283a29','#43562a','#697730','#8e9e39','#bbc448','#e2e279']]
  for(const [x,y,size,snow,palm] of trees){
   if(palm){
    const h=size+3
    for(let j=0;j<h;j++){
     c.fillStyle=j%3?'#5d4730':'#ad8444';c.fillRect(x+floor(j*j/(h*h)*3),y-j,2,1)
    }
    for(let a=-3;a<=3;a++){
     const len=4+rand()*4
     for(let j=0;j<len;j++){
      const u=x+2+floor(a*j*.43),v=y-h+floor(j*(j/len-.9)+abs(a)*.7)
      c.fillStyle='#0b513f';c.fillRect(u,v+1,3,3)
      c.fillStyle=a<0?'#82ce57':'#27a870';c.fillRect(u,v,2,2)
      if(j<3){c.fillStyle='#cce974';c.fillRect(u,v,1,1)}
     }
    }
    continue
   }
   const warmth=autumn(x,y)+(rand()-.5)*.33
   const pine=snow||rand()<cl(.27+.27*sin(x*.07+y*.053)+.26*cos(y*.038-x*.026)+.32*(1-warmth))
   const palette=palettes[snow?2:pine?3:warmth>.7?0:warmth>.49?4:warmth>.27?5:1]
   c.fillStyle='#11233955';c.fillRect(x-2,y-1,6,2)
   c.fillStyle=palette[0];c.fillRect(x,y-3,1,3)
   const bias=rand()*.8
   for(let j=0;j<size;j++){
    const r=j/size,m=floor(pine?r*size*.38*(j%3===0?.65:1):Math.sqrt(r*(1-r))*size*.8)
    for(let i=-m;i<=m;i++){
     if(i&&abs(i)===m&&rand()<.19)continue
     const sun=1-r*.9-i/(m+1)*.43+(rand()-.5)*.47
     const col=cl(sun*.78+(pine&&j%3===0?-.22:0)+bias*.12)
     c.fillStyle=palette[floor(col*5.99)];c.fillRect(x+i,y-size+j-1,1,1)
    }
   }
  }
  c.restore()
 }
 return {hero,relief}
})()
