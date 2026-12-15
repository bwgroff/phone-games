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
 n('At breakfast the schoolmaster sent twenty-six children up the hill to pick damsons.'),
 n('At noon twenty-six old men and women came down. All of them asked for their mothers.'),
 ['music','crossing'],rook('That woman in the blue pinafore. She called me Uncle.'),
 linn('She broke her front tooth on my buckle last week. Look. It’s still chipped.'),
 orin('The red coat by the clock in Vesper. That’s her mother. You tell her. I’ll bring my kit.'),
 say('The Vale','Go west to Vesper. Tap to walk or hold to steer. Tap your goal for the journal. Gold marks the main story, blue marks side stories. Look inside Vesper’s inn for a traveller in violet.')]
beat('school','monastery','lead','Tess · red coat','Cross the canal in Vesper. Find Tess south of the clock on the east bank.',[
 say('Tess','I took her shoes off. There was a plum stone in one. She saves them for me.'),
 linn('What happened up on the hill?'),
 say('Tess','The Crown bored a well under the orchard. It brings up hours. I thought we were buying them.'),
 rook('Who signs the receipts?'),say('Tess','The Mint. Here comes the change.'),
 linn('I’ll put Flame on the keeper. Rook, follow with Frost. Watch the shell split.'),
 fight('trooper','scout','trooper'),
 say('Tess','Take the ridge road northeast from here to Deepwell. The lift has two brakes. Release the one down in the west pit first.'),
 ['chapter',1,'Linn can specialize. Choose a path in Menu → Training.'],heal])
beat('brake','mine',[4,22],'West brake','Deepwell lies north of the bend in the west road. Take the low west tunnel and tap the brass brake.',[
 bell,shake,n('The cage drops a yard. A little red shoe falls through the grille.'),
 orin('There’s flour in the toe. Bakers put it there for blisters.'),rook('The night shift. They were down here too.'),
 n('A span slides into place east of the entrance.')],{switch:true})
beat('lift','mine',[26,10],'Upper brake','Go east across the new grate at the entrance. Follow the east shaft north to the upper brake.',[
 say('Voice below','If you loosen that one I can climb out. Mind your fingers.'),
 nell('Nell. Assistant timekeeper. As of an hour ago, acting chief. My entire department retired at once.'),
 ['dial','Lift regulator',[0,0,0],[1,2,1]],shake,bell,
 nell('The borer is above us. Two Chime notes will stop the drill. Strike to build them.')],{switch:true})
beat('drill','mine',[15,5],'Stop the Borer','Follow the upper tunnel west to the brass cage. Tap the machine. Lightning is especially effective.',[
 n('Something enormous is chewing on a column of dates. Today is nearly gone.'),boss('ironmaw'),hush,
 nell('This is my signature. When the winter ran long I borrowed three days for the harvest.'),
 rook('That was years ago.'),nell('Read the fine print. Compound interest.'),
 ['recruit','mira','mareth','tide'],['music','dungeon'],heal,
 ['chapter',2,'Rook can specialize. Nell can delay enemies. Orin can master a second brewing technique in Menu → Still.'],
 n('A return cage carries you and the night shift to the surface.'),['warp','world',12,10,0]])
beat('route','monastery','lead','Tess · red coat','Bring the receipt back to Tess across the canal in Vesper.',[
 say('Tess','The Crown will cancel the debt if we bring the original plates from the Mint to the Well of Years. There’s only one day left on this pass.'),
 nell('Enough to help one town. The other will have to pay.'),
 say('Tess','At Rime the Crown takes winters from the infirmary. At Shoal they collect the last voyage of every sailor.'),
 ['choice','Where will you spend the pass?',[
 ['Protect Rime','North • spare the patients. Enter the Mint through its west furnaces.','north'],
 ['Protect Shoal','East • bring the ships home. Enter the Mint through its east locks.','sea']]],
 when('north',linn('Tell the families on the pier I knew what I was doing.')),
 when('sea',rook('The doctor in Rime was my first teacher. I’ll write to her myself.'))])
