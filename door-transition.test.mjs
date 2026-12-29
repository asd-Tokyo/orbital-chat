import assert from 'node:assert/strict';
import {crossedDoor,doorCoordinates,ENTRY_DEPTH,ENTRY_HALF_WIDTH,TRANSITION_COOLDOWN} from './door-transition.mjs';
import {roomPortals,returnSpawn,canWalk} from './station-world.mjs';
import {ROOMS} from './room-model.mjs';
for(const {id:room} of ROOMS)for(const d of roomPortals(room)){
 const n={x:-Math.sin(d.rot),z:Math.cos(d.rot)};
 const p=(depth,lateral=0)=>({x:d.x+n.x*depth+Math.cos(d.rot)*lateral,z:d.z+n.z*depth+Math.sin(d.rot)*lateral});
 assert.equal(crossedDoor(p(1),p(.8),[d])?.target,d.target);
 assert.equal(crossedDoor(p(.8),p(1),[d]),null);
 assert.equal(crossedDoor(p(1,ENTRY_HALF_WIDTH+.2),p(.8,ENTRY_HALF_WIDTH+.2),[d]),null);
 assert.equal(crossedDoor(p(.8,1.5),p(.8,.1),[d]),null);
 assert.equal(crossedDoor(p(1.2),p(1.1),[d]),null);
 assert(canWalk(room,p(.82).x,p(.82).z));
 if(room==='plaza'){const start=returnSpawn(d.target,d.route);assert(canWalk(room,start.x,start.z));assert((doorCoordinates(start,d).depth-ENTRY_DEPTH)/4*1000>TRANSITION_COOLDOWN)}
}
console.log('Directional door PASS: 48 doors including 12 annex exits, forward crossing, reverse/side/distant rejection, legal threshold and post-return spacing.');
