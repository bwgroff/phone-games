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
 const F=FieldLab,L=CombatLab,D=Disciplines
 const original=Battle.partyTurn
 // Exercise the real turn picker, both touch surfaces and cancellation.
 async function drag(u,p,indirect=false,end=p,key){
  const state=D.state(u)
  key??=({duelist:'cleave',alchemist:'cinderbomb',lightweaver:'prism'})[state.hero]
  const branch=key==='implosion'?0:[0,1,2].find(i=>D.known(state,i).includes(key))
  let overlay
  const element=()=>({style:{},children:[],append(el){this.children.push(el)},appendChild(el){this.append(el)},
   replaceChildren(){this.children=[]},remove(){},setPointerCapture(){},click(){this.onclick()},
   getBoundingClientRect:()=>({left:0,top:0,width:390,height:470})})
  const cmd=element()
  const restore={document,removeEventListener:global.removeEventListener,performance,requestAnimationFrame:global.requestAnimationFrame}
  const rect=Battle.canvasRect,sub=Battle.sub
  try{
   global.document={createElement:element,getElementById:()=>cmd,querySelector:()=>cmd,body:{append(el){overlay=el}}}
   Battle.canvasRect=()=>({top:0,left:0})
   global.removeEventListener=()=>{}
   const mp=u.mp,stock=JSON.stringify(u.stock),f=Battle.B.opts.lab.field
   const start=async()=>{
    const menu=Battle.menu(u),buttons=cmd.children.at(-1).children
    for(const label of ['Strike +3 MP','Item','Defend','Together'])assert.ok(buttons.some(x=>x.innerHTML===label))
    const label=key==='move'?'Move · 30%':key==='attack'?'Strike +3 MP':D.branches(state)[branch]
    buttons.find(x=>x.innerHTML===label).click()
    const command=await menu
    Battle.sub=async(title,list)=>{
     const pick=list.find(a=>a.value===key)
     assert.ok(pick&&!pick.disabled,key);return pick.value
    }
    const bar=element(),pad=element()
    pad.getBoundingClientRect=()=>({left:12,top:600,width:360,height:90})
    cmd.children=[bar,pad];overlay=null
    const turn=Battle.doCmd(u,command)
    await Promise.resolve()
    if(!overlay)throw Error('No picker for '+key+' · '+await turn)
    const ev={currentTarget:overlay,button:0,pointerId:2,clientX:p.x,clientY:p.y,preventDefault(){}}
    return {turn,bar,pad,ev}
   }
   {
    const {turn,bar}=await start()
    bar.children.at(-1).click()
    assert.equal(await turn,null)
    assert.equal(f.action,null);assert.equal(u.mp,mp);assert.equal(JSON.stringify(u.stock),stock)
   }
   if(key==='tonic'){
    let stamp=100,frame
    global.performance={now:()=>stamp}
    global.requestAnimationFrame=fn=>{frame=fn}
    const {turn,bar,pad,ev}=await start()
    const a=Battle.B.party[0],b=Battle.B.party[1],count=u.stock.tonic
    Object.assign(ev,{currentTarget:pad,clientX:55,clientY:650})
    pad.onpointerdown(ev)
    stamp+=400;frame()
    assert.equal(a.hp,a.mhp-117)
    bar.children.at(-1).click()
    assert.ok(f.action)
    ev.clientX=174;pad.onpointermove(ev)
    stamp+=600;frame()
    assert.equal(b.hp,b.mhp-87)
    pad.onpointercancel(ev)
    assert.equal(await turn,1)
    assert.equal(u.stock.tonic,count-1)
    assert.equal(a.hp,a.mhp-117)
    assert.equal(b.hp,b.mhp-87)
    frame()
    return 1
   }
   if(key==='prism'){
    const probe=()=>{
     const bar=element(),pad=element()
     pad.getBoundingClientRect=()=>({left:12,top:600,width:360,height:90})
     cmd.children=[bar,pad]
     return {turn:F.choose(u,key),pad,bar,ev:{button:0,pointerId:2,preventDefault(){}}}
    }
    for(const [x,y] of [[.25,.5],[.5,.75],[.75,.25]]){
     const {turn,pad,bar,ev}=probe()
     const preview=(surface,x,y)=>{
      const e={...ev,currentTarget:surface,clientX:x,clientY:y}
      surface.onpointerdown(e);const {slopes,lens,hits}=f.action
      return [slopes,lens,hits.map(h=>[h.t.slot,h.bands])]
     }
     const first=preview(overlay,390*x,470*y)
     bar.children.at(-1).click();assert.ok(f.action)
     overlay.onpointercancel(ev);assert.ok(await turn)
     const other=probe()
     assert.deepEqual(first,preview(other.pad,12+360*x,600+90*y))
     other.pad.onpointercancel(ev);assert.ok(await other.turn);f.action=null
    }
    indirect=true
   }
   const {turn,pad,ev}=await start()
   const el=indirect?pad:overlay
   if(indirect){
    ev.clientX=12+360*p.x/(key==='prism'?390:312)
    ev.clientY=600+90*(key==='prism'?p.y/470:(p.y-f.top+32)/(f.bottom-f.top+64))
   }
   ev.currentTarget=el
   el.onpointerdown(ev)
   if(end!==p){ev.clientX=end.x;ev.clientY=end.y}
   el.onpointermove(ev)
   assert.ok(f.action.hits.length,key)
   el.onpointerup(ev)
   return await turn
  }finally{Object.assign(global,restore);Battle.canvasRect=rect;Battle.sub=sub}
 }
 let layout,order
 Battle.partyTurn=async function(u){
  const b=this.B
  if(!b.W){b.W=390;b.H=470;F.place(b)}
  const [orin,linn,rook]=b.party
  const [one,two,three,shell]=b.foes
  const v=t=>({x:t.px,y:t.py-b.S*24})
  const i=order++

  if(i===0){
   assert.equal(u,orin);assert.equal(u.stock.cinderbomb,3)
   assert.deepEqual(b.foes.map(t=>t.eid),['crab','crab','crab','breakshell'])
   const a=F.plan('bomb',u,v(one))
   assert.equal(a.hits[0].damage,245)
   const row=F.plan('cleave',rook,{x:0,y:v(one).y},{x:300,y:v(one).y})
   const spread=F.plan('prism',linn,{x:0,y:b.opts.lab.field.origin.y})
   console.log(F.layouts[layout][0],a.hits.map(h=>h.damage),row.hits.length,spread.hits.length)
   if(layout===0){
    const p={x:(one.px+two.px)/2,y:(v(two).y+v(three).y)/2}
    const blast=F.plan('bomb',u,p)
    assert.equal(blast.hits.length,3)
    const saved=[orin.hp,linn.hp,orin.stock.tonic]
    orin.hp-=180;linn.hp-=180
    await drag(orin,v(orin),true,v(orin),'tonic')
    ;[orin.hp,linn.hp,orin.stock.tonic]=saved
    const hp=one.hp
    await drag(orin,p,true)
    assert.equal(one.hp,hp-blast.hits[0].damage)
    assert.equal(u.stock.cinderbomb,2)
    return 1
   }
   if(layout===1){
    assert.equal(row.hits.length,4)
    return drag(orin,v(one),false)
   }
   assert.equal(a.hits.length,1)
   const p={x:140,y:b.opts.lab.field.origin.y}
   const before=one.px
   await drag(u,p,false,p,'implosion')
   assert.ok(one.px>before)
   const after=one.px;F.place(b);assert.equal(one.px,after)
   assert.ok(F.plan('bomb',u,p).hits.length>=2)
   return 1
  }
  if(i===1){
   assert.equal(u,linn)
   const a=F.plan('prism',u,{x:b.W*.72,y:v(shell).y})
   assert.equal(a.hits.find(h=>h.t===shell).bands.length,3)
   return drag(u,a.p)
  }
  if(i===2)assert.equal(u,rook)
  const t=D.enemy()[0],p=v(t)
  if(u===rook&&u.mp>=5)return drag(u,{x:0,y:p.y},false,{x:300,y:p.y})
  if(u===orin&&u.stock.cinderbomb)return drag(u,p)
  if(u===linn&&u.mp>=4)return drag(u,{x:310,y:p.y})
  return drag(u,p,false,p,'attack')
 }
 for(layout=0;layout<3;layout++){
  order=0
  const lab=await L.run(F.settings(layout))
  assert.ok(order>=3&&lab.history[0].turns<100)
  console.log(lab.history[0])
 }
 // extra tests
 // Exercise regular non-spatial commands with the same lab state and enemy group.
 const sub=Battle.sub,target=Battle.target
 let suite
 Battle.partyTurn=async function(){
  const b=this.B
  b.W=390;b.H=470;F.place(b)
  const [first,second,third]=b.party,t=b.foes[3],p={x:t.px,y:t.py-24*b.S}
  const cast=async(u,k,...targets)=>{
   const branch=[0,1,2].find(i=>D.known(D.state(u),i).includes(k))
   const queue=branch==null?targets:[k,...targets]
   Battle.sub=async(title,list)=>{
    const next=queue.shift()
    if(next===null)return null
    const pick=list.find(x=>x.value===next)
    assert.ok(pick&&!pick.disabled,k+' in '+title)
    return pick.value
   }
   const rank=await Battle.doCmd(u,branch==null?k:'school'+branch)
   assert.equal(queue.length,0,k)
   return rank
  }
  if(suite===0){
   const [orin,linn,rook]=b.party
   const hp=t.hp
   await drag(orin,p,false,p,'firepot')
   assert.ok(t.hp<hp)
   assert.equal(orin.stock.firepot,2)
   const before=t.next
   await drag(linn,p,false,p,'ray')
   assert.ok(t.next>before)
   rook.mom=3
   await drag(rook,p,false,p,'whirlwind')
   assert.equal(rook.mom,0)
   const mp=linn.mp
   assert.equal(await cast(linn,'warmth',null),null);assert.equal(linn.mp,mp)
   rook.hp=20
   await cast(orin,'balm',rook);assert.equal(rook.hp,175)
   await cast(linn,'warmth',rook);assert.ok(rook.hp>175)
   await cast(rook,'defend');assert.ok(rook.st.ward)
   Battle.target=async()=>rook
   const potions=Game.s.inv.potion
   await cast(linn,'bag','potion');assert.equal(Game.s.inv.potion,potions-1)
   const old=orin.mp,other=rook.mp
   await cast(orin,'pair',rook,b.foes[0])
   assert.equal(orin.mp,old-3);assert.equal(rook.mp,other-3)
   await cast(rook,'duel',b.foes[1])
   await cast(linn,'sunburst')
   orin.stock.cinderbomb=0
   assert.equal(await b.opts.lab.field.execute(orin,'cinderbomb'),null)
   linn.mp=0
   assert.equal(await b.opts.lab.field.execute(linn,'prism'),null)
   await drag(linn,p,false,p,'attack');assert.equal(linn.mp,3)
  }else{
   assert.equal(b.party.length,4)
   assert.ok(b.party.every(u=>u.py<b.H))
   await drag(first,F.center(second),false,undefined,'interpose');assert.equal(first.guard,second)
   await cast(second,'haste',third);assert.ok(third.st.haste)
   await drag(third,{x:0,y:p.y},false,{x:310,y:p.y},'cleave')
   const linn=b.party[3]
   t.ko=false;t.hp=t.mhp;assert.ok(t.charge.zone)
   await drag(linn,p,false,p,'pinpoint');assert.equal(t.charge,null)
   t.ko=false;t.hp=t.mhp
   await drag(linn,p,false,p,'lens');assert.ok(t.st.focus)
  }
  b.result='practice'
  return 1
 }
 const custom=L.config()
 custom.team=['guardian','chronomancer','berserker','lightweaver']
 custom.builds.lightweaver.ranks=[2,6,4]
 custom.builds.lightweaver.forks['1-4']=1
 for(suite=0;suite<2;suite++)await L.run(F.settings(2,suite?custom:null))
 Battle.sub=sub;Battle.target=target
 console.log('Menu routing, stock, MP, support, items, pairs, drills and custom formation passed.')
 Battle.partyTurn=async function(){
  const b=this.B,W=Warnings,[orin,linn,rook]=b.party,[crab,tracker,runner,shell]=b.foes
  const marker=()=>W.queue(12).findIndex(e=>e.sk==='quake')
  assert.equal(marker(),3)
  const dom=global.document
  const cells=Array.from({length:6},()=>({style:{},querySelector(){},append(node){this.badge=node.textContent}}))
  try{
   global.document={getElementById:()=>({children:cells}),createElement:()=>({style:{}})}
   W.timeline()
   assert.equal(cells[3].badge,'◆')
   assert.equal(cells[0].badge,'NOW')
   assert.equal(cells.filter(c=>c.badge==='◆').length,1)
  }finally{global.document=dom}
  assert.deepEqual(W.shape(shell).targets,[linn])
  const when=shell.next
  D.shift(shell,.5)
  assert.ok(marker()>3)
  assert.equal(W.queue(20).filter(e=>e.sk==='quake').length,1)
  shell.next=when
  const fixed=W.shape(shell).p
  assert.ok(W.arm(tracker,'hunt',linn))
  assert.ok(!W.arm(runner,'rushline',rook))
  const to={x:295,y:fixed.y+66}
  const plan=F.plan('move',linn,to)
  assert.deepEqual(W.risk(plan),[tracker])
  const hp=linn.hp
  assert.equal(await drag(linn,to,false,to,'move'),.3)
  F.place(b)
  assert.equal(linn.px,to.x)
  assert.equal(W.shape(shell).targets.length,0)
  assert.deepEqual(W.shape(tracker).targets.includes(linn),true)
  assert.equal(W.shape(tracker).p.x,to.x)
  await Battle.foeTurn(shell)
  assert.equal(linn.hp,hp)
  assert.equal(marker(),-1)
  const first={v:tracker,n:0,at:tracker.next},second={v:tracker,n:1,at:tracker.next+Battle.wait(tracker)}
  Initiative.transpose(orin,first,second)
  assert.equal(tracker.charge.t,2)
  const attack=Battle.foeSkill
  let ordinary=0
  Battle.foeSkill=async(t,k)=>{assert.equal(k,'attack');ordinary++;return 1}
  try{await Battle.foeTurn(tracker)}finally{Battle.foeSkill=attack}
  assert.equal(ordinary,1)
  assert.equal(tracker.charge.t,1)
  assert.equal(linn.hp,hp)
  await Battle.foeTurn(tracker)
  assert.equal(tracker.charge,null)
  assert.ok(linn.hp<hp)
  assert.ok(W.arm(runner,'rushline',rook))
  assert.ok(W.shape(runner).targets.includes(rook))
  runner.py-=140
  assert.ok(!W.shape(runner).targets.includes(rook))
  Battle.ko(runner)
  assert.equal(W.units().length,0)
  assert.ok(W.arm(crab,'quake',orin))
  const before=orin.hp
  await Battle.foeTurn(crab)
  assert.ok(orin.hp<before)
  b.result='practice'
  return 1
 }
 await L.run(F.settings(0))
 console.log('Impact order, warning cap, movement, avoidance, tracking, displacement and KO passed.')
 Battle.partyTurn=original
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})