beat('ward','frost','lead','Dr. Vale · red coat','Climb the west stairs in Rime, then head north to the cathedral.',[
 say('Dr. Vale','When a bed goes cold I ring the bell. Yesterday I rang it until I had to use my other hand.'),
 linn('Give us your winter account. We’re voiding it.'),flash,
 say('Dr. Vale','Do you hear that?'),n('Someone upstairs is complaining about the soup.'),
 say('Dr. Vale','Bless him. Take the west furnace key. The Mint stands southeast of Rime.'),
 ['give','ether',2],heal],{when:'north'})
beat('tide','town','lead','Aster · red coat','In Shoal follow the market to the long east jetty. Find Aster in red.',[
 say('Aster','There are six boats out there. Every night the same six lights, the same six inches above the horizon.'),
 nell('I can buy them one fair tide. Break the seal.'),flash,
 n('A wake unfolds like a fan. On the first boat a woman holds a loaf of bread, still warm.'),
 say('Aster','I’ll open the east lock. The Mint is northwest of here. I hope you can swim.'),
 ['give','hipotion',2],heal],{when:'sea'})
beat('firebox','spire',[4,9],'West furnace','At the Mint use the west passage. Climb to the furnace. Take water magic for the guards.',[
 n('The furnace is full of small silver bracelets. Each bears a ward and a bed number.'),
 fight('lancer','scout','lancer'),['dial','Furnace regulator',[0,0,0],[3,2,1]],bell,shake,nell('I pulled the flue. Now we can cross the high gallery.')],{when:'north',switch:true})
beat('sluice','spire',[26,15],'East sluice','At the Mint follow the east grating around the reservoir. Open the sluice.',[
 n('Six shadows scratch at the inside of the glass. When the water drops, they scatter.'),fight('crab','eel','crab'),['dial','Tide regulator',[2,2,2],[1,3,0]],bell,shake,
 orin('You can cross the high gallery now. I’ll be right behind you, as soon as my knees agree.')],{when:'sea',switch:true})
beat('mint','spire',[15,5],'The Comptroller','Cross the high gallery toward the central press. Tap the Comptroller. Carry healing supplies.',[
 say('Comptroller','You came for the plates? I can stamp you a new childhood. All I need is the name of a stranger.'),
 rook('You first.'),boss('rourke'),hush,flash,
 n('The plate is hot. On its face, twenty-six children. On the back, three days of birth records. Rook stops at the first name.'),
 linn('Nell?'),nell('I was born on the first of those three extra days. So was everyone on this page.'),
 nell('Wipe out the loan and you wipe out the day we were born.'),
 ['attune','gaius'],['chapter',3,'Nell can now specialize in Menu → Training.'],heal,
 when('north',n('The lift descends. Far out at sea, six lights go out.')),
 when('sea',n('The lift descends. Far to the north, a bell begins to ring.')),
 ['warp','world',26,11,0]])
beat('reckoning','monastery','lead','Return to Tess','Return to Vesper. Tess knows the way into the southern vault.',[
 say('Tess','My daughter asked me to sew another pocket into her pinafore. She wants somewhere to keep her glasses.'),
 linn('We can give her those years back. But there are people who would never have been born.'),
 say('Tess','Then get her permission. You might start by asking her name.'),
 rook('It’s Kit.'),say('Kit','And I can hear you.'),
 say('Kit','I want my years. I want Nell here too. Go down there and read the whole contract this time.'),
 n('Kit gives you a plum stone. South of the river, turn the west lever first, then the east.')])
beat('first','ruins',[5,9],'West lever','At the Well of Years walk west around the flooded nave and pull the upper lever.',[
 bell,shake,n('Clause I. The borrower may repay in full. Every borrowed day shall then be struck from the calendar.'),
 nell('It says my birthday. Right there.')],{switch:true})
