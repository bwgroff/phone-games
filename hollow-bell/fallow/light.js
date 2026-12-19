// Damage coefficients are relative to the caster's magic or attack before defense.
;((D)=>{
 const {tree,hero,skill,passive:P,on,owns,ally,enemy,mp,heal,buff,shift,scale,shield,magic,physical,all}=D
 const A=(name,cost,text,target,effect,drill,power=0)=>{
  const id=skill(name.toLowerCase().replaceAll(' ',''),name,cost,text,target,effect,drill)
  D.skills[id].damage=power
  return id
 }
 const attack=(name,cost,text,power,drill,effect,area=false)=>A(name,cost,text,area?'all':'foe',async(u,t,q)=>{
  const mult=(.55+q*.65)*(u.glow===3?1.5:1)
  if(u.glow===3){u.glow=0;if(owns(u,'second'))image(u)}
  const echo=owns(u,'afterray')&&(u.rays=(u.rays||0)+1)%3===0
  await all(area?enemy():[t],async f=>{
   const pierce=owns(u,'glass')&&q>=.9||name==='Prism'&&q>=.75
   await magic(u,f,power*mult,pierce)
   if(echo&&!f.ko)await magic(u,f,power*mult*.5,pierce)
   if(!f.ko)effect?.(u,f,q)
  })
 },drill,power)
 const blind=(u,t)=>buff(t,'blind',owns(u,'veil')?3:2)
 const image=(t,n=1)=>t.images=Math.min(3,(t.images||0)+n)
 const lit=(u,t)=>buff(t,'lit',3)
 const prism=attack('Prism',4,'Align the spectrum. Two colors blind the foe. All three pierce magic defense.',1.9,'lensAim',(u,t,q)=>{if(q>=.375)blind(u,t)})
 D.skills[prism].name='Split Beam'
 tree('Radiance',[
 attack('Glimmer',3,'Light damage. Mark for 3 turns so spells deal 30% more.',1.25,'wheel',lit),
 A('Warmth',5,'Heal one ally for 22–40% HP.','ally',(u,t,q)=>heal(t,t.mhp*(.22+.18*q)),'gradient'),
 [P('dawn','First Light','Start each fight with 2 Light.'),P('clear','Clear Sight','25% longer color drills.')],
 attack('Sunburst',7,'Light damage to all. Cut their attacks and spells by 30% for 2 turns.',1.1,'odd',(u,t)=>buff(t,'dazzled',2),true),
 [A('Sunwell',9,'Restore 18% HP to everyone and grant 3 turns of regeneration.','all',()=>ally().forEach(t=>{heal(t,t.mhp*.18);buff(t,'regen',3)})),
 A('Daybreak',10,'Revive one fallen ally with 45% HP.','fallen',(u,t)=>{t.ko=false;t.hp=Math.round(t.mhp*.45);t.next=u.next+Battle.wait(t)})],
 attack('Corona',10,'Heavy light damage. Heal the weakest ally for 20% HP.',2.45,'wheel',()=>{const t=ally().sort((a,b)=>a.hp/a.mhp-b.hp/b.mhp)[0];heal(t,t.mhp*.2)}),
 [P('sunheart','Sun Heart','Restore 3 MP after scoring 90% or more.'),P('warmray','Afterglow','Color spells heal Linn for 7% HP.')],
 attack('Noonday',17,'Massive light damage to all. Mark every survivor for spells.',3.15,'gradient',lit,true)
 ])
 tree('Refraction',[
 attack('Ray',3,'A narrow beam that delays the next enemy turn by 25%.',1.45,'wheel',(u,f)=>shift(f,.25)),
 A('False Sun',4,'Blind a foe for 2 turns. Physical attacks have a 50% chance to miss. In formation, the light also draws active Hunts.','foe',blind),
 [P('glass','Cut Glass','At 90% accuracy, light pierces magic defense.'),P('facet','Facet','Spells deal 30% more against a lone foe.')],
 A('Crystal Shell',6,'Give an ally a shield worth 15–35% HP.','ally',(u,t,q)=>shield(t,t.mhp*(.15+.2*q)),'wheel'),
 [attack('Scatter',8,'Hit all and halve armor for 2 turns.',1.45,'gradient',(u,f)=>buff(f,'rend',2),true),
 attack('Pinpoint',8,'Heavy beam. Match at least 75% to interrupt a charge.',2.35,'wheel',(u,t,q)=>{if(q>=.75)t.charge=null})],
 attack('Lens',10,'Hit and focus the party on this foe for 3 turns (+20% damage).',2.15,'gradient',(u,t)=>buff(t,'focus',3)),
 [P('afterray','Twin Ray','Every third color attack repeats at half power.'),P('shard','Splinters','Spells deal 35% more to marked foes.')],
 attack('Kaleidoscope',16,'A concentrated beam. Restore 2 MP to everyone per correct gem.',4.3,'odd',(u,t,q)=>ally().forEach(p=>mp(p,Math.round(16*q))))
 ])
 tree('Illusion',[
 A('Double',3,'One ally dodges the next physical attack.','ally',(u,t)=>image(t)),
 attack('Dazzle',4,'Blind one foe for 2 turns. Half of physical hits miss.',1.25,'odd',blind),
 [P('veil','Long Shadow','Blind lasts one extra turn.'),P('mirage','Mirage','Start every fight with a copy to dodge one hit.')],
 A('False Dawn',6,'Cover everyone with one copy.','all',()=>ally().forEach(t=>image(t))),
 [attack('Haze',8,'Blind every foe.',1.05,'gradient',blind,true),
 attack('Eclipse',8,'Block enemy spells for 2 turns, or 1 against bosses.',1.9,'wheel',(u,t)=>t.mute=t.E.boss?1:2)],
 A('Ghost Army',10,'Each ally gains a copy and a shield worth 12% HP.','all',()=>ally().forEach(t=>{image(t);shield(t,t.mhp*.12)})),
 [P('gloom','Nightfall','Spells deal 45% more to blinded enemies.'),P('second','Second Self','Gain a copy whenever you spend 3 Light.')],
 attack('Vanishing Act',17,'Damage and blind all enemies. Linn gains a copy per survivor.',2.65,'wheel',(u,t)=>{blind(u,t);image(u)},true)
 ])
 hero('lightweaver','Linn','linn',['Radiance','Refraction','Illusion'],'Spectrum · Score 75% to gain Light. At 3, the next light attack spends it for +50% damage.',[410,54,52,90,18,38,23],[prism])
 for(const k of ['warmth','sunwell'])D.skills[k].healing=true
 on('start',u=>{if(owns(u,'dawn'))u.glow=2;if(owns(u,'mirage'))image(u)})
 on('attack',(u,t,o)=>{
  if(!o.mag)return
  if(owns(u,'facet')&&enemy().length===1)scale(o,1.3)
  if(owns(u,'shard')&&t.st.lit)scale(o,1.35)
  if(owns(u,'gloom')&&t.st.blind)scale(o,1.45)
 })
 on('after',(u,t,a,q)=>{
  if(D.state(u).hero!=='lightweaver'||!a.drill)return
  if(q>=.75)u.glow=Math.min(3,(u.glow||0)+1)
  if(owns(u,'sunheart')&&q>=.9)mp(u,3)
  if(owns(u,'warmray'))heal(u,.07*u.mhp)
 })
})(Disciplines)

