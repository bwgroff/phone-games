;((D)=>{
 const {tree,hero,skill,passive:P,on,owns,ally,enemy,mp,heal,buff,shift,shield,all}=D
 // Walk progress is integer distance per recipe. No free refill between encounters.
 const recipes={}
 function brew(name,steps,text,target,use,damage=0){
  const id=skill(name.toLowerCase().replaceAll(' ',''),name,1,text+' · '+steps+' steps.',target,use)
  recipes[id]=steps
  Object.assign(D.skills[id],{cost:()=>0,price:u=>'×'+(u.stock?.[id]||0),lock:u=>u.stock?.[id]?null:'Empty',damage})
  return id
 }
 function walk(u,steps){
  const s=D.state(u)
  u.stock??={};u.progress??={}
  for(const id of D.list(s)){
   if(!recipes[id])continue
   const branch=D.branches(s).findIndex((_,i)=>D.known(s,i).includes(id))
   const faster=owns(u,['fuse','tea','catalyst'][branch])
   const need=Math.ceil(recipes[id]*(faster?.75:1))
   const sum=(u.progress[id]||0)+steps
   const max=(recipes[id]>=150?1:recipes[id]>=80?2:3)+Number(owns(u,'rack'))
   u.stock[id]=Math.min(max,(u.stock[id]||0)+Math.floor(sum/need))
   u.progress[id]=sum%need
  }
 }
 const bomb=(name,steps,power,area=false,info='',extra)=>brew(name,steps,power+' fixed damage '+(area?'to all.':'to one foe.')+' '+info,area?'all':'foe',(u,t)=>{
  for(const f of area?enemy():[t]){
   Battle.dmg(f,Math.round(power*(owns(u,'primer')&&f.st.rend?1.3:1)),'#ffad68')
   if(!f.ko)extra?.(f)
  }
 },power/(area?85:100))
 const cinder=bomb('Cinder Bomb',64,245)
 tree('Explosives',[
 bomb('Firepot',55,94,true),
 bomb('Shaped Charge',78,210,false,'Halves armor for 3 turns.',t=>buff(t,'rend',3)),
 [P('fuse','Short Fuse','Bomb recipes need 25% fewer steps.'),P('primer','Primer','Bombs deal 30% more to foes with reduced armor.')],
 bomb('Thunder Flask',95,300,false,'Cancel a charge.',t=>t.charge=null),
 [bomb('Scatter Bomb',108,178,true),bomb('Mine',108,410)],
 bomb('Flash Powder',118,150,true,'Blind for 2 turns.',t=>buff(t,'blind',2)),
 [P('recycle','Salvage','25% chance to keep a spent bomb.'),P('shrapnel','Shrapnel','Single-target bombs splash 55 damage on other foes.')],
 bomb('Star Bomb',175,335,true)
 ])
 tree('Apothecary',[
 brew('Balm',40,'Restore 155 HP.','ally',(u,t)=>heal(t,155)),
 brew('Antidote',52,'Heal 90 HP and cure poison, sleep and blindness.','ally',(u,t)=>{heal(t,90);for(const k of ['poison','blind','sleep'])delete t.st[k]}),
 [P('tea','Steep','Healing recipes need 25% fewer steps.'),P('stable','Stable Balm','Anyone can use Orin’s Balm from their Item menu.')],
 brew('Tonic',78,'Restore 310 HP.','ally',(u,t)=>heal(t,310)),
 [brew('Mist',95,'Restore 125 HP to all.','all',()=>ally().forEach(t=>heal(t,125))),
 brew('Phoenix Salts',106,'Revive with 240 HP.','fallen',(u,t)=>{t.ko=false;t.hp=Math.min(240,t.mhp);t.next=u.next+Battle.wait(t)})],
 brew('Elixir',119,'Restore 420 HP and 12 MP.','ally',(u,t)=>{heal(t,420);mp(t,12)}),
 [P('salve','Long Relief','Each single-target medicine adds 2 turns of regeneration.'),P('distill','Distill','Single-target medicine restores 5 extra MP.')],
 brew('Silver Mist',180,'Restore 275 HP and 8 MP to all.','all',()=>ally().forEach(t=>{heal(t,275);mp(t,8)}))
 ])
 tree('Transmutation',[
 brew('Iron Tea',38,'Give a 135 HP shield.','ally',(u,t)=>shield(t,135)),
 brew('Quicksilver',55,'Give Haste for 3 turns.','ally',(u,t)=>buff(t,'haste',3)),
 [P('catalyst','Catalyst','Transmutation recipes need 25% fewer steps.'),P('rack','Extra Rack','Store one more of every recipe.')],
 brew('Solvent',72,'Halve every enemy’s armor for 3 turns.','all',()=>enemy().forEach(t=>buff(t,'rend',3))),
 [brew('Acid',88,'Poison and slow all foes for 3 turns.','all',()=>enemy().forEach(t=>{buff(t,'poison',3);buff(t,'slow',3)})),
 brew('Mercury',90,'Give the party +25% damage for 2 turns.','all',()=>ally().forEach(t=>buff(t,'inspired',2)))],
 brew('Goldleaf',115,'Grant everyone a 120 HP shield.','all',()=>ally().forEach(t=>shield(t,120))),
 [P('residue','Residue','Using a transmutation advances every recipe by 12 steps.'),P('vapor','Vapor','Transmutation also heals the party for 45 HP.')],
 brew('Philosopher Stone',190,'Replenish each other recipe by one dose.','self',u=>{for(const k in u.stock)if(k!=='philosopherstone')u.stock[k]++})
 ])
 hero('alchemist','Orin','brann',['Explosives','Apothecary','Transmutation'],'Field still · Brew supplies while walking. Spend stock instead of MP. Cinder Bomb peaks at 245 before bonuses.',[480,32,68,65,26,27,19],[cinder])
 for(const k of ['balm','tonic','mist','elixir','silvermist'])D.skills[k].healing=true
 const doseAvailable=D.skills.tonic.lock
 D.skills.tonic.lock=u=>doseAvailable(u)||(D.lab()?.field&&ally().every(v=>v.hp===v.mhp)?'Party at full HP':null)
 const h=D.heroes.alchemist
 h.walk=walk
 h.resource=u=>Object.values(u.stock||{}).reduce((x,y)=>x+y,0)+' doses'
 h.share=async(u,source)=>{
  const choice=await Battle.sub('Item',[{label:'Shared pack',value:'bag'},{label:'Stable Balm · '+source.stock.balm,info:'Restore 155 HP',value:'balm'}])
  if(choice!=='balm')return choice
  const t=await Battle.sub('Balm',ally().map(p=>({value:p,label:p.name,right:p.hp+'/'+p.mhp})))
  if(!t)return null
  source.stock.balm--;heal(t,155);return 1
 }
 on('after',(u,t,a)=>{
  if(!recipes[a.id])return
  const s=D.state(u),i=D.branches(s).findIndex((_,j)=>D.known(s,j).includes(a.id))
  if(!(i===0&&owns(u,'recycle')&&Math.random()<.25))u.stock[a.id]--
  if(t&&i===0&&owns(u,'shrapnel')&&a.target==='foe'&&a.id!=='mine')for(const f of enemy())if(f!==t)Battle.dmg(f,55)
  if(i===1&&a.target!=='all'){
   if(owns(u,'salve'))buff(t,'regen',2)
   if(owns(u,'distill'))mp(t,5)
  }
  if(i===2){
   if(owns(u,'residue'))walk(u,12)
   if(owns(u,'vapor'))ally().forEach(p=>heal(p,45))
  }
 })
})(Disciplines)

