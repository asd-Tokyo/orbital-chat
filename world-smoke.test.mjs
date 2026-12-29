import assert from 'node:assert/strict';
import {PLAZA_CELLS,PLAZA_PORTALS,FACILITIES,ROOM_OBSTACLES,canWalk,moveWalk,returnSpawn,groundHeight,themedGeometry,exteriorCell,lineClear,plazaGeometry} from './station-world.mjs';
const seen=new Set(['0,2']),todo=['0,2'];
while(todo.length){const [x,z]=todo.shift().split(',').map(Number);for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){const k=(x+dx)+','+(z+dz);if(PLAZA_CELLS.has(k)&&!seen.has(k)){seen.add(k);todo.push(k)}}}
assert.equal(seen.size,PLAZA_CELLS.size);
assert.equal(PLAZA_PORTALS.length,6);
for(const p of PLAZA_PORTALS){assert(canWalk('plaza',p.x,p.z));const a=returnSpawn(p.target);assert(canWalk('plaza',a.x,a.z));assert(lineClear('plaza',p,a))}
for(const f of FACILITIES){assert(!canWalk('plaza',f.x,f.z));assert(!lineClear('plaza',f.door,{x:f.x+(f.x>0?4:-4),z:f.z}))}
assert(exteriorCell(0,-40));assert(!exteriorCell(0,0));assert(canWalk('plaza',-40,-48));assert(!canWalk('plaza',-42.2,-48));assert(!canWalk('plaza',15,10));assert(!lineClear('plaza',{x:8,z:8},{x:18,z:18}));
let seed=482;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
for(const [room,start] of [['plaza',{x:0,z:-50}],...Array.from({length:6},(_,i)=>['room'+(i+1),{x:0,z:5}])]){let pos=start;for(let i=0;i<20000;i++){pos=moveWalk(room,pos.x,pos.z,(rnd()-.5)*.4,(rnd()-.5)*.4);assert(canWalk(room,pos.x,pos.z))}}
let count=0;const labels=[],f=()=>count++;plazaGeometry({face:f,plane:f,quad:f,box:f,labels,prism:f});assert(count>300&&count<2500);assert(labels.some(l=>l.text==='OUTER WALK'));
assert.equal(groundHeight('plaza',0,-1.5),.36);assert(Math.abs(groundHeight('plaza',0,-13)-.9)<1e-8);assert.equal(groundHeight('plaza',0,-16),0);
let prev=groundHeight('plaza',0,-9.8),peak=0;for(let z=-9.8;z>=-16.2;z-=.05){const h=groundHeight('plaza',0,z);assert(Math.abs(h-prev)<=.151);assert(canWalk('plaza',0,z));peak=Math.max(peak,h);prev=h}assert(Math.abs(peak-.9)<1e-8);
assert.equal(groundHeight('room2',0,-6),.45);assert.equal(groundHeight('room2',0,-5.2),.30);assert.equal(groundHeight('room2',0,-4.8),.15);
for(let i=1;i<=6;i++){const room='room'+i;assert.equal(groundHeight(room,0,5),0);let calls=0;const f=()=>calls++;themedGeometry(room,'#aaa',{face:f,plane:f,quad:f,box:f,labels:[],prism:f});assert(calls>80&&calls<1400);for(const b of ROOM_OBSTACLES[room])assert(!canWalk(room,b.x,b.z))}
console.log('World v7 PASS:',seen.size,'all connected floor tiles / six safe facilities and portals / 140000 collision steps /',count,'geometry calls / exterior path and stairs / six individual room obstacle maps');
