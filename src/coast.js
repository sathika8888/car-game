(function(g){
'use strict';
const T=THREE,{road}=Drive;
function texture(draw,w=512,h=512){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
}
function asphalt(){
 const t=texture((ctx,w,h)=>{
  const pixels=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let ix=4*(y*w+x),r=Math.random()*32+44+3*Math.sin(x*.13)+5*Math.cos(x*.027);
   for(let m of [124,202,310,388])r-=11*Math.exp(-((x-m)**2)/220);
   if(x<30||x>w-30)r+=16;
   if(Math.abs(x-34)<3||Math.abs(x-478)<3||Math.abs(x-256)<3&&y<176)r+=137;
   pixels.data.set([r*.93,r,r+7,255],ix);
  }
  ctx.putImageData(pixels,0,0);
  ctx.globalAlpha=.2;ctx.strokeStyle='#10161c';
  for(let j=0;j<23;j++){let x=Math.random()*w,y=Math.random()*h;ctx.beginPath();ctx.moveTo(x,y);for(let n=0;n<7;n++)ctx.lineTo(x+=Math.random()*9-4,y+=Math.random()*11);ctx.stroke()}
 });t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
function coast(scene){
 const sun=new T.DirectionalLight(0xffe4b3,2.1),hemi=new T.HemisphereLight(0xc6e2ff,0x957255,.86);
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:17,bottom:-17,near:1,far:95});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.025;
 scene.add(sun,sun.target,hemi);
 scene.fog=new T.FogExp2(0xffc9ae,.0065);
 const sky=new T.Mesh(new T.SphereGeometry(460,32,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},wet:{value:0}},
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 ray;uniform float night,wet;
 void main(){vec3 d=normalize(ray);float h=max(0.,d.y);float r=distance(d, normalize(vec3(-.42,.091,-1.)));
 vec3 color=mix(vec3(1.,.66,.45),vec3(.31,.56,.82),smoothstep(0.,.35,h));
 color=mix(color,vec3(.085,.23,.48),smoothstep(.24,.86,h));
 color=mix(color,vec3(.38,.5,.63),wet*.72);
 color=mix(color,vec3(.024,.044,.112)+vec3(.26,.12,.2)*exp(-h*14.),night);
 color+=mix(vec3(1.,.64,.17),vec3(.48,.6,.8),night)*(1.-wet*.8)*(.54*exp(-r*6.)+.98*(1.-smoothstep(.052,.056,r)));
 gl_FragColor=vec4(color,1.);}`
 }));scene.add(sky);
 const roadMat=new T.MeshStandardMaterial({map:asphalt(),roughness:.78});
 const sea=new T.Mesh(new T.PlaneGeometry(1300,1100),new T.ShaderMaterial({
 uniforms:{t:{value:0},night:{value:0}},vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:`varying vec3 wp;uniform float t,night;void main(){vec3 a=wp-cameraPosition;float dist=length(a);float wave=sin(wp.z*3.+sin(wp.x*.83+t)+t)+sin(wp.x*.24+wp.z*5.-t);
 float streak=exp(-abs(normalize(a).x+.38)*9.);
 vec3 col=mix(vec3(.03,.38,.47),vec3(.94,.64,.49),smoothstep(8.,220.,dist));
 col+=vec3(1.,.68,.31)*streak*(.35+.9*smoothstep(.85,1.5,wave));col+=wave*.03;
 gl_FragColor=vec4(col*(1.-.79*night),1.);}`}));
 sea.rotation.x=-Math.PI/2;sea.position.y=-3;scene.add(sea);
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const signs=new Map();
 function board(label){
  if(!signs.has(label)){
   const map=texture((c,w,h)=>{
    c.fillStyle='#101d27';c.fillRect(0,0,w,h);c.fillStyle='#dcff47';c.fillRect(0,h-10,w,10);
    c.font='italic 900 53px Arial';c.textAlign='center';c.fillText(label,w/2,81);
   },512,128);
   signs.set(label,new T.MeshBasicMaterial({map,toneMapped:false}));
  }
  return new T.Mesh(new T.PlaneGeometry(8,1.65),signs.get(label));
 }
 // Merge static triangles within a tile, then recycle only when crossing its boundary.
 function tile(start,route,finish){
  const group=new T.Group(),pts=[],colors=[],verts=[],uv=[];
  let seed=123+(start+300)*15;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function tri(a,b,c,col){
   pts.push(...a,...b,...c);let t=new T.Color(col).convertSRGBToLinear();
   for(let i=0;i<3;i++)colors.push(t.r,t.g,t.b);
  }
  function quad(a,b,c,d,col){tri(a,b,c,col);tri(c,d,a,col)}
  function box(x,y,z,w,h,l,col){
   let a=x-w/2,b=x+w/2,c=z-l/2,d=z+l/2,f=y+h;
   quad([a,y,d],[b,y,d],[b,f,d],[a,f,d],col);
   quad([b,y,c],[a,y,c],[a,f,c],[b,f,c],col);
   quad([a,y,c],[a,y,d],[a,f,d],[a,f,c],col);
   quad([b,y,d],[b,y,c],[b,f,c],[b,f,d],col);
   quad([a,f,d],[b,f,d],[b,f,c],[a,f,c],col);
  }
  function palm(x,y,z,h){
   let tx=x+rand()*2-1,ty=y+h;
   for(let j=0;j<6;j++){
    let a=Math.PI*j/3,b=a+Math.PI/3;
    quad([x+.21*Math.cos(a),y,z+.21*Math.sin(a)],[x+.21*Math.cos(b),y,z+.21*Math.sin(b)],[tx+.106*Math.cos(b),ty,z+.106*Math.sin(b)],[tx+.106*Math.cos(a),ty,z+.106*Math.sin(a)],j%2?0x795136:0x684533);
   }
   for(let j=0;j<13;j++){
    const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a),l=2.4+rand()*1.7,f=rand()*2-1.35;
    const p=(t,w=0)=>[tx+dx*t*l-dz*w,ty+Math.sin(t*3.14)*.9+f*t-Math.abs(w)*.55,z+dz*t*l+dx*w];
    for(let b=0;b<5;b++){
     const t=b/5,u=t+.2;
     for(let side of [-1,1])quad(p(t),p(u),p(u,.4*side*Math.sin(u*3.14)),p(t,.37*side*Math.sin(t*3.14)),[0x20472c,0x3f7135,0x527e37,0x31582b][j%4]);
    }
   }
  }

  for(let s=start;s<start+50;s+=2){
   let r=road(s,route),q=road(s+2,route),z=-s;
   const p=(x,y=0)=>[r.x+x,r.y+y,z],u=(x,y=0)=>[q.x+x,q.y+y,z-2];
   verts.push(...p(-5.5),...p(5.5),...u(5.5),...u(5.5),...u(-5.5),...p(-5.5));
   let a=s/10,b=(s+2)/10;uv.push(0,a,1,a,1,b,1,b,0,b,0,a);
   for(let i of [-1,1]){
    quad(p(5.5*i,-.01),u(5.5*i,-.01),u(7*i,-.08),p(7*i,-.08),0xc3aa83);
    const left=i<0&&route!=='hills';
    quad(p(7*i,-.08),u(7*i,-.08),u(58*i,left?-18:1),p(58*i,left?-18:1),left?0xd4bd93:0x628745);
    if(s%6===0)box(r.x+5.65*i,r.y,z,.13,.81,.15,0xe5ded0);
    if(left||route==='hills'){
     let x=5.65*i;
     quad(p(x,.48),p(x,.68),u(x,.68),u(x,.48),0xb6c0bb);
    }
    if(s%16===0&&rand()>.18)palm(r.x+i*(6.6+rand()*.35),r.y-.26,z,5+rand()*5);
    if(!left&&s%10===0){
     let x=r.x+i*(48+rand()*14),h=r.y+5+rand()*25;
     tri([x-26,-2,z],[x+26,-2,z],[x,h,z-20],0x39584c);
     tri([x-26,-2,z],[x,h,z-20],[x,r.y,z+18],0x586a48);
     if(s%30===0){
      const x=r.x+i*13,H=3+rand()*4;
      box(x,r.y-1,z,7,H+1,9,0xe6c696);box(x,r.y+H,z,7.5,.42,9.6,0x954b36);
      for(let j=-1;j<=1;j++)box(x+2*j,r.y+H-2.1,z+4.52,1,1.2,.09,0x294358);
     }
    }
   }
  }
  for(let s of [402,500,1000,1500,2000]){
   if(!isFinite(finish)||s>finish||s<start||s>=start+50||s===402&&finish!==402)continue;
   const r=road(s,route),label=s===finish?'FINISH':s+' M';
   let m=board(label);m.position.set(r.x,r.y+5.5,-s);group.add(m);
   for(let i of [-1,1])box(r.x+i*5.6,r.y,-s,.22,6.3,.22,0x162028);
   box(r.x,r.y+5,-s-.25,11.5,.38,.3,0xe1ff32);
   for(let n=0;n<22;n++)box(r.x-5.25+n*.5,r.y+.025,-s,.5,.01,.54,n%2?0xfefefe:0x111111);
  }
  function add(v,material,key,data,size){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute(key,new T.Float32BufferAttribute(data,size));geo.computeVertexNormals();
   let m=new T.Mesh(geo,material);m.receiveShadow=true;m.castShadow=key==='color';group.add(m);
  }
  add(pts,mat,'color',colors,3);add(verts,roadMat,'uv',uv,2);
  scene.add(group);return group;
 }
 const tiles=new Map();
 let stamp='';
 function update(d,cam,time,preview){
  const key=[Math.floor(d.s/50),d.route,d.length].join('/');
  if(key!==stamp){
   stamp=key;const needed=new Set();
   for(let k=-2;k<8;k++){
    const start=(Math.floor(d.s/50)+k)*50,id=[start,d.route,d.length].join('/');
    needed.add(id);if(!tiles.has(id))tiles.set(id,tile(start,d.route,d.length));
   }
   for(const [id,obj] of tiles)if(!needed.has(id)){scene.remove(obj);obj.children.forEach(m=>m.geometry.dispose());tiles.delete(id)}
  }
  const r=road(d.s,d.route),night=d.opts.night?1:0,wet=d.opts.rain?1:0;
  sky.position.copy(cam.position);sky.material.uniforms.night.value=night;sky.material.uniforms.wet.value=wet;
  sea.position.z=-d.s;sea.material.uniforms.t.value=time;sea.material.uniforms.night.value=night;
  sun.target.position.set(r.x,r.y,-d.s-6);sun.position.set(r.x-18,24+r.y,-d.s-12);
  hemi.intensity=night?.34:.9;sun.intensity=night?.32:wet?.92:2.15;
  scene.fog.color.setHex(night?0x151932:wet?0x8a99aa:0xffbea0).convertSRGBToLinear();
  roadMat.roughness=wet?.27:.87;roadMat.metalness=wet?.36:.02;
 }
 return update;
}
g.Scenery={coast,texture};
})(globalThis);
