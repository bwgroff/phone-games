// Geography and settlement planning only. No dialogue, actors or story flags.
// Indices are row-major. All paths include both endpoints.
const WorldGen=(()=>{
 const W=94,H=75,N=W*H,all=Array.from({length:N},(_,i)=>i)
 const {hypot,min,max,round,floor,sin,cos,abs}=Math
 const X=i=>i%W,Y=i=>floor(i/W),dist=(i,j)=>hypot(X(i)-X(j),Y(i)-Y(j))
 const neighbors=all.map(i=>[i-1,i+1,i-W,i+W].filter(j=>j>=0&&j<N&&dist(i,j)===1))
 const close=all.map(i=>all.slice(max(0,i-3*W-3),i+3*W+4).filter(j=>dist(i,j)<=3.25))
 const coords=i=>[X(i),Y(i)]
 const rng=seed=>()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;seed^=seed>>>15;return (seed>>>0)/4294967296}
 function noise(rand,size){
  const v=all.map(()=>rand()*2-1),mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  return all.map(i=>{
   const x=X(i)/size,y=Y(i)/size,u=x%1,k=floor(y)*W+floor(x)
   return mix(mix(v[k],v[k+1],u),mix(v[k+W],v[k+W+1],u),y%1)
  })
 }
 function flood(start,can){
  const seen=new Set([start])
  for(const i of seen)for(const j of neighbors[i])if(!seen.has(j)&&can(j))seen.add(j)
  return seen
 }
 function path(prev,i){
  const p=[]
  for(;i!==undefined;i=prev[i])p.push(i)
  return p.reverse()
 }
 // Uniform cost search, also used for filling depressions to their lowest spillway.
 function search(starts,edges,stop=()=>false){
  const d=Array(N).fill(Infinity),prev=[],open=new Set(starts),order=[]
  for(const i of starts)d[i]=0
  while(open.size){
   let i
   for(const u of open)if(i===undefined||d[u]<d[i])i=u
   open.delete(i);order.push(i)
   if(stop(i))return {d,prev,order,end:i}
   edges(i,(j,c)=>{if(d[i]+c<d[j]){d[j]=d[i]+c;prev[j]=i;open.add(j)}},d[i])
  }
  return {d,prev,order}
 }
 function make(seed,attempt){
  const rand=rng(seed^Math.imul(attempt+1,0x9e3779b1))
  const large=noise(rand,18),mid=noise(rand,9),small=noise(rand,2),fold=noise(rand,11),weather=noise(rand,19),shelf=noise(rand,14)
  const masses=Array.from({length:5+floor(8*rand())},()=>[7+rand()*64,7+rand()*47,7+rand()*15,6+rand()*13,rand()*Math.PI])
  const scale=.28+rand()*.42
  // Build the whole archipelago before choosing its viewport. The shore
  // depends on the masses and noise alone, even outside the eventual map.
  const lobes=masses.map(([a,b,r,s,t])=>[a,b,r,s,cos(t),sin(t)])
  const cut=-.09+rand()*.18
  const fieldRandom=rng(seed^Math.imul(attempt+1,0x75f73e29)),field=all.map(()=>2*fieldRandom()-1)
  function sample(x,y,unit,offset){
   x/=unit;y/=unit
   const u=x-floor(x),v=y-floor(y),i=floor(x)+floor(y)*W+offset
   const f=j=>field[(j+N)%N]
   const a=u*u*(3-2*u),b=v*v*(3-2*v)
   return (1-b)*(f(i)*(1-a)+a*f(i+1))+b*(f(i+W)*(1-a)+a*f(i+1+W))
  }
  function height(x,y){
   let base=-Infinity
   for(const [a,b,r,s,c,d] of lobes){
    const u=((x-a)*c+(y-b)*d)/r,v=((x-a)*d-(y-b)*c)/s
    base=max(base,1-Math.sqrt(u*u+v*v))
   }
   if(base< -1.4)return base
   return base+scale*sample(x,y,16,0)+.34*sample(x,y,7,1350)+.19*sample(x,y,2.6,2900)
  }
  // The largest lobe radius is 22, peak noise is below 1.3.
  // Beyond 53 units from every center the field is necessarily ocean.
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(let y=-48;y<=H+48;y++)for(let x=-48;x<=W+48;x++)if(height(x,y)>cut){
   left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y)
  }
  const fit=max((right-left)/(W-9),(bottom-top)/(H-9))
  if(!isFinite(fit)||fit<=0)return
  const raw=all.map(i=>height((X(i)-(W-1)/2)*fit+(left+right)/2,(Y(i)-(H-1)/2)*fit+(top+bottom)/2))
  const land=raw.map(v=>v>cut)
  // Remove speckle without flattening the larger coves.
  for(const i of all)if(land[i]&&neighbors[i].filter(j=>land[j]).length<2)land[i]=false
  if(all.some(i=>land[i]&&min(X(i),Y(i),W-1-X(i),H-1-Y(i))<3))return
  const sea=flood(0,i=>!land[i])
  const e=all.map(i=>land[i]?round(1000*max(.01,(raw[i]-cut)*.53+.58*(1-abs(fold[i]))+.12*small[i])):0)
  // Latitude, continentality and a prevailing wind across the ridges.
  const wind=rand()<.5?-1:1,tilt=rand()*.48-.24,heat=rand()*.46-.21,humidity=rand()*.76-.38
  const temp=all.map(i=>Y(i)/H*1.38-.10+heat+tilt*(X(i)/W-.5)-e[i]*.00036+.1*mid[i])
  const rain=all.map(i=>{
   let barrier=0,inland=0
   for(let j=i-wind;land[j]&&inland<15;j-=wind){barrier=max(barrier,e[j]);inland++}
   return weather[i]*.82+humidity+.23*mid[i]+.4-inland*.025-max(0,barrier-e[i])*.00051
  })
  const drain=search([...sea],(i,push,h)=>{for(const j of neighbors[i])if(!sea.has(j))push(j,max(0,e[j]-h)+1)})
  const flow=rain.map(v=>max(.09,1+.72*v))
  for(const i of drain.order.slice().reverse())if(drain.prev[i]!=null)flow[drain.prev[i]]+=flow[i]
  const streams=[],river=new Set()
  const runoff=rain.reduce((n,v,i)=>n+(land[i]?1+.7*v:0),0)
  const budget=max(6,min(19,round(runoff/(144+rand()*80))))
  for(const i of all.filter(i=>land[i]).sort((i,j)=>(drain.d[j]+flow[j]*7)-(drain.d[i]+flow[i]*7))){
   if(streams.length>=budget||river.has(i)||streams.some(r=>dist(i,r[0])<6))continue
   const p=path(drain.prev,i).reverse(),k=p.findIndex(j=>river.has(j)||!land[j])
   const r=p.slice(0,k+1)
   if(k<5||!sea.has(r[k])&&!river.has(r[k])||r.slice(0,-2).some(j=>neighbors[j].some(n=>!land[n]||river.has(n))))continue
   streams.push(r);for(const j of r.slice(0,-1))river.add(j)
  }
  if(!streams.length)return
  const q=all.filter(i=>land[i]&&!river.has(i)).sort((i,j)=>e[j]-e[i])
  const rock=e[q[floor(q.length*(.085+rand()*.08))]]
  const frost=temp.map(v=>v<.08)
  const biome=all.map(i=>!land[i]?'sea':frost[i]?'tundra':
   rain[i]<-.27&&temp[i]>.36?'desert':rain[i]<.045?'steppe':
   temp[i]>.69?'tropics':'temperate')
  // A raised sedimentary shelf survives as mesas where rivers cut through it.
  const shelfTop=all.map(i=>land[i]&&!frost[i]&&shelf[i]+.13*mid[i]>.41&&e[i]>rock*.55&&rain[i]<.45)
  const form=all.map(i=>!land[i]?'sea':river.has(i)?(close[i].filter(j=>shelfTop[j]).length>=9?'canyon':'river'):
   shelfTop[i]?'plateau':e[i]>=rock?'mountains':'lowland')
  const tiles=all.map(i=>{
   if(!land[i])return '~'
   if(river.has(i))return 'r'
   if(form[i]==='plateau')return 'P'
   if(form[i]==='mountains')return frost[i]?'A':'^'
   if(biome[i]==='desert')return 'D'
   if(biome[i]==='steppe')return 'S'
   if(biome[i]==='tropics')return rain[i]+small[i]*.4>.25?'j':'L'
   if(rain[i]+small[i]*.38>.31)return frost[i]?'Y':'T'
   if(frost[i])return '*'
   if(e[i]>.84*rock)return 'h'
   return neighbors[i].some(j=>sea.has(j))?'s':'.'
  })
  const walk=i=>i>=0&&i<N&&!'~r^A'.includes(tiles[i])
  const canSpan=(i,j)=>walk(i)&&walk(j)&&abs(i-j)!==0&&dist(i,j)===2&&river.has((i+j)/2)
  const moves=i=>neighbors[i].flatMap(j=>walk(j)?[j]:canSpan(i,j+j-i)?[j+j-i]:[])
  const visited=new Set(),regions=[]
  for(const i of q)if(walk(i)&&!visited.has(i)){
   const set=new Set([i])
   for(const j of set){visited.add(j);for(const k of moves(j))set.add(k)}
   if(set.size>=90)regions.push([...set])
  }
  regions.sort((a,b)=>b.length-a.length)
  if(!regions.length||regions[0].length<120)return
  const waterSide=i=>neighbors[i].filter(j=>sea.has(j)&&sea.has(j+j-i))
  const zones=regions.filter(z=>z.some(i=>waterSide(i).length)).slice(0,3)
  if(!zones.length||zones.flat().length<250)return
  const resources=all.map(i=>{
   const near=close[i],count=k=>near.filter(j=>k.includes(tiles[j])).length
   return {timber:count('TYj'),ore:count('^AhP'),grain:count('.sL')+(count('r')?6:0),fish:near.filter(j=>sea.has(j)).length}
  })
  // Arable valleys and sheltered river mouths support city clusters.
  const habit=all.map(i=>{
   const r=resources[i],fresh=close[i].some(j=>river.has(j)),plain=r.grain
   return plain*.34+min(5,r.timber)*.46+(fresh?6:0)+(neighbors[i].some(j=>river.has(j))?3:0)
    -r.ore*.17-({desert:10,tundra:9,steppe:3,tropics:1}[biome[i]]||0)
    -(form[i]==='plateau'?6:0)-('TYj'.includes(tiles[i])?2:0)
  })
  const towns=[],sites=[],chosen=[]
  const separation=i=>min(40,...chosen.map(j=>dist(i,j)))
  const best=(z,score)=>z.map(i=>[i,score(i)]).filter(a=>isFinite(a[1])).sort((a,b)=>b[1]-a[1])[0]?.[0]
  const names=['Alder','Mere','Kest','Rill','Ember','Grey','Lark','Vey','Salt','Ochre','Aster','Wind','Bracken','Moss','Dun','Hazel','Glen','Ash','White','Rook','Wren','Thorn','Fallow','Nor','Cairn','Vale','Fox','Pine']
  const name=()=>names.splice(floor(rand()*names.length),1)[0]
  const goods=['timber','ore','grain']
  for(const [zone,z] of zones.entries()){
   const i=best(z,i=>!waterSide(i).length||separation(i)<5||!neighbors[i].some(walk)?-Infinity:
    habit[i]+min(3,neighbors[i].filter(walk).length)*2+min(11,resources[i].fish)*.3+rand()*3+(close[i].some(j=>river.has(j))?2:0))
   if(i==null)return
   chosen.push(i)
   towns.push({i,zone,name:name()+' Harbor',rank:'port',kind:'Harbor',berth:waterSide(i)[0]})
  }
  const cities=2+floor(rand()*3),villages=4+floor(rand()*5),frontier=1+floor(rand()*3)
  const places=zones.flat().filter(i=>neighbors[i].filter(walk).length>=2&&!neighbors[i].some(j=>sea.has(j)))
  for(const rank of [...Array(cities).fill('city'),...Array(villages).fill('village'),...Array(frontier).fill('outpost')]){
   const i=best(places,i=>{
    const d=separation(i)
    if(d<(rank==='city'?14:rank==='outpost'?12:4))return -Infinity
    const core=min(...towns.filter(t=>t.rank==='city'||t.berth!=null).map(t=>dist(t.i,i)))
    if(rank==='village'&&(core>9||habit[i]<4))return -Infinity
    if(rank==='outpost'&&(!close[i].some(j=>river.has(j))&&resources[i].grain<7))return -Infinity
    const r=resources[i]
    return rand()*4+(rank==='outpost'?min(d,20)*.36+max(r.timber,r.ore)*.65+habit[i]*.27:
     habit[i]+(rank==='city'?min(22,d)*.25:-core*.6))
   })
   if(i==null)continue
   const g=goods.slice().sort((a,b)=>resources[i][b]-resources[i][a])[0]
   chosen.push(i)
   towns.push({i,rank,zone:zones.findIndex(z=>z.includes(i)),name:name()+({timber:'wood',ore:'fell',grain:'field'})[g],kind:{timber:'Sawmill',ore:'Foundry',grain:'Market'}[g]})
  }
  if(towns.length<8||!towns.some(t=>t.rank==="city"))return
  const ferries=[],roads=[],network=new Set(),bridges=new Map()
  for(const [zone,z] of zones.entries()){
   const group=towns.filter(t=>t.zone===zone),port=group.shift()
   if(zone){
    const target=towns.slice(0,zone).map(t=>t.berth)
    const s=search([port.berth],(i,push)=>{for(const j of neighbors[i])if(sea.has(j))push(j,1)},i=>target.includes(i))
    const end=towns[target.indexOf(s.end)]
    if(!end||s.end===port.berth)return
    ferries.push([port.i,...path(s.prev,s.end),end.i])
   }
   const local=new Set([port.i]);network.add(port.i)
   while(group.length){
    const s=search([...local],(i,push)=>{
     for(const j of moves(i)){
      const span=dist(i,j)>1
      if(span&&bridges.has((i+j)/2))continue
      push(j,(span?7:1)+abs(e[i]-e[j])*.003+('P'.includes(tiles[j])?4:'TYhDj'.includes(tiles[j])?1:0)+close[j].filter(k=>local.has(k)).length*.04)
     }
    },i=>group.some(t=>t.i===i))
    if(s.end==null)return
    group.splice(group.findIndex(t=>t.i===s.end),1)
    const p=path(s.prev,s.end),road=[p[0]]
    for(let k=1;k<p.length;k++){
     const a=p[k-1],b=p[k]
     if(dist(a,b)>1){const mid=(a+b)/2;if(bridges.has(mid))return
      bridges.set(mid,X(a)===X(b)?'|':'=');road.push(mid)}
     road.push(b);local.add(b);network.add(b)
    }
    roads.push(road)
   }
  }
  const accessible=new Set(towns.map(t=>t.i))
  const aligned=(i,j)=>!bridges.has(i)||Math.abs(i-j)===(bridges.get(i)==='|'?W:1)
  const pass=(i,j)=>(walk(j)||bridges.has(j))&&aligned(i,j)&&aligned(j,i)
  for(const i of accessible)for(const j of neighbors[i])if(pass(i,j))accessible.add(j)
  const candidates=[...accessible].filter(i=>walk(i)&&!network.has(i))
  for(const kind of ['Mine','Grove','Sanctuary','Vault','Ruins','Cavern'].slice(0,5+floor(rand()*2))){
   const i=best(candidates,i=>{
    if(separation(i)<5||!neighbors[i].some(walk))return -Infinity
    const r=resources[i]
    const fit=kind==='Mine'?r.ore:kind==='Grove'?r.timber:kind==='Sanctuary'?e[i]/100:close[i].filter(j=>river.has(j)).length*3
    return fit+min(11,separation(i))*.88+rand()*2
   })
   if(i==null)break
   chosen.push(i);sites.push({i,kind,name:name()+' '+kind})
  }
  if(sites.length<3)return
  for(const t of towns){
   t.resources=resources[t.i]
  }
  const rows=tiles.slice()
  for(const i of network)rows[i]='-'
  for(const [i,b] of bridges)rows[i]=b
  for(const t of towns)rows[t.i]=t.berth!=null?'W':frost[t.i]?'F':'M'
  for(const t of sites)rows[t.i]='I'
  const lines=a=>Array.from({length:H},(_,y)=>a.slice(y*W,y*W+W).join(''))
  const climate=all.map(i=>round(100*max(0,min(1, .18+large[i]*.47+mid[i]*.41+rain[i]*.17+rand()*.05))))
  return {version:3,biome,form,seed,attempt,width:W,height:H,terrain:lines(tiles),rows:lines(rows),elevation:e,autumn:climate,
   towns,sites,roads,ferries,streams,bridges:[...bridges.keys()],start:towns[0].i}
 }
 function validate(m){
  const tiles=m.terrain.join(''),rows=m.rows.join(''),ocean=flood(0,i=>tiles[i]==='~')
  const assert=(v,msg)=>{if(!v)throw Error(m.seed+' '+msg)}
  const pass=i=>!'^A~r'.includes(rows[i])
  const aligned=(i,j)=>!'|='.includes(rows[i])||Math.abs(i-j)===(rows[i]==='|'?W:1)
  const adj=(i,j)=>neighbors[i].includes(j)
  const road=new Set(),edges=new Map()
  for(const t of m.towns)if(t.berth!=null)assert(adj(t.i,t.berth)&&ocean.has(t.berth),'landlocked port')
  for(const p of [...m.roads,...m.ferries]){
   const sail=m.ferries.includes(p)
   if(sail)assert([p[0],p.at(-1)].every(i=>m.towns.some(t=>t.i===i&&t.berth!=null)),'ferry terminal')
   for(let k=0;k<p.length;k++){
    const i=p[k]
    assert(!k||adj(i,p[k-1]),'disconnected path')
    assert(sail?(k===0||k===p.length-1||ocean.has(i)):pass(i),'invalid path')
    if(!sail)road.add(i)
    if(!edges.has(i))edges.set(i,new Set())
    if(k){edges.get(i).add(p[k-1]);edges.get(p[k-1]).add(i)}
   }
  }
  const route=new Set([m.start])
  for(const i of route)for(const j of edges.get(i)||[])route.add(j)
  for(const t of m.towns)assert(route.has(t.i),'isolated town')
  const reachable=new Set(m.towns.map(t=>t.i))
  for(const i of reachable)for(const j of neighbors[i])if(pass(j)&&aligned(i,j)&&aligned(j,i))reachable.add(j)
  for(const t of m.sites)assert(reachable.has(t.i),'isolated site')
  for(const i of m.bridges){const step=rows[i]==='|'?W:1;assert(tiles[i]==='r'&&road.has(i-step)&&road.has(i+step),'bridge')}
  const outlets=new Set(ocean)
  for(const r of m.streams){
   assert(outlets.has(r.at(-1))&&r.every((i,k)=>!k||adj(i,r[k-1])),'river outlet')
   for(const i of r)outlets.add(i)
  }
  return true
 }
 function generate(seed){
  if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('Expected unsigned 32-bit seed')
  for(let n=0;n<80;n++){const m=make(seed,n);if(m){validate(m);return m}}
  throw Error('No viable settlement plan for '+seed)
 }
 function paint(c,m,land,stamp){
  const pos=i=>[X(i)*32+16,Y(i)*32+16]
  c.save()
  for(const route of m.ferries){
   c.setLineDash([3,8]);c.lineCap='round';c.lineWidth=3;c.strokeStyle='#ffedac'
   c.beginPath()
   for(const i of route)c.lineTo(...pos(i))
   c.stroke()
   if(route.length>5){const [x,y]=pos(route[floor(route.length/2)]);stamp(c,land,15,x,y+10,36)}
  }
  c.restore()
  for(const t of m.towns){
   const [x,y]=pos(t.i)
   if(t.berth!=null){
    const [a,b]=pos(t.berth)
    c.save();c.translate(x,y);c.rotate(Math.atan2(b-y,a-x))
    c.fillStyle='#402834';c.fillRect(4,-6,39,12)
    for(let i=6;i<43;i+=4){c.fillStyle='#d29255';c.fillRect(i,-5,3,10)}
    for(let i=12;i<43;i+=9)for(const j of [-7,4]){c.fillStyle='#593748';c.fillRect(i,j,4,5);c.fillStyle='#ffcf7e';c.fillRect(i,j,4,2)}
    c.restore()
   }
   const icon=t.berth!=null?10:m.rows[Y(t.i)][X(t.i)]==='F'?9:8
   stamp(c,land,icon,x,y+13,t.rank==="city"?94:t.rank==="port"?76:t.rank==="village"?48:40)
   if(t.rank==='city')stamp(c,land,13,x-22,y+12,31)
  }
  for(const t of m.sites){
   const [x,y]=pos(t.i)
   stamp(c,land,11,x,y+12,54)
  }
 }
 return {generate,validate,coords,paint}
})()
if(typeof module!=='undefined')module.exports=WorldGen
