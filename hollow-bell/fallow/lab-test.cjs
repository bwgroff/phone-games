// Run with Node. Load the same classic scripts as the arcade build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'../../games')
const scripts=[...fs.readFileSync(path.join(root,'fallow.html'),'utf8').matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]).filter(x=>!x.endsWith('harbor.js'))
global.window=global
global.addEventListener=()=>{}
global.document={addEventListener(){},getElementById(){},querySelector(){},querySelectorAll(){return []}}
global.localStorage={getItem(){},setItem(){}}
const code=scripts.map(f=>{
 const p=path.join(root,f)
 if(fs.existsSync(p))return fs.readFileSync(p,'utf8')
 // The local unbundled source tree stages the three summer scripts separately.
 const file=path.basename(p)
 if(!f.includes('/summer/'))throw Error(f)
 return fs.readFileSync(file==='reach.js'?path.join(__dirname,'../reach.js'):path.join(root,'../rpg',file),'utf8')
}).join('\n;\n')
async function test(assert){
 const L=CombatLab,D=Disciplines
 let seed=29451;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const catalog=L.catalog()
 const linked=catalog.flatMap(g=>[...g.skills])
 assert.ok(catalog.every(g=>g.title&&g.heroes.size))
 assert.deepEqual(linked.sort(),Object.keys(D.skills).filter(k=>D.skills[k].pattern||D.skills[k].drill).sort())
 console.log(catalog.length+' drills across '+linked.length+' skills')
 const ids=Object.keys(D.heroes)
 assert.equal(Exercises.accuracy(360,0),1)
 assert.ok(Exercises.accuracy(359,1)>.95)
 assert.equal(Exercises.accuracy(20,160),0)
 // Drive both overlays with synthetic mobile pointer sequences, including release over another card.
 {
  const native={document,performance,setTimeout,clearTimeout,requestAnimationFrame:global.requestAnimationFrame,cancelAnimationFrame:global.cancelAnimationFrame}
  const rng=Math.random,previous=Battle.B
  try{
   Battle.B={opts:{},fast:false}
   let timer,frame,now=0
   global.performance={now:()=>now}
   global.setTimeout=f=>{timer=f}
   global.requestAnimationFrame=f=>{frame=f}
   global.clearTimeout=global.cancelAnimationFrame=()=>{}
   const solutions=[[[1,3],[2,3]],[[1,2],[2,3]],[[1,2]],[[2,3]]]
   for(const practice of [false,true])for(const drag of [false,true])for(const [layout,solution] of solutions.entries()){
    const cards=Array.from({length:5},(_,i)=>({style:{},setPointerCapture(){},setAttribute(){},getBoundingClientRect:()=>({left:i*60,right:i*60+54,top:20,bottom:120})}))
    const zone={style:{},replaceChildren(){},querySelectorAll:()=>cards}
    const nodes={article:zone,i:{style:{}},output:{},'#back':{},'#go':{}}
    const panel={replaceChildren(){}}
    global.document={body:{append(){}},querySelector:()=>panel,createElement:()=>({style:{},attachShadow:()=>({querySelector:k=>nodes[k]}),remove(){}})}
    Math.random=()=>(layout+.5)/4
    const result=Exercises.play('gradient',practice)
    if(practice)nodes['#go'].onclick()
    else timer()
    const evt=i=>({pointerId:7,button:0,clientX:i*60+25,clientY:60,preventDefault(){}})
    const tap=i=>{cards[i].onpointerdown(evt(i));cards[i].onpointerup(evt(i));cards[i].onclick?.({detail:1})}
    const slide=(i,j,cancel=false)=>{
     const b=cards[i]
     b.onpointerdown(evt(i));b.onpointermove(evt(j))
     if(cancel)b.onpointercancel(evt(j))
     else b.onpointerup(evt(j))
    }
    const colors=()=>cards.map(b=>b.style.background)
    const initial=colors()
    slide(2,1,true);slide(1,0);tap(2);tap(2)
    assert.deepEqual(colors(),initial)
    for(const [i,j] of solution){
     now+=210
     if(drag)slide(i,j)
     else{tap(i);assert.equal(cards[i].className,'sel');tap(j)}
    }
    assert.equal(nodes.output.textContent,'100%')
    assert.equal(colors()[0],initial[0]);assert.equal(colors()[4],initial[4])
    if(practice){nodes['#back'].onclick();await result}
    else{timer();assert.equal(await result,1)}
   }
  }finally{Object.assign(global,native);Math.random=rng;Battle.B=previous}
 }
 let count=0
 for(const id of ids){
  const c=L.config()
  c.grade=1;c.team=[id,...ids.filter(k=>k!==id)].slice(0,4)
  const s=c.builds[id]
  for(const i of [0,1,2])for(const fork of [0,1]){
   s.ranks=[0,0,0];s.ranks[i]=8
   for(const j of [2,4,6])s.forks[i+'-'+j]=fork
   assert.equal(D.rows(s,i).length,8)
   const l=await L.run(c)
   assert.ok(l.history[0].turns<600)
   for(const key of D.known(s,i)){
    const a=D.skills[key]
    if(!a.mp)continue
    const b=Battle.B,u=b.party[0],f=b.foes[0]
    for(const p of b.units){p.hp=p.mhp;p.mp=p.mmp;p.ko=false;p.st={};p.next=100}
    b.actor=u;b.result=null;f.charge={sk:'pincer',t:1}
    if(a.target==='fallen'){b.party[1].ko=true;b.party[1].hp=0}
    if(u.stock)D.heroes.alchemist.walk(u,400)
    if(a.setup)a.setup(u,f)
    const result=await Battle.doCmd(u,key,f)
    assert.ok(result>0,id+' '+key)
    assert.ok(b.units.every(p=>Number.isFinite(p.hp+p.mp+p.next)&&p.mp>=0),key)
    count++
   }
  }
 }
 const c=L.config()
 c.grade=1;c.waves=3;c.boost=.7;c.form=1
 const report=await L.run(c)
 assert.equal(report.history.length,3)
 assert.equal(Game.s.battles,0)
 const [r,l,g]=Battle.B.party,[e,f]=Battle.B.foes
 for(const p of Battle.B.units){p.ko=false;p.hp=p.mhp;p.mp=p.mmp;p.st={};p.barrier=0}
 await Battle.doCmd(r,'challenge',e)
 await Battle.doCmd(g,'challenge',f)
 await Battle.strike(e,l,{phys:1});assert.ok(r.hp<r.mhp)
 await Battle.strike(f,l,{phys:1});assert.ok(g.hp<g.mhp)
 assert.equal(l.hp,l.mhp)
 const originalTurn=Battle.turnStart
 Battle.turnStart=function(u){assert.equal(u.side,'p');return originalTurn.call(this,u)}
 for(const hero of ids){
  const c=L.config()
  c.team=[hero];c.form=L.dummyIndex
  const l=await L.run(c)
  const t=Battle.B.foes[0],u=Battle.B.party[0]
  assert.equal(t.next,Infinity);assert.equal(t.ko,false)
  assert.equal(u.mp,u.mmp);assert.equal(l.history[0].result,'practice')
  assert.equal(l.history[0].turns,12)
  Battle.dmg(t,t.mhp+1)
  assert.equal(t.hp,t.mhp);assert.equal(t.ko,false)
 }
 console.log(ids.length+' heroes, '+Object.keys(D.trees).length+' disciplines, '+count+' active casts, wave carry and separate counters passed.')
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})

