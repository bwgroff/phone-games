// Time runs left to right. Keep the scale and lane locations fixed from
// selection through release, even if a fighter drops out of the first 12.
const TurnChart=(()=>{
 const stamp=n=>Number(n.toFixed(1)).toString()
 function model(actor,rows){
  const now=actor.next
  const lanes=[actor,...new Set(rows.map(r=>r.v).filter(v=>v!==actor))]
  const nell=rows.find(e=>e.v===actor)?.at??Initiative.forecast(actor,actor,1,1)[0]
  const end=Math.max(nell,...rows.map(r=>r.at))-now
  const step=[1,2,5,10,15,20,25,50,100].find(d=>end/d<=6)||Math.ceil(end/5)
  const span=step*Math.ceil(end/step)
  return {actor,rows,now,lanes,nell,step,span}
 }
 function layout(m,w,h){
  const left=Math.min(118,Math.max(86,w*.28)),width=w-left-23
  const pitch=(h-64)/m.lanes.length
  const x=at=>left+width*(at-m.now)/m.span
  const y=v=>48+pitch*(m.lanes.indexOf(v)+.5)
  return {left,width,pitch,x,y}
 }
 // Separate crowded touch targets without moving their tick marks.
 function centers(events,x,left,right){
  const result=new Map()
  for(const v of new Set(events.map(e=>e.v))){
   const group=events.filter(e=>e.v===v).sort((a,b)=>a.at-b.at)
   const stride=Math.min(44,(right-left)/Math.max(1,group.length-1))
   let prev=left-stride
   group.forEach((e,i)=>{
    const px=Math.min(right-(group.length-1-i)*stride,Math.max(prev+stride,x(e.at)))
    result.set(e,{px,stride})
    prev=px
   })
  }
  return result
 }
 function draw(g,m,w,h,images){
  const {actor,rows,lanes,step,span,now,first,second,plan}=m
  const {left,width,pitch,x,y}=layout(m,w,h)
  const mint='#87f2da',gold='#ffce7c',rose='#ffaaa1',ink='#081524'
  const fraction=m.ms?Math.min(1,Math.max(0,(performance.now()-m.start)/m.ms)):1
  const q=fraction*fraction*(3-2*fraction)
  function text(s,px,py,c,size=12,align='center',max=w){
   g.fillStyle=c;g.font='600 '+size+'px system-ui';g.textAlign=align;g.textBaseline='middle'
   g.fillText(s,px,py,max)
  }
  function line(x1,y1,x2,y2,c,n=1){
   g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineWidth=n;g.strokeStyle=c;g.stroke()
  }
  function circle(cx,cy,r,bg,c,n=1.5){
   g.beginPath();g.arc(cx,cy,r,0,Math.PI*2);g.fillStyle=bg;g.fill();g.lineWidth=n;g.strokeStyle=c;g.stroke()
  }
  g.save()
  g.fillStyle=ink;g.fillRect(0,0,w,h)
  text('ACTION TIME',11,16,'#c0d9ef',11,'left')
  text('Ticks from now  →',w-12,16,'#a8c8d9',12,'right')
  lanes.forEach((v,i)=>{
   const cy=y(v),c=v===actor?gold:v.side==='e'?rose:mint
   g.fillStyle=v===actor?'#342a22':i%2?'#102337':'#0c1e30'
   g.fillRect(0,cy-pitch/2,w,pitch-1)
   const img=images?.get(v)
   if(img?.naturalWidth)g.drawImage(img,4,cy-15,30,30)
   const charge=rows.find(e=>e.v===v&&e.sk)
   const tx=img?.naturalWidth?36:8
   text(v.name.replace('Commander','Cmdr'),tx,cy-(charge?7:0),c,12,'left',left-tx-12)
   if(charge)text(DB.ESKILL[charge.sk]?.name||'!',tx,cy+8,gold,11,'left',left-tx-12)
   line(left,cy,w-13,cy,'#3a5163')
  })
  for(let t=0;t<=span;t+=step){
   const px=x(now+t)
   line(px,47,px,h-14,t?'#30475a':'#82a6b9')
   text(t?String(t):'NOW',px,36,t?'#afc8d6':'#eaf8ff',11)
  }
  const guide=(at,c)=>{
   g.setLineDash([3,4]);line(x(at),45,x(at),h-13,c,1.5);g.setLineDash([])
  }
  if(first)guide(first.at,mint)
  if(second)guide(second.at,rose)
  const r=Math.min(16,pitch*.35)
  if(plan){
   const start=x(m.nell),end=x(m.arrival),cy=y(actor)
   guide(m.nell,'#bd9777')
   line(start,cy,start+(end-start)*q,cy,gold,5)
   circle(start,cy,r,ink,gold,2)
   guide(m.arrival,gold)
  }
  const events=rows.slice()
  // Nell may normally be just outside the selectable window.
  if(!events.some(e=>e.v===actor))events.push({v:actor,n:0,at:m.nell})
  const initial=centers(events,x,left,w-23)
  const moved=plan?centers(plan.extended.filter(e=>events.some(v=>v.v===e.v&&v.n===e.original)),x,left,w-23):null
  events.forEach((e,i)=>{
   const nell=e.v===actor&&!e.n
   const selected=e===first||e===second
   const active=selected||nell||m.valid[i]
   const color=nell?gold:e.v.side==='e'?rose:mint
   const t=plan?plan.extended.findIndex(b=>e.v===b.v&&b.original===e.n):i
   const at=plan&&t>=0?plan.extended[t].at:e.at
   const from=initial.get(e).px,to=moved?.get(plan.extended[t])?.px??from
   const px=from+(to-from)*q,cy=y(e.v)
   const tick=x(e.at+(at-e.at)*q)
   if(Math.abs(tick-px)>1){
    line(tick,cy-20,tick,cy-15,color,2)
    line(tick,cy-20,px,cy-14,color)
   }
   if(plan&&selected)circle(from,cy,r-2,ink,color)
   g.globalAlpha=active?1:.39
   if(selected||e.sk)circle(px,cy,r+3,ink,e.sk?gold:'#fff4cd',2)
   if(e.sk)text('◆',px+13,cy-13,gold,12)
   circle(px,cy,r,active?color:ink,color)
   text(stamp((q>.5?at:e.at)-now),px,cy,active?ink:color,11,'center',r*2-3)
   g.globalAlpha=1
  })
  g.restore()
 }
 return {model,layout,centers,draw,stamp}
})()
