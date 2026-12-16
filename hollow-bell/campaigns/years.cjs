// Borrowed Years. Author source. Run node hollow-bell/tools/build.cjs years
const say=(who,text)=>['say',who,text],n=text=>say('',text)
const linn=t=>say('Linn',t),rook=t=>say('Rook',t),nell=t=>say('Nell',t),orin=t=>say('Orin',t)
const hush=['silence'],shake=['shake'],flash=['flash'],heal=['heal']
const fight=(...ids)=>['fight',ids,false],boss=id=>['fight',[id],true]
const when=(flag,...lines)=>['when',flag,lines]
const set=key=>['flag',key],bell=['sfx','door']
const story=[]
function beat(key,map,at,label,hint,lines,extra={}){story.push({key,map,at,label,hint,lines,...extra})}
const training=['Meet the forewoman in Vesper.','Stop the Borer in the mine.','Survive the Mint.']
const opening=[hush,['motif',69],
 n('Vesper, just before noon.'),
 say('Kit','Uncle Rook! Wait for me!'),
 ['music','crossing'],n('An old woman is hurrying up the road. She has a school satchel over one shoulder.'),
 rook('I’m sorry, have we met?'),
 say('Kit','You were supposed to pick me up. I waited by the gate, like you said.'),
 linn('Rook, look at the bag. That’s the patch I sewed on for Kit.'),
 rook('Kit? What happened up there?'),
 say('Kit','We were picking plums. There was a loud noise and I fell over. Now my legs hurt.'),
 orin('Here, lean on me. Let’s get you home.'),
 say('The Vale','Head west to Vesper. Kit’s mother, Tess, works by the clock across the canal.'),
 say('Controls','Tap to walk or drag to steer. Tap your objective to open the map. Gold marks the main story. Blue stars mark side quests.')]
beat('school','monastery','lead','Tess · red coat','Cross the canal in Vesper. Find Tess south of the clock on the east bank.',[
 say('Tess','Kit! Oh, thank God. I’ve been up to the school twice.'),
 rook('Tess, the whole class was up in the orchard. Did this happen to the others?'),
 say('Tess','All twenty-six. The youngest is six years old.'),
 orin('Their hearts are weak. I can ease the pain, but I need to know what did this.'),
 say('Tess','I run the lift at Deepwell, under the orchard. This morning the Mint sent soldiers to start up the old drill. They locked us out.'),
 rook('I’ll get you back in.'),
 say('Tess','Rook, behind you!'),
 say('Combat','Use Flame and then Frost on the same enemy to shatter its armor.'),
 fight('trooper','scout','trooper'),
 say('Tess','Take the ridge road northeast to Deepwell. Release the brake in the west pit first. If the lift jams, look for Nell. She’s our mechanic.'),
 ['chapter',1,'Choose a specialty for Linn in Menu → Training.'],heal])
beat('brake','mine',[4,22],'West brake','Deepwell lies north of the bend in the west road. Descend to the third level. Take the west tunnel to the brass brake.',[
 bell,shake,n('The lift drops a few feet and stops. Someone bangs on the floor of the cage.'),
 rook('Hello? Can you hear me?'),
 say('Woman','Yes! There’s a second brake on the other side. You should be able to cross now.'),
 n('A metal walkway slides into place east of the entrance.')],{switch:true})
beat('lift','mine',[26,10],'Upper brake','Go east across the new grate at the entrance. Follow the east shaft north to the upper brake.',[
 say('Woman','See those three dials? They have to line up before you can release the brake.'),
 rook('You must be Nell. Tess sent us.'),
 nell('Then she can explain why it took you so long. My lunch is still up there.'),
 ['dial','Lift regulator',[0,0,0],[1,2,1]],shake,bell,
 n('Nell climbs out and grabs a wrench from the wall.'),
 nell('The drill’s still running. Come on. I’ll show you how to stop it.'),
 say('Combat','Strike earns one note. When the drill charges, spend two notes on Chime → Hush.')],{switch:true})
