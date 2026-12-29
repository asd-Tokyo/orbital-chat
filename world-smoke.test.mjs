import assert from 'node:assert/strict';
import {PLAZA_CELLS, PLAZA_PORTALS, canWalk, moveWalk, returnSpawn, groundHeight, themedGeometry, exteriorCell, lineClear, plazaGeometry} from './station-world.mjs';
const seen=new Set(['0,2']),todo=['0,2'];
while(todo.length){const [x,z]=todo.shift().split(',').map(Number);for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){const k=(x+dx)+','+(z+dz);if(PLAZA_CELLS.has(k)&&!seen.has(k)){seen.add(k);todo.push(k)}}}
assert.equal(seen.size,PLAZA_CELLS.size);
assert.equal(PLAZA_PORTALS.length,6);
for(const p of PLAZA_PORTALS){assert(canWalk('plaza',p.x,p.z));const a=returnSpawn(p.target);assert(canWalk('plaza',a.x,a.z));assert(lineClear('plaza',p,a))}
assert(exteriorCell(20,30));assert(!exteriorCell(0,0));assert(!canWalk('plaza',20,32.2));assert(!canWalk('plaza',15,10));assert(!lineClear('plaza',{x:8,z:8},{x:18,z:18}));
let pos={x:0,z:3};let seed=482;
const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
for(let i=0;i<100000;i++){pos=moveWalk('plaza',pos.x,pos.z,(rnd()-.5)*.4,(rnd()-.5)*.4);assert(canWalk('plaza',pos.x,pos.z))}
let count=0;const labels=[];const f=()=>count++;
plazaGeometry({face:f,plane:f,quad:f,box:f,labels});assert(count>800&&count<3000);assert(labels.some(l=>l.text==='EXTERIOR SERVICE WALK'));
console.log('World PASS:',seen.size,'connected tiles / six portals / 100000 collision steps /',count,'geometry calls / exterior path');

assert.equal(groundHeight('plaza',0,-1.5),.36);assert(Math.abs(groundHeight('plaza',0,-13)-.9)<1e-8);assert.equal(groundHeight('plaza',0,-16),0);
let prev=groundHeight('plaza',0,-9.8),peak=0;
for(let z=-9.8;z>=-16.2;z-=.05){const h=groundHeight('plaza',0,z);assert(Math.abs(h-prev)<=.151);assert(canWalk('plaza',0,z));peak=Math.max(peak,h);prev=h}
assert(Math.abs(peak-.9)<1e-8);
for(const x of [-13,13])for(let z=-3.5;z<=3.5;z+=.2){assert(canWalk('plaza',x,z));assert.equal(groundHeight('plaza',x,z),0)}
for(let i=1;i<=6;i++){const room='room'+i;assert.equal(groundHeight(room,0,5),0);let calls=0;const f=()=>calls++;themedGeometry(room,'#aaa',{face:f,plane:f,quad:f,box:f,labels:[],prism:f});assert(calls>80&&calls<1400)}
console.log('Elevation PASS: deterministic 3-step dais, .15m stair progression (peak .9m), flat alternate bridge, six independently built rooms.');
