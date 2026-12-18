// Run with Node. Load the same classic scripts as the arcade build.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const root=path.join(__dirname,'../../games')
const scripts=[...fs.readFileSync(path.join(root,'fallow.html'),'utf8').matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]).filter(x=>!x.endsWith('harbor.js'))
global.window=global
global.addEventListener=()=>{}
global.document={addEventListener(){},getElementById(){},querySelector(){},querySelectorAll(){return []}}
global.localStorage={getItem(){},setItem(){}}
const code=scripts.map(f=>{
 const p=path.join(root,f)
 if(fs.existsSync(p))return fs.readFileSync(p,'utf8')
 // The local unbundled source tree stages the three summer scripts separately.
 const file=path.basename(p)
 if(!f.includes('/summer/'))throw Error(f)
 return fs.readFileSync(file==='reach.js'?path.join(__dirname,'../reach.js'):path.join(root,'../rpg',file),'utf8')
}).join('\n;\n')
async function test(assert){
 const L=CombatLab,ids=Object.keys(Disciplines.heroes)
 let seed=126200
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const groups=[]
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)for(let k=j+1;k<ids.length;k++)groups.push([ids[i],ids[j],ids[k]])
 const outcomes=[]
 for(const [name,form,waves] of [['patrol',0,1],['boss',2,1],['trek',1,4]]){
  for(const [level,grade] of [[6,.7],[8,.35],[8,.7],[8,1],[10,.7]]){
   const values=[]
   for(const team of groups)for(let b=0;b<3;b++){
    seed=126200+groups.indexOf(team)*971+b*7919+form*541
    const c=Object.assign(L.config(),{team:team.slice(b).concat(team.slice(0,b)),form,waves,level,grade})
    team.forEach((id,i)=>{
     const s=c.builds[id]
     s.ranks=[[8,4,0],[0,8,4],[4,0,8]][(b+i)%3]
     for(let n=0;n<3;n++)for(const j of [2,4,6])s.forks[n+'-'+j]=Math.floor(Math.random()*2)
    })
    seed+=form*1021
    const l=await L.run(c)
    const last=l.history.at(-1)
    assert.ok(l.history.every(r=>r.turns<600&&Number.isFinite(r.hp+r.mp)))
    values.push({team,win:Number(last.result==='win'),hp:last.hp,mp:last.mp,used:c.stock-last.potions,turns:l.history.reduce((a,v)=>a+v.turns,0)})
   }
   const mean=k=>+(values.reduce((a,x)=>a+x[k],0)/values.length).toFixed(2)
   console.log(name,level,grade,...['win','hp','mp','used','turns'].map(mean))
   if(level===8&&grade===.7)outcomes.push(...values)
  }
 }
 for(const id of ids){
  const a=outcomes.filter(v=>v.team.includes(id))
  console.log(id,a.reduce((n,v)=>n+v.win,0)+'/'+a.length)
 }
}
new Function('assert',code+'\n;return ('+test.toString()+')(assert)')(assert).catch(e=>{console.error(e);process.exitCode=1})

