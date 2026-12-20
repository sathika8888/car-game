// Longitudinal metres, road-relative offsets and SI units. Positive lateral is right.
(function(g){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), dt=1/60;
const cars={
 sports:['Veloce RS','RWD',1420,365,7200,1.90,4.47,1.08,2.68,.46,.66, .267,.324],
 sedan:['Aster S','FWD',1540,290,6600,1.83,4.65,.97,2.81,.54,.65,.28,.317],
 suv:['Summit V6','AWD',2090,408,6100,1.97,4.91,.91,2.98,.78,.96,.293,.37],
 pickup:['Ranger 80','RWD',1910,370,5300,2.0,5.13,.84,3.05,.73,1.12,.31,.367]
};
for(let [id,a] of Object.entries(cars)){
 const [name,drive,mass,nm,red,w,l,mu,base,cg,cd,offset,radius]=a;
 cars[id]={id,name,drive,mass,nm,red,w,l,mu,base,cg,cd,offset,radius};
}
const ratios=[3.55,2.28,1.63,1.26,1,.81], final=3.54;
function road(s,route='coast'){
 if(route==='drag')return {x:0,y:0,a:0,b:0,k:0};
 let u=s*.014,v=s*.006,w=s*.016,h=route==='hills'?2.25:1;
 return {x:h*(8*Math.cos(u)+14*Math.cos(v)-22),y:h*(2.1-2.1*Math.cos(w)),
 a:h*(-.112*Math.sin(u)-.084*Math.sin(v)),b:h*.0336*Math.sin(w),
 k:h*(-.001568*Math.cos(u)-.000504*Math.cos(v))};
}
function make(id,mode,opts={}){
 const c=cars[id],route=mode==='drag'?'drag':opts.route||'coast';
 const d={c,mode,route,opts,s:0,x:-1.85,v:0,side:0,steer:0,gear:1,rpm:900,time:0,ticks:0,shift:0,roll:0,pitch:0,spin:0,
 damage:0,hit:0,drift:0,score:0,passed:0,done:false,cp:0,slip:0,springs:[0,0,0,0],cars:[],seed:123,stepNext:0,
 length:mode==='endless'?Infinity:mode==='drag'?402:2000};
 const pace={sports:[4.5,55],sedan:[3.45,48],suv:[3.34,47],pickup:[3.05,44]}[id];
 if(mode==='race'||mode==='drag')d.cars.push({id:id==='sports'?'sedan':'sports',x:1.85,s:0,v:0,rival:true,launch:pace[0],target:pace[1]});
 return d;
}
function rand(d){d.seed=(1664525*d.seed+1013904223)>>>0;return d.seed/4294967296}
function shift(d,n){
 if(d.shift>0)return;
 const gear=clamp(d.gear+n,1,6);
 if(gear===d.gear||n<0&&d.v*ratios[gear-1]*final*9.55/d.c.radius>d.c.red*1.06)return;
 d.gear=gear;d.shift=.19;
}
function traffic(d){
 if(d.mode==='endless'&&d.s>=d.stepNext){
  d.stepNext=d.s+40+rand(d)*26;
  const x=rand(d)<.5?-1.85:1.85,s=d.s+155;
  if(d.cars.length<8&&!d.cars.some(t=>Math.abs(t.s-s)<26))d.cars.push({id:Object.keys(cars)[Math.floor(rand(d)*4)],x,s,v:14,target:13+rand(d)*12});
 }
 for(let t of d.cars){
  let target=t.target;
  for(let q of d.cars)if(q!==t&&q.x===t.x&&q.s>t.s&&q.s-t.s<10+t.v*1.1)target=Math.min(target,q.v*.87);
  if(t.rival)target=Math.min(target,Math.sqrt(8/Math.max(.0001,Math.abs(road(t.s+34,d.route).k))));
  t.v+=clamp(target-t.v,-7*dt,(t.rival?t.launch:2)*dt);
  t.s+=t.v*dt;
  let dx=d.x-t.x,dz=d.s-t.s;
  const other=cars[t.id], px=(d.c.w+other.w)/2-Math.abs(dx),pz=(d.c.l+other.l)/2-Math.abs(dz);
  if(px>0&&pz>0){
   const lateral=px<pz,impact=lateral?Math.abs(d.side):Math.abs(d.v-t.v);
   if(lateral){d.x=t.x+Math.sign(dx||1)*((d.c.w+other.w)/2+.01);d.side=Math.sign(dx||1)*Math.min(3,impact*.48);d.v*=.997}
   else{
    d.s=t.s+Math.sign(dz||-1)*((d.c.l+other.l)/2+.01);
    const common=(d.c.mass*d.v+other.mass*t.v)/(d.c.mass+other.mass);
    d.v=Math.max(0,common+Math.sign(dz||-1)*impact*.12);t.v=Math.max(0,common-Math.sign(dz||-1)*impact*.12);
   }
   if(d.hit<=0&&impact>.7){d.hit=.4;d.damage=clamp(d.damage+impact*1.4,0,100)}
  }
  if(t.rival&&t.s>=d.length&&!t.finish)t.finish=d.time;
  if(!t.rival&&dz>5&&!t.passed){t.passed=true;d.passed++}
 }
 for(let i=d.cars.length-1;i>=0;i--){let t=d.cars[i];if(!t.rival&&(t.s<d.s-35||t.s>d.s+230))d.cars.splice(i,1)}
}
function step(d,i){
 if(d.done)return;
 const {c,opts:o}=d,r=road(d.s,d.route),v=d.v,gas=i.brake?0:i.gas||0,br=i.brake||0,hb=i.hand&&v>3;
 d.ticks++;d.time=d.ticks*dt;d.hit=Math.max(0,d.hit-dt);d.shift=Math.max(0,d.shift-dt);
 const rpm0=v*final*ratios[d.gear-1]*9.55/c.radius;
 if(!o.manual){if(rpm0>c.red*.935)shift(d,1);else if(rpm0<c.red*.39&&d.gear>1)shift(d,-1)}
 d.rpm+=(Math.max(900+gas*1150,Math.min(rpm0,c.red*1.02))*(d.shift>.05?.83:1)-d.rpm)*.24;
 const tq=c.nm*(1-.65*(d.rpm/c.red-.61)**2)*(o.tune?1.12:1);
 const force=d.shift>0||rpm0>c.red?0:tq*gas*ratios[d.gear-1]*final*.88/c.radius;
 const mu=c.mu*(o.rain?.73:1)*(Math.abs(d.x)>4.25?.62:1)*(o.grip?1.06:1);
 const limit=mu*(9.81+v*v*.19/c.mass),bias=c.drive==='AWD'?1:c.drive==='FWD'?.59:.66;
 const traction=limit*bias, spin=Math.max(0,force/c.mass-traction);
 const drive=Math.min(traction,force/c.mass)*(o.tcs===false&&spin>0?.86:1);
 const braking=br*limit*(o.abs===false?.78:.985);
 const ax=drive*(1-d.damage*.0015)-braking-.014*9.81-.61*c.cd*v*v/c.mass-9.81*r.b-(hb?3:0);
 d.v=clamp(v+ax*dt,0,79);
 const steer=clamp((i.turn||0)*(o.sensitivity||1),-1,1);
 d.steer+=(steer-d.steer)*.18;
 const grip=Math.sqrt(Math.max(.05,1-(braking/limit)**2))*(hb?.47:1);
 const response=(o.firm?5.2:4.3)*(hb?.27:1);
 const target=d.steer*Math.min(8.4,v*.49)*(hb?1.4:1);
 // Road-following assist compensates most curvature. The remaining load costs grip.
 const ay=clamp((target-d.side)*response-r.k*v*v*.38,-limit*grip,limit*grip);
 d.side+=ay*dt;
 if(d.v<2)d.side*=d.v/2;
 d.x+=d.side*dt;
 const edge=5.5-c.w/2;
 if(Math.abs(d.x)>edge){
  if(Math.abs(d.side)>1.5&&d.hit<=0){d.hit=.32;d.damage=Math.min(100,d.damage+Math.abs(d.side));d.v*=.89}
  d.x=Math.sign(d.x)*edge;d.side*=-.25;d.v*=.996;
 }
 d.slip=hb?Math.min(1,Math.abs(d.side)*.35+Math.abs(d.steer)*.6):Math.min(1,spin*(o.tcs===false?.25:.025)+br*(o.abs===false?.55:.05));
 d.drift+=d.slip>.45&&hb?Math.abs(d.side)*dt*10:0;
 d.spin+=d.v*dt/c.radius;
 d.s+=d.v*dt;
 traffic(d);
 d.cp=Math.max(d.cp,Math.min(3,Math.floor(d.s/500)));
 for(let n=0;n<4;n++){
  const load=9.81/4+(n<2?-1:1)*ax*c.cg/(2*c.base)+(n%2?1:-1)*ay*c.cg/(1.6*c.w);
  d.springs[n]+=((load-2.45)*(o.firm?.012:.019)-d.springs[n])*.13;
 }
 const [fl,fr,rl,rr]=d.springs;
 d.roll=(fl+rl-fr-rr)/c.w;d.pitch=(rl+rr-fl-fr)/c.base;
 d.score=Math.floor(d.s*.16+d.passed*75+d.drift);
 if(d.s>=d.length){d.s=d.length;d.done=true}
}
g.Drive={cars,make,step,shift,road,clamp,dt};
})(globalThis);
