(function(g){
const T=THREE,{cars,road,clamp}=Drive;
const cache={},loader=new T.GLTFLoader();
const canvas=document.getElementById('game');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.outputEncoding=T.sRGBEncoding;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.06,650),coast=Scenery.coast(scene);
const pos=new T.Vector3(),target=new T.Vector3(),focus=new T.Vector3();
const shade=Scenery.texture((c,w,h)=>{
 c.translate(w/2,h/2);c.scale(1,1);
 const a=c.createRadialGradient(0,0,0,0,0,256);a.addColorStop(0,'rgba(0,0,0,.94)');a.addColorStop(.64,'rgba(0,0,0,.72)');a.addColorStop(1,'transparent');c.fillStyle=a;c.fillRect(-256,-256,512,512);
});
function decode(str){const b=atob(str),u=new Uint8Array(b.length);for(let n=0;n<b.length;n++)u[n]=b.charCodeAt(n);return u.buffer}
async function load(id){
 const data=decode(CAR_ASSETS[id]);
 const model=await new Promise((resolve,reject)=>loader.parse(data,'',g=>resolve(g.scene),reject));
 const mesh=model.getObjectByProperty('isMesh',true),geo=mesh.geometry.clone();
 const c=cars[id];geo.computeBoundingBox();
 const size=geo.boundingBox.getSize(new T.Vector3());
 geo.center();geo.scale(c.w/size.x,c.l/size.z,c.l/size.z);geo.rotateY(Math.PI);
 geo.computeBoundingBox();geo.translate(0,-geo.boundingBox.min.y,0);geo.computeBoundingBox();
 cache[id]={geo,original:mesh.material,group:[],h:geo.boundingBox.max.y};
}
function environment(){
 const a=new T.RGBELoader().parse(decode(CAR_ASSETS.environment));
 const tex=new T.DataTexture(a.data,a.width,a.height,T.RGBAFormat,a.type);
 tex.mapping=T.EquirectangularReflectionMapping;tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;scene.environment=tex;
}
const rubber=new T.MeshStandardMaterial({color:0x10121b}),plane=new T.PlaneGeometry(1,1),cube=new T.BoxGeometry(1,1,1);
const contact=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false});
function car(id,kind){
 const c=cars[id],asset=cache[id],group=new T.Group(),body=new T.Group();
 const mat=asset.original.clone();mat.envMapIntensity=1.25;
 const player=kind==='player',ghost=kind==='ghost';
 if(ghost){mat.transparent=true;mat.opacity=.32;mat.depthWrite=false;mat.color.setHex(0x53ebff)}
 const mesh=new T.Mesh(asset.geo,mat);mesh.castShadow=!ghost;body.add(mesh);group.add(body);
 const sh=new T.Mesh(plane,contact);sh.rotation.x=-Math.PI/2;sh.scale.set(c.w*1.65,c.l*1.4,1);sh.position.y=.025;if(!ghost)group.add(sh);
 const brake={value:0},lights={value:0},tint={value:new T.Color()};
 if(!ghost)mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{brake,lights,tint});
  shader.vertexShader='varying vec3 localCar;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalCar=position;');
  shader.fragmentShader='varying vec3 localCar; uniform float brake, lights; uniform vec3 tint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   vec3 original=diffuseColor.rgb;
   float back=step(1.55,localCar.z)*smoothstep(.012,.085,original.r-max(original.g,original.b));
   float face=step(localCar.z,-1.71)*step(.43,abs(localCar.x))*step(.35,localCar.y)*step(localCar.y,1.1);
   float mask=smoothstep(.015,.085,original.g)*(1.-back)*step(.33,localCar.y);
   diffuseColor.rgb*=mix(vec3(1.),tint,mask);
   totalEmissiveRadiance+=back*vec3(4.,.06,.008)*brake+face*lights*vec3(2.,1.9,1.5)*smoothstep(.42,.72,original.b);
  `);
 };
 function part(w,h,l,x,y,z,m){let o=new T.Mesh(cube,m);o.position.set(x,y,z);o.scale.set(w,h,l);body.add(o);return o}
 const heights={sports:.56,sedan:.69,suv:.95,pickup:.86};
 const wing=part(c.w*.88,.055,.22,0,heights[id]+.31,c.l*.433,rubber);
 const supports=[-1,1].map(k=>part(.045,.28,.08,k*.49,heights[id]+.16,c.l*.433,rubber));
 const debug=new T.Box3Helper(asset.geo.boundingBox,0xcbff25);group.add(debug);
 const arrow=new T.ArrowHelper(new T.Vector3(0,0,-1),new T.Vector3(0,asset.h,.1),3,0xffdd22);group.add(arrow);
 scene.add(group);
 const wheels=player?rig(c,mesh,body):null;
 return {group,body,mat,brake,lights,tint,wing,supports,debug,arrow,kind,wheels};
}
const paint={stock:0xffffff,red:0xff3521,blue:0x39aaff,gold:0xffbd31};
let view='chase',lastView='',quality='',pixel=1,perfTime=0,count=0;
const spot=new T.SpotLight(0xfff5db,7,45,.49,.45,1);scene.add(spot,spot.target);
const rainGeo=new T.BufferGeometry(),rainPos=new Float32Array(600*6);
for(let i=0;i<rainPos.length;i+=6){let x=(Math.random()-.5)*21,y=Math.random()*16,z=-Math.random()*30;rainPos.set([x,y,z,x-.06,y+.41,z-.08],i)}
rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xc9e6ff,transparent:true,opacity:.42}));scene.add(rain);
function resize(){
 let w=canvas.clientWidth,h=canvas.clientHeight;
 renderer.setPixelRatio(pixel);renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();lastView='';
}
addEventListener('resize',resize);
function render(d,state,time,elapsed,orbit,ghost){
 if(!cache[d.c.id])return;
 let preview=state==='menu',o=d.opts,cam=preview?'menu':o.camera||'chase';
 if(quality!==o.quality){
  quality=o.quality;pixel=Math.min(devicePixelRatio||1,({low:.8,medium:1,high:1.4,ultra:2})[quality]||1);
  renderer.shadowMap.enabled=quality!=='low';resize();
 }
 count++;perfTime+=elapsed;
 if(perfTime>2){
  Renderer.fps=Math.round(count/perfTime);
  if(!preview&&o.adaptive&&(Renderer.fps<26||Renderer.fps>54)){
   let next=clamp(pixel+(Renderer.fps<26?-.1:.05),.65,Math.min(devicePixelRatio||1,({low:.8,medium:1,high:1.4,ultra:2})[quality]));
   if(Math.abs(next-pixel)>.01){pixel=next;resize()}
  }
  count=perfTime=0;
 }
 for(let a of Object.values(cache))for(let m of a.group)m.group.visible=false;
 function place(id,x,s,kind,yaw=0){
  const asset=cache[id];if(!asset)return;
  let m=asset.group.find(e=>!e.group.visible&&e.kind===kind);
  if(!m){m=car(id,kind);asset.group.push(m)}
  const r=road(s,d.route),p=kind==='player';
  m.group.visible=true;m.group.position.set(r.x+x,r.y+.008,-s);
  m.group.rotation.set(Math.atan(r.b),-Math.atan(r.a)+yaw,0,'YXZ');
  m.debug.visible=m.arrow.visible=!!o.debug;
  m.body.rotation.set(p?d.pitch:0,0,p?d.roll:0);
  if(p){
   m.wheels(d);
   m.tint.value.setHex(paint[o.paint]||paint.stock).convertSRGBToLinear();
   m.mat.envMapIntensity=o.night?.42:1.2;
  }
  const wing=!!(p&&o.wing);m.wing.visible=wing;for(let j of m.supports)j.visible=wing;
  m.brake.value=p&&d.braking?1:o.night?.26:0;m.lights.value=o.night?1:0;
  return m;
 }
 let r=road(d.s,d.route),x=r.x+d.x,y=r.y,z=-d.s;
 let yaw=preview?2.32+orbit+.115*Math.sin(time*.39):-clamp(Math.atan2(d.side,Math.max(6,d.v))+d.steer*d.slip*.39,-.6,.6);
 const m=place(d.c.id,d.x,d.s,'player',yaw);
 if(!preview){
  for(let t of d.cars)if(t.s-d.s<190&&t.s>d.s-10)place(t.id,t.x,t.s,'traffic');
  if(ghost&&Math.abs(ghost.s-d.s)>.65&&Math.abs(ghost.s-d.s)<125)place(d.c.id,ghost.x,ghost.s,'ghost');
 }
 let aspect=camera.aspect,small=aspect<1.02,fov=preview?36:clamp(54+d.v*.17+(small?11:0),54,78);
 if(preview){
  const dist=small?8.9/aspect:Math.max(7.1,12.9/aspect);
  pos.set(x,1.56+y+dist*.082,z+dist);
  focus.set(x-(small?0:dist*.126*aspect),y+.78+(small?dist*.018:0),z);
 }else{
  const q=road(d.s+14,d.route);
  if(cam==='hood'||cam==='bumper'){
   const dist=cam==='hood'?d.c.l*.27:d.c.l*.52;
   pos.set(x+dist*r.a,y+(cam==='hood'?cache[d.c.id].h*.89:.57)+dist*r.b,z-dist);
   focus.set(q.x+d.x-d.side*.24,q.y+.6,z-14);
  }else{
   const far=cam==='far',distance=(far?10.3:7.45)+d.v*.012+(small?1:0);
   pos.set(x-r.a*distance-d.side*.124,y+(far?4.8:3.1)-r.b*distance+Math.abs(d.roll),z+distance);
   focus.set(q.x+d.x*.84,q.y+(small?-.86:-1.32),z-14);
  }
 }
 camera.fov=fov;camera.updateProjectionMatrix();
 const smooth=cam===lastView&&cam!=='bumper'&&cam!=='hood'?1-Math.exp(-elapsed*14):1;
 camera.position.lerp(pos,smooth);target.lerp(focus,smooth);
 if(!preview&&d.hit>0&&state==='race')camera.position.x+=d.hit*.14*Math.sin(time*117);
 camera.lookAt(target);lastView=cam;
 spot.visible=!!o.night&&!preview;spot.position.set(x,y+.82,z-1.92);spot.target.position.set(x+14*r.a,y,z-15);
 rain.visible=!!o.rain;
 if(rain.visible){rain.position.set(camera.position.x,camera.position.y-7,camera.position.z);let a=rainGeo.attributes.position;for(let i=1;i<rainPos.length;i+=6){rainPos[i]-=elapsed*13;if(rainPos[i]<0)rainPos[i]+=16;rainPos[i+3]=rainPos[i]+.41}a.needsUpdate=true}
 coast(d,camera,time,preview);renderer.render(scene,camera);
}
g.Renderer={load,environment,render,cache,resize,fps:0,snap:()=>lastView=''};
})(globalThis);
