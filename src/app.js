(async function(){
'use strict';
const $=s=>document.getElementById(s),{make,cars,step,shift,dt,road,clamp}=Drive,ids=Object.keys(cars);
const get=k=>{try{return JSON.parse(localStorage.getItem('rn3.'+k))}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem('rn3.'+k,JSON.stringify(v));return true}catch{return false}};
const o=Object.assign({lang:'si',id:'sports',mode:'time',route:'coast',quality:matchMedia('(pointer:coarse)').matches?'medium':'high',adaptive:true,volume:.46,paint:'stock',sensitivity:1,abs:true,tcs:true,camera:'chase',ghost:true},get('settings'));
if(!cars[o.id])o.id=ids[0];
let d=make(o.id,o.mode,o),state='menu',orbit=0,debt=0,last=0,record=[],best=null,ready=false,elapsedTime=0,banner='',until=0;
function tr(si,en){return o.lang==='si'?si:en}
const clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
let history=[],savedRun,playhead=0,playbackEnd=0;
function msg(a){$('error').textContent=a;$('error').hidden=!a}
if(!gReady()){msg('3D unavailable · WebGL සහ game files පරීක්ෂා කරන්න.');return}
function gReady(){return !!(window.Renderer&&window.CAR_ASSETS)}
function key(){return [o.mode,d.route,o.id,!!o.rain,!!o.tune,!!o.grip,!!o.firm].join('/')}
function menu(){
 state='menu';debt=0;Input.clear();orbit=0;
 $('play').hidden=$('overlay').hidden=true;$('menu').hidden=false;
 d=make(o.id,o.mode,o);Renderer.snap();
 document.querySelectorAll('[data-si]').forEach(b=>b.textContent=b.dataset[o.lang]);
 $('language').textContent=o.lang==='si'?'EN':'සිං';
 $('model').textContent=d.c.name;
 $('number').textContent='0'+(ids.indexOf(o.id)+1)+' / 04';
 $('specs').innerHTML=[[d.c.drive,'DRIVE'],[Math.round(d.c.nm*(o.tune?1.12:1)),'NM'],[d.c.mass,'KG']].map(a=>'<div>'+a[0]+'<small>'+a[1]+'</small></div>').join('');
 $('mode').value=o.mode;$('route').value=o.route;$('route').disabled=o.mode==='drag';
 $('start').disabled=!Renderer.cache[o.id];$('start').textContent=$('start').disabled?'Loading…':tr('ධාවනය කරන්න  ❯','START RACE  ❯');
 best=get(key());
 $('best').textContent=best?'BEST   '+(best.points!=null?best.points+' PTS':clock(best.time)):(o.mode==='drag'?'402 M':o.mode==='endless'?'∞ KM':'2.00 KM')+'   /   '+(o.rain?'WET':'DRY');
 put('settings',o);
}
function change(n){
 for(let i=1;i<=4;i++){
  const id=ids[(ids.indexOf(o.id)+n*i+4)%4];
  if(Renderer.cache[id]){o.id=id;break}
 }
 menu();
}
$('prev').onclick=()=>change(-1);$('next').onclick=()=>change(1);
$('language').onclick=()=>{o.lang=o.lang==='si'?'en':'si';menu()};
for(let name of ['mode','route'])$(name).onchange=e=>{o[name]=e.target.value;menu();e.target.blur()};
function panel(garage){
 $('heading').textContent=garage?tr('ගරාජය','Garage'):tr('සැකසුම්','Settings');
 $('settings').replaceChildren();
 const list=garage?[
 ['rim','රෝද','Rims',['alloy','graphite','bronze']],
 ['paint','වර්ණය','Paint',['stock','red','blue','gold']],['wing','පසුපස තටුව','Rear wing'],['tune','එන්ජිම +12%','Engine +12%'],['grip','ටයර් +6%','Sport tyres +6%'],['firm','තද suspension','Firm springs']
 ]:[
 ['quality','ග්‍රැෆික්ස්','Graphics',['low','medium','high','ultra']],['adaptive','ස්වයංක්‍රීය ගුණාත්මකභාවය','Adaptive resolution'],
 ['rain','වැසි','Rain'],['night','රාත්‍රිය','Night'],['volume','ශබ්දය','Volume',[0,1]],['sensitivity','පාලන සංවේදීතාව','Steering',[.4,1.6]],
 ['camera','කැමරාව','Camera',['chase','far','hood','bumper']],['manual','අතින් ගියර් මාරුව','Manual gears'],['abs','ABS','ABS'],['tcs','TCS','TCS'],['autoGas','ස්වයංක්‍රීය GAS','Auto throttle'],['tilt','ඇල කර හැරවීම','Tilt'],['ghost','පෙර වාර්තාව','Ghost'],['debug','මාන පෙන්වන්න','Debug bounds']];
 for(const [k,si,en,values] of list){
  let l=document.createElement('label');l.append(tr(si,en));
  let type=!values?'checkbox':typeof values[0]==='number'?'range':'select';
  const b=document.createElement(type==='select'?'select':'input');
  if(type==='select'){for(let s of values)b.add(new Option(s.toUpperCase(),s));b.value=o[k]}
  else if(type==='range'){Object.assign(b,{type,min:values[0],max:values[1],step:.05,value:o[k]})}
  else{b.type='checkbox';b.checked=!!o[k]}
  b.onchange=async()=>{
   if(k==='tilt'&&b.checked){
    try{if(!window.DeviceOrientationEvent||DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error()}catch{b.checked=false;l.firstChild.textContent='Tilt unavailable'}
   }
   o[k]=type==='select'?b.value:type==='range'?Number(b.value):b.checked;menu();
  };
  l.append(b);$('settings').append(l);
 }
 $('panel').showModal();
}
$('prefs').onclick=()=>panel(false);$('custom').onclick=()=>panel(true);
function flash(t,duration=1.35){banner=t;until=d.time+duration}
function start(){
 if(!Renderer.cache[o.id])return;
 history=[];savedRun=null;
 d=make(o.id,o.mode,o);state='race';record=[];Input.clear();Sound.wake();debt=0;last=performance.now();
 $('menu').hidden=$('overlay').hidden=true;$('play').hidden=false;$('manual').hidden=!o.manual;
 Renderer.snap();flash(tr('GAS හෝ ↑ අල්ලන්න','HOLD GAS OR ↑'),2);
}
function modal(done){
 $('replay').hidden=history.length<2;
 state=done?'done':'pause';Input.clear();$('overlay').hidden=false;$('resume').hidden=done;Sound.audio(d,false);
 let title=tr('විරාමය','Paused'),points=o.mode==='drift'?Math.round(d.drift):o.mode==='endless'?d.score:null;
 if(done){
  title=tr('තරගය අවසන්','Finish');
  if(d.cars[0]?.rival)title=d.cars[0].finish?tr('දෙවැනි ස්ථානය','2nd place'):tr('ජයග්‍රහණය','Victory');
  if(!best||(points==null?d.time<best.time:points>best.points)){
   best={time:d.time,points,record:o.mode==='time'?record:[]};put(key(),best);
   if(!d.cars[0]?.rival)title=tr('නව වාර්තාව','New best');
  }
 }
 $('title').textContent=title;$('summary').textContent=[clock(d.time),Math.round(d.s)+' m',Math.round(d.damage)+'% DMG',d.score+' PTS',o.mode==='drift'?points+' DRIFT':''].filter(Boolean).join('   ·   ');
}
function pause(){if(state==='replay'){endReplay();return}if(state==='race')modal(false);else if(state==='pause'){$('overlay').hidden=true;state='race';last=performance.now();debt=0;Input.clear()}}
function endReplay(){
 d=savedRun;state=d.done?'done':'pause';$('overlay').hidden=false;
 $('controls').hidden=false;Renderer.snap();hud();Renderer.render(d,state,elapsedTime,0,orbit,null);
}
$('replay').onclick=()=>{
 savedRun=d;state='replay';playhead=0;playbackEnd=(history.length-1)*.1;
 $('overlay').hidden=true;$('controls').hidden=true;Input.clear();Renderer.snap();
};
function home(){if(o.mode==='endless'&&state==='pause')modal(true);menu()}
$('start').onclick=$('restart').onclick=start;$('home').onclick=home;
$('resume').onclick=$('pause').onclick=pause;
$('cam').onclick=()=>{const cams=['chase','far','hood','bumper'];o.camera=cams[(cams.indexOf(o.camera)+1)%cams.length];put('settings',o);flash(o.camera.toUpperCase())};
$('up').onclick=()=>shift(d,1);$('down').onclick=()=>shift(d,-1);
addEventListener('keydown',e=>{
 if(e.repeat||$('panel').open||e.target.tagName==='SELECT')return;
 if(e.code==='Escape'||e.code==='KeyP')pause();
 if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){if(state==='menu'||state==='done')start();else if(state==='pause')pause()}
 if(state!=='race')return;
 if(e.code==='KeyC')$('cam').click();
 if(e.code==='KeyR')start();
 if(e.code==='KeyE')shift(d,1);if(e.code==='KeyQ')shift(d,-1);
});
function blur(){Input.clear();if(state==='race'||state==='replay')pause()}
addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
$('game').onpointerdown=e=>{if(state==='menu')$('game').setPointerCapture(e.pointerId)};
$('game').onpointermove=e=>{if(state==='menu'&&$('game').hasPointerCapture(e.pointerId))orbit+=e.movementX*.013};

function hud(){
 $('clock').textContent=clock(d.time);
 $('progress').textContent=Math.floor(d.s)+' m / '+(isFinite(d.length)?d.length+' m':'∞')+'   ·   '+(d.mode==='drift'?Math.round(d.drift):d.score)+' PTS';
 $('fill').style.width=(isFinite(d.length)?d.s/d.length:d.s%1000/1000)*100+'%';
 $('speed').textContent=Math.round(d.v*3.6);
 $('gear').textContent=(o.manual?'M':'D')+d.gear;
 $('rpm').style.width=clamp(d.rpm/d.c.red*100,0,100)+'%';
 $('telemetry').textContent=Math.round(d.rpm)+' RPM · '+Math.round(d.damage)+'% DMG'+(o.debug?' · '+Renderer.fps+' FPS':'');
 $('note').textContent=d.time<until?banner:'';
 const c=$('map').getContext('2d'),base=road(d.s,d.route);
 c.clearRect(0,0,140,240);c.beginPath();
 for(let i=-25;i<=190;i+=3)c.lineTo(70+(road(d.s+i,d.route).x-base.x)*1.5,202-i);
 c.strokeStyle='#d8eef5';c.lineWidth=8;c.stroke();
 c.fillStyle='#d5ff38';c.beginPath();c.moveTo(70,185);c.lineTo(57,216);c.lineTo(70,210);c.lineTo(83,216);c.fill();
 for(let t of d.cars){c.fillStyle='#ff6b3b';c.fillRect(66+(road(t.s,d.route).x-base.x)*1.5,198-(t.s-d.s),8,8)}
}
function frame(ms){
 if(document.hidden||state==='menu'&&ms-last<40){requestAnimationFrame(frame);return}
 const elapsed=clamp((ms-last)/1000,0,.2);last=ms;elapsedTime+=elapsed;
 let active=state==='race';
 if(state==='replay'){
  playhead+=elapsed;
  if(playhead>=playbackEnd)endReplay();
  else{
   const n=Math.floor(playhead*10),a=history[n],b=history[n+1],f=playhead*10-n;
   d={...a};for(let k of ['s','x','v','side','spin','roll','pitch','time'])d[k]+=f*(b[k]-a[k]);
   hud();$('note').textContent='REPLAY';Renderer.render(d,state,elapsedTime,elapsed,orbit,null);
  }
  requestAnimationFrame(frame);return;
 }
 if(active){
  let i=Input.read(o);d.braking=i.brake;d.throttle=i.gas;
  if(d.ticks||i.gas||d.v)debt+=elapsed;
  while(debt+1e-9>=dt&&!d.done){
   let cp=d.cp,hit=d.hit;
   step(d,i);debt-=dt;
   if(d.ticks%6===0){history.push({...d,cars:d.cars.map(t=>({...t}))});if(history.length>900)history.shift()}
   if(o.mode==='time'&&d.ticks%6===0&&record.length<9000)record.push([+d.s.toFixed(2),+d.x.toFixed(2)]);
   if(d.cp!==cp&&o.mode!=='endless')flash('CHECKPOINT  '+d.cp+' / 3');
   if(d.hit>hit){flash('IMPACT',.65);try{navigator.vibrate?.(55)}catch{}}
  }
  if(d.done){modal(true);active=false}
  hud();
 }
 Sound.audio(d,active);
 let ghost=null;
 if(active&&o.ghost&&o.mode==='time'&&best?.record?.length){
  const n=d.ticks/6-1,a=best.record[Math.floor(n)],b=best.record[Math.floor(n)+1];
  if(a&&b)ghost={s:a[0]+n%1*(b[0]-a[0]),x:a[1]+n%1*(b[1]-a[1])};
 }
 if(active||state==='menu'||d.done&&state==='done')Renderer.render(d,state,elapsedTime,elapsed,orbit,ghost);
 requestAnimationFrame(frame);
}
$('game').addEventListener('webglcontextlost',e=>{e.preventDefault();blur();msg('Graphics paused · නැවත පූරණය කරන්න')});
$('game').addEventListener('webglcontextrestored',()=>location.reload());
menu();Renderer.resize();
const failures=[];
for(let id of [o.id,...ids.filter(n=>n!==o.id)]){
 try{await Renderer.load(id);
  if(!ready){
   ready=true;o.id=id;menu();requestAnimationFrame(frame);
  }
 }catch(e){console.warn(id,e);failures.push(id)}
}
if(!ready){msg('3D files unavailable. Reload to retry.');$('start').disabled=false;$('start').textContent='Retry';$('start').onclick=()=>location.reload();return}
try{Renderer.environment()}catch(e){console.warn('Using direct lights',e)}
if(failures.length){msg('Unavailable · '+failures.join(', '));setTimeout(()=>msg(''),3500)}
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(console.warn);
})();
