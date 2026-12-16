// Pixel scenery follows the field's collision grid. The static layer is rebuilt
// when a gate moves. Monsters, treasure, switches and the party remain sprites.
const VaultArt=(()=>{
 function build(m){
  const type=m.root||m.id,mine=type==='mine',mint=type==='spire',well=type==='ruins',inner=!m.level||m.level===3
  const W=m.rows[0].length*16,H=m.rows.length*16,[cv,c]=GFX.canvas(W,H)
  const lamps=[],smoke=[],flow=[]
  let seed=61523
  const rnd=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)%n
  const ink='#0b0c1d',gold='#edac58',pale='#ffe8ad',rust='#90422d',brass='#b67842',iron='#384053',ice='#92eee4'
  function b(x,y,w,h,k){c.fillStyle=k;c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
  function line(x,y,u,v,w,k){
   const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
   for(let i=0;i<=n;i++)b(x+(u-x)*i/n,y+(v-y)*i/n,w,w,k)
  }
  function box(x,y,w,h,k,t=gold){
   b(x,y,w,h,ink);b(x+1,y+1,w-2,h-2,k);b(x+1,y+1,w-2,1,t)
   b(x+1,y+2,1,h-3,'#fffed037');b(x+w-3,y+2,2,h-3,'#09071677')
  }
  function disk(x,y,r,k){
   for(let j=-r;j<=r;j++){let d=Math.floor(Math.sqrt(r*r-j*j));b(x-d,y+j,2*d+1,1,k)}
  }
  function glow(x,y,r,rgb,alpha=.45){
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,'rgba('+rgb+','+alpha+')');g.addColorStop(1,'rgba('+rgb+',0)')
   c.save();c.globalCompositeOperation='lighter';b(x-r,y-r,2*r,2*r,g);c.restore()
  }
  function lamp(x,y,cold=false){
   box(x-4,y-6,9,13,brass);b(x-2,y-4,5,8,cold?'#54dbe1':'#ff7d22')
   b(x-1,y-3,3,6,cold?'#dcffff':'#fff0ab');b(x-5,y-6,11,2,ink);b(x-5,y+4,11,2,ink)
   lamps.push([x,y,cold])
  }
  function girder(x,y,n,vert=false,metal=mint){
   const p=metal?[ink,'#b68358','#705044','#4f3840','#312634',ink]:[ink,'#ac7757','#77513c','#613835','#422936',ink]
   for(let j=0;j<6;j++)b(x+(vert?j:0),y+(vert?0:j),vert?1:n,vert?n:1,p[j])
   for(let j=3;j<n-3;j+=17)box(x+(vert?-1:j),y+(vert?j:-1),vert?8:4,vert?4:8,iron,'#858c99')
  }
  function chain(x,y,n){
   for(let j=0;j<n;j+=6){box(x-2,y+j,5,6,ink,'#90735e');b(x,y+j+3,1,5,'#b39974')}
  }
  function pipe(x,y,n,vert=false){
   const p=[ink,'#6b3130','#b65935','#f1a654','#c27b45','#a05138','#663139','#351f2f',ink]
   p.forEach((k,j)=>b(x+(vert?j:0),y+(vert?0:j),vert?1:n,vert?n:1,k))
   for(let j=3;j<n-4;j+=24)box(x+(vert?-2:j),y+(vert?j:-2),vert?13:5,vert?5:13,iron,'#b48761')
  }
  function rock(x,y,w,h,p){
   const a=rnd(5),d=rnd(6)
   for(let j=0;j<h;j++){
    const l=Math.max(0,5-j,j-h+4),r=w-Math.max(0,a-j,j-h+d)
    b(x+l,y+j,r-l,1,p[0])
    if(j>h-3)continue
    const f=Math.floor(w*.37+j*.18)+a
    b(x+l+1,y+j,Math.max(1,r-l-3),1,p[j<3?3:1])
    b(x+l+1,y+j,Math.max(1,f-l-1),1,p[j<2?4:2])
    if(j>3&&j<h*.7)b(x+f-2,y+j,2,1,p[3])
   }
  }
  function seam(x,y,h,w){
   for(let j=0;j<h;j++){
    const a=Math.min(w,1+Math.floor(j*.58)),u=x-Math.floor(j*.17)
    b(u-a,y+j,a*2,1,'#0c354c');b(u-a+1,y+j,a,1,'#229398')
    b(u-a+1,y+j,1,1,ice);b(u,y+j,a>>1,1,'#146a84')
   }
   glow(x,y+7,22,'29,199,216',.29)
  }
  function arch(x,y,r,h,hot=false){
   for(let j=-r;j<=r;j++){
    const t=Math.round(Math.sqrt(r*r-j*j)),v=y-t
    b(x+j,v,1,h+t,ink)
    b(x+j,v,1,4,hot?'#955838':'#63758a');b(x+j,v,1,1,hot?gold:'#a7b1ab')
    if(Math.abs(j)<r-5){
     for(let k=0;k<h+t-6;k++){
      const q=k/(h+t),s=Math.abs(j)%6
      b(x+j,v+k+6,1,1,s===0?ink:hot?(q<.35?'#913028':q<.7?'#ee5621':'#ffc14d'):(k%9===0?'#344357':s===3?'#90dbd4':'#347997'))
     }
    }
   }
   for(const a of [x-r,x+r-4])box(a,y,5,h,iron,brass)
   if(hot)glow(x,y+h-3,r*2,'255,77,15',.48)
  }
  const cave=['#0c1424','#182239','#24334c','#374b62','#547283']
  const far=['#090f1d','#11172b','#162039','#223049','#2f4056']
  const at=(x,y)=>m.rows[y]?.[x]||'#'
  const deck=(x,y)=>{const ch=at(x,y),l=m.leg[ch];return !'#wZ'.includes(ch)&&(!l?.flag||Game.s.flags[l.flag])}
  const bridge=(x,y)=>'bG'.includes(at(x,y))||!!m.leg[at(x,y)]?.flag
  b(0,0,W,H,ink)
  if(m.level===1&&mine){
   // Tree roots through sunlit gaps in the orchard roof.
   for(let y=-8;y<H;y+=14)for(let x=-10;x<W;x+=24)rock(x+rnd(10),y,32,20,far)
   for(let k=0;k<22;k++){
    const x=rnd(W),y=rnd(H),h=18+rnd(86)
    for(let i=0;i<7;i++){
     const u=x+rnd(55)-26,v=y+rnd(24)
     line(x,y,u,v,3,'#483138');line(u,v,u-6,v+rnd(h),2,'#735033')
     for(let j=0;j<7;j++)disk(u+rnd(16)-8,v+rnd(12)-6,2+rnd(4),['#3a3835','#5e532f','#846031','#a56b39'][rnd(4)])
    }
    glow(x,y,50,'185,122,46',.32)
   }
   for(let x of [48,240,430,595]){
    girder(x,0,H,true);chain(x+10,0,H)
    for(let y=18;y<H;y+=80){girder(x-15,y,36);lamp(x+1,y+14)}
   }
   b(0,0,W,H,'#0b11236e')
  }else if(m.level===1&&mint){
   // The vault walls are lined with locked deposit drawers.
   for(let y=0;y<H;y+=52){
    for(let x=0;x<W;x+=36){
     box(x,y,35,50,'#302238','#ae8051')
     for(let j=3;j<47;j+=11)for(let i=3;i<33;i+=15){
      box(x+i,y+j,14,10,rnd(2)?'#6d3c38':'#473039','#8d6647')
      b(x+i+5,y+j+4,4,2,'#d39a43')
     }
    }
    girder(0,y+46,W)
   }
   for(let x=19;x<W;x+=108){pipe(x,0,H,true);for(let y=30;y<H;y+=102)lamp(x+4,y)}
   b(0,0,W,H,'#140e25a3')
  }else if(m.level===2&&well){
   // Deep open water with the submerged remains of a star chart.
   b(0,0,W,H,'#09162f')
   for(let j=0;j<4600;j++)b(rnd(W),rnd(H),rnd(8)+1,1,'#223862')
   for(let i=0;i<21;i++){
    const x=rnd(W),y=rnd(H),r=14+rnd(43)
    for(let j=0;j<16;j++){
     const a=j*Math.PI/8,z=a+Math.PI/8
     line(x+r*Math.sin(a),y+r*Math.cos(a),x+r*Math.sin(z),y+r*Math.cos(z),1,'#48609b')
     if(!(j%2))disk(x+Math.floor(r*Math.sin(a)),y+Math.floor(r*Math.cos(a)),2,'#aab8d0')
    }
    glow(x,y,r*2,'54,48,162',.44)
   }
   b(0,0,W,H,'#05162964')
  }else if(mine){
   for(let y=-6;y<H;y+=12)for(let x=-12;x<W;x+=23)rock(x+rnd(9),y,29,19+rnd(6),far)
   // Underground lake and braced lift shaft between the two working galleries.
   for(let j=0;j<175;j++){
    const w=32+Math.floor(25*Math.sin(j*.031)+38*Math.sin(j*.016))
    b(238-w,164+j,2*w,1,'#092839')
    for(let k=0;k<6;k++)b(238-w+rnd(2*w),164+j,2+rnd(9),1,['#125262','#103949','#16636b'][rnd(3)])
   }
   for(let i=0;i<75;i++){
    const x=rnd(W),y=rnd(H)
    for(let j=0;j<3;j++)seam(x+rnd(13),y+rnd(12),12+rnd(17),3+rnd(5))
    rock(x-4,y+24,24,9,far)
   }
   for(let y=10;y<H;y+=44){
    for(let x of [36,391]){
     line(x,y,x+45,y+44,4,'#50373a');line(x+44,y,x,y+44,3,'#784a36')
     girder(x,y,50)
    }
   }
   for(let x of [34,80,389,435])girder(x,0,H,true)
   for(let x of [216,260]){
    girder(x,151,236,true);chain(x+10,153,220)
    for(let y=162;y<378;y+=37)girder(x-5,y,18)
   }
   for(let k=0;k<2;k++){
    const x=224,y=212+k*89
    box(x,y,36,43,'#2f2331');for(let j=3;j<34;j+=6)b(x+j,y+1,2,40,'#ad7651')
    girder(x-2,y,40);girder(x-2,y+37,40);lamp(x+17,y+13)
   }
   b(0,0,W,H,'#04091c45')
  }else if(mint){
   for(let y=0;y<H;y+=7)for(let x=y%2?-8:0;x<W;x+=17){
    b(x,y,16,6,['#301c28','#412536','#39232a'][rnd(3)]);b(x,y,16,1,'#63343b')
   }
   // Banks of fireboxes feed a central pour. Actual catwalks cross above it.
   for(let y of [62,205,330,461]){
    for(let x=28;x<W;x+=55){arch(x,y,19,25,true);girder(x-24,y+25,50)}
    pipe(0,y+33,W)
   }
   for(let x of [12,120,185,304,371,477])pipe(x,0,H,true)
   for(let x of [195,286])chain(x,0,H)
   // Molten stream runs inside the refractory lining, lit from the inside out.
   for(let y=174;y<378;y++){
    b(211,y,74,1,ink)
    for(let x of [214,266]){b(x,y,15,1,y%10?'#663132':ink);b(x,y,3,1,'#ac5c39')}
    b(228,y,40,1,'#812323');b(231+rnd(4),y,31+rnd(4),1,'#db4519')
    const bend=Math.round(Math.sin(y*.08)*4+Math.sin(y*.16)*2)
    b(237+bend,y,19+rnd(6),1,'#ff9126')
    b(243+bend,y,6+rnd(6),1,'#ffdc64')
    for(let j=0;j<3;j++)b(230+rnd(34),y,1+rnd(2),1,'#ffbc46')
   }
   for(let y=181;y<372;y+=39){
    glow(248,y,48,'255,65,2',.55);smoke.push([248,y]);flow.push([248,y])
    for(let x of [209,264])box(x,y,23,7,iron,gold)
   }
   for(let y of [204,287,332]){girder(187,y,125);pipe(187,y+6,125)}
   b(0,0,W,H,'#10081b57')
  }else{
   b(0,0,W,H,'#0b293a')
   for(let j=0;j<6000;j++)b(rnd(W),rnd(H),1+rnd(12),1,['#164454','#21666b','#0c2031'][rnd(3)])
   for(let x of [21,162,428,569]){
    for(let y=20;y<H;y+=66){arch(x,y,21,32);box(x-23,y+32,46,9,iron)}
   }
   for(let x of [198,390])for(let y=150;y<H;y+=86){
    box(x-11,y,22,79,'#263952','#67838c');box(x-15,y,30,8,iron)
    b(x-8,y+10,3,64,'#46607a');b(x+4,y+10,3,64,'#162537')
    for(let j=0;j<12;j++)b(x-14+rnd(25),y+2,rnd(4)+1,rnd(19)+2,'#255654')
   }
   b(0,0,W,H,'#05162a71')
   for(let x of [92,296,486])glow(x,186,175,'30,142,138',.28)
  }
  // Exposed vertical faces are painted before floors so narrow passages remain clear.
  const cols=m.rows[0].length,rows=m.rows.length
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(!deck(x,y))continue
   const X=x*16,Y=y*16
   if(!deck(x,y+1)){
    if(mine){
     for(let j=1;j>=0;j--)rock(X-3,Y+13+j*10,22,15,cave)
    }else{
     const h=well?16:22
     box(X,Y+15,17,h,mint?'#482834':'#344054',mint?brass:'#87a7a8')
     b(X+3,Y+19,9,h-6,ink);b(X+4,Y+20,7,h-7,mint?'#873625':'#1d3e4b')
     b(X+5,Y+21,2,h-8,mint?'#ea8541':'#51888a')
     b(X,Y+h+11,16,6,'#080c1f88')
    }
   }
   if(!deck(x,y-1)&&!bridge(x,y)){
    if(mine){
     rock(X-4,Y-22,24,23,cave);rock(X,Y-10,18,12,cave)
     if(x%5===1){girder(X,Y-28,28,true);girder(X-3,Y-25,15)}
    }else{
     for(let j=0;j<4;j++){
      const k=Y-20+j*5
      b(X,k,16,5,ink);b(X,k,15,4,mint?'#6f3f36':'#384d62')
      b(X,k,15,1,mint?'#a3654b':'#607a84');b(X+(j%2?5:12),k,1,4,ink)
     }
     if(x%3===0)box(X,Y-25,6,26,iron,brass)
     b(X,Y-21,16,2,mint?brass:'#799692')
    }
    if(x%5===3)lamp(X+8,Y-9,well)
   }
  }
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(!deck(x,y))continue
   const X=x*16,Y=y*16,ch=at(x,y)
   if(bridge(x,y)){
    b(X,Y,16,16,ink)
    for(let j=0;j<16;j+=4){
     b(X,Y+j,15,3,mine?'#986040':mint?'#665060':'#446273')
     b(X,Y+j,15,1,mine?'#d2905b':mint?'#cf9060':'#a9b7b1')
     if(!mine)for(let i=2;i<14;i+=4)b(X+i,Y+j+1,2,2,ink)
    }
   }else if(mine){
    b(X,Y,16,16,'#536079')
    for(let j=0;j<19;j++){
     const a=X+rnd(14),v=Y+rnd(15)
     b(a,v,1+rnd(3),1,rnd(3)?'#47536c':'#717e8c')
    }
    if(!rnd(3))line(X,Y+5,X+4,Y+8,1,'#303951')
   }else if(mint){
    box(X,Y,17,17,ch==='r'?'#922f36':'#696176',ch==='r'?gold:'#9d8b83')
    if(ch==='r'){b(X+2,Y,1,16,gold);b(X+13,Y,1,16,gold);disk(X+8,Y+8,2,brass)}
    else for(const u of [2,12])for(const v of [3,12])b(X+u,Y+v,2,1,'#c4aba0')
   }else{
    for(let j=0;j<2;j++)for(let k=0;k<2;k++){
     const a=X+j*8,v=Y+k*8
     b(a,v,8,8,'#233448');b(a,v,7,7,['#475872','#4d6679','#435874'][rnd(3)])
     b(a,v,6,1,'#84939d');b(a+2,v+3,3,1,'#202a4333')
    }
    if((x+y)%3===0){disk(X+8,Y+8,4,'#283749');disk(X+8,Y+8,3,'#c39761');disk(X+8,Y+8,2,'#405166')}
   }
   for(let d of [-1,1]){
    if(!deck(x+d,y)){
     const left=X+(d===1?13:0)
     b(left,Y,3,16,ink);b(left+1,Y,1,16,mine?'#89929c':gold)
    }
    if(!deck(x,y+d)){
     b(X,Y+(d===1?13:0),16,3,ink)
     b(X,Y+(d===1?13:1),16,1,mine?'#a2a5a4':gold)
     if(d===-1)b(X,Y+2,16,4,'#0c092745')
    }
   }
   if(ch==='+'){for(let j=0;j<16;j+=4){b(X,Y+j,16,4,iron);b(X,Y+j,16,1,pale)}}
  }
  // Cast graded shadows onto the actual walkable side of each wall.
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(!deck(x,y)||bridge(x,y))continue
   for(let j=0;j<10;j++){
    const shade='rgba(8,8,26,'+(.35-j*.034)+')'
    if(!deck(x,y-1))b(x*16,y*16+j,16,1,shade)
    if(!deck(x-1,y))b(x*16+j,y*16,1,16,shade)
   }
  }
  // Fragmented quarry edges and missing coping stones soften square corners.
  if(mine)for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(!deck(x,y)||bridge(x,y))continue
   const X=x*16,Y=y*16
   for(let d of [-1,1]){
    if(!deck(x+d,y)){
     for(let j=0;j<3;j++)rock(X+(d<0?-9:11)+rnd(4),Y+j*5-2,10+rnd(6),7+rnd(4),cave)
     for(let j=0;j<6;j++)b(X+(d<0?4:9)+rnd(3),Y+rnd(14),rnd(2)+1,1,'#22344f')
    }
   }
   if(!deck(x,y+1)&&at(x,y)!=='+'){
    for(let j=0;j<3;j++)rock(X+j*6-3,Y+12+rnd(4),10,8,cave)
   }
   if(!deck(x,y-1))for(let j=0;j<3;j++)b(X+rnd(12),Y+rnd(4),3,2,'#263855')
  }
  // Upper-floor landmarks sit on the void side of the road.
  if(mine&&m.level===1){
   for(let [x,y] of [[4,13],[18,7],[33,16]]){
    x=x*16+8;y=y*16+4
    for(const k of [-23,17]){
     girder(x+k,y-30,42,true);line(x+k,y-12,x+(k<0?-9:3),y-26,4,'#845339')
    }
    girder(x-29,y-32,58)
    for(const k of [-20,19]){chain(x+k,y-28,13);lamp(x+k,y-12)}
   }
  }
  if(mine&&m.level===2){
   for(let j=0;j<7;j++){
    const x=260+j*6
    chain(x,0,58)
    box(x-2,53,7,17,iron,brass)
   }
   for(let x of [116,171,411]){
    girder(x,548,72,true);chain(x+7,552,64)
    for(let y of [561,601]){girder(x-5,y,19);lamp(x+2,y+10)}
   }
  }
  if(mint&&m.level===1){
   // Tellers' brass shutters and bundles of coin.
   for(let [x,y,n] of [[4,3,10],[2,12,3],[20,4,5],[34,2,7],[33,14,4]]){
    x*=16;y*=16
    for(let j=0;j<n;j++){
     const u=x+j*16
     box(u,y-30,17,31,'#321a26')
     for(let k=2;k<16;k+=4)b(u+k,y-27,2,24,brass)
     box(u,y-7,17,8,rust)
     for(let k=2;k<11;k+=5)for(let i=0;i<rnd(4);i++)box(u+k,y-7-i*2,5,3,brass,pale)
    }
    lamp(x,y-13);lamp(x+n*16,y-13)
   }
  }
  if(mint&&m.level===2){
   for(let [x,y] of [[12,7],[8,16],[30,19],[20,26]]){
    x*=16;y*=16
    box(x-17,y,35,56,'#3d2635')
    for(let j=0;j<5;j++){
     box(x-14,y+3+j*10,29,9,iron,brass)
     b(x-12,y+5+j*10,25,2,'#dd935b')
    }
    for(let k of [-18,13])girder(x+k,y-3,62,true)
   }
  }
  if(well&&m.level===1){
   for(const [x,y] of [[5,7],[13,2],[26,2],[34,7],[13,18],[27,18],[10,29],[31,28]]){
    const X=x*16+8,Y=y*16
    box(X-10,Y,21,39,iron,'#91b2c8')
    for(let i=-7;i<=7;i+=5)b(X+i,Y+2,3,30,'#628699')
    box(X-15,Y-4,31,9,iron);box(X-14,Y+31,29,9,iron)
    disk(X,Y-7,9,ink);disk(X,Y-7,7,'#5eb5bb');disk(X,Y-9,4,ice)
    lamps.push([X,Y-7,true])
   }
  }
  if(well&&m.level===2){
   for(const [x,y] of [[8,14],[22,5],[27,20],[34,5],[4,26],[38,28]]){
    const X=x*16,Y=y*16
    for(let d=0;d<3;d++)box(X-16+d*4,Y-d*5,32-d*8,6,'#4f517c','#89abcf')
    disk(X,Y-22,10,ink);disk(X,Y-22,8,'#827db0');disk(X-2,Y-24,5,'#c2ddea')
    glow(X,Y-22,40,'100,173,229')
   }
  }
  if(mine&&inner){
   function track(x,y,n,v=false){
    x=x*16+8;y=y*16+8
    for(let i=0;i<n*16;i+=6)b(x+(v?-8:i),y+(v?i:-7),v?16:3,v?3:15,'#4e3535')
    for(let j of [-5,4]){
     b(x+(v?j:0),y+(v?0:j),v?3:n*16,v?n*16:3,ink)
     b(x+(v?j:0)+1,y+(v?0:j)+1,v?1:n*16,v?n*16:1,'#b1a493')
    }
   }
   track(7,25,10);track(7,19,6,true);track(10,8,8);track(20,16,6);track(26,16,8,true)
   for(const [x,y,v] of [[7,19,1],[17,25,0],[10,8,0],[18,8,0],[20,16,0],[26,24,1]]){
    const X=x*16+8,Y=y*16+8
    girder(X-(v?10:2),Y-(v?2:10),20,!v)
   }
   for(let [x,y] of [[11,8],[23,16],[9,25]]){
    x*=16;y*=16
    for(let j of [1,12]){disk(x+j,y+11,4,ink);disk(x+j,y+11,2,brass)}
    box(x-3,y-3,22,13,iron,'#99a4a9')
    for(let j=0;j<6;j++)rock(x-2+rnd(13),y-8+rnd(5),9,7,cave)
   }
   // Hoist frame over the drill. A wide dark mouth outlines the moving enemy.
   for(let j=0;j<4;j++)rock(168+j*39,1,51,34,cave)
   box(198,14,100,55,'#241d2b','#907457');b(206,21,84,45,ink)
   for(let x of [179,196,294,311]){
    girder(x,8,65,true);box(x-3,65,12,8,iron)
   }
   for(let i=0;i<3;i++){
    const x=209+i*26
    b(x,29,25,37,'#171528')
    for(let j=0;j<6;j++)b(x+j*4,29,2,33,'#302632')
   }
   for(let k=0;k<2;k++){
    const x=k?301:185
    line(x,59,x+12,20,3,'#ad6952');line(x,20,x+12,59,3,'#865044')
    lamp(x+5,45);chain(k?284:213,12,42)
   }
   girder(172,11,152);girder(172,19,152)
   for(let x of [217,279]){disk(x,16,13,ink);disk(x,16,10,brass);disk(x,16,7,iron);disk(x,16,3,gold)}
   for(let x of [146,330])for(let j=0;j<4;j++)seam(x+rnd(18),39+rnd(10),24,6)
  }
  if(mint&&inner){
   // Raised coining press, heat pipes and furnace doors.
   for(let x of [170,326]){
    arch(x,39,18,27,true);pipe(x-21,4,44);smoke.push([x,39])
   }
   box(195,6,106,65,'#321c2d');box(210,13,76,52,ink)
   for(let x of [196,283]){
    box(x,7,17,64,'#804037')
    for(let j=2;j<=13;j+=3)b(x+j,8,2,58,j<7?gold:rust)
    for(let j of [9,23,55,65])box(x-3,j,23,7,iron)
    lamp(x+8,41)
   }
   for(let y=0;y<29;y+=6)box(231,y,34,7,iron,brass)
   box(188,4,120,12,rust);box(220,25,56,8,brass)
   disk(248,10,10,ink);disk(248,10,8,gold);disk(248,10,6,rust);b(246,5,4,11,pale)
   for(let x of [53,90,359,399]){arch(x,x<100?65:176,15,20,true);smoke.push([x,x<100?78:186])}
   for(let x of [139,349])for(let y of [56,210,311]){
    if(deck(x>>4,y>>4)||deck(x>>4,(y+48)>>4))continue
    pipe(x,y,48,true);box(x-3,y+14,15,18,iron);lamp(x+4,y+23)
   }
   for(let side of [-1,1]){
    const x=248+side*64
    for(let k=0;k<16;k++){
     const a=k*Math.PI/8
     b(x+19*Math.cos(a)-2,21+19*Math.sin(a),5,5,ink)
     b(x+19*Math.cos(a)-1,22+19*Math.sin(a),3,3,brass)
    }
    for(let r=19;r>=9;r-=5){disk(x,23,r,ink);disk(x,23,r-2,brass)}
    for(let j=0;j<8;j++){
     const a=j*Math.PI/4
     line(x,23,x+15*Math.cos(a),23+15*Math.sin(a),2,iron)
    }
    disk(x,23,6,ink);disk(x,23,4,gold)
   }
  }
  if(well&&inner){
   // Drowned basilica. The belfry and sluice controls stand on the sealed footprints.
   for(const o of m.spots){
    const x=o.x*16+8,y=(o.y+1)*16-2
    if(o.cell===13){
     box(x-20,y-9,40,10,iron);box(x-15,y-15,30,7,'#586475')
     box(x-11,y-45,22,32,'#42526b','#a9c6c7')
     for(let j=-8;j<9;j+=5)b(x+j,y-42,2,26,'#829097')
     box(x-16,y-50,32,9,iron);disk(x,y-53,7,ink);disk(x,y-53,5,ice)
     lamps.push([x,y-53,true])
     continue
    }
    const main=o.cell===12,h=main?115:74,r=main?54:38
    box(x-r,y-h,2*r,h,'#283244','#627384')
    for(let j=-1;j<=1;j++)arch(x+j*(main?32:22),y-h+26,main?15:10,h-32)
    for(let d of [-1,1]){
     const u=x+d*(r-4)
     box(u-5,y-h,10,h,iron);b(u-3,y-h+5,2,h-7,'#8096a2')
     for(let j=0;j<h;j+=23)box(u-8,y-h+j,16,5,iron)
     lamp(u,y-12,true)
    }
    if(main){
     // Recessed portal provides a dark silhouette behind the guardian.
     for(let k=-23;k<=23;k++){
      const h=46-Math.abs(k)
      b(x+k,y-h,1,h+3,'#0e1326')
      b(x+k,y-h,1,2,'#685442')
      if(k%6===0)b(x+k,y-h+4,1,h-3,'#21213a')
     }
     for(let d of [-1,1])box(x+d*23-2,y-25,5,28,iron)
     for(let side of [-1,1]){
      const u=x+side*33
      for(let r of [15,12,8]){disk(u,y-86,r,ink);disk(u,y-86,r-1,r===15?brass:'#24798e')}
      for(let j=0;j<8;j++){
       const a=j*Math.PI/4
       disk(u+Math.round(8*Math.sin(a)),y-86+Math.round(8*Math.cos(a)),3,ink)
       disk(u+Math.round(8*Math.sin(a)),y-86+Math.round(8*Math.cos(a)),2,ice)
      }
      disk(u,y-86,4,gold)
     }
     girder(x-54,y-h+7,108);chain(x,y-h+9,23)
     for(let j=0;j<42;j++){
      const a=12+Math.round(Math.sqrt(j)*1.4)+Math.max(0,j-33)
      b(x-a,y-84+j,2*a,1,ink)
      b(x-a+2,y-84+j,2*a-4,1,'#764437')
      b(x-a+4,y-84+j,a,1,'#bb804a')
      b(x-a+8,y-84+j,4,1,'#f9cd79')
      if([3,6,32,36,40].includes(j))b(x-a,y-84+j,a*2,2,gold)
     }
     disk(x,y-39,6,brass);box(x-30,y-45,60,7,brass)
    }else{
     const u=y-27
     for(const [r,k] of [[24,ink],[22,brass],[19,iron],[16,ink]])disk(x,u,r,k)
     for(let j=0;j<8;j++)line(x-1,u-1,x+19*Math.sin(j*.785),u+19*Math.cos(j*.785),3,brass)
     disk(x,u,7,ink);disk(x,u,4,ice)
    }
   }
  }
  // Anchors on either bank show where the retracted bridges will run.
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const l=m.leg[at(x,y)]
   if(!l?.flag||deck(x,y))continue
   const X=x*16,Y=y*16
   for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
    if(!deck(x+dx,y+dy))continue
    const x0=X+(dx>0?12:0),y0=Y+(dy>0?12:0)
    box(x0,y0,dx?5:16,dy?5:16,brass,pale)
    b(x0+(dx?1:6),y0+(dy?1:6),3,3,ice)
   }
  }
  if(m.level){
   // Distinct visible ascent, descent, and service-lift tiles.
   for(let [pos,d] of [[m.up,-1],[m.down,1],[m.mark,0]]){
    if(!pos)continue
    const [x,y]=pos,X=x*16,Y=y*16
    if(d){
     const col=d>0?'#ffb754':'#9af7f0'
     box(X-2,Y-3,20,19,ink,col)
     for(let k=0;k<5;k++){
      const w=d>0?16-k*2:8+k*2
      b(X+8-w/2,Y+k*3,w,2,k%2?iron:'#9199ac')
     }
     disk(X+8,Y-6,7,ink)
     for(let j=-4;j<=4;j++)b(X+8+j,Y-7+d*(2-Math.abs(j)),1,3,col)
    }else{
     const ready=Game.s.flags[m.express]
     const col=ready?'#70ff9b':gold
     box(X-1,Y-9,18,25,'#482639',col)
     for(let j=1;j<16;j+=4)b(X+j,Y-5,2,19,brass)
     box(X+1,Y-9,14,14,ink,col)
     if(m.level===2){
      line(X+4,Y-6,X+11,Y+1,2,col);line(X+4,Y+1,X+11,Y-6,2,col)
     }else for(let j=-3;j<=3;j++){
      b(X+8+j,Y-7+Math.abs(j),1,2,col);b(X+8+j,Y+1-Math.abs(j),1,2,col)
     }
    }
   }
  }
  for(const [x,y,cold] of lamps)glow(x,y,29,cold?'49,198,216':'255,116,36',.54)
  return {cv,lamps,smoke,flow}
 }
 function draw(c,m,T,ox,oy,time){
  const state=Object.values(m.leg).filter(l=>l.flag).map(l=>+!!Game.s.flags[l.flag]).join('')+!!Game.s.flags[m.express]
  if(m.artState!==state||!m.scenery){m.scenery=build(m);m.artState=state}
  const {cv,lamps,smoke,flow}=m.scenery,s=T/16
  c.save();c.translate(-Math.round(ox),-Math.round(oy));c.scale(s,s)
  c.drawImage(cv,0,0)
  c.globalCompositeOperation='lighter'
  for(const [x,y] of flow)for(let j=0;j<9;j++){
   const d=Math.floor((j*13+time*19)%27)
   c.globalAlpha=.72;c.fillStyle='#ffbf48'
   c.fillRect(x-10+(j*17%21),y+4+d,1,3)
  }
  for(const [x,y] of smoke)for(let j=0;j<9;j++){
   const f=(time*.42+j*.357+x)%1
   c.globalAlpha=.75*(1-f);c.fillStyle='#ff8135'
   c.fillRect(x+Math.round(11*Math.sin(j*17+f*4)),y-Math.floor(f*37),1,2)
  }
  for(const [x,y,cold] of lamps){
   c.globalAlpha=.13+.08*Math.sin(time*4+x)
   c.fillStyle=cold?'#60dcee':'#ff9846';c.fillRect(x-3,y-3,7,7)
  }
  c.restore()
 }
 return {draw}
})()
