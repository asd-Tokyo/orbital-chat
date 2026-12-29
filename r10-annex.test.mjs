import assert from 'node:assert/strict';
import {ROOMS,ANNEX_ROOMS,childrenOf,isRoomId} from './room-model.mjs';
import {roomPortals,roomArrival,canWalk,moveWalk,portalSpawn,groundHeight} from './station-world.mjs';
let cells=0, moves=0;assert.equal(ROOMS.length,19);assert.equal(ANNEX_ROOMS.length,12);
for(const r of ANNEX_ROOMS){
 const door=roomPortals(r.parent).find(d=>d.target===r.id);assert(door);assert.equal(roomPortals(r.id)[0].target,r.parent);
 const start=roomArrival(r.id,'annex',r.parent),back=roomArrival(r.parent,'annex-return',r.id);
 assert(canWalk(r.id,start.x,start.z));assert(canWalk(r.parent,back.x,back.z));assert.deepEqual(back,portalSpawn(door,3.1));
 const steps=[];for(let ix=-17;ix<=17;ix++)for(let iz=-17;iz<=17;iz++)if(canWalk(r.id,ix/2,iz/2))steps.push(ix+','+iz);
 const valid=new Set(steps),seed='0,12',seen=new Set([seed]),queue=[seed];assert(valid.has(seed));
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i].split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=(x+dx)+','+(z+dz);if(valid.has(k)&&!seen.has(k)){seen.add(k);queue.push(k)}}}
 assert.equal(seen.size,valid.size,r.id+' connected walkable grid');cells+=valid.size;
 let p=start,seedNum=1;for(let i=0;i<10000;i++){seedNum=(Math.imul(seedNum,1664525)+1013904223)>>>0;const angle=seedNum/2**32*Math.PI*2,n=moveWalk(r.id,p.x,p.z,Math.cos(angle)*.2,Math.sin(angle)*.2);assert(canWalk(r.id,n.x,n.z));assert.equal(groundHeight(r.id,n.x,n.z),0);p=n;moves++}
}
for(const r of ROOMS)assert(isRoomId(r.id));assert(!isRoomId('room1c'));assert(!isRoomId('room7'));
console.log('r10 annex reachability PASS:',cells,'half-meter walkable cells',moves,'random collision moves, 12 safe parent round trips.');
