import assert from 'node:assert/strict';
import {LIMIT,ISLANDS,START,PORTRAITS,canWalk,moveWalk,visiblePortrait,buildGallery} from './gallery-layout.mjs';
import {AVATARS} from './avatars.mjs';
assert.equal(PORTRAITS.length,AVATARS.length);assert.equal(new Set(PORTRAITS.map(p=>p.id)).size,AVATARS.length);assert(canWalk(START.x,START.z));
const entryRow=PORTRAITS.filter(p=>p.z===2.06&&p.nz===1).sort((a,b)=>a.x-b.x);assert.deepEqual(entryRow.map(p=>p.id),[15,16,20]);assert(entryRow.every(p=>visiblePortrait(START,p)));assert.deepEqual([...PORTRAITS.map(p=>p.id)].sort((a,b)=>a-b),Array.from({length:AVATARS.length},(_,i)=>i));
for(const p of PORTRAITS){const approach={x:p.x+p.nx*1.6,z:p.z+p.nz*1.6};assert(canWalk(approach.x,approach.z), 'valid approach ID '+p.id);assert(visiblePortrait(approach,p),'visible approach ID '+p.id);assert(!visiblePortrait({x:p.x-p.nx,z:p.z-p.nz},p),'back of frame cannot select '+p.id)}
const key=(x,z)=>x+','+z,visited=new Set(),queue=[[0,10]];visited.add(key(0,10));
for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [a,b] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const p=moveWalk(x,z,a,b),k=key(x+a,z+b);if(Math.abs(p.x-x-a)<1e-6&&Math.abs(p.z-z-b)<1e-6&&!visited.has(k)){visited.add(k);queue.push([x+a,z+b])}}}
for(const p of PORTRAITS){const x=Math.round((p.x+p.nx*1.6)*2)/2,z=Math.round((p.z+p.nz*1.6)*2)/2;assert(visited.has(key(x,z)),'reachable portrait '+p.id)}
let state={...START},seed=1;for(let i=0;i<100000;i++){seed=(seed*1664525+1013904223)>>>0;const dx=(seed/2**32-.5)*.4;seed=(seed*1664525+1013904223)>>>0;const dz=(seed/2**32-.5)*.4;state=moveWalk(state.x,state.z,dx,dz);assert(canWalk(state.x,state.z))}
let calls=0;buildGallery({face(){calls++},floor(){calls++},wall(){calls++}});assert(calls>1000);console.log('Gallery layout PASS: '+AVATARS.length+' reachable facing portraits, '+visited.size+' walkable half-meter positions, 100000 collision steps, '+calls+' geometry primitives.');