beat('drill','mine',[15,5],'Stop the Borer','Follow the upper tunnel west to the lift. Tap the machine to start the fight.',[
 nell('I cut the power twice. Every time I get near the controls, it turns on me.'),boss('ironmaw'),hush,
 n('The drill slows to a stop. Nell tears a strip of paper off the gauge.'),
 nell('“Vesper orchard. Twenty-six people. Sixty years each.” What the hell did they do?'),
 rook('My niece was up there. This morning she was seven.'),
 nell('I thought the Mint was here to inspect the place. I let them in.'),
 linn('Tess said the drill hadn’t run in years. Does she know what it was built for?'),
 nell('She’s got the original plans in her office. Let’s ask her.'),
 ['recruit','mira','mareth','tide'],['music','dungeon'],
 ['chapter',2,'Rook can specialize. Nell can delay enemies. Orin can master a brewing technique in Menu → Still.'],
 nell('We still have to climb out. If you released the counterweight in the blind shaft, the cage by the south stairs will take us up.')])
beat('route','monastery','lead','Tess · red coat','Bring the printout back to Tess across the canal in Vesper.',[
 say('Tess','The date on this slip is twenty-three years ago today. Remember that early frost?'),
 rook('Dad lost half his wheat. He still talks about it.'),
 say('Tess','We would’ve lost it here too. The emperor gave us three extra days to bring in the harvest. That’s what these machines do. They borrow time.'),
 orin('And now the Mint’s taking it back. Who picked the children?'),
 say('Tess','Nobody. They just turned on the drill and took sixty years from everyone above it.'),
 n('Nell unrolls the rest of the printout.'),nell('Two more drills are due to start at dusk. One under the hospital in Rime. The other under the fishing grounds off Shoal.'),
 rook('Can we split up?'),
 nell('I’m the only one who can shut them down. And we’ve barely got time to reach one.'),
 linn('What about Kit and the others?'),
 say('Tess','Every loan is recorded on a copper plate at the Mint. Bring ours to the Well of Years and we can get their time back.'),
 ['choice','Where should Nell go?',[
 ['Rime hospital','North. Save the patients and take the west passage into the Mint.','north'],
 ['Shoal harbour','East. Save the fishing crews and take the east passage into the Mint.','sea']]],
 when('north',rook('Send word to Shoal. Tell them to bring the boats in now.')),
 when('sea',linn('Get a rider to Rime. Ask Dr. Vale to move as many patients as she can.'))])
beat('ward','frost','lead','Dr. Vale · red coat','Climb the west stairs in Rime, then head north to the cathedral.',[
 say('Dr. Vale','Most of them can’t walk. We’ve only got two stretchers.'),
 nell('Keep them in bed. Where does that pipe go?'),
 say('Dr. Vale','Straight down to the boiler room. Here, take my keys.'),
 flash,n('A few minutes later the rumbling under the ward stops.'),
 say('Dr. Vale','Is it safe to go back up?'),
 orin('I think so. I can hear Mr. Bell asking for his supper.'),
 say('Dr. Vale','He’ll want yours too. Take the west furnace key. You can get into the Mint that way. It’s southeast of here.'),
 ['give','ether',2],heal],{when:'north'})
beat('tide','town','lead','Aster · red coat','In Shoal follow the market to the long east jetty. Find Aster in red.',[
 say('Aster','We’ve been signalling them for an hour. The current’s too strong. They can’t get clear of the drill.'),
 nell('That cable under the pier. Give me a hand with it.'),
 flash,n('The cable snaps. A moment later the nearest boat turns toward shore.'),
 say('Aster','One, two… all six. That’s my boy waving from the bow.'),
 rook('Can you get us into the Mint?'),
 say('Aster','I can open the east lock for you. Follow the coast northwest. I’ll send someone ahead.'),
 ['give','hipotion',2],heal],{when:'sea'})
beat('firebox','spire',[4,9],'West furnace','At the Mint descend to the third level and take the west passage. Set the furnace regulator.',[
 nell('The guards have barricaded the stairs. We can get around them if we shut off the steam.'),
 fight('lancer','scout','lancer'),['dial','Furnace regulator',[0,0,0],[3,2,1]],bell,shake,nell('That did it. We can cross the upper gallery now.')],{when:'north',switch:true})
