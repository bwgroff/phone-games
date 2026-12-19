;((D)=>{
 const {tree,hero,skill,passive:P,on,owns,ally,enemy,mp,heal,buff,scale,shield,physical,all}=D
 const gain=(u,n)=>u.rage=Math.min(5,(u.rage||0)+n)
 function A(name,cost,text,target,fn,power=0){
  const k=skill(name.toLowerCase().replaceAll(' ',''),name,cost,text,target,fn)
  D.skills[k].damage=power
  return k
 }
 const spend=u=>{const n=u.rage||0;u.rage=0;if(n&&owns(u,'cool'))heal(u,u.mhp*.045*n);return n}
 const howl=A('Howl',2,'Gain 2 Rage and draw the next single-target hit from each foe.','self',u=>{
  gain(u,2);for(const f of enemy()){f.provoker=u;f.draw=1}
 })
 tree('Rage',[
 A('Batter',3,'Hit for 115% and build 1 Rage.','foe',(u,t)=>{gain(u,1);return physical(u,t,1.15)},1.15),
 A('Release',4,'Spend all Rage for 125% plus 40% per point.','foe',(u,t)=>physical(u,t,1.25+.4*spend(u)),1.7),
 [P('hot','Hot Start','Start each battle with 2 Rage.'),P('anger','Rising Anger','Taking damage gains 2 Rage instead of 1.')],
 A('Roar',6,'Spend Rage for a shield worth 10% HP plus 7% per point.','self',u=>shield(u,u.mhp*(.1+.07*spend(u)))),
 [A('Rampage',7,'Spend Rage for 100% plus 25% per point against everyone.','all',u=>{const v=1+.25*spend(u);return all(enemy(),f=>physical(u,f,v))},2.2),
 A('Red Mist',7,'Gain 3 Rage and Haste for 2 turns. Take 50% more damage until next turn.','self',u=>{gain(u,3);buff(u,'haste',2);u.reckless=true})],
 A('Crush',9,'Hit for 240% and break armor for 3 turns.','foe',(u,t)=>{buff(t,'rend',3);return physical(u,t,2.4)},2.4),
 [P('cool','Cooling Blood','Spending Rage restores 4.5% HP per point.'),P('fever','Fever Pitch','At full Rage all physical attacks gain 35%.')],
 A('Avalanche',15,'Spend Rage. Hit for 200% plus 75% per point.','foe',(u,t)=>physical(u,t,2+.75*spend(u)),3.3)
 ])
 const pay=(u,p)=>{const loss=Math.min(u.hp-1,Math.ceil(u.mhp*p));u.hp-=loss;if(loss&&owns(u,'sacrifice'))gain(u,1)}
 const drain=async(u,t,n,p)=>{const hp=t.hp;await physical(u,t,n);heal(u,(hp-t.hp)*p*(owns(u,'thirst')?1.5:1))}
 tree('Bloodletting',[
 A('Bite',4,'Deal 130% and recover half the damage as HP.','foe',(u,t)=>drain(u,t,1.3,.5),1.3),
 A('Blood Price',2,'Spend 12% HP to restore 10 MP and gain 1 Rage.','self',u=>{pay(u,.12);mp(u,10);gain(u,1)}),
 [P('thirst','Thirst','Bite and Feast heal 50% more.'),P('sacrifice','Sacrifice','Paying HP also builds 1 Rage.')],
 A('Open Wound',6,'Strike for 170% and make the foe bleed for 3 turns.','foe',(u,t)=>{buff(t,'bleed',3);return physical(u,t,1.7)},1.7),
 [A('Cleave Soul',7,'Spend 18% HP for a 350% hit.','foe',(u,t)=>{pay(u,.18);return physical(u,t,3.5)},3.5),
 A('Feast',8,'Hit all foes for 120% and absorb 40% of the damage.','all',u=>all(enemy(),f=>drain(u,f,1.2,.4)),2)],
 A('Transfusion',6,'Spend 15% HP to restore 30% HP to all other allies.','all',u=>{pay(u,.15);for(const p of ally())if(p!==u)heal(p,p.mhp*.3)}),
 [P('hunt','Hunt','Deal 40% extra physical damage to bleeding foes.'),P('desperate','Cornered','Below 35% HP take 30% less damage.')],
 A('Final Hunger',15,'Deal 230% plus up to 400% for missing HP. Restore 25% HP.','foe',async(u,t)=>{await physical(u,t,2.3+4*(1-u.hp/u.mhp));heal(u,.25*u.mhp)},3.6)
 ])
 hero('berserker','Berserker','berserker',['Rage','Onslaught','Bloodletting'],'Fury · Taking damage builds Rage, up to 5. At 3 or more, incoming hits also build Momentum if you trained Onslaught.',[610,36,92,35,20,17,21],[howl])
 D.heroes.berserker.resource=u=>'Rage '+(u.rage||0)+'/5'
 for(const id of ['bloodprice','cleavesoul','transfusion']){
  const a=D.skills[id],rate={bloodprice:.12,cleavesoul:.18,transfusion:.15}[id]
  a.lock=u=>u.hp<=Math.ceil(u.mhp*rate)?'Need HP':id==='transfusion'&&ally().length<2?'Need ally':''
 }
 D.skills.bite.healing=true
 on('start',u=>{if(owns(u,'hot'))gain(u,2)})
 on('hurt',u=>{
  if(D.state(u).hero!=='berserker')return
  gain(u,owns(u,'anger')?2:1)
  if(u.rage>=3)u.mom=Math.min(D.cap(D.state(u)),(u.mom||0)+1)
 })
 on('attack',(u,t,o)=>{
  if(o.phys&&owns(u,'fever')&&u.rage===5)scale(o,1.35)
  if(o.phys&&owns(u,'hunt')&&t.st.bleed)scale(o,1.4)
 })
 on('incoming',(f,u,o)=>{if(owns(u,'desperate')&&u.hp<u.mhp*.35)scale(o,.7)})
})(Disciplines)

