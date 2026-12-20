const assert=require('node:assert/strict');
require('../src/drive.js');
const {make,step,cars,dt}=Drive;
function run(id,hz,mode='time',opts={}){
 let d=make(id,mode,opts),a=0;
 for(let frame=0;frame<hz*120&&!d.done;frame++){
  a+=1/hz;
  while(a+1e-9>=dt){step(d,{gas:1});a-=dt}
 }
 return d;
}
for(let id in cars){
 let d=run(id,30);
 assert(d.done); assert.equal(d.cp,3);assert.deepEqual(d,run(id,60));assert.deepEqual(d,run(id,120));
 const stops=[false,true].map(rain=>{let q=make(id,'time',{rain});q.v=100/3.6;for(let j=0;j<600&&q.v>0;j++)step(q,{brake:1});assert.equal(q.v,0);return q.s});
 assert(stops[1]>stops[0]);console.log(id,d.time,d.damage,stops);
 let q=run(id,60,'endless');assert(q.cars.length<=8);assert(!q.done);assert(Number.isFinite(q.v));
 for(let mode of ['drag','race','drift'])assert(run(id,60,mode).done);
}
let q=make('sports','endless');q.v=42;q.cars.push({id:'suv',x:q.x,s:5,v:12,target:12});
step(q,{gas:1});assert(q.damage>0&&q.v<40&&q.cars[0].s>q.s);
console.log('simulation checks passed');
