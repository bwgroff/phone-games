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
 async function drag(u,p,indirect=false,end=p,button=0){
  let overlay
  const element=()=>({style:{},children:[],append(el){this.children.push(el)},
   replaceChildren(){this.children=[]},remove(){},setPointerCapture(){},click(){this.onclick()},
   getBoundingClientRect:()=>({left:0,top:0,width:390,height:470})})
  const cmd=element()
  cmd.children=[element(),element()]
  cmd.children[1].getBoundingClientRect=()=>({left:12,top:600,width:360,height:90})
  const restore={document,removeEventListener:global.removeEventListener}
  const rect=Battle.canvasRect
  try{
   global.document={createElement:element,getElementById:()=>cmd,body:{append(el){overlay=el}}}
   Battle.canvasRect=()=>({top:0,left:0})
   global.removeEventListener=()=>{}
   const pad=cmd.children[1],turn=original.call(Battle,u)
   if(!overlay)return await turn
   const stock=u.stock?.cinderbomb
   const bar=cmd.children[0],select=()=>bar.children[button].click()
   const mp=u.mp
   select()
   const ev={currentTarget:overlay,button:0,pointerId:2,clientX:p.x,clientY:p.y,preventDefault(){}}
   overlay.onpointerdown(ev);overlay.onpointercancel(ev)
   const f=Battle.B.opts.lab.field
   assert.equal(f.action,null);assert.equal(u.stock?.cinderbomb,stock)
   assert.ok(bar.children.at(-1).hidden)
   select()
   bar.children.at(-1).click()
   overlay.onpointerdown(ev)
   assert.equal(f.action,null)
   select()
   overlay.onpointerdown(ev)
   overlay.onpointerup({...ev,clientY:500})
   assert.ok(bar.children.at(-1).hidden)
   assert.equal(u.mp,mp);assert.equal(u.stock?.cinderbomb,stock)
   select()
   if(u===Battle.B.party[1]&&button===0){
    const preview=(surface,x,y)=>{
     const e={...ev,currentTarget:surface,clientX:x,clientY:y}
     surface.onpointerdown(e)
     const {slopes,lens,hits}=f.action
     surface.onpointercancel(e);select()
     return [slopes,lens,hits.map(h=>[h.t.slot,h.bands])]
    }
    for(const [x,y] of [[.25,.5],[.5,.75],[.75,.25]])
     assert.deepEqual(preview(overlay,390*x,470*y),preview(pad,12+360*x,600+90*y))
    indirect=true
   }
   const el=indirect?pad:overlay
   if(indirect){
    const prism=u===Battle.B.party[1]
    ev.clientX=12+360*p.x/(prism?390:312)
    ev.clientY=600+90*(prism?p.y/470:(p.y-f.top+32)/(f.bottom-f.top+64))
   }
   ev.currentTarget=el
   el.onpointerdown(ev)
   if(end!==p){ev.clientX=end.x;ev.clientY=end.y}
   el.onpointermove(ev)
   assert.ok(f.action.hits.length)
   el.onpointerup(ev)
   return await turn
  }finally{Object.assign(global,restore);Battle.canvasRect=rect}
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
   await drag(u,p,false,p,1)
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
  return drag(u,p,false,p,u===orin?2:1)
 }
 for(layout=0;layout<3;layout++){
  order=0
  const lab=await L.run(F.settings(layout))
  assert.ok(order>=3&&lab.history[0].turns<100)
  console.log(lab.history[0])
 }
 Battle.partyTurn=original
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})
