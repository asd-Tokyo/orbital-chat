import assert from 'node:assert/strict';
import {PLAZA_CELLS,PLAZA_PORTALS,FACILITIES,ROOM_OBSTACLES,canWalk,moveWalk,returnSpawn,roomPortals,roomArrival,groundHeight,themedGeometry,zoneAt,exteriorCell,lineClear,plazaGeometry} from './station-world.mjs';
// Fine-grid flood-fill tests physical accessibility, including the six diagonal stairs.
const step=.5,key=(x,z)=>Math.round(x/step)+','+Math.round(z/step),valid=new Set();
for(let x=-38;x<=38;x+=step)for(let z=-38;z<=38;z+=step)if(canWalk('plaza',x,z))valid.add(key(x,z));
const seen=new Set([key(0,0)]),queue=[[0,0]];
for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const a=x+dx,b=z+dz,k=key(a,b);if(valid.has(k)&&!seen.has(k)){seen.add(k);queue.push([a,b])}}}
assert.equal(seen.size,valid.size,'all walkable regions connected');
assert.equal(PLAZA_PORTALS.length,12);assert.equal(FACILITIES.length,6);
for(const f of FACILITIES){const direct=PLAZA_PORTALS.find(d=>d.target===f.room&&d.route==='direct'),lower=PLAZA_PORTALS.find(d=>d.target===f.room&&d.route==='lower');assert(Math.abs(Math.atan2(direct.z,direct.x)-Math.atan2(lower.z,lower.x))<1e-8);
 for(const p of [direct,lower]){assert(canWalk('plaza',p.x,p.z));const s=returnSpawn(f.room,p.route);assert(canWalk('plaza',s.x,s.z));assert(lineClear('plaza',s,p));const inRoom=roomArrival(f.room,p.route);assert(canWalk(f.room,inRoom.x,inRoom.z));assert(lineClear(f.room,inRoom,roomPortals(f.room).find(d=>d.route===p.route)));assert.equal(zoneAt(s.x,s.z),p.route==='direct'?'hub':'lower')}
}
for(let i=0;i<6;i++){const a=-Math.PI/2+i*Math.PI/3+Math.PI/6;let previous=groundHeight('plaza',Math.cos(a)*11.8,Math.sin(a)*11.8);for(let r=11.8;r<=23;r+=.05){const x=Math.cos(a)*r,z=Math.sin(a)*r,h=groundHeight('plaza',x,z);assert(canWalk('plaza',x,z));assert(Math.abs(previous-h)<=.151);previous=h}assert.equal(previous,-1.2)}
assert(exteriorCell(35,0));assert(!canWalk('plaza',37.3,0));assert(!lineClear('plaza',{x:0,z:0},{x:0,z:-24}));assert.equal(groundHeight('plaza',0,0),.36);assert.equal(groundHeight('room2',0,-6),.45);
let seed=482;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
for(const [room,start] of [['plaza',{x:0,z:24}],...Array.from({length:6},(_,i)=>['room'+(i+1),{x:0,z:5}])]){let pos=start;for(let i=0;i<20000;i++){pos=moveWalk(room,pos.x,pos.z,(rnd()-.5)*.4,(rnd()-.5)*.4);assert(canWalk(room,pos.x,pos.z))}}
let count=0;const labels=[],f=()=>count++;plazaGeometry({face:f,plane:f,quad:f,box:f,labels,prism:f});assert(count>500&&count<4000);assert(labels.some(l=>l.text==='OUTER WALK'));
for(let i=1;i<=6;i++){const room='room'+i;let calls=0;const f=()=>calls++;themedGeometry(room,'#aaa',{face:f,plane:f,quad:f,box:f,labels:[],prism:f});assert(calls>80&&calls<1400);for(const b of ROOM_OBSTACLES[room])assert(!canWalk(room,b.x,b.z))}
console.log('World v9 PASS:',seen.size,'connected .5m cells /',PLAZA_CELLS.size,'map tiles / 6 direct + 6 scenic doors, 12 safe room returns / 6 stairs .15m step / 140000 collision moves /',count,'geometry calls');
