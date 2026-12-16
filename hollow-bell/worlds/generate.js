// Geography and settlement planning only. No dialogue, actors or story flags.
// Indices are row-major. All paths include both endpoints.
const WorldGen=(()=>{
 const W=39,H=31,N=W*H,all=Array.from({length:N},(_,i)=>i)
 const {hypot,min,max,round,floor,sin,cos,abs}=Math
 const X=i=>i%W,Y=i=>floor(i/W),dist=(i,j)=>hypot(X(i)-X(j),Y(i)-Y(j))
 const neighbors=all.map(i=>[i-1,i+1,i-W,i+W].filter(j=>j>=0&&j<N&&dist(i,j)===1))
 const close=all.map(i=>all.filter(j=>dist(i,j)<=3.25))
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
  const large=noise(rand,10),mid=noise(rand,5),small=noise(rand,2),fold=noise(rand,7),rain=noise(rand,6)
  const masses=Array.from({length:3+floor(6*rand())},()=>[5+rand()*29,5+rand()*21,4+rand()*7,3+rand()*7,rand()*Math.PI])
  const scale=.28+rand()*.42
  const raw=all.map(i=>{
   const x=X(i),y=Y(i),edge=min(x,y,W-1-x,H-1-y)
   const base=max(...masses.map(([a,b,r,s,t])=>1-hypot(((x-a)*cos(t)+(y-b)*sin(t))/r,((x-a)*sin(t)-(y-b)*cos(t))/s)))
   return base+scale*large[i]+.32*mid[i]+.16*small[i]-max(0,4-edge)*.36
  })
  const cut=raw.slice().sort((a,b)=>b-a)[floor(415+rand()*218)]
  const land=all.map(i=>raw[i]>cut&&X(i)>0&&X(i)<W-1&&Y(i)>0&&Y(i)<H-1)
  // Remove speckle without flattening the larger coves.
  for(const i of all)if(land[i]&&neighbors[i].filter(j=>land[j]).length<2)land[i]=false
  const sea=flood(0,i=>!land[i])
  const e=all.map(i=>land[i]?round(1000*max(.01,(raw[i]-cut)*.53+.58*(1-abs(fold[i]))+.12*small[i])):0)
  const drain=search([...sea],(i,push,h)=>{for(const j of neighbors[i])if(!sea.has(j))push(j,max(0,e[j]-h)+1)})
  const flow=rain.map(v=>1+.48*v)
  for(const i of drain.order.slice().reverse())if(drain.prev[i]!=null)flow[drain.prev[i]]+=flow[i]
  const streams=[],river=new Set()
  const runoff=rain.reduce((n,v,i)=>n+(land[i]?1+.7*v:0),0)
  const budget=max(2,min(6,round(runoff/(112+rand()*70))))
  for(const i of all.filter(i=>land[i]).sort((i,j)=>(drain.d[j]+flow[j]*7)-(drain.d[i]+flow[i]*7))){
   if(streams.length>=budget||river.has(i)||streams.some(r=>dist(i,r[0])<6))continue
   const p=path(drain.prev,i).reverse(),k=p.findIndex(j=>river.has(j)||!land[j])
   const r=p.slice(0,k+1)
   if(k<5||!sea.has(r[k])&&!river.has(r[k])||r.slice(0,-2).some(j=>neighbors[j].some(n=>!land[n]||river.has(n))))continue
   streams.push(r);for(const j of r.slice(0,-1))river.add(j)
  }
  if(!streams.length)return
  const q=all.filter(i=>land[i]&&!river.has(i)).sort((i,j)=>e[j]-e[i])
  const snowLine=.87+rand()*.53,cold=rand()*6.28
  const frost=all.map(i=>(X(i)-19)/27*cos(cold)+(Y(i)-15)/21*sin(cold)+.56*e[i]/1000+.16*mid[i]>snowLine)
  const rock=e[q[floor(q.length*(.095+rand()*.11))]],green=.03+rand()*.33
  const tiles=all.map(i=>{
   if(!land[i])return '~'
   if(river.has(i))return 'r'
   if(e[i]>=rock)return frost[i]?'A':'^'
   if(rain[i]+small[i]*.33+min(.4,flow[i]*.05)>green)return frost[i]?'Y':'T'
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
   if(set.size>=47)regions.push([...set])
  }
  regions.sort((a,b)=>b.length-a.length)
  if(!regions.length||regions[0].length<120)return
  const waterSide=i=>neighbors[i].filter(j=>sea.has(j)&&sea.has(j+j-i))
  const zones=regions.filter(z=>z.some(i=>waterSide(i).length)).slice(0,3)
  if(!zones.length||zones.flat().length<250)return
  const resources=all.map(i=>{
   const near=close[i],count=k=>near.filter(j=>k.includes(tiles[j])).length
   return {timber:count('TY'),ore:count('^Ah'),grain:count('.s')+(count('r')?4:0),fish:near.filter(j=>sea.has(j)).length}
  })
  const towns=[],sites=[],chosen=[]
  const separation=i=>min(40,...chosen.map(j=>dist(i,j)))
  const best=(z,score)=>z.map(i=>[i,score(i)]).filter(a=>isFinite(a[1])).sort((a,b)=>b[1]-a[1])[0]?.[0]
  const names=['Alder','Mere','Kest','Rill','Ember','Grey','Lark','Vey','Salt','Ochre','Aster','Wind','Bracken','Moss','Dun','Hazel','Glen','Ash','White','Rook','Wren','Thorn','Fallow','Nor','Cairn','Vale','Fox','Pine']
  const name=()=>names.splice(floor(rand()*names.length),1)[0]
  const goods=['timber','ore','grain']
  for(const [zone,z] of zones.entries()){
   const i=best(z,i=>!waterSide(i).length||separation(i)<5||!neighbors[i].some(walk)?-Infinity:
    min(3,neighbors[i].filter(walk).length)*2+min(11,resources[i].fish)*.3+rand()*3+(close[i].some(j=>river.has(j))?2:0))
   if(i==null)return
   chosen.push(i)
   towns.push({i,zone,name:name()+' Harbor',kind:'Harbor',export:'fish',berth:waterSide(i)[0]})
  }
  const num=min(6,max(4,round(zones.flat().length/90)+1))
  while(towns.length<num){
   const i=best(zones.flat(),i=>{
    if(separation(i)<6||neighbors[i].filter(walk).length<2||neighbors[i].some(j=>sea.has(j)))return -Infinity
    const r=resources[i]
    return min(16,separation(i))*.74+max(...goods.map(g=>r[g]*(towns.some(t=>t.export===g)?.25:.68)))+rand()*3+(neighbors[i].some(j=>river.has(j))?4:0)
   })
   if(i==null)break
   const g=goods.slice().sort((a,b)=>resources[i][b]*(towns.some(t=>t.export===b)?.4:1)-resources[i][a]*(towns.some(t=>t.export===a)?.4:1))[0]
   chosen.push(i)
   towns.push({i,zone:zones.findIndex(z=>z.includes(i)),name:name()+({timber:'wood',ore:'fell',grain:'field'})[g],kind:{timber:'Sawmill',ore:'Foundry',grain:'Market'}[g],export:g})
  }
  if(towns.length<4)return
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
      push(j,(span?7:1)+abs(e[i]-e[j])*.003+('TYh'.includes(tiles[j])?1:0)+close[j].filter(k=>local.has(k)).length*.04)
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
  for(const kind of ['Mine','Grove','Sanctuary','Vault'].slice(0,3+floor(rand()*2))){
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
   t.import=towns.filter(u=>u.export!==t.export).map(u=>u.export).sort((a,b)=>t.resources[a]-t.resources[b])[0]
   if(!t.import)return
  }
  const rows=tiles.slice()
  for(const i of network)rows[i]='-'
  for(const [i,b] of bridges)rows[i]=b
  for(const t of towns)rows[t.i]=t.berth!=null?'W':frost[t.i]?'F':'M'
  for(const t of sites)rows[t.i]='I'
  const lines=a=>Array.from({length:H},(_,y)=>a.slice(y*W,y*W+W).join(''))
  const climate=all.map(i=>round(100*max(0,min(1,.42+large[i]*.42+mid[i]*.41+rain[i]*.17+rand()*.05))))
  return {version:1,seed,attempt,width:W,height:H,terrain:lines(tiles),rows:lines(rows),elevation:e,autumn:climate,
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
   stamp(c,land,icon,x,y+13,68)
   if(t.kind==='Market')stamp(c,land,13,x-22,y+12,31)
  }
  for(const t of m.sites){
   const [x,y]=pos(t.i)
   stamp(c,land,11,x,y+12,54)
  }
 }
 return {generate,validate,coords,paint}
})()
if(typeof module!=='undefined')module.exports=WorldGen
