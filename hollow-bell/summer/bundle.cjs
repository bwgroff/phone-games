// Run from hollow-bell with node summer/bundle.cjs [output.html]
const fs=require('node:fs')
const data={}
for(const name of ['land','places','foes','arena0','arena1','arena2','arena3',...Array.from({length:6},(_,i)=>'score'+i)]){
 const sound=name.startsWith('score')
 data[name]='data:'+(sound?'audio/mpeg':'image/webp')+';base64,'+fs.readFileSync('art/'+name+(sound?'.mp3':'.webp')).toString('base64')
}
let page=fs.readFileSync('../games/summer.html','utf8').replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>'<script>'+fs.readFileSync(path,'utf8').replaceAll('</script','<\\/script')+'</script>')
page=page.replace("im.src=art+n+'.webp'","im.src=summerMedia[n]").replace("art+'score'+i+'.mp3'","summerMedia['score'+i]").replace('<script>',()=>'<script>const summerMedia='+JSON.stringify(data)+'</script><script>')
if(!page.includes('im.src=summerMedia')||!page.includes("summerMedia['score'"))throw Error('Asset rewrite failed')
fs.writeFileSync(process.argv[2]||'The-Gods-of-Summer.html',page)
