// Standalone tactical puzzles and single-skill rehearsals. None writes a road checkpoint.
const Trials=(()=>{
 const D=Disciplines,F=FieldLab
 const names={
  tide:['Beat the tide','Nell acts first. Get Rook ahead of the Hunter without cancelling its attack.','chronomancer','dial'],
  switchback:['Borrowed time','Tap Hunter and Rook on the timeline to swap their next turns.','chronomancer','transpose'],
  catch:['Turn the blade','Rook has one action to stop a Rush. Match two rings or find another way.','duelist','bladecatch'],
  bell:['The last bell','Two attacks are coming. Stop both charges in two actions.','chronomancer','stall'],
  lines:['The straight cut','Cut through three foes in one gesture.','duelist','cleave'],
  rescue:['The crossing','Lure Hunt off Orin. Place a false sun where the gold ring misses everyone.','lightweaver','falsesun'],
  medicine:['Last bottle','Hold to heal, slide to change allies. Pour all 310 HP before releasing.','alchemist','tonic']
 }
 const recordKey='fallow-trials-1'
 function records(){try{return JSON.parse(localStorage.getItem(recordKey))||{}}catch{return {}}}
 const playable=k=>!!(D.skills[k]?.mp&&(F.moves[k]||Live.info(k)))
 function panel(){
  const done=records(),total=Object.keys(names).filter(k=>done[k]).length
  const open=new URLSearchParams(location.search).has('trials')
  return '<details '+(open?'open':'')+'><summary>Battle trials · '+total+' / '+Object.keys(names).length+' cleared</summary><p>One or two actions each. Cancel to pick a different skill. Your gauntlet stays saved.</p>'+
   '<div class="trials">'+Object.entries(names).map(([id,[name,goal,hero,k]])=>'<button data-scene="'+id+'"><canvas data-who="'+hero+'" width="96" height="144"></canvas><span><em>'+D.heroes[hero].name+' · '+D.skills[k].name+'</em><strong>'+(done[id]?'✓ ':'')+name+'</strong><small>'+goal+'</small></span></button>').join('')+'</div>'+
   '<small>Use Try live on any marked skill in the trees below for a full practice fight.</small></details>'
 }
 function settings(id){
  if(Object.hasOwn(NightWatch.fights,id))return NightWatch.settings(id)
  const c=Expedition.settings('clock')
  delete c.road
  const [hero,k]=names[id]?names[id].slice(2):id.split('/')
  if(!D.heroes[hero]||!playable(k))throw Error('Unknown trial')
  c.scenario=id;c.first=k;c.waves=1;c.initialSteps=400;c.field=id==='lines'?1:0
  c.team=[hero,...c.team.filter(h=>h!==hero)].slice(0,4)
  const build=c.builds[hero]
  if(!D.has(build,k)){
   const i=D.branches(build).findIndex(branch=>D.trees[branch].flat().includes(k))
   if(i<0)throw Error('Unknown discipline')
   const j=D.rows(build,i).findIndex(row=>row.includes(k))
   build.ranks=[0,0,0];build.ranks[i]=j+1
   build.forks[i+'-'+j]=D.rows(build,i)[j].indexOf(k)
  }
  return c
 }
 function prepare(b){
  if(b.opts.lab.field.night)return NightWatch.prepare(b)
  const {lab}=b.opts,id=lab.scenario
  const [lead,second]=b.party
  const [one,two,three,boss]=b.foes
  const who=hero=>b.party.find(p=>D.state(p).hero===hero)
  const rook=who('duelist'),orin=who('alchemist')
  const target=id==='rescue'?orin:second
  if(['tonic','rewind','unwind','rescue','backlash','reversal'].includes(lab.first)){
   for(const t of b.party){t.hp-=180;t.lastLoss=180;t.lost=180}
  }
  if(lab.first==='whirlwind')lead.mom=D.cap(D.state(lead))
  if(id==='medicine')lead.stock.tonic=1
  const tide=id==='tide'||id==='switchback'
  const caster=tide?one:boss
  caster.name=tide?'Hunter':id==='catch'?'Lancer':'Shell'
  if(tide)caster.E={...caster.E,tpl:'eel'}
  const type=tide||lab.first==='falsesun'?'hunt':id==='catch'?'rushline':'quake'
  Warnings.arm(caster,type,target)
  if(id==='bell')Warnings.arm(two,'hunt',lead)
  lead.next=0
  if(tide){
   caster.next=6;rook.next=17
   b.party.slice(2).forEach((t,i)=>t.next=19+2*i)
   ;[two,three,boss].forEach((v,i)=>v.next=22+1.5*i)
  }else if(id==='bell'){
   second.next=2;boss.next=4;two.next=5
  }else if(id==='catch')boss.next=.75
  else if(!names[id]){
   // Give timing techniques room to change the opening order.
   b.party.forEach((v,i)=>v.next=i*6)
   b.foes.forEach((v,i)=>v.next=20+i*2)
   boss.next=9
  }
  lab.startHP=b.party.map(p=>p.hp)
  lab.initialFoes=b.foes.map(p=>p.hp)
  lab.actionCount=0
 }
 function outcome(b){
  const l=b.opts.lab,[one,,,boss]=b.foes
  const rook=b.party.find(p=>D.state(p).hero==='duelist')
  const orin=b.party.find(p=>D.state(p).hero==='alchemist')
  switch(l.scenario){
   case 'switchback':return [!!one.charge&&rook.next===6&&one.next===17,'Rook acts first. Hunt is still armed.','Tap Rook and Hunter on the timeline.']
   case 'tide':return [!!one.charge&&rook.next<=one.next,'Rook can act before Hunt.','Try a longer Dial pull, or use Quickstep on Rook.']
   case 'catch':return [!boss.charge||boss.ko,'Rush cancelled.','Wait for the shrinking ring to meet the gold circle, then tap.']
   case 'bell':return [!Warnings.units().length,'Both attackers stopped.','Stall one attacker. Rook can catch the other.']
   case 'lines':{
    const hits=b.foes.filter((t,i)=>t.hp<l.initialFoes[i]).length
    return [hits>=3,hits+' foes struck.','Swipe across the row from the first foe to the last.']
   }
   case 'rescue':return [!!boss.charge?.zone?.decoy&&!Warnings.shape(boss).targets.length,'Hunt follows the light. Everyone is safe.','Drag the gold ring away from the entire party.']
   case 'medicine':{
    const n=b.party.reduce((s,p,i)=>s+p.hp-l.startHP[i],0)
    return [n===310,'All 310 HP restored.',n+' HP restored. Hold to pour, then slide to another ally.']
   }
  }
 }
 const turn=Battle.partyTurn
 Battle.partyTurn=async function(u){
  const b=this.B,l=b.opts.lab
  if(!l?.scenario)return turn.call(this,u)
  let rank
  if(l.field?.night){const rank=await turn.call(this,u);l.actionCount++;return rank}
  if(!l.actionCount&&!b.fast){
   rank=await this.doCmd(u,l.first)
   if(rank!=null)this.clearCmd()
  }
  if(rank==null)rank=await turn.call(this,u)
  l.actionCount++
  if(names[l.scenario]&&(l.scenario!=='bell'||l.actionCount>=2||!Warnings.units().length)){
   const [ok,success,hint]=outcome(b)
   l.message=ok?success:hint
   await this.say(ok?'Clear!':'Try again',530)
   b.result=ok?'win':'lose'
  }
  return rank
 }
 async function run(c,l,sim,encounter){
  if(Object.hasOwn(NightWatch.fights,c.scenario))return NightWatch.run(c,l,sim,encounter)
  l.first=c.first;l.scenario=c.scenario
  const {form,opts}=encounter(c,l,sim,1)
  const result=await Battle.start(form,opts)
  if(!sim&&names[c.scenario]&&result==='win')try{localStorage.setItem(recordKey,JSON.stringify({...records(),[c.scenario]:true}))}catch{}
  l.history.push({result,turns:Battle.B.turns})
  return l
 }
 function summary(c,l){
  if(l.field?.night)return NightWatch.summary(c,l)
  const win=l.history[0].result==='win',id=c.scenario,ids=Object.keys(names)
  const next=names[id]?ids[(ids.indexOf(id)+1)%ids.length]:null
  return '<div class="results"><b>'+(names[id]?.[0]||D.skills[c.first].name)+' · '+(win?'Clear':'Defeat')+'</b><p>'+(l.message||l.history[0].turns+' turns')+'</p><div class="row"><button data-scene="'+id+'">Retry</button>'+(next?'<button data-scene="'+next+'">Next · '+names[next][0]+'</button>':'')+'</div></div>'
 }
 return {panel,settings,run,summary,playable,prepare,outcome,names}
})()
