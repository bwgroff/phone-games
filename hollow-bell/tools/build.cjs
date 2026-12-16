// Trusted author source -> browser data. No generated functions run at play time.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const id=process.argv[2]||'years'
assert(/^[a-z][a-z0-9-]*$/.test(id))
const root=path.join(__dirname,'..','campaigns',id)
const C=require(root+'.cjs')
assert.equal(id,C.id)
const keys=new Set()
const unique=k=>{assert(!keys.has(k),k);keys.add(k)}
const ops=new Set('say dial fight chapter when choice give flash heal sfx shake music silence motif finish attune recruit warp flag wait'.split(' '))
function validate(lines,side=false){
 for(const [op,a,b,c] of lines){
  assert(ops.has(op),op)
  if(side)assert(['say','fight','shake','flash','sfx','wait'].includes(op))
  if(op==='when'){validate(b);if(c)validate(c)}
  if(op==='choice')for(const [, ,v] of b)unique(v)
  if(op==='say')assert(typeof b==='string'&&b.length)
 }
}
validate(C.opening)
for(const g of C.story){unique(g.key);validate(g.lines)}
assert.equal(C.story.at(-1).key,'won')
for(const s of C.sides){
 assert(C.relics[s.reward]);unique(s.id)
 s.steps.forEach((a,i)=>{unique(s.id+i);validate(a.lines,true)})
}
C.road=[]
for(const route of C.roads){
 let [x,y]=route[0]
 for(const [a,b] of route){
  assert(a===x||b===y)
  do{
   assert(x>=0&&y>=0&&x<39&&y<31)
   C.road.push([x,y,'-'])
   if(x===a&&y===b)break
   x+=Math.sign(a-x);y+=Math.sign(b-y)
  }while(true)
 }
}
delete C.roads
for(const d of C.dungeons){
 if(d.floors){
  assert.equal(d.floors.length,2,d.name)
  for(const f of [...d.floors,d]){
   for(const k of ['hp','power','reward'])assert(Number.isFinite(f.profile[k])&&f.profile[k]>0,f.name+' '+k)
   if(f===d)continue
   const cell=([x,y])=>f.rows[y]?.[x]
   assert(f.rows.every(row=>row.length===f.rows[0].length),f.name)
   assert.equal(cell(f.down),'>')
   assert.equal(cell(f.exit),'+')
   assert.equal(cell(f.mark),f===d.floors[0]?'@':'!')
   assert(f.rate[0]>0&&f.rate[1]>=f.rate[0])
   for(const point of [f.start,f.landing,...f.loot])assert(['.','r','b','G'].includes(cell(point)),f.name+' '+point)
   if(f.returnBridge)unique(f.returnBridge)
  }
 }
 if(d.template)continue
 const r=Array.from({length:31},()=>Array(31).fill('#'))
 for(const [x,y,u,v,k='.'] of d.rooms){
  assert(x>=0&&y>=0&&u<31&&v<31&&x<=u&&y<=v)
  for(let j=y;j<=v;j++)r[j].fill(k,x,u+1)
 }
 for(const [x,y,k] of d.tiles)r[y][x]=k
 for(const flag of Object.values(d.gates))assert(keys.has(flag),flag)
 d.rows=r.map(row=>row.join(''))
 delete d.rooms;delete d.tiles
}
const out='// Generated. Edit '+id+'.cjs and run tools/build.cjs.\nif(new URLSearchParams(location.search).get("campaign")==='+JSON.stringify(id)+') window.book='+JSON.stringify(C)+';\n'
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(root+'.js','utf8'),out)
else fs.writeFileSync(root+'.js',out)
console.log(C.title,C.story.length,'beats,',C.sides.length,'side stories')
