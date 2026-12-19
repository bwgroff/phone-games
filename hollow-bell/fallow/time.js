;((D)=>{
 const {tree,hero,skill,passive:P,on,owns,ally,enemy,mp,heal,buff,shift,scale,shield,magic,all}=D
 Exercises.register('dial','Tap when the hand enters the gold arc.',2300,(el,done,time)=>{
  el.innerHTML='<button aria-label="Stop the clock" style="position:relative;width:min(95cqh,90cqw);aspect-ratio:1;border-radius:50%;background:conic-gradient(#ffc85d 8%,#21384b 8% 92%,#ffc85d 92%)"><span style="position:absolute;inset:12%;border-radius:50%;background:#102437"></span><b style="position:absolute;left:49%;width:2%;height:45%;top:5%;transform-origin:bottom;background:#fff1c1"></b></button>'
  const hand=el.querySelector('b'),start=.3+Math.random()*.36
  const phase=f=>(start+f*1.86)%1
  el.onclick=()=>{const v=phase(time());done(Math.min(1,Math.max(0,1.42-Math.min(v,1-v)*6)))}
  return f=>{hand.style.transform='rotate('+phase(f)*360+'deg)';if(f>=1)done(0)}
 })
 const A=(name,cost,text,target,fn,timed=false,power=0)=>{
  const id=skill(name.toLowerCase().replaceAll(' ',''),name,cost,text,target,fn,timed?'dial':null)
  D.skills[id].damage=power
  return id
 }
 const delay=(u,t,n)=>{
  const wait=Battle.wait(t)
  t.next=Math.min(t.next+wait*n*(t.E.boss?.55:1),Math.max(t.next,u.next+wait*1.6))
 }
 const speed=(u,t,n)=>buff(t,'haste',n+Number(owns(u,'lasting'))-Number(t===u))
 const slow=(u,t,n)=>buff(t,'slow',n+Number(owns(u,'winter')))
 const bolt=(name,cost,text,power,fn,area=false)=>A(name,cost,text,area?'all':'foe',(u,t,q)=>all(area?enemy():[t],async f=>{
  await magic(u,f,power*(.55+.65*q))
  if(!f.ko)fn(u,f,q)
 }),true,power)
 const dial=A('Dial',4,'Delay only the next action. No damage. Stronger pulls cost Nell more time.','foe',(u,t,q)=>{
  const plan=Initiative.dial(u,t,q)
  Initiative.once(t,plan.next)
  return plan.rate
 },true)
 tree('Acceleration',[
 A('Haste',4,'Shorten three gaps between actions by 40%. The pending action stays put.','ally',(u,t)=>speed(u,t,3)),
 A('Quickstep',3,'Bring only the next action forward by up to 80%. On Nell, borrow up to half her next wait.','ally',(u,t,q)=>{
  if(t===u)u.borrow=.5*q
  else Initiative.once(t,Math.max(u.next,t.next-.8*q*Battle.wait(t)))
 },true),
 [P('lasting','Long Summer','Haste lasts one turn longer.'),P('spark','Head Start','Begin combat with Haste for 2 turns.')],
 bolt('Flashpoint',6,'Damage a foe and gain Haste for 2 turns.',1.9,u=>speed(u,u,2)),
 [A('Slipstream',8,'Haste the whole party for 2 turns.','all',u=>ally().forEach(t=>speed(u,t,2))),
 A('Overclock',7,'An ally gets Haste and +25% damage for 3 turns.','ally',(u,t)=>{speed(u,t,3);buff(t,'inspired',3)})],
 A('Relay',8,'Bring a teammate’s whole schedule forward to act now. Restore 6 MP. On Nell, grant Haste.','ally',(u,t)=>{if(t===u)speed(u,t,2);else t.next=u.next;mp(t,6)}),
 [P('pace','Pacesetter','All hasted allies deal 15% extra damage.'),P('flow','Flow','Gain 3 MP at the start of each hasted turn.')],
 A('High Noon',15,'Everyone gains Haste and 25% damage for 3 turns. Bring them forward half a turn.','all',u=>ally().forEach(t=>{speed(u,t,3);buff(t,'inspired',3);shift(t,-.5)}))
 ])
 tree('Deceleration',[
 A('Drag',3,'Lengthen two gaps between actions by 60%. The pending attack stays put.','foe',(u,t)=>slow(u,t,2)),
 A('Pendulum',5,'Push every enemy’s whole schedule back by 35% of a turn.','all',u=>enemy().forEach(t=>delay(u,t,.35))),
 [P('winter','Long Winter','Slow lasts one turn longer.'),P('brittle','Brittle Time','Nell deals 35% more damage to slowed enemies.')],
 bolt('Stillness',7,'Slow every foe for 2 turns.',1.2,(u,t)=>slow(u,t,2),true),
 [bolt('Stall',7,'Score 70% to cancel one charge. Otherwise delay it.',2,(u,t,q)=>{if(q>=.7)t.charge=null;else delay(u,t,.3)}),
 bolt('Age',7,'Halve enemy armor for 3 turns.',2,(u,t)=>buff(t,'rend',3))],
 bolt('Dead Hour',10,'Heavy damage. Delay up to 85% of a turn.',2.8,(u,t,q)=>delay(u,t,.85*q)),
 [P('rust','Rust','Slowed foes deal 15% less damage.'),P('dividend','Borrowed Seconds','Striking a slowed foe restores 2 MP.')],
 bolt('Standstill',17,'Damage and slow all foes. Score 80% to interrupt all charges.',2.7,(u,t,q)=>{slow(u,t,2);if(q>=.8)t.charge=null},true)
 ])
 const rewind=(t,k)=>{heal(t,Math.min(t.mhp*.5,Math.max(t.mhp*.08,(t.lastLoss||0)*k)));t.lastLoss=0}
 tree('Reversal',[
 A('Rewind',4,'Restore the last hit an ally took, up to half their HP.','ally',(u,t)=>rewind(t,1)),
 [A('Unwind',3,'Clear Blind, Poison, Slow and Sleep. Recover 12% HP.','ally',(u,t)=>{for(const k of ['blind','poison','slow','sleep'])delete t.st[k];heal(t,t.mhp*.12)}),
 A('Transpose',5,'Tap two turns on either side. Swap just those turns. Nell waits half the gap longer.','pair',(u,a,b)=>Initiative.swap(u,a,b))],
 [P('memory','Memory','Restore 2 MP on each Reversal heal.'),P('reserve','Reserve','Begin with a shield equal to 20% HP.')],
 A('Temporal Anchor',7,'One ally survives their next lethal hit with 1 HP.','ally',(u,t)=>t.lifeGuard=true),
 [A('Recall',10,'Return a fallen ally with 35% HP.','fallen',(u,t)=>{t.ko=false;t.hp=Math.round(.35*t.mhp);t.next=u.next+Battle.wait(t)}),
 A('Second Chance',8,'Restore the last hit to every ally, up to half their HP.','all',()=>ally().forEach(t=>rewind(t,1)))],
 bolt('Backlash',10,'Time damage plus the last hit Nell suffered.',2.15,(u,t)=>Battle.dmg(t,u.lastLoss||0)),
 [P('buffer','Buffer','After a hit, gain a shield worth 12% of the loss.'),P('echoes','Echoes','Reversal heals also grant 2 turns of regeneration.')],
 A('Return to Dawn',18,'Restore 40% HP and clear Slow, Blind and Poison for all living allies.','all',()=>ally().forEach(t=>{heal(t,.4*t.mhp);for(const k of ['blind','slow','poison'])delete t.st[k]}))
 ])
 D.skills.transpose.lock=u=>Initiative.choices(u).length<2?'Need two other combatants':null
 hero('chronomancer','Nell','mira',['Acceleration','Deceleration','Reversal'],'Escapement · Score 90% on a time drill for 25% less wait. Dial uses its own recovery.',[425,52,55,84,22,34,26],[dial])
 for(const id of ['rewind','unwind','secondchance','returntodawn'])D.skills[id].healing=true
 on('start',u=>{if(owns(u,'spark'))buff(u,'haste',2);if(owns(u,'reserve'))shield(u,u.mhp*.2)})
 on('attack',(u,t,o)=>{
  if(u.st.haste&&ally().some(p=>owns(p,'pace')))scale(o,1.15)
  if(t.st.slow&&owns(u,'brittle'))scale(o,1.35)
  if(t.st.slow&&owns(u,'dividend'))mp(u,2)
 })
 on('turn',u=>{if(u.st.haste&&owns(u,'flow'))mp(u,3)})
 on('incoming',(f,t,o)=>{if(f.st.slow&&ally().some(p=>owns(p,'rust')))scale(o,.85)})
 on('hurt',(t,d)=>{t.lastLoss=Math.min(t.hp,d);if(owns(t,'buffer'))shield(t,.12*d)})
 on('after',(u,t,a,q,mode)=>{
  if(D.state(u).hero==='chronomancer'&&a.drill&&q>=.9&&a.id!=='dial')u.quick=Math.max(.25,u.quick||0)
  if(a.healing&&D.state(u).hero==='chronomancer'){
   if(owns(u,'memory'))mp(u,2)
   if(owns(u,'echoes'))for(const p of a.target==='all'?ally():[t])buff(p,'regen',2)
  }
 })
})(Disciplines)