beat('sluice','spire',[26,15],'East sluice','On the third level of the Mint follow the east grating around the reservoir. Open the sluice.',[
 n('The water is up to your knees. Something brushes past Orin’s boot.'),fight('crab','eel','crab'),['dial','Tide regulator',[2,2,2],[1,3,0]],bell,shake,
 orin('Next time we’re taking the stairs.')],{when:'sea',switch:true})
beat('mint','spire',[15,5],'The Comptroller','Cross the upper gallery toward the central press. Tap the Comptroller. Carry healing supplies.',[
 say('Comptroller','Put the plate down. You have no idea how many lives those three days saved.'),
 rook('I know what they cost my sister’s little girl.'),
 say('Comptroller','Then turn it over. Read the names on the back.'),
 n('As Linn reaches for the plate, the Comptroller draws his sword.'),boss('rourke'),hush,
 n('Linn wipes the soot off the copper. Under “Births during the extension” she finds a name she knows.'),
 linn('Nell. Is this you?'),
 nell('Let me see. Yes. My mother used to joke that I was born on a day that didn’t exist.'),
 orin('If we undo those three days, what happens to the people born then?'),
 nell('I don’t know. I’d like to find out before we do it.'),
 ['attune','gaius'],['chapter',3,'Nell can now specialize in Menu → Training.'],
 when('north',n('A message arrives from Shoal. By the time the warning reached the boats, all six crews had died.')),
 when('sea',n('A message arrives from Rime. The nurses got twelve people out. The patients left in the ward died at dusk.')),
 rook('Back to the south stairs. If we have the freight seal, we can take the express cage.')])
beat('reckoning','monastery','lead','Return to Tess','Return to Vesper. Tess has the plans for the Well of Years.',[
 say('Tess','Kit’s been asking for you. Did you get the plate?'),
 rook('We did. But if we give Kit her years back, Nell might disappear. There are eleven other names on here too.'),
 say('Kit','Can I see?'),
 n('Kit holds the plate close to her face. Nell hands her a pair of reading glasses.'),
 say('Kit','I can read it now. Thank you.'),
 say('Tess','There’s a copy of the contract at the Well, south of the river. Look for the part about who signed it. There may be another way to pay.'),
 say('Kit','Nell? You’ll want these back.'),
 nell('Hang on to them for me. I’ll pick them up when we get back.'),
 say('Tess','The west lever opens the walkway. Then pull the east one.')])
beat('first','ruins',[5,9],'West lever','On the third level of the Well walk west around the flooded hall and pull the upper lever.',[
 bell,shake,n('A stone panel slides aside. The terms of the loan are engraved underneath.'),
 linn('“If the three days are erased, all who were born during them will cease to exist.”'),
 rook('There has to be more. Help me with the other lever.')],{switch:true})
beat('opened','ruins',[30,9],'East lever','Cross the new catwalk or return south and take the eastern walkway. Pull the second lever.',[
 bell,shake,orin('Here. The person who signed can pay the debt out of his own life.'),
 rook('Who signed it?'),nell('The emperor. The Well has been keeping him alive for three hundred years.'),
 linn('So he could have paid it himself all along.'),
 ['give','ether',1],n('The bridge rises. The emperor is waiting on the far side.')],{switch:true})
