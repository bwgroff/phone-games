;((D)=>{
 const {tree,hero,skill,passive:P,on,owns,ally,enemy,mp,heal,buff,shift,scale,shield,physical,all}=D
 const A=(name,cost,text,target,use,power=0)=>{
  const k=skill(name.toLowerCase().replaceAll(' ',''),name,cost,text,target,use)
  D.skills[k].damage=power
  return k
 }
 const fortify=(u,t,n)=>shield(t,t.mhp*n*(owns(u,'mason')?1.4:1))
 const order=(u,t)=>{shift(t,-.35);if(owns(u,'supply'))mp(t,3)}
 const cover=A('Interpose',2,'Take one ally’s single-target hits until your turn. Reduce them by 35%. On self, gain a 15% shield.','ally',(u,t)=>{if(u===t)fortify(u,t,.15);else u.guard=t})
 tree('Protection',[
 A('Brace',3,'Gain a 24% HP shield.','self',u=>fortify(u,u,.24)),
 A('Shield Bash',4,'Strike for 145%. Weaken physical and magic damage by 30% for 2 turns.','foe',async(u,t)=>{await physical(u,t,1.45);buff(t,'dazzled',2)},1.45),
 [P('stonewall','Stonewall','Intercepted hits deal 55% less instead of 35%.'),P('mason','Mason','Your Protection shields absorb 40% more.')],
 A('Rampart',7,'Give each ally a 14% HP shield.','all',u=>ally().forEach(t=>fortify(u,t,.14))),
 [A('Holdfast',8,'Intercept single-target attacks for everyone and enter Riposte until your next turn.','self',u=>{u.guard='all';u.stance='riposte'}),
 A('Sanctum',8,'Reduce all damage to the group by 28% for 2 turns.','all',()=>ally().forEach(t=>buff(t,'shelter',2)))],
 A('Rescue',9,'Restore 35% HP to an ally and intercept their attacks until your turn.','ally',(u,t)=>{heal(t,t.mhp*.35);u.guard=t}),
 [P('fort','Fortress','Begin combat with a 25% shield.'),P('lastwall','Last Wall','Survive one lethal hit per fight with 1 HP.')],
 A('Citadel',16,'Group shield worth 25% HP. Everyone takes 55% less damage for 2 turns.','all',u=>ally().forEach(t=>{fortify(u,t,.25);buff(t,'bastion',2)}))
 ])
 tree('Command',[
 A('Advance',3,'Move an ally’s turn forward by 35%. Give them 25% more damage for 2 turns.','ally',(u,t)=>{order(u,t);buff(t,'inspired',2)}),
 A('Designate',4,'Strike for 110%. Everyone deals 20% more to this foe for 3 turns.','foe',async(u,t)=>{await physical(u,t,1.1);buff(t,'focus',3)},1.1),
 [P('supply','Resupply','Advance and Rally also restore 3 MP to each recipient.'),P('leader','Vanguard','Start combat with 25% extra damage for 2 turns.')],
 A('Rally',6,'Bring everyone forward 35% and remove Blind and Slow.','all',u=>ally().forEach(t=>{order(u,t);delete t.st.slow;delete t.st.blind})),
 [A('Volley',8,'Each living ally strikes the same foe for 70% of their attack.','foe',(u,t)=>all(ally(),p=>!t.ko&&physical(p,t,.7)),2.5),
 A('Stand Down',7,'Cancel all charges and delay every foe by 40%.','all',()=>enemy().forEach(f=>{f.charge=null;shift(f,.4)}))],
 A('Battle Cry',10,'Everyone gains 25% damage and Haste for 2 turns.','all',()=>ally().forEach(t=>{buff(t,'inspired',2);buff(t,'haste',2)})),
 [P('example','Lead by Example','After Strike, restore 2 MP to other allies.'),P('drillmaster','Drillmaster','Your physical hits deal 35% more to designated targets.')],
 A('Last Stand',17,'Revive fallen allies, heal everyone for 40% HP and give each one a lethal hit save.','all',u=>Battle.B.party.forEach(t=>{if(t.ko){t.ko=false;t.next=u.next+Battle.wait(t)}heal(t,t.mhp*.4);t.lifeGuard=true}))
 ])
 hero('guardian','Commander','captain',['Protection','Counter','Command'],'Duty · Recover 3 MP each time you intercept an attack. Use Holdfast to counter for the entire party.',[655,42,80,50,47,29,16],[cover])
 D.skills.rescue.healing=D.skills.laststand.healing=true
 on('start',u=>{
  if(owns(u,'fort'))shield(u,u.mhp*.25)
  if(owns(u,'lastwall'))u.lifeGuard=true
  if(owns(u,'leader'))buff(u,'inspired',2)
 })
 on('attack',(u,t,o)=>{if(o.phys&&t.st.focus&&owns(u,'drillmaster'))scale(o,1.35)})
 on('end',(u,k)=>{if(k==='attack'&&owns(u,'example'))for(const t of ally())if(t!==u)mp(t,2)})
})(Disciplines)

