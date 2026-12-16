const fs=require('fs'),{createCanvas,loadImage}=require('@napi-rs/canvas')
global.window=global;global.addEventListener=()=>{}
const cv=createCanvas(390,820),el={style:{},classList:{},addEventListener(){},querySelectorAll(){return []}}
global.document={createElement:()=>createCanvas(1,1),addEventListener(){},getElementById(){},querySelector:k=>k==='canvas'?cv:el,querySelectorAll(){return []}}
global.localStorage={getItem(){},setItem(){}}
global.location={search:''}
const src=[...fs.readFileSync('../games/summer.html','utf8').matchAll(/src="([^"]+)"/g)].map(m=>fs.readFileSync(m[1],'utf8')).join('\n;\n')
global.Audio=class{pause(){}play(){return Promise.resolve()}}
global.setInterval=()=>{}
const test=async function(){
 W=216;H=450;cv.width=W;cv.height=H;c.imageSmoothingEnabled=false
 const shot=k=>fs.writeFileSync('/tmp/'+k+'.png',cv.toBuffer('image/png'))
 s=start()
 for(let k of ['cover','king','pool','eye']){scenic(k);shot(k)}
 s=start()
 const fightReal=fight
 say=async(...lines)=>{if(lines.some(l=>!l.includes('|')))throw Error(lines)}
 trial=async kind=>kind==='Holdfast'?1:Number(process.env.HITS||3)
 choose=async (title,desc,opts)=>{
 if(title==='The party fell')throw Error('defeat '+battle.name)
 let a=s.party.find(a=>a.id===battle?.actor)
 if(!a)return title==='East mirror'?2:0
 if(!title.includes('Tonics')&&a.hp<32&&s.pot)return 3
 if(title.includes('Tonics'))return s.party.indexOf(a)
 if(opts[2]&&battle.round%3===2)return 2
 return opts[1]?1:0
 }
 fight=async(...a)=>{
 console.log('combat',a[0],s.party.map(u=>u.hp),s.pot)
 return fightReal(...a)
 }
 let last=-1
 for(const o of tasks){
 if(last!==s.m){
 last=s.m
 if(s.m!==6){field();shot('map'+s.m)}
 for(let [,x,y,n] of extras())if(!route(x,y))throw Error('extra '+n)
 }
 if(s.rescue&&s.m===2&&process.env.CASE){const item=extras().find(v=>v[4]===-1);if(!route(item[1],item[2]))throw Error("unreachable case");await take(item);s.x=item[1];s.y=item[2]}
 let p=route(o.x,o.y)
 if(!p)throw Error('unreachable '+o.name)
 s.x=o.x;s.y=o.y
 if(await o.act()===false)throw Error(o.name)
 s.k++
 }
 console.log('Done',s.k,s.m,s.pot,route(31,41)?.length)
}
new Function('fs',src.replace('const sleep=n=>new Promise(r=>setTimeout(r,n))','const sleep=async()=>{}').split('resize();addEventListener')[0]+'return ('+test.toString()+')()}\n;return Main.boot()')(fs).catch(e=>{console.error(e);process.exitCode=1})