beat('won','ruins',[18,9],'The Guarantor','Take the central bridge north. Tap the guardian. It fears ice. Keep two Chime notes for Hush.',[
 hush,['motif',72],say('Emperor','My ministers told me the collectors would take a few minutes from each of us. I agreed to that.'),
 rook('They took sixty years from my niece.'),
 say('Emperor','I know. I saw the report this morning.'),
 linn('And you let them start the other drills?'),
 say('Emperor','Would you have volunteered to die instead?'),
 n('The emperor pulls a chain. His guard steps onto the bridge.'),boss('warden'),hush,
 say('Emperor','Use my seal and I’ll age three hundred years in an instant. Destroy the plate and I can keep the grain stores full through the next frost.'),
 nell('I promised Kit I’d come back. I want to keep that promise.'),
 ['choice','Both choices restore the children’s years.',[
 ['Use the emperor’s seal','The emperor dies. Nell and the other eleven live.','crown'],
 ['Destroy the plate','The emperor lives. Nell and the other eleven disappear.','erase']]],
 flash,['motif',74],
 when('crown',n('The emperor grips the rail with both hands. By the time he lets go, his hair is white. He sinks to the floor.'),
 n('Back in Vesper, Kit runs down the hill with Nell’s spectacles in her hand.'),
 say('Kit','I cleaned them for you.'),nell('On your shirt?'),say('Kit','On the clean bit.'),['finish','A promise kept']),
 when('erase',n('On the walk home, Rook keeps turning around to see who’s fallen behind.'),
 n('Kit meets you at the gate. She’s holding a pair of spectacles.'),
 say('Kit','Do you know whose these are?'),rook('No. We’d better keep them in case somebody comes looking.'),['finish','The missing twelve']),
 when('north',n('The crews from Shoal never come home. In the spring, the people of Rime send a wagon of grain to the sailors’ families.')),
 when('sea',n('The fishermen bring their first catch to Rime. Dr. Vale gives them the names of the families who lost someone in the ward.')),
 ['music','crossing'],n('On Monday, Tess takes Kit back to school.'),
 say('Kit','Uncle Rook? You’ll be there when we finish?'),rook('I’ll be at the gate.')],{boss:'warden'})
for(const [k,b] of [['drill','ironmaw'],['mint','rourke']])story.find(g=>g.key===k).boss=b
const towns=[
 ['monastery','Vesper','Tess','school','Have you heard anything from the school?','I’m staying with Kit until she feels better. Let me know what you find.','The red coat by the east clock is Tess. The mill is on this bank.','I stayed home sick today. When can I see my friends?'],
 ['frost','Rime','Dr. Vale','ward','You can hear the ward bell from the high pass. Even through a blizzard.','The children are throwing snowballs at the ward windows again. Thank goodness.','The doctor in red walks below the cathedral. Take the west stairs.','My sister works upstairs. I bring her lunch every day.'],
 ['town','Shoal','Aster','tide','Six boats are still out. By now every one of those crews should be cheating at cards.','Six crews, and every one of them is claiming the same catch.','Look for Aster in red on the east jetty. The beacon is on the upper pier.','Mum lets me sit up on the roof to watch for Dad’s boat.']
].map(([map,name,who,event,before,after,p,k],i)=>({map,name,who,event,before,after,locals:{
 porter:[say('Porter',p)],child:[say('Child',k)],regular:[say(['Timekeeper','Organist','Fishwife'][i],['If you’re tired, there’s a bench under the clock. I just fixed the loose board.','The ward is right above the chapel. I keep my rehearsals short so the patients can sleep.','You can buy travelling gear under the red awnings. The inn has green ones.'][i])]
}}))
towns[1].loss='We got twelve out before the floor began to shake. I’ve been writing to the other families all night.'
towns[2].loss='The boats drifted in on the tide. We found no one alive on board.'
const relics={
 ring:{name:'Millwright’s Cuff',hpPct:.45,def:5,desc:'+45% max HP and +5 defense.'},
 wing:{name:'Choir Wing',spd:5,startHaste:true,desc:'+5 speed. Begin each fight with Haste.'},
 eye:{name:'Storm Lens',magPct:.4,mpHit:5,desc:'+40% magic. Basic hits recover 5 extra MP.'},
 second:{name:'Second Hand',twin:true,drain:.2,desc:'Strike twice and drain 20% of physical damage as HP.'}
}
const sides=[]
function local(i,id,name,actor,reward,at,hint,ask,found,end,after){
 const map=towns[i].map
 sides.push({id,name,reward,after,steps:[
  {map,actor,lines:[say(actor,ask)]},
  {map,at,hint,before:'Something glints just out of reach.',lines:[n(found),linn('Let’s take this to '+actor+' by the gate.')]},
  {map,actor,hint:'Return to '+actor+' in violet by the south gate of '+towns[i].name+'.',lines:[say(actor,end)]}
 ]})
}
local(0,'vow','A day of rest','Mara','ring',[8,13],'Search the mill on the west bank of Vesper.',
 'My wedding ring slipped off while I was oiling the mill wheel. Could you check under it? My hands are too big to reach in.',
 'You find a gold ring wedged between two spokes. Someone engraved a date inside.',
 'That’s it! It’s our anniversary on Sunday. Here, take my old wrist guard. I’ve got a leather one now.',
 'My wife says I can take Sunday off if I promise to stay away from the mill.')
