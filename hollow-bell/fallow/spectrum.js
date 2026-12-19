// Timed, in-panel exercises. Standalone practice uses the same scoring and controls.
const Exercises=(()=>{
 const color=h=>'hsl('+h+' 78% 61%)'
 const random=n=>Math.floor(Math.random()*n)
 const distance=(a,b)=>Math.abs((a-b+540)%360-180)
 const accuracy=(a,b)=>Math.max(0,1-distance(a,b)/65)
 const tasks={}
 function register(key,label,duration,mount){
  tasks[key]={label,duration,mount}
  Disciplines.drills[key]=(practice,u)=>play(key,practice,u)
 }
 function play(key,practice,u){
  const b=Battle.B
  if(!practice&&(b.fast||b.auto||Game.auto||Game.opts.assist))return b.opts.lab?.grade??.7
  const {label,duration,mount}=tasks[key],host=document.createElement('div')
  host.style.cssText=practice?'position:fixed;inset:0;display:grid;place-items:center;background:#040d1eed;z-index:9999':'width:100%;height:100%'
  if(practice)document.body.append(host)
  else{const panel=$('#bcmd');panel.replaceChildren(host);panel.scrollTop=0}
  const root=host.attachShadow({mode:'open'})
  root.innerHTML='<style>'+css+'</style><main class="'+(practice?'practice':'')+'">'+(practice?'<p>'+label+'</p>':'')+'<section><i></i></section><article></article><output></output>'+(practice?'<button id="go">Begin</button> <button id="back">Close</button>':'')+'</main>'
  const find=x=>root.querySelector(x),zone=find('article'),meter=find('i'),out=find('output')
  return new Promise(resolve=>{
   let frame,timer,running=false,tick,start,limit
   const stop=()=>{running=false;cancelAnimationFrame(frame);clearTimeout(timer)}
   function finish(score){
    if(!running)return
    stop()
    const q=Math.min(1,Math.max(0,score))
    meter.style.width=q*100+'%';meter.style.background=q>=.99?'#ffe393':'#79dccc'
    zone.style.pointerEvents='none'
    out.textContent=Math.round(q*100)+'%'
    if(practice){find('#go').hidden=false;find('#go').textContent='Again'}
    else timer=setTimeout(()=>{host.remove();resolve(q)},310)
   }
   const fraction=()=>Math.min(1,(performance.now()-start)/limit)
   function step(){
    if(!running)return
    const f=fraction()
    meter.style.width=(1-f)*100+'%'
    tick(f)
    if(running)frame=requestAnimationFrame(step)
   }
   function begin(){
    if(practice)find('#go').hidden=true
    out.textContent='';zone.replaceChildren();zone.className=key;zone.style.pointerEvents='auto'
    limit=duration*(Disciplines.owns(u,'clear')?1.25:1)
    tick=mount(zone,finish,fraction,out,u)
    start=performance.now();running=true;step()
   }
   if(practice){
    find('#go').onclick=begin
    find('#back').onclick=()=>{stop();host.remove();resolve(null)}
   }else Feedback.cue(root,begin,()=>{stop();host.remove();resolve(null)})
  })
 }
 const css=`
 *{box-sizing:border-box;user-select:none}main{width:100%;height:100%;position:relative;display:grid;grid-template-rows:6px 1fr;gap:5px;overflow:hidden;font:16px system-ui;color:#fff5d4;text-align:center}
 main.practice{display:block;width:min(92vw,420px);height:auto}p{line-height:1.5}section{height:6px;background:#30475a}i{display:block;height:100%;background:#ffe096}article{min-height:0;display:flex;align-items:center;justify-content:center;gap:7px;touch-action:none;container-type:size}
 .practice article{height:min(49dvh,305px);margin:15px 0}button{padding:0;min-height:0;border-radius:7px;background:#263c52;color:#ffe3a3;font:inherit;border:1px solid #60788b;touch-action:manipulation}
 main>button{padding:14px 22px}output:not(:empty){position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#071929ee;padding:8px 15px;border-radius:8px;font:24px Georgia;pointer-events:none}
 .practice article:has(canvas){height:min(44vw,195px)}
 .odd nav{width:min(100cqh,85cqw);aspect-ratio:1;display:grid;gap:4px;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)}
 .odd b{width:44px}.odd button{box-shadow:inset 0 0 0 3px #0c253633}
 .gradient button{touch-action:none;-webkit-touch-callout:none;cursor:grab;width:17%;height:75%;border:2px solid #fff5}.gradient button:disabled{height:56%;color:#122339}.gradient button.sel{outline:3px solid #ffdc83;transform:translateY(-7px)}
 .gradient .dragging{position:relative;z-index:2;opacity:.8;cursor:grabbing;box-shadow:0 5px 12px #0008}.gradient .destination{outline:3px dashed #ffdc83;outline-offset:1px}
 .wheel nav{width:min(96cqh,56cqw);aspect-ratio:1;border-radius:50%;position:relative;background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}
 .wheel nav b{position:absolute;inset:23%;border-radius:50%;border:4px solid #122339}
 .wheel aside{width:26%;height:56%;border-radius:12px;border:2px solid white}.wheel span{position:absolute;left:50%;top:50%;height:39%;width:0;transform-origin:top}.wheel span:after{content:"";position:absolute;bottom:-6px;left:-7px;border-radius:50%;width:11px;height:11px;border:2px solid white;box-shadow:0 0 4px black}
 `
 register('odd','Tap the odd color. The first miss ends the streak.',5000,(el,done,_,out,u)=>{
  let n=0
  function round(){
   const h=random(360),j=random(9)
   el.innerHTML='<b>'+n+'</b><nav>'+'<button></button>'.repeat(9)+'</nav>'
   el.querySelectorAll('button').forEach((b,i)=>{
    b.style.background=color(h+(i===j?Math.max(15,70-8*n):0))
    b.ariaLabel='Gem '+(i+1)
    b.onclick=()=>{if(i!==j)return done(n/8);AUD.sfx('ok');n++;if(n===8)done(1);else round()}
   })
  }
  round();return f=>{if(f>=1)done(n/8)}
 })
 register('gradient','Drag one middle card onto another, or tap two cards. Make a smooth gradient between the pinned ends.',4600,(el,done,time)=>{
  const h=random(360),d=random(2)?23:-23
  const order=pick([[0,2,3,1,4],[0,3,1,2,4],[0,2,1,3,4],[0,1,3,2,4]]).slice()
  el.innerHTML='<button type="button"></button>'.repeat(5)
  const cards=[...el.querySelectorAll('button')]
  let first=null,drag=null,ended=false
  const quality=()=>order.slice(1,4).filter((x,i)=>x===i+1).length/3
  function paint(){
   cards.forEach((b,i)=>{
    b.style.background=color(h+d*order[i])
    b.style.transform=''
    b.className=i===first?'sel':''
    if(!b.disabled)b.setAttribute('aria-pressed',String(i===first))
   })
  }
  function finish(){
   if(ended)return
   ended=true;first=null;drag=null;paint()
   cards.forEach(b=>b.onclick=b.onpointerdown=b.onpointermove=b.onpointerup=null)
   done(quality())
  }
  function swap(i,j){
   first=null
   const v=order[i];order[i]=order[j];order[j]=v
   paint()
   AUD.sfx('ok')
   if(quality()===1)finish()
  }
  function tap(i){
   if(ended)return
   if(time()>=1)return finish()
   if(first!==null&&first!==i)return swap(first,i)
   first=first===i?null:i
   paint()
  }
  function cancel(e){
   if(drag?.id!==e.pointerId)return
   drag=null;paint()
  }
  cards.forEach((b,i)=>{
   b.disabled=i===0||i===4
   b.ariaLabel=(b.disabled?'Pinned color ':'Color ')+(i+1)
   if(b.disabled){b.textContent='◆';return}
   b.onclick=e=>{if(e.detail===0&&!drag)tap(i)}
   b.onpointerdown=e=>{
    if(ended||drag||e.button!==0)return
    e.preventDefault()
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,boxes:cards.map(c=>c.getBoundingClientRect()),moved:false}
    b.setPointerCapture(e.pointerId)
   }
   function move(e){
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<10)return
    drag.moved=true
    const j=drag.boxes.findIndex((r,n)=>n>0&&n<4&&n!==i&&e.clientX>=r.left-3&&e.clientX<=r.right+3&&e.clientY>=r.top-12&&e.clientY<=r.bottom+12)
    cards.forEach((c,n)=>c.className=n===i?'dragging':n===j?'destination':'')
    b.style.transform='translate('+dx+'px,'+dy+'px) scale(.9)'
    return j
   }
   b.onpointermove=move
   b.onpointercancel=b.onlostpointercapture=cancel
   b.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    const j=move(e),moved=drag.moved
    drag=null
    if(time()>=1)return finish()
    if(!moved)return tap(i)
    if(j>0)return swap(i,j)
    paint()
   }
  })
  paint()
  return f=>{if(f>=1)finish()}
 })

 register('wheel','Drag on the wheel until the center matches the swatch, then release.',3000,(el,done)=>{
  const h=random(360)
  el.innerHTML='<aside></aside><nav><b></b><span></span></nav>'
  el.firstChild.style.background=color(h)
  const wheel=el.lastChild
  let pointer,value
  function move(e){
   if(pointer!==e.pointerId)return
   const r=wheel.getBoundingClientRect()
   value=(Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI+450)%360
   wheel.firstChild.style.background=color(value)
   wheel.lastChild.style.transform='rotate('+(value+180)+'deg)'
  }
  const result=()=>value==null?0:Math.min(1,accuracy(value,h)*1.2)
  wheel.onpointerdown=e=>{pointer=e.pointerId;wheel.setPointerCapture(pointer);move(e)}
  wheel.onpointermove=move
  wheel.onpointerup=e=>{if(pointer===e.pointerId){move(e);done(result())}}
  return f=>{if(f>=1)done(result())}
 })
 return {register,tasks,accuracy,play}
})()

