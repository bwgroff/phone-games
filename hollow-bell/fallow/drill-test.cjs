// Deterministic input sequences in the exercise coordinate system.
// Optional: run with --preview and @napi-rs/canvas for a visual contact sheet.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const preview=process.argv.includes('--preview')
const create=preview?require('@napi-rs/canvas').createCanvas:null
const sheet=preview&&create(990,592)
const {tasks}=new Function('AUD',`
const Disciplines={drills:{},skills:new Proxy({},{get:()=>({use(){}})})}
`+['spectrum.js','techniques.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n;')+';return Exercises')({sfx(){}})
let tile=0
function exercise(name,idle=false,aim){
 const task=tasks[name]
 let cv,t=0,result
 const g=preview?null:new Proxy({},{get:()=>()=>{}})
 global.document={createElement(){
  cv=preview?create(330,148):{getContext:()=>g}
  Object.assign(cv,{style:{},getBoundingClientRect:()=>({width:330,height:148,left:0,top:0}),setAttribute(){},setPointerCapture(){}})
  return cv
 }}
 const tick=task.mount({append(){}},q=>{assert.equal(result,undefined);result=q},()=>t)
 function at(to){
  while(t<to){t=Math.min(to,t+1/150);tick(t)}
 }
 const ev=(x,y)=>({clientX:x,clientY:y,pointerId:1,button:0,preventDefault(){}})
 const down=(x,y=74)=>cv.onpointerdown(ev(x,y)),up=(x,y=74)=>cv.onpointerup(ev(x,y))
 const move=(x,y=74)=>cv.onpointermove(ev(x,y))
 const tap=(x,y)=>{down(x,y);up(x,y)}
 tick(0)
 if(preview&&!idle&&!aim){
  at(.27);sheet.getContext('2d').drawImage(cv,(tile%3)*330,Math.floor(tile/3)*148,330,148);tile++
  return
 }
 if(aim){
  down(100,74);move(aim.x,aim.y);up(aim.x,aim.y)
  at(.04);assert.equal(result,undefined)
  at(.07);assert.equal(result,aim.q===1?1:undefined)
  at(1);assert.equal(result,aim.q)
  return
 }
 if(!idle)switch(name){
  case 'bulwark':down(60);at(.4);move(165);at(.7);move(270);break
  case 'salvo':for(let i=0;i<3;i++){at(.37+i*.255);tap([55,275,165][i])}break
  case 'lensAim':down(82,91);move(200,74-10/1.5);up(200,74-10/1.5);break
  case 'echo':at(.73);tap(165);break
  case 'windUp':down(221);for(let i=1;i<=20;i++)move(165+56*Math.cos(i*Math.PI/10),74+56*Math.sin(i*Math.PI/10));break
  case 'brake':at(.53);down(170);break
  case 'rewind':at(.5);tap(275);tap(165);tap(55);break
  case 'lob':tap(60);break
  case 'dose':down(130);at(.235);up(130);break
  case 'bind':down(38,38);move(122,110);move(208,38);move(292,110);break
  case 'break':for(const x of [48,126,204]){tap(x);tap(x)}break
  case 'pulse':at(.42);tap(100);at(.66);tap(100);break
  default:throw Error(name)
 }
 at(1)
 assert.equal(result,idle?0:1,name)
}
const games=Object.keys(tasks).filter(k=>tasks[k].title)
assert.equal(games.length,12)
Math.random=()=>0
for(const k of games){exercise(k);exercise(k,true)}
// Correct aim alone hits green. Adjusting distance brings both outer bands into place.
if(!preview){
 for(const [x,dy,q] of [[90,0,1/3],[150,5,2/3],[200,0,1],[200,15,0]])
  exercise('lensAim',false,{x,y:74+(dy-10)/1.5,q})
 Math.random=()=>.999
 exercise('lensAim',false,{x:70,y:74+13/1.5,q:1})
}
if(preview)fs.writeFileSync('/tmp/drill-review.png',sheet.toBuffer('image/png'))
else console.log('12 perfect input runs and 12 idle timeouts passed.')

