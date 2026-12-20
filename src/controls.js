(function(g){
'use strict';
const $=id=>document.getElementById(id),keys=new Set(),touch=new Map();
const held=name=>[...touch.values()].includes(name);
function clear(){keys.clear();touch.clear();document.querySelectorAll('.on').forEach(el=>el.classList.remove('on'))}
for(const name of ['gas','brake','hand','left','right']){
 const el=$(name);
 el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);touch.set(e.pointerId,name);el.classList.add('on')};
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{touch.delete(e.pointerId);if(!held(name))el.classList.remove('on')};
 el.oncontextmenu=e=>e.preventDefault();
}
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('keydown',e=>{
 if($('panel').open||e.target.tagName==='SELECT')return;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
 keys.add(e.code);
});
let tilt=0;
addEventListener('deviceorientation',e=>{
 const angle=screen.orientation?.angle||0;
 tilt=Drive.clamp((angle===90?-e.beta:angle===270?e.beta:e.gamma)/27,-1,1);
});
function read(o){
 let pad;
 try{pad=navigator.getGamepads?.()[0]}catch{}
 const axis=pad?.axes[0]||0;
 const turn=Number(held('right')||keys.has('ArrowRight')||keys.has('KeyD'))-Number(held('left')||keys.has('ArrowLeft')||keys.has('KeyA'));
 return {gas:held('gas')||keys.has('ArrowUp')||keys.has('KeyW')||o.autoGas?1:pad?.buttons[7]?.value||0,
 brake:held('brake')||keys.has('ArrowDown')||keys.has('KeyS')?1:pad?.buttons[6]?.value||0,
 turn:turn||(Math.abs(axis)>.12?axis:o.tilt?tilt:0),hand:held('hand')||keys.has('Space')||pad?.buttons[0]?.pressed};
}
g.Input={clear,read};
let ctx,master,osc,sub,volume,air,filter,lastGear;
function wake(){
 try{
 if(!ctx){
  ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  volume=ctx.createGain();volume.gain.value=.05;
  let low=ctx.createBiquadFilter();low.frequency.value=430;volume.connect(low);low.connect(master);
  osc=ctx.createOscillator();sub=ctx.createOscillator();osc.type='sawtooth';sub.type='triangle';
  for(let a of [osc,sub]){a.connect(volume);a.start()}
  const buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=buf.getChannelData(0);
  for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
  let noise=ctx.createBufferSource();noise.buffer=buf;noise.loop=true;filter=ctx.createBiquadFilter();filter.type='bandpass';
  air=ctx.createGain();air.gain.value=0;noise.connect(filter);filter.connect(air);air.connect(master);noise.start();
 }
 ctx.resume().catch(()=>{});
 }catch{}
}
function audio(d,active){
 if(!master)return;
 const t=ctx.currentTime;
 master.gain.setTargetAtTime(active?d.opts.volume:0,t,.04);
 if(!active)return;
 const f=d.rpm/60*({sports:3,sedan:2,suv:2.9,pickup:3.9})[d.c.id];
 osc.frequency.setTargetAtTime(f,t,.028);sub.frequency.setTargetAtTime(f*.498,t,.024);
 volume.gain.setTargetAtTime(d.shift>.08?.015:d.throttle?.119:.058,t,.025);
 filter.frequency.setTargetAtTime(d.hit>.28?130:d.slip>.25?1800:490,t,.015);
 air.gain.setTargetAtTime(d.hit>.28?.58:d.slip*.17+d.v*.0014,t,.014);
 if(lastGear&&d.gear!==lastGear||d.hit>=.39){
  let p=ctx.createOscillator(),a=ctx.createGain();p.frequency.value=d.hit>.28?67:130;
  a.gain.setValueAtTime(.16,t);a.gain.exponentialRampToValueAtTime(.001,t+.11);p.connect(a);a.connect(master);p.start(t);p.stop(t+.12);
 }
 lastGear=d.gear;
}
g.Sound={wake,audio};
})(globalThis);
