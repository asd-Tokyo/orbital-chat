import assert from 'node:assert/strict';
import {PLAZA_CELLS, PLAZA_PORTALS, canWalk, moveWalk, returnSpawn, exteriorCell, lineClear, plazaGeometry} from './station-world.mjs';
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
