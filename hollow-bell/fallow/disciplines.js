// The catalog is independent of the four presentation slots in the battle renderer.
const Disciplines=(()=>{
 const skills={},trees={},heroes={},drills={},hooks={start:[],incoming:[],attack:[],hurt:[],turn:[],end:[],after:[]}
 const on=(event,fn)=>hooks[event].push(fn)
 const emit=(event,...args)=>{for(const fn of hooks[event])fn(...args)}
 function tree(name,rows){
  if(trees[name]||rows.length!==8)throw Error('Invalid discipline '+name)
  trees[name]=rows.map(row=>[row].flat().map(id=>{
   if(!skills[id])throw Error('Missing technique '+id)
   return id
  }))
 }
 function skill(id,name,mp,text,target,use,drill){
  if(skills[id])throw Error('Duplicate '+id)
  skills[id]={id,name,mp,text,target,use,drill}
  return id
 }
 const passive=(id,name,text)=>skill(id,name,0,text)
 function hero(id,name,sprite,branches,innate,stats,free=[]){
  if(new Set(branches).size!==3||branches.some(x=>!trees[x]))throw Error('Invalid build '+name)
  heroes[id]={id,name,sprite,branches,innate,stats,free}
 }
 const build=id=>({hero:id,limit:12,ranks:[8,4,0],forks:{},tab:0})
 const branches=s=>heroes[s.hero||'duelist'].branches
 const rows=(s,i)=>trees[branches(s)[i]]
 const known=(s,i)=>[...(i===0?heroes[s.hero||'duelist'].free:[]),...rows(s,i).slice(0,s.ranks[i]).map((r,j)=>r[s.forks[i+'-'+j]||0])]
 const list=s=>[0,1,2].flatMap(i=>known(s,i))
 const has=(s,k)=>!!s&&list(s).includes(k)
 const spent=s=>s.ranks.reduce((a,b)=>a+b,0)
 function choose(s,i,j,n){
  const row=rows(s,i)?.[j],key=i+'-'+j
  if(!row?.[n]||j>s.ranks[i])return
  if(j===s.ranks[i]){
   if(spent(s)>=s.limit)return
   s.ranks[i]++
  }else if((s.forks[key]||0)===n){s.ranks[i]=j;return}
  s.forks[key]=n
 }
 const cap=s=>[0,1,1,2,2,3,3,4,5][s.ranks[branches(s).indexOf('Onslaught')]||0]
 const lab=()=>Battle.B?.opts?.lab
 const state=u=>u?.side==='p'?(lab()?.members[u.id]||(u.id==='kael'?Battle.B?.opts?.sword:null)):null
 const owns=(u,k)=>has(state(u),k)
 const ally=()=>Battle.alive('p'),enemy=()=>Battle.alive('e')
 const mp=(u,v)=>u.mp=Math.min(u.mmp,u.mp+v)
 const heal=(t,h)=>Battle.heal(t,Math.round(h))
 const shift=(t,v)=>{
  if(t===Battle.B.actor&&v<0)t.quick=Math.max(t.quick||0,-v)
  else t.next=Math.max(Battle.B.actor?.next||0,t.next+Battle.wait(t)*v)
 }
 const buff=(t,k,n)=>t.st[k]=Math.max(t.st[k]||0,n+1)
 const scale=(o,n)=>{if(o.phys)o.phys*=n;else if(o.mag)o.mag*=n}
 const shield=(t,n)=>t.barrier=Math.min(t.mhp,Math.round((t.barrier||0)+n))
 const physical=(u,t,p)=>Battle.strike(u,t,{phys:p})
 const magic=(u,t,p,pierce=false)=>Battle.strike(u,t,{mag:10*p*u.mag/(u.mag+10),pierce})
 const all=async(ts,fn)=>{for(const t of ts)if(!t.ko)await fn(t)}
 function targets(a,u){
  if(a.target==='ally')return ally()
  if(a.target==='fallen')return Battle.B.party.filter(x=>x.ko)
  if(a.target==='foe')return enemy()
  return [u]
 }
 function cost(u,a){return a.cost?a.cost(u):a.mp}
 function blocked(u,a){return a.lock?.(u)||(!targets(a,u).length?'No valid target':u.mp<cost(u,a)?'Need MP':'')}
 async function execute(u,a,auto){
  if(!owns(u,a.id)||blocked(u,a))return null
  if(a.id==='transpose'){
   if(!auto)return Live.transpose(u)
   const team=Initiative.choices(u)
   if(team.length<2)return null
   const first=team.find(v=>v.side==='e')||team[0]
   const last=team.find(v=>v.side==='p'&&v!==first&&v.next>first.next)||team.find(v=>v!==first)
   u.mp-=cost(u,a)
   return a.use(u,first,last)
  }
  const options=targets(a,u)
  const t=auto?(options.includes(auto)?auto:options[0]):options.length===1?options[0]:await Battle.sub(a.name,options.map(x=>({value:x,label:x.name,right:x.hp+'/'+x.mhp,info:status(x)})))
  if(!t)return null
  Battle.clearCmd()
  const fee=cost(u,a)
  const q=a.drill?await drills[a.drill](false,u):1
  if(q==null)return null
  const before=lab()?.field&&!Battle.B.fast&&state(u).hero==='chronomancer'?Feedback.order(u):null
  u.mp-=fee
  await Battle.say(a.name+(a.drill?' · '+Math.round(q*100)+'%':''),320)
  if(!Battle.B.fast)Battle.castFx(u,'holy')
  const result=await a.use(u,t,q)
  const rate=a.id==='dial'?result:1
  emit('after',u,t,a,q)
  if(before)await Feedback.timeline(u,t,a,before,rate*(1-(u.quick||0)))
  return rate
 }
 function status(t){
  return [t.charge&&DB.ESKILL[t.charge.sk].name+' in '+t.charge.t,t.barrier&&'Shield '+t.barrier,t.images&&'Copies '+t.images,t.glow&&'Light '+t.glow,t.rage&&'Rage '+t.rage,...Object.keys(t.st)].filter(Boolean).join(' · ')
 }
 function initialize(u,s,level){
  const [hp,mp,atk,mag,def,mdef,spd]=heroes[s.hero].stats
  const f=1+.075*(level-8)
  Object.assign(u,{mhp:Math.round(hp*f),mmp:mp+level-8,atk:atk*f,mag:mag*f,def:def*f,mdef:mdef*f,spd,st:{},tr:{},ko:false})
  u.hp=u.mhp;u.mp=u.mmp
  emit('start',u,s)
 }
 function protect(src,t,o){
  const guard=ally().find(p=>p!==t&&!src.area&&(p.guard===t||p.guard==='all'))
  if(guard){t=guard;scale(o,owns(t,'stonewall')?.45:.65);mp(t,3)}
  if(t.images&&o.phys){t.images--;return null}
  if(t.st.shelter)scale(o,.72)
  if(t.st.bastion)scale(o,.45)
  if(src.st.dazzled)scale(o,.7)
  if(src.st.frail&&o.mag)scale(o,.55)
  emit('incoming',src,t,o)
  return t
 }
 function damage(t,d){
  const absorb=Math.min(t.barrier||0,d)
  t.barrier=(t.barrier||0)-absorb
  d-=absorb
  if(d>=t.hp&&t.lifeGuard){t.lifeGuard=false;d=Math.max(0,t.hp-1)}
  if(d>0)emit('hurt',t,d)
  return d
 }
 function attack(u,t,o){
  if(t.st.lit&&o.mag)scale(o,1.3)
  if(t.st.focus)scale(o,1.2)
  if(u.st.inspired)scale(o,1.25)
  emit('attack',u,t,o)
 }
 function turn(u){
  u.guard=null
  emit('turn',u)
 }
 function auto(u){
  const weak=ally().sort((x,y)=>x.hp/x.mhp-y.hp/y.mhp)[0],foes=enemy()
  const options=list(state(u)).map(k=>skills[k]).filter(a=>a.mp&&a.use&&!blocked(u,a))
  const a=options.find(a=>a.target==='fallen')||options.find(a=>a.healing&&weak.hp<weak.mhp*.48)||options.filter(a=>a.damage).sort((a,b)=>b.damage-a.damage)[0]
  return a&&[a.id,a.target==='ally'?weak:foes[0]]
 }
 return {skills,trees,heroes,drills,on,emit,tree,skill,passive,hero,build,branches,rows,known,list,has,spent,choose,cap,lab,state,owns,ally,enemy,mp,heal,shift,buff,scale,shield,physical,magic,all,targets,cost,blocked,execute,status,initialize,protect,damage,attack,turn,auto}
})()