beat('opened','ruins',[30,9],'East lever','Cross the new catwalk or return south and take the eastern walkway. Pull the second lever.',[
 bell,shake,n('Clause II. A debt may be paid from the remaining days of the guarantor.'),
 rook('Who guaranteed the loan?'),n('A tiny thumbprint in gold leaf. His Imperial Majesty, aged seventeen.'),
 nell('He’s been seventeen for three hundred years. I think we’ve found our money.'),
 ['give','ether',1],n('The catwalk rises. The guardian gathers fire. Tap Chime → Hush with two notes to cancel its charge.')],{switch:true})
beat('won','ruins',[18,9],'The Guarantor','Take the central bridge north. Tap the guardian. It fears ice. Keep two Chime notes for Hush.',[
 hush,['motif',72],say('Emperor','I was seventeen. They gave me a pen and told me I could end a famine.'),
 linn('How old were you when you understood?'),say('Emperor','Seventeen.'),boss('warden'),hush,
 say('Emperor','Spend my years and all the time I have kept for myself will pass at once.'),
 nell('You can let me go instead. Just make sure somebody feeds the cat.'),
 ['choice','Settle the account',[
 ['Call in the guarantee','Spend the emperor’s life. Keep the borrowed days.','crown'],
 ['Erase the loan','Undo the borrowed days. Let Nell go.','erase']]],
 flash,['motif',74],
 when('crown',n('For a moment a very old man is sitting on the floor, trying to get a spot of ink off his thumb. Then only the pen remains.'),
 nell('I’ve never had a birthday party. I was afraid to draw attention to the date.'),rook('How many candles?'),nell('All of them.'),['finish','The first birthday']),
 when('erase',n('There are three of you on the bridge. Orin is holding a saucer of milk.'),
 orin('I can’t for the life of me remember why I bought this.'),n('A thin ginger cat steps out of the machinery. It walks all the way home with you.'),['finish','A day without a name']),
 when('north',n('At Rime a man lives long enough to teach his grandson to whistle. On the pier at Shoal six lamps burn all winter.')),
 when('sea',n('Six crews bring the spring catch into Shoal. At Rime the doctor hangs her bell in the garden and lets the wind take a turn.')),
 ['music','crossing'],n('In the schoolyard Kit plants a plum stone. She is seven again.'),
 say('Kit','How long before it grows?'),linn('Years.'),say('Kit','Good.')],{boss:'warden'})
for(const [k,b] of [['drill','ironmaw'],['mint','rourke']])story.find(g=>g.key===k).boss=b
const towns=[
 ['monastery','Vesper','Tess','school','We’ll have to let out every uniform in town.','The children have started a chess club. They’re beating the parents hollow.','The red coat by the east clock is Tess. The mill is on this bank.','My granddad and I are the same age today.'],
 ['frost','Rime','Dr. Vale','ward','You can hear the ward bell from the high pass. Even through a blizzard.','The children are throwing snowballs at the ward windows again. Thank goodness.','The doctor in red walks below the cathedral. Take the west stairs.','I made a snowman in October. They say I have to give it back.'],
 ['town','Shoal','Aster','tide','Six boats are still out. By now every one of those crews should be cheating at cards.','Six crews, and every one of them is claiming the same catch.','Look for Aster in red on the east jetty. The beacon is on the upper pier.','When I grow up I want to be a harbour. Everybody comes back to you.']
].map(([map,name,who,event,before,after,p,k],i)=>({map,name,who,event,before,after,locals:{
 porter:[say('Porter',p)],child:[say('Child',k)],regular:[say(['Timekeeper','Organist','Fishwife'][i],['A brass spring will remember every time you wind it. After a hundred years it begins to resent you.','I play the last hymn first. Some of the congregation can’t stay long.','You can tell the day’s catch from the shape of the cats on the sea wall.'][i])]
}}))
const relics={
 ring:{name:'Sunday Brass',hpPct:.45,def:5,desc:'+45% max HP and +5 defense.'},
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
 'I lost my wife’s wedding ring in the mill. When she died I wore it to work, so she could see the river. Would you try the wheel?',
 'A brass band rolls out of a wooden tooth. Inside are the words “Even on Sundays.”',
 'She wanted me to take one day off. Keep it. I’m going to walk the river all the way to the sea.',
 'The path goes on past the lock. I never knew.')
