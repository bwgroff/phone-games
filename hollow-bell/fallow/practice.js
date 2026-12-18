// Practice is a disposable session. No chapter state or save callbacks.
const BattleLab=(()=>{
 const R=CampaignRoster
 const people={
  duelist:['kael','Rook','rook'],lightweaver:['sera','Linn','linn'],
  chronomancer:['mira','Nell','mira'],alchemist:['brann','Orin','brann'],
  guardian:['mira','Commander','captain'],lieutenant:['kael','Tallis','tallis'],
  medic:['sera','Jory','jory'],musician:['mira','Piper','flute']
 }
 const parties=[['duelist','lightweaver','chronomancer','alchemist'],['guardian','lieutenant','medic'],['musician','duelist','lightweaver','alchemist']]
 const companions=role=>parties.find(team=>team.includes(role))
 function initial(){
  return Object.fromEntries(Object.keys(people).map(k=>[k,{
   active:[...R.classes[k].order],passive:R.passives[k]?.[0][0],recipe:'ember',master:'quick'
  }]))
 }
 function toggle(role,build,key){
  const keys=new Set(build.active),path=R.classes[role].order
  function include(k){for(const parent of R.requires(role,k))include(parent);keys.add(k)}
  if(keys.has(key)){
   keys.delete(key)
   for(const k of path)if(R.requires(role,k).some(p=>!keys.has(p)))keys.delete(k)
  }else include(key)
  build.active=path.filter(k=>keys.has(k))
 }
 function prepareParty(role,builds){
  const team=companions(role),pine=!team.includes('guardian')
  Watch.start({pine},()=>{})
  newGame()
  const cast={}
  for(const k of [role,...team.filter(t=>t!==role)]){
   const [id,name]=people[k]
   cast[id]={name,key:k==='guardian'?'commander':'practice-'+k,role:k}
  }
  R.bind(cast)
  Game.s.party=Object.keys(cast)
  Game.s.roster={}
  for(const [id,member] of Object.entries(cast)){
   const b=builds[member.role]
   Game.s.roster[id]=makeChar(id,member.role==='guardian'?16:8)
   for(const k of b.active)R.teach(id,k)
   if(b.passive&&R.unlockPassive(id))R.choosePassive(id,b.passive)
  }
  Game.s.inv={potion:5,feather:3,ether:4}
  if(cast.brann){
   const l=still()
   l.path=builds.alchemist.recipe;l.master=builds.alchemist.master
   for(const k of formulas(l))l.stock[k]=2
   if(l.master==='apothecary')Game.s.inv.potion+=2
  }
  for(const key of Object.keys(R.pairs))R.teachPair(key)
  healAll()
  return team
 }
 function encounter(hard=false){
  const profile={}
  for(const [id,hp,str,spd] of [['crab',155,18,18],['eel',160,21,21],['breakshell',850,28,24]]){
   profile[id]={...DB.ENEMIES[id],hp:Math.round(hp*(hard?1.45:1)),str:hard?str+9:str,spd,mag:hard?31:20,xp:0,ap:0,gold:0,drop:null}
  }
  return {practice:true,noflee:true,enemyProfile:profile,backdrop:'monastery',preempt:true}
 }
 const foes=['crab','breakshell','eel']
 const loop=Battle.loop
 Battle.loop=function(){
  if(this.B.opts.practice)this.B.party[0].next=0
  return loop.call(this)
 }
 const finish=Battle.finish
 Battle.finish=async function(){
  if(!this.B.opts.practice)return finish.call(this)
  const result=this.B.result
  this.teardown()
  return result
 }
 const style=`
 :host{position:fixed;inset:0;z-index:80;background:radial-gradient(ellipse at top,#19364a,#090f1d 72%);color:#f7ecd4;font:15px system-ui;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
 *{box-sizing:border-box}main{max-width:810px;margin:auto;padding: max(18px,env(safe-area-inset-top)) 16px 120px}
 h1,h2,h3,p{margin:0}h1{font:31px Georgia}h2{font:25px Georgia}h3{font:600 11px system-ui;letter-spacing:2px;color:#f1bc72;text-transform:uppercase;margin:24px 0 12px}
 button,select,a{font:inherit;color:inherit;cursor:pointer}a{color:#f4ce91;text-decoration:none}
 button,select{background:#102335;border:1px solid #516778;border-radius:6px;padding:10px;min-height:44px}
 button:hover{border-color:#e7c68e}button:focus-visible,select:focus-visible{outline:2px solid #ffdd96}
 .row,header,footer{display:flex;align-items:center;gap:12px;justify-content:space-between}
 header{margin:14px 0}select{min-width:0;width:100%;color:#ffe1a2;font:19px Georgia}
 header canvas{image-rendering:pixelated;width:52px;height:78px}
 p,small{font:14px/1.45 system-ui;color:#bccbd7}small{display:block;font-size:13px}
 .tree{position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 12px;padding:0}
 svg{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}
 .tree button,.fork button{position:relative;text-align:left;min-width:0;padding:12px;box-shadow:0 4px 10px #0003}
 .tree button[data-wide]{width:calc(50% - 6px);justify-self:center;grid-column:1/3}
 .tree button[data-full]{width:100%;grid-column:1/3}
 button[aria-pressed=true]{background:linear-gradient(120deg,#1e494d,#172c3a);border-color:#76c8b0}
 button[aria-pressed=true] b{color:#fff1c8}
 b{display:block;font:19px/1.14 Georgia;color:#ccd7df;margin:4px 0}
 em{display:block;font:600 11px/1.3 system-ui;letter-spacing:.55px;color:#8ad6c8}
 [aria-pressed=false] em{color:#adbeca}
 .fork{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 .fork button[aria-pressed=true]{background:linear-gradient(135deg,#483526,#252538);border-color:#e1af69}
 .fork em,.gold{color:#eac484}
 article{border-left:2px solid #67889a;padding:1px 12px;margin:15px 0}
 footer{position:fixed;bottom:0;left:0;right:0;background:#0a1522f7;border-top:1px solid #536477;padding:10px max(16px,calc(50vw - 389px)) max(12px,env(safe-area-inset-bottom))}
 footer button{background:linear-gradient(#f7d08b,#cc9255);color:#201715;font-weight:700;min-width:135px}
 footer label{font-size:13px}input{accent-color:#eebd77}
 .result{border:1px solid #c4985c;background:#28232b;padding:14px;margin:14px 0;border-radius:6px}
 @media(max-width:480px){main{padding-left:12px;padding-right:12px}.tree button,.fork button{padding:9px}.tree{gap:24px 8px}.tree button[data-wide]{width:70%}h1{font-size:26px}b{font-size:17px}small{font-size:12.5px}}
 `
 function open(host,images,quick=false){
  const params=new URLSearchParams(location.search)
  if(!params.has('classic')&&(!params.has('trees')||Disciplines.heroes[params.get('trees')]))return CombatLab.open(host,images,quick)
  let role=Object.hasOwn(people,params.get('trees'))?params.get('trees'):'duelist'
  const builds=initial(),sword=SwordLab.initial()
  builds.duelist={active:['duel'],passive:null}
  let hard=false,playing=false,result=''
  const panel=document.createElement('div'),page=panel.attachShadow({mode:'open'})
  document.body.append(panel);host.hidden=true
  const $q=s=>page.querySelector(s)
  const name=k=>R.classes[k].name
  const selected=(k,key)=>builds[k].active.includes(key)||R.classes[k].stock?.includes(key)
  function render(){
   const scroll=panel.scrollTop
   const spec=R.classes[role],b=builds[role],team=companions(role),stock=spec.stock
   const count=team.reduce((n,k)=>n+builds[k].active.length+(R.classes[k].stock?R.classes[k].stock.length+1:0),0)
   const actor=people[role]
   const choices=Object.keys(builds).map(k=>'<option value="'+k+'" '+(role===k?'selected':'')+'>'+name(k)+' · '+people[k][1]+'</option>').join('')
   page.innerHTML='<style>'+style+'</style><main><div class="row"><h1>Technique trees</h1><a href="?">‹ Title</a></div>'+
    (result?'<div class="result" role="status">'+result+'</div>':'')+
    '<header><canvas width="96" height="144"></canvas><select aria-label="Class">'+choices+'</select></header>'+
    '<p>Tap an active to add its prerequisites or remove dependent skills. Gold choices are alternatives. Only the demo uses these selections.</p>'+
    '<h3>Actives · '+spec.school+'</h3><div class="tree"><svg></svg></div><div id="choices"></div><div id="pairs"></div>'+
    '<h3>Practice party</h3><p>'+team.map(k=>people[k][1]).join(' · ')+'<br>'+actor[1]+' acts first. '+count+' active skills across the party. No campaign progress is saved.</p>'+
    '<footer><label><input type="checkbox" '+(hard?'checked':'')+'> Tougher foes</label><button>Demo battle</button></footer></main>'
   const ctx=$q('canvas').getContext('2d')
   ctx.imageSmoothingEnabled=false;ctx.drawImage(ValeArt.hero(actor[2],0,0,null,0),0,0,96,144)
   $q('select').onchange=e=>{role=e.target.value;result='';panel.scrollTop=0;render()}
   $q('footer input').onchange=e=>hard=e.target.checked
   $q('footer button').onclick=launch
   if(role==='duelist'){
    observer.disconnect()
    const el=$q('.tree')
    el.previousElementSibling.remove()
    el.previousElementSibling.remove()
    el.className='dojo'
    SwordLab.editor(el,sword,render)
    $q('#pairs').nextElementSibling.nextElementSibling.textContent=(sword.solo?'Rook alone':team.map(k=>people[k][1]).join(' · '))+'. No campaign progress is saved.'
   }else{
   const tree=$q('.tree'),nodes=new Map(),depth={}
   const rows=stock?['stock',...spec.order]:spec.order
   const parents=k=>stock&&k==='moon'?['stock']:R.requires(role,k)
   for(const k of rows)depth[k]=Math.max(0,...parents(k).map(p=>depth[p]+1))
   for(const k of rows){
    const node=document.createElement('button'),on=k==='stock'||selected(role,k)
    node.style.gridRow=depth[k]+1
    if(rows.filter(x=>depth[x]===depth[k]).length===1)node.dataset.wide=''
    node.setAttribute('aria-pressed',!!on)
    if(k==='stock'){
     node.dataset.full='';node.disabled=true
     node.innerHTML='<em>STARTING RECIPES</em>'+stock.map(id=>'<b>'+recipes[id][0]+'</b><small>'+recipes[id][2]+' · '+recipes[id][1]+' steps</small>').join('')
    }else{
     const [label,desc,mp]=R.skills.get(k)
     node.innerHTML='<em>'+(on?'✓ READY':'+ ADD')+' · '+(stock?recipes[k][1]+' STEPS':mp+' MP')+'</em><b>'+label+'</b><small>'+(k==='storm'?'330 base lightning damage.':desc)+'</small>'
     node.onclick=()=>{
      toggle(role,b,k)
      if(role==='guardian'&&!b.active.includes('holdfast'))b.passive='resolve'
      render()
     }
    }
    tree.append(node);nodes.set(k,node)
   }
   function connect(){
    if(!tree.isConnected)return
    const lines=[]
    for(const [k,n] of nodes)for(const p of parents(k)){
     const up=nodes.get(p),x=up.offsetLeft+up.offsetWidth/2,y=up.offsetTop+up.offsetHeight,a=n.offsetLeft+n.offsetWidth/2,h=n.offsetTop
     lines.push('<path d="M'+x+' '+y+' V'+(h+y)/2+' H'+a+' V'+h+'" fill="none" stroke="'+(selected(role,k)?'#88cfbb':'#486179')+'" stroke-width="2"/>')
    }
    tree.querySelector('svg').innerHTML=lines.join('')
   }
   tree.redraw=connect;observer.disconnect();observer.observe(tree);connect()
   function fork(title,property,items){
    const box=document.createElement('div')
    box.innerHTML='<h3>'+title+'</h3><div class="fork"></div>'
    for(const [key,label,info] of items){
     const btn=document.createElement('button'),on=b[property]===key
     btn.setAttribute('aria-pressed',on)
     btn.innerHTML='<em>'+(on?'✓ SELECTED':'CHOOSE')+'</em><b>'+label+'</b><small>'+info+'</small>'
     btn.onclick=()=>{
     if(key==='bastion'&&!b.active.includes('holdfast'))toggle(role,b,'holdfast')
     if(property==='passive'&&!stock&&!b.active.length)toggle(role,b,spec.order[0])
     b[property]=key;render()
    }
     box.lastChild.append(btn)
    }
    $q('#choices').append(box)
   }
   if(stock){
    fork('Specialty · choose one recipe','recipe',[['herbal','Silver mist','Heal all allies for 165 HP. Brew Balm faster.'],['ember','Star bomb','260 fire damage to all foes. Brew Cinder faster.']])
    fork('Mastery · choose one','master',[['apothecary','Apothecary','Shared potions. Two extra in this demo.'],['quick','Quick still','Brew 50% faster while walking.']])
   }
   if(R.passives[role])fork('Passive · '+(stock||b.active.length?'choose one':'add an active to enable'), 'passive',R.passives[role])
   }
   const pairs=role==="duelist"&&sword.solo?[]:Object.values(R.pairs).filter(row=>row.slice(1,3).includes(role))
   if(pairs.length)$q('#pairs').innerHTML='<h3>Together · 3 MP each</h3>'+pairs.map(([label,a,d,ka,kd,text])=>{
    const ready=team.includes(a)&&team.includes(d)&&selected(a,ka)&&selected(d,kd)
    return '<article><em>'+(ready?'✓ READY':'REQUIRES')+' · '+(R.skills.get(ka)||recipes[ka])[0]+' + '+(R.skills.get(kd)||recipes[kd])[0]+'</em><b>'+label+'</b><small>'+text+'</small></article>'
   }).join('')
   panel.scrollTop=scroll
  }
  const observer=new ResizeObserver(()=>{if(!playing){const tree=$q('.tree');tree?.redraw?.()}})
  async function launch(){
   if(playing)return
   playing=true;observer.disconnect();panel.hidden=true;panel.style.display='none'
   const exit=document.createElement('button')
   exit.textContent='Exit demo';exit.style.cssText='position:fixed;right:6px;top:calc(55px + env(safe-area-inset-top));font-size:12px;z-index:220;padding:8px;background:#142535;color:#ffe3ab;border:1px solid #b38d57;border-radius:6px'
   exit.onclick=()=>location.href='?trees='+role
   document.body.append(exit)
   try{
    music.activate();AUD.unlock()
    Game.autoBattle=false
    prepareParty(role,builds)
    if(role==='musician'){
     const [c,g]=GFX.canvas(80,96)
     g.drawImage(ValeArt.hero('flute',0,0,null,0),8,0,64,96)
     const tag=document.createElement('style')
     tag.textContent='img[src$="face2.webp"]{content:url('+c.toDataURL()+')!important}'
     document.head.append(tag);exit.replacePortrait=tag
    }
    Watch.show(images.street,images)
    const won=await (companions(role).includes('duelist')
     ?SwordLab.fight({...sword,solo:role==='duelist'&&sword.solo,form:role==='duelist'?sword.form:0},encounter(hard))
     :Battle.start(foes,encounter(hard)))
    result=(won==='win'?'Victory':'Defeat')+' · '+Battle.B.turns+' turns. Change your build or try again.'
   }catch(error){console.error(error);result='Practice stopped. '+esc(error.message)}
   finally{
    exit.replacePortrait?.remove();exit.remove()
    Watch.hide({});host.hidden=true;panel.hidden=false;panel.style.display='block'
    playing=false;render();panel.scrollTop=0
   }
  }
  if(quick)launch();else render()
 }
 return {open,initial,prepareParty,encounter,foes,toggle,people}
})()