local(1,'song','For the high notes','Ansel','wing',[12,7],'Inspect the cathedral high above Rime.',
 'My brother died last winter. I’d like to sing the hymn he wrote, but I can’t find the music. Could you check the choir loft at the cathedral?',
 'There’s a paper bird on the railing. Unfolded, it’s a sheet of music.',
 'He could never sing this part. He’d whistle it and let the rest of us take the blame. Here. His first medal.',
 'I’ve tried it three times now. I’m going to have to whistle too.')
local(2,'log','The great catch','Bea','eye',[28,12],'Inspect the beacon at the end of Shoal’s upper pier.',
 'My father used to keep the beacon. I’d like his logbook before the new keeper moves in.',
 'The last page shows a girl holding a fish as big as a horse. In the corner, a careful note. “Scale accurate.”',
 'I was six! It fit in my pocket. Take his lens. It may explain a thing or two.',
 'I showed that picture to my son. Now he wants to know where I caught it.')
const courier=(map,actor,hint,lines)=>({map:map+'Inn',actor,at:[3,4],hint,before:'Are you expecting a letter?',lines})
sides.push({id:'mail',name:'Return to sender',reward:'second',after:'I’m taking the early coach to Shoal. I’d better pack.',steps:[
 courier('monastery','Nim','',[say('Nim','I used to carry the post over the pass. This morning I found a letter stuck behind the lining of my bag. It’s been there eighteen years.'),
 linn('Do you know who it’s for?'),say('Nim','Olwen, at the inn in Rime. If you’re heading north, would you take it? Tell her I’m sorry.')]),
 courier('frost','Olwen','Take Nim’s letter to Olwen at the inn in Rime.',[say('Olwen','It’s from my brother. He asked me to play at his wedding.'),
 say('Olwen','We’d had a row. I thought he’d left me off the list on purpose. He must think I ignored him.'),
 n('Olwen sits down to write a reply.'),
 say('Olwen','Will you give this to Fen? He plays the fiddle in the inn at Shoal. You’ll hear him before you see him.')]),
 courier('town','Fen','Deliver Olwen’s reply to Fen at the inn in Shoal.',[say('Fen','Eighteen years. We live a day’s ride apart. I could’ve just gone up there and asked her.'),
 n('Fen takes a folded card from his fiddle case.'),
 say('Fen','My daughter’s getting married in June. Tell Olwen I’m saving a seat for her next to me. She’ll need to bring her flute.')]),
 courier('frost','Olwen','Bring the invitation to Olwen at Rime’s inn.',[say('Olwen','I have a niece? What’s her name?'),
 rook('Ada. She wants you to play for the first dance.'),
 say('Olwen','I’d better start practising. Will you take a note back to Nim? I’d like him there too.')]),
 courier('monastery','Nim','Bring Olwen’s note to Nim at Vesper’s inn.',[say('Nim','I was dreading this. Go on, read it.'),
 linn('“Dear Nim, we’re going to a wedding. You can explain the delay to my brother over a pint.”'),
 say('Nim','Well. I’ll have to find my good coat. Here, take my old watch. I always gave it to whoever took over my route.')])
]})
// Dungeon plans use inclusive rectangles. Entry, route gates, optional cache wings and scenery.
const mine={map:'mine',name:'Deepwell',symbol:'I',icon:11,site:[12,8],return:[12,9],start:[15,28],
 amb:'drip',glow:'cave',rate:[13,17],foes:[['wolf','bat'],['scout','trooper'],['thorn','wolf'],['bat','bat','scout']],
 gates:{a:'brake',d:'lift'},loot:[[3,15,'ether',2],[10,26,'potion',2],[27,20,'hipotion',1],[10,6,'feather',1]],
 rooms:[[12,24,18,29],[15,30,15,30,'+'],[7,25,14,27],[7,19,8,26],[2,18,9,23],[3,14,5,19],[8,15,9,19],[9,14,12,16],
 [18,25,24,26,'b'],[19,25,21,26,'a'],[22,21,28,27],[25,16,27,22],[19,15,27,17],[19,11,20,16],[19,10,28,11],[24,6,28,12],
 [16,7,24,8,'b'],[20,7,22,8,'d'],[9,4,18,9],[12,2,17,5]],
 tiles:[[4,22,'L'],[26,10,'K'],[15,27,'P'],[24,8,'P'],[6,18,'c'],[2,22,'c'],[12,15,'c'],[12,24,'c'],[18,29,'c'],[28,24,'c'],[26,16,'c'],[19,10,'c'],[24,6,'c'],[17,6,'c'],[10,4,'c']],
 spots:[{x:15,y:4,cell:15,size:5}]}
