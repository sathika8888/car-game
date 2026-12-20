// Separate wheel face assemblies for the four baked one-piece models.
(function(g){
const T=THREE;
const wheelData={
 sports:[.28,.321,.079,.65],sedan:[.321,.287,.081,.70],
 suv:[.318,.284,.093,.54],pickup:[.324,.267,.087,.56]
};
const wheelMaterial=new T.MeshStandardMaterial({color:0x151923,roughness:.54,metalness:.38});
const hubGeo=new T.CylinderGeometry(.22,.22,.14,12),discGeo=new T.CylinderGeometry(.98,.98,.075,32);
const rimGeo=new T.TorusGeometry(.944,.063,6,32);
const barGeo=new T.BoxGeometry(.119,.91,.085);
function rig(c,shell,body){
 let parts=[],[front,rear,factor,ratio]=wheelData[c.id];
 const alloy=new T.MeshStandardMaterial({color:0x999fa8,roughness:.29,metalness:.87});
 const ray=new T.Raycaster();shell.updateMatrixWorld(true);
 for(let axle of [0,1])for(let side of [-1,1]){
  let radius=factor*c.l,z=(axle?rear:-front)*c.l;
  ray.set(new T.Vector3(side*3,radius,z),new T.Vector3(-side,0,0));
  const hit=ray.intersectObject(shell,false)[0];
  if(!hit)continue;
  const base=new T.Group(),rotor=new T.Group();
  base.position.set(hit.point.x+side*.023,radius,z);
  base.rotation.y=side*Math.PI/2;
  rotor.scale.setScalar(radius*ratio);base.add(rotor);body.add(base);
  const disc=new T.Mesh(discGeo,wheelMaterial);disc.rotation.x=Math.PI/2;rotor.add(disc);
  const hub=new T.Mesh(hubGeo,alloy);hub.rotation.x=Math.PI/2;hub.position.z=.08;rotor.add(hub);
  const rim=new T.Mesh(rimGeo,alloy);rotor.add(rim);
  for(let n=0;n<6;n++){
   const a=n*Math.PI/3,bar=new T.Mesh(barGeo,alloy);bar.rotation.z=a;
   bar.position.set(-.5*Math.sin(a),.5*Math.cos(a),.055);rotor.add(bar);
  }
  parts.push({base,rotor,side,axle});
 }
 return d=>{
  alloy.color.setHex(d.opts.rim==='bronze'?0xca8643:d.opts.rim==='graphite'?0x313338:0xbcc2c9);
  for(let {base,rotor,side,axle} of parts){
   rotor.rotation.z=-side*d.spin;
   base.rotation.y=side*Math.PI/2-(axle?0:d.steer*.17);
  }
 };
}
g.rig=rig;
})(globalThis);
