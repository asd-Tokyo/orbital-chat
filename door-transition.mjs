// Walk-through door geometry. The normal points toward the walkable approach;
// lateral offset is measured across the frame, independent of camera direction.
export const ENTRY_DEPTH=.88,ENTRY_HALF_WIDTH=.96,TRANSITION_COOLDOWN=400;
export function doorCoordinates(p,door){
 const nx=door.rot===0||door.rot===Math.PI?0:-Math.sign(door.rot);
 const nz=door.rot===0?1:door.rot===Math.PI?-1:0;
 const x=p.x-door.x,z=p.z-door.z;
 return {depth:x*nx+z*nz,lateral:x*Math.cos(door.rot)-z*Math.sin(door.rot)};
}
export function crossedDoor(before,after,doors){
 if(!before||!after||Math.hypot(after.x-before.x,after.z-before.z)<1e-5)return null;
 for(const d of doors){
  const a=doorCoordinates(before,d),b=doorCoordinates(after,d);
  if(a.depth<=ENTRY_DEPTH||b.depth>ENTRY_DEPTH||b.depth<0||a.depth<=b.depth)continue;
  const t=(a.depth-ENTRY_DEPTH)/(a.depth-b.depth),lateral=a.lateral+(b.lateral-a.lateral)*t;
  if(Math.abs(lateral)<=ENTRY_HALF_WIDTH)return d;
 }return null;
}
