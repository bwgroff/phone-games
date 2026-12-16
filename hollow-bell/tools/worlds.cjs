// Run from the repository root. Rendering needs @napi-rs/canvas.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(dir,name),'utf8')
const WorldGen=require('../worlds/generate')
const start=Number(process.argv[2]||4101),count=Number(process.argv[3]||10),out=process.argv[4]
const reach=read('reach.js')
const renderer=reach.slice(reach.indexOf('const stamp='),reach.indexOf('\n',reach.indexOf('const stamp=')))+'\n'+read('vale.js')+'\n'+reach.slice(reach.indexOf('function atlas('),reach.indexOf('const localDraw=Field.draw'))
async function run(){
 let draw
 if(out){
  fs.mkdirSync(out,{recursive:true})
  const {createCanvas,loadImage}=require('@napi-rs/canvas')
  const land=await loadImage(path.join(dir,'art/land.webp'))
  draw=new Function('WorldGen','land','GFX',renderer+';return atlas')(WorldGen,land,{canvas(w,h){const c=createCanvas(w,h);return [c,c.getContext('2d')]}})
 }
 assert(Number.isInteger(count)&&count>0&&Number.isInteger(start)&&start>=0&&start+count<=2**32,'Invalid seed range')
 for(let seed=start;seed<start+count;seed++){
  const m=WorldGen.generate(seed)
  assert.deepEqual(m,WorldGen.generate(seed))
  for(const [y,row] of m.terrain.entries()){
   const edge=y<3||y>=m.height-3?row:row.slice(0,3)+row.slice(-3)
   assert.match(edge,/^~+$/, "Coast crosses ocean margin at seed "+seed+" row "+y)
  }
  console.log(seed,m.attempt,m.streams.length,m.towns.length,m.bridges.length,m.ferries.length,m.roads.map(r=>r.length-1).join('/'),m.sites.length)
  if(out){
   fs.writeFileSync(path.join(out,seed+'.json'),JSON.stringify(m))
   fs.writeFileSync(path.join(out,seed+'.png'),draw(m,m).cv.toBuffer('image/png'))

  }
 }
 if(out){
  const previews={}
  if(count<=12){
   const {loadImage,createCanvas}=require('@napi-rs/canvas')
   const mini=createCanvas(1504,1216)
   for(let seed=start;seed<start+count;seed++){
    const img=await loadImage(path.join(out,seed+'.png'))
    mini.getContext('2d').drawImage(img,0,0,1504,1216)
    previews[seed]='data:image/webp;base64,'+mini.toBuffer('image/webp',87).toString('base64')
   }
  }
  const art=fs.readFileSync(path.join(dir,'art/land.webp')).toString('base64')
  const code=read('worlds/generate.js')+';\n'+renderer+';\nconst firstSeed='+start+',batchSize='+count+',artURI="data:image/webp;base64,'+art+'";'
  const bundle=code+'\nconst previews='+JSON.stringify(previews)+';'
  fs.writeFileSync(path.join(out,'World-Atlas.html'),read('worlds/atlas.html').replace('/*BUNDLE*/',()=>bundle))
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
