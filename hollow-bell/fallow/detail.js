// Reuse the same identity, cadence and stance when the party faces him at Cairnfield.
const summerCommander=Object.freeze({level:16,hp:680,mp:42,str:86,mag:21,def:40,mdef:32,spd:36,ward:.4})
const Detail=(()=>{
 const oldStats=stats
 stats=function(p){
  if(p.id!=='mira'||CampaignRoster.cast.mira?.key!=='commander')return oldStats(p)
  const d=summerCommander
  return {...oldStats(p),mhp:d.hp,mmp:d.mp,str:d.str,mag:d.mag,def:d.def,mdef:d.mdef,atk:d.str*3+12,spd:d.spd}
 }
 function veteran(s){
  const p=Game.s.roster.mira
  if(!s.veteran){p.lv=summerCommander.level;p.hp=stats(p).mhp;p.mp=stats(p).mmp;p.xp=0;s.veteran=true}
 }
 const folk=['pilot','soup','fish','bell','mara','porter','keeper','vendor'],crew=['captain','tallis','jory','brann',...folk],frames=new Map()
 let imgs
 const oldHero=ValeArt.hero
 // Both ranks wear the watch blues. Keep hair, skin, trim and metal ramps intact.
 function uniform(sheet,portrait){
  const [a,g]=GFX.canvas(sheet.width,sheet.height)
  g.drawImage(sheet,0,0)
  const x=portrait?512:0,y=portrait?480:344
  const pixels=g.getImageData(x,y,portrait?512:1536,portrait?544:340),d=pixels.data
  for(let i=0;i<d.length;i+=4){
   const r=d[i],green=d[i+1],blue=d[i+2]
   if(blue>r+6&&green>r+5&&green>blue*.64){
    d[i]=r*.78+blue*.19;d[i+1]=green*.44+blue*.11;d[i+2]=blue*.92+green*.12
   }
  }
  g.putImageData(pixels,x,y)
  if(portrait)a.src=a.toDataURL('image/webp',.92)
  return a
 }
 function install(images){
  images.soldiers=uniform(images.soldiers,false)
  if(images.faces)images.faces=uniform(images.faces,true)
  imgs=images
  const district=paintPlace
  paintPlace=function(c,o,x,y,t,time){
   if(o.cell!==11)return district(c,o,x,y,t,time)
   const w=6*t,b=y+t*.78+Math.sin(time*1.8)*2
   c.save();c.imageSmoothingEnabled=true
   c.translate(x+t*.5,b);c.fillStyle='#09163280';c.beginPath();c.ellipse(0,0,w*.43,t*.3,0,0,7);c.fill()
   c.drawImage(images.relics,0,0,1254,716,-w/2,-w*.57,w,w*.57)
   c.scale(1,-.25);c.globalAlpha=.19;c.drawImage(images.relics,0,0,1254,716,-w/2,-w*.57,w,w*.57);c.restore()
  }
  ValeArt.hero=function(id,d,f,pose,t){
   if((id==='mira'||id==='berserker')&&imgs.hours){
    const row=Number(id==='berserker'),stride=pose?pose==='attack':!!f
    const col=d<2?d?3:0:stride?1:2
    const key=[id,col,d===3,pose,!!f].join()
    if(frames.has(key))return frames.get(key)
    const [a,g]=GFX.canvas(48,pose?39:72)
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
    if(!pose)g.scale(2,2)
    g.translate((pose?24:12)-(pose==='attack'?3:0),(pose?38:35)-(f?1:0))
    if(d===3)g.scale(-1,1)
    if(pose==='hurt')g.rotate(.16)
    const size=row?38:37
    g.drawImage(imgs.hours,col*96,row*128,96,128,-size*.375,-size,size*.75,size)
    frames.set(key,a);return a
   }
   const n=['linn','rook','tailor','dancer','florist','flute'].indexOf(id)
   const row=n<0?crew.indexOf(id):12+n
   if(row<0)return oldHero(id,d,f,pose,t)
   const side=d>=2,col=n>=2?n-2:n<0&&row>=4?(row-4)%4:side?(f||pose==='attack'?1:2):d?3:0
   const flip=(row<4||n===0||n===1)&&(d===3||!side&&f===2)
   const crown=(n===0||n===1)&&!pose&&Game.s?.flags?.crowns
   const key=[row,col,flip,!!f,pose,crown].join()
   if(frames.has(key))return frames.get(key)
   const [a,g]=GFX.canvas(48,pose?39:72)
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
   if(!pose)g.scale(2,2)
   g.translate((pose?24:12)+((pose==='attack')?-3:0),(pose?39:36)-1-(f?1:0))
   if(flip)g.scale(-1,1)
   if(pose==='hurt')g.rotate(.16)
   if(n>=0)g.drawImage(imgs.siblings,384*col,[0,335,677][Math.min(2,n)],384,335,-18,-34,36,34)
   else g.drawImage(row>=3?imgs.folk:imgs.soldiers,384*col,[4,344,686][row>=3?Math.floor(row/4):row],384,330,-18,-34,36,34)
   if(crown){
    g.drawImage(imgs.siblings,464,679,224,65,side?-11:-10,-35,20,7)
    g.fillStyle='#ffcb6a';g.fillRect(side?-6:-5,-29,10,1)
   }
   frames.set(key,a);return a
  }
 }
 const cuts=[[6,58,602,453],[610,58,630,458],[3,606,537,622],[541,547,708,689]]
 function monster(g,i,x,y,w,flip=false){
  let b=cuts[i],h=w*b[3]/b[2]
  g.save();g.translate(x,y);if(flip)g.scale(-1,1)
  g.imageSmoothingEnabled=true;g.drawImage(imgs.reef,...b,-w/2,-h,w,h);g.restore()
 }
 const cache=new Map(),fallback=GFX.monster
 GFX.monster=(tpl,pal,size)=>{
  if(tpl==='practice')return ValeArt.hero('linn',0,0)
  if(tpl==='dancer'||tpl==='florist')return ValeArt.hero(tpl,0,0)
  if(imgs&&tpl.startsWith('mill')){
   const key=tpl+':'+size
   if(cache.has(key))return cache.get(key)
   const [a,g]=GFX.canvas(size,size)
   const [x,y,w,h]=[[32,136,558,222],[696,65,762,280],[0,475,628,432],[632,400,904,546]][Number(tpl.slice(4))]
   g.imageSmoothingEnabled=true;g.drawImage(imgs.rats,x,y,w,h,0,size-size*h/w,size,size*h/w)
   cache.set(key,a);return a
  }
  if(!imgs)return fallback(tpl,pal,size)
  let i=tpl==='shell'?3:tpl==='eel'?2:0
  const key=i+'-'+size
  if(cache.has(key))return cache.get(key)
  const [a,g]=GFX.canvas(size,size)
  monster(g,i,size/2,size-1,size*(i===2?.83:1))
  cache.set(key,a);return a
 }
 function shore(c,t){
  const crabs=[[117,196,13],[157,181,18],[184,207,21],[201,166,14],[221,194,17],[261,200,13],[292,181,15],[273,222,20]]
  crabs.forEach(([x,y,size],j)=>{
   const time=t/(2.65+j*.29)+j*1.637,k=Math.floor(time),f=time-k
   const hash=n=>Math.sin(n*78.531+j*7.3)
   const ease=f<.57?0:(1-Math.cos((f-.57)*Math.PI/.43))*.5
   const a=hash(k),b=hash(k+1)
   monster(c,f<.43?1:0,x+14*(a+(b-a)*ease),y+6*(hash(k+11)*(1-ease)+hash(k+12)*ease),size,f<.57?x>200:b<a)
  })
 }
 recipes.cinder[2]='180 base fire damage to one foe.'
 const partyUI=Battle.renderParty
 Battle.renderParty=function(){
  partyUI.call(this)
  if(!Watch.isPine()&&!this.B.fast)for(const u of this.B.party){
   const img=document.querySelector('#bparty img[src="'+portrait(u.id)+'"]')
   if(img&&Watch.faces[u.id])img.srcset=Watch.faces[u.id]
  }
 }
 return {veteran,shore,install,monster}
})()