local(1,'song','For the high notes','Ansel','wing',[12,7],'Inspect the cathedral high above Rime.',
 'My brother folded a bird from his last hymn and threw it from the choir loft. I thought it went out a window.',
 'A paper swallow rests above the cathedral doors. One bar of music runs across both wings.',
 'He could never sing this part. He’d whistle it and let the rest of us take the blame. Here. His first medal.',
 'Listen for the whistle on Sundays.')
local(2,'log','The great catch','Bea','eye',[28,12],'Inspect the beacon at the end of Shoal’s upper pier.',
 'My father used to keep the beacon. I’d like his logbook before the new keeper moves in.',
 'The last page shows a girl holding a fish as big as a horse. In the corner, a careful note. “Scale accurate.”',
 'I was six! It fit in my pocket. Take his lens. It may explain a thing or two.',
 'I’m trying to draw him as I remember him. I need more paper.')
const courier=(map,actor,hint,lines)=>({map:map+'Inn',actor,at:[3,4],hint,before:'Are you expecting a letter?',lines})
sides.push({id:'mail',name:'A letter to nobody',reward:'second',after:'You can put the reply under my door.',steps:[
 courier('monastery','Nim','',[say('Nim','I’ve carried this envelope for forty years. Every morning the address changes. Today it says “To the woman knitting a purple scarf, Rime Inn.”'),
 orin('How are you at walking through snow?'),say('Nim','These days? I’m excellent at sitting by the fire.')]),
 courier('frost','Olwen','Find Olwen in the inn at Rime.',[say('Olwen','This is my handwriting. I sent it when I was nine. “To whoever needs me most.”'),
 n('The address crawls toward the corner of the paper. A new line appears.'),
 say('Olwen','A fiddler. At the inn in Shoal. Take the scarf too. I think I know who this is.')]),
 courier('town','Fen','Carry the letter and scarf to Fen at the inn in Shoal.',[say('Fen','My sister used to knit one of these every winter. Always one sleeve too many, even on a scarf.'),
 n('The envelope turns itself inside out. There is a forty-year-old pay slip inside.'),
 say('Fen','Nim carried this all that way? Tell Olwen to look at the amount.')]),
 courier('frost','Olwen','Show the pay slip to Olwen at Rime’s inn.',[say('Olwen','One copper. Per mile. Oh, the poor man.'),
 n('She folds the whole scarf into the envelope. The writing settles into a single word. “Nim.”')]),
 courier('monastery','Nim','Deliver the letter to Nim at Vesper’s inn.',[say('Nim','Nobody ever wrote to me before. Would you read it?'),
 linn('“To whoever needs me most.”'),n('Nim puts on the scarf. The extra sleeve fits his walking stick.'),
 say('Nim','Here’s my old watch. Take care. The second hand likes to get ahead of itself.')])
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
module.exports={id:'years',title:'Borrowed Years',subtitle:'THE HOLLOW BELL  •  II',region:'The Vale',version:1,seed:39595,variant:0,start:[14,13],
 economy:{gold:.26,prices:{potion:85,hipotion:230,ether:120,tent:260,chain:340,silkrobe:360,emberrod:395,tiger:420,runeblade:535,stormknuckle:455,frostbrand:480,galedagger:385}},
 roads:[[[12,13],[12,8]],[[26,15],[26,9]],[[19,10],[26,10]]],
 towns,dungeons:[vault,mine,spire],opening,story,training,relics,sides,
 enemies:{ironmaw:{name:'Calendar Borer',hp:1170,str:21},rourke:{name:'Comptroller',hp:1700,str:27,mag:22},warden:{name:'The Guarantor',hp:2900,str:36,mag:29,weak:['ice'],boss:true}}}
