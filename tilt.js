/* Tilt Arcade engine — shared by every game in games/.
   A game page loads ../arcade.css and ../tilt.js, then calls Arcade.run({...}).
   Globals available to game code: W, H (canvas size in CSS px), ctx (2D context), G (current game),
   tilt() -> {x,y} in -1..1, live(), motionLive(), hud(left,right), overlay(title,body,button,fn),
   best(key,score), clamp, rnd, burst, stepParts, drawParts.
   Game object: {name, hint, reset(), update(dt), draw(), resize?(), shake?(), tap?()}.
   Set this.running=false (or show overlay) to pause; overlay's button restarts via its callback. */

var W = 300, H = 400, G = null, ctx = null;
var S = {raw:null, zero:{x:0,y:0}, lastOri:0, lastMot:0, shakeT:0, keys:{}, drag:null, listening:false};
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function rnd(a,b){return a+Math.random()*(b-a)}

/* ---------- sensors ---------- */
function screenAngle(){return (screen.orientation&&screen.orientation.angle)||window.orientation||0}
function axes(r){var a=((screenAngle()%360)+360)%360,x=r.g,y=r.b;
  if(a===90){x=r.b;y=-r.g}else if(a===270){x=-r.b;y=r.g}else if(a===180){x=-r.g;y=-r.b}return{x:x,y:y}}
function live(){return !!S.raw&&performance.now()-S.lastOri<600}
function motionLive(){return performance.now()-S.lastMot<1000}
function tilt(){
  if(live()){var a=axes(S.raw);return{x:clamp((a.x-S.zero.x)/22,-1,1),y:clamp((a.y-S.zero.y)/22,-1,1)}}
  if(S.drag)return{x:clamp(S.drag.dx/70,-1,1),y:clamp(S.drag.dy/70,-1,1)};
  var k=S.keys;return{x:(k.ArrowRight?1:0)-(k.ArrowLeft?1:0),y:(k.ArrowDown?1:0)-(k.ArrowUp?1:0)}
}
function onOri(e){if(e.beta==null||e.gamma==null)return;S.raw={b:e.beta,g:e.gamma};S.lastOri=performance.now()}
function onMot(e){
  var now=performance.now(),m,a=e.acceleration;
  if(a&&a.x!=null)m=Math.hypot(a.x,a.y,a.z);
  else{var g=e.accelerationIncludingGravity;if(!g||g.x==null)return;m=Math.abs(Math.hypot(g.x,g.y,g.z)-9.81)}
  S.lastMot=now;
  if(m>14&&now-S.shakeT>170){S.shakeT=now;if(G&&G.shake)G.shake()}
}
async function enable(){
  try{
    if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function')await DeviceOrientationEvent.requestPermission();
    if(window.DeviceMotionEvent&&typeof DeviceMotionEvent.requestPermission==='function')await DeviceMotionEvent.requestPermission();
  }catch(err){}
  if(!S.listening){addEventListener('deviceorientation',onOri);addEventListener('devicemotion',onMot);S.listening=true}
}
function calibrate(){S.zero=S.raw?axes(S.raw):{x:0,y:0}}

/* ---------- helpers ---------- */
function best(k,v){try{var o=+localStorage.getItem('tilt-'+k)||0;if(v!=null&&v>o){localStorage.setItem('tilt-'+k,v);return v}return o}catch(e){return v||0}}
function burst(arr,x,y,n,cols,sp){for(var i=0;i<n;i++){var a=rnd(0,Math.PI*2),v=rnd(.3,1)*sp;
  arr.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.5,1.1),c:cols[i%cols.length],r:rnd(2,5)})}}
function stepParts(arr,dt,g){for(var i=0;i<arr.length;i++){var p=arr[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=g*dt;p.life-=dt}
  for(var j=arr.length-1;j>=0;j--)if(arr[j].life<=0)arr.splice(j,1)}
function drawParts(arr){for(var i=0;i<arr.length;i++){var p=arr[i];ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,7);ctx.fill()}ctx.globalAlpha=1}
function hud(a,b){document.getElementById('h1').textContent=a;document.getElementById('h2').textContent=b||''}
function overlay(t,b,btn,fn){var q=function(id){return document.getElementById(id)};
  q('ot').textContent=t;q('ob').textContent=b;q('obtn').textContent=btn;q('ov').hidden=false;
  q('obtn').onclick=async function(){await enable();q('ov').hidden=true;calibrate();setTimeout(calibrate,250);fn()}}

/* ---------- shell ---------- */
var Arcade = {run: function(game){
  if(!document.querySelector('link[href*="Rubik"]')){var l=document.createElement('link');l.rel='stylesheet';
    l.href='https://fonts.googleapis.com/css2?family=Rubik+Mono+One&family=Rubik:wght@400;600;800&display=swap';document.head.appendChild(l)}
  var app=document.createElement('div');app.className='app';
  app.innerHTML='<div class="bar"><a class="btn ghost" href="../index.html" aria-label="Back to games">‹ Games</a><h2 id="gname"></h2><button class="ghost" id="zero">Re‑level</button></div>'+
    '<div id="hud"><span id="h1"></span><span id="h2"></span></div>'+
    '<div id="wrap"><canvas id="cv"></canvas><div id="ov"><h2 id="ot"></h2><p id="ob"></p><button class="go" id="obtn">Start</button></div></div>'+
    '<div class="bar"><span class="pill" id="pill">Sensors off</span></div>';
  document.body.appendChild(app);
  var cv=document.getElementById('cv'),wrap=document.getElementById('wrap'),pill=document.getElementById('pill'),last=0;
  ctx=cv.getContext('2d');G=game;document.getElementById('gname').textContent=game.name;
  function size(){var r=wrap.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;
    cv.width=Math.round(W*d);cv.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);if(G.resize)G.resize()}
  size();var sizer=new ResizeObserver(size);sizer.observe(wrap);
  function status(){var on=live();pill.className='pill '+(S.listening?(on?'on':'off'):'');
    pill.textContent=!S.listening?'Sensors off':on?'Sensors live':'No sensor data · drag or tap to play'}
  setInterval(status,800);
  addEventListener('keydown',function(e){S.keys[e.key]=true;if(e.key===' '&&G.shake)G.shake()});
  addEventListener('keyup',function(e){S.keys[e.key]=false});
  cv.addEventListener('pointerdown',function(e){cv.setPointerCapture(e.pointerId);S.drag={x0:e.clientX,y0:e.clientY,dx:0,dy:0};if(G.tap&&!motionLive())G.tap()});
  cv.addEventListener('pointermove',function(e){if(S.drag){S.drag.dx=e.clientX-S.drag.x0;S.drag.dy=e.clientY-S.drag.y0}});
  var endDrag=function(){S.drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
  document.getElementById('zero').onclick=async function(){await enable();setTimeout(calibrate,200)};
  G.reset();G.running=false;hud('','');
  overlay(game.name,game.hint,'Start',function(){G.reset();G.running=true});
  function loop(t){var dt=Math.min(.033,(t-last)/1000||0);last=t;if(G.running)G.update(dt);G.draw();requestAnimationFrame(loop)}
  requestAnimationFrame(loop);
}};