const spire={map:'spire',symbol:'J',name:'The Mint',icon:8,site:[26,9],return:[26,10],start:[15,28],
 amb:'hearth',glow:'spire',rate:[12,16],foes:[['lancer','lancer'],['scout','wolf','scout'],['wisp','eel'],['thorn','lancer','thorn']],
 gates:{a:'north',d:'sea',e:'firebox',f:'sluice'},loot:[[3,25,'ether',2],[27,25,'hipotion',2],[10,11,'feather',1],[20,17,'ether',1],[13,3,'hipotion',1]],
 rooms:[[12,23,18,29,'r'],[15,30,15,30,'+'],[3,24,27,26,'G'],[9,24,11,26,'a'],[19,24,21,26,'d'],
 [2,21,7,27],[4,19,5,22,'G'],[4,17,11,19],[9,10,11,17,'G'],[3,10,10,12],[2,6,6,13],[5,7,14,8,'G'],[9,7,11,8,'e'],
 [23,21,28,27],[24,20,25,22,'G'],[19,18,25,20],[19,15,21,18,'G'],[20,13,28,16],[25,6,28,13,'G'],[17,6,25,7,'G'],[20,6,22,7,'f'],
 [12,2,18,9],[15,5,15,9,'r']],
 tiles:[[4,9,'L'],[26,15,'K'],[15,27,'P'],[6,8,'P'],[25,8,'P'],[12,23,'m'],[18,23,'m'],[2,21,'m'],[7,27,'m'],[11,19,'m'],[2,8,'m'],[28,21,'m'],[23,27,'m'],[28,13,'m'],[19,18,'m'],[13,7,'m'],[17,7,'m']],
 spots:[{x:15,y:4,cell:12,size:5}]}
const vault={map:'ruins',symbol:'R',name:'Well of Years',template:'ruins',site:[19,24],rate:[15,21],icon:11}
const descents=require('./descents.cjs')
for(const d of [vault,mine,spire]){
 d.floors=descents[d.map]
 d.floors[0].profile={hp:.82,power:.9,reward:.26}
 d.floors[1].profile={hp:.94,power:1,reward:.36}
 d.profile={hp:1.1,power:1.12,reward:.55}
}
module.exports={id:'years',title:'Borrowed Years',subtitle:'THE HOLLOW BELL  •  II',region:'The Vale',version:1,seed:39595,variant:0,start:[14,13],
 economy:{gold:.26,prices:{potion:85,hipotion:230,ether:120,tent:260,chain:340,silkrobe:360,emberrod:395,tiger:420,runeblade:535,stormknuckle:455,frostbrand:480,galedagger:385}},
 roads:[[[12,13],[12,8]],[[26,15],[26,9]],[[19,10],[26,10]]],
 towns,dungeons:[vault,mine,spire],opening,story,training,relics,sides,
 enemies:{ironmaw:{name:'Calendar Borer',hp:1170,str:21},rourke:{name:'Comptroller',hp:1700,str:27,mag:22},warden:{name:'The Guarantor',hp:2900,str:36,mag:29,weak:['ice'],boss:true}}}
