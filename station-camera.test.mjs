import assert from 'node:assert/strict';
import {cameraPose,nextCameraMode,CAMERA_MODES} from './station-camera.mjs';
import {ROOMS} from './room-model.mjs';
import {canWalk,groundHeight} from './station-world.mjs';
import {avatarViewIndex} from './avatar-directions.mjs';
assert.deepEqual(CAMERA_MODES,['first','rear','front']);
assert.equal(nextCameraMode('first'),'rear');assert.equal(nextCameraMode('rear'),'front');assert.equal(nextCameraMode('front'),'first');
const player=Object.freeze({x:0,z:7,yaw:0});
assert.deepEqual(cameraPose('plaza',player),{x:0,z:7,yaw:0,eye:1.65,pitch:0,self:false,inset:false,distance:0});
const rear=cameraPose('plaza',player,'rear'),front=cameraPose('plaza',player,'front');
assert.equal(avatarViewIndex(player.yaw,player.x,player.z,rear.x,rear.z),4);
assert.equal(avatarViewIndex(player.yaw,player.x,player.z,front.x,front.z),0);
assert(rear.self&&front.self);
const wall=cameraPose('plaza',{x:0,z:11.4,yaw:0},'rear');
assert(wall.inset&&wall.distance<.5);
const obstacle=cameraPose('room3',{x:-7.4,z:-4,yaw:-Math.PI/2},'front');
assert(obstacle.inset&&obstacle.distance<.5);
let cases=0,insets=0,full=0,badView=0;
for(const r of ROOMS)for(let x=-36;x<=36;x+=1.4)for(let z=-36;z<=36;z+=1.4){
 if(!canWalk(r.id,x,z))continue;
 for(let i=0;i<8;i++)for(const mode of ['rear','front']){
  const a=i*Math.PI/4,p=Object.freeze({x,z,yaw:a}),q=cameraPose(r.id,p,mode);
  assert(q.distance>=0&&q.distance<=3.75, 'bounded range');assert(Number.isFinite(q.eye+q.pitch+q.yaw));
  assert(canWalk(r.id,q.x,q.z),'camera stays inside: '+r.id);
  assert.equal(q.inset,!q.self,'exactly one representation');
  for(let t=.125;t<=q.distance+.001;t+=.125){
   const u=t/q.distance;assert(canWalk(r.id,x+(q.x-x)*u,z+(q.z-z)*u),'camera traverses only walkable geometry');
  }
  if(q.distance>.01){assert.equal(avatarViewIndex(a,x,z,q.x,q.z),mode==='rear'?4:0)}
  if(q.inset)insets++;else{
   full++;
   // Projection at the player's feet; the full billboard must fit vertically.
   const dx=x-q.x,dz=z-q.z,dy=groundHeight(r.id,x,z)-q.eye;
   const depth=dx*Math.sin(q.yaw)-dz*Math.cos(q.yaw);
   const y=dy*Math.cos(q.pitch)+depth*Math.sin(q.pitch);
   const d=depth*Math.cos(q.pitch)-dy*Math.sin(q.pitch);
   const bottom=.46-y*.92/d,top=bottom-.92*1.6/d*.93;
   if(top<0||bottom>1)badView++;
  }
  cases++;
 }
}
assert.equal(badView,0,'full avatar visible in projection');
console.log('Camera geometry PASS: '+cases+' sampled pose cases across '+ROOMS.length+' rooms; '+full+' full-body and '+insets+' near-wall insets, actor orientation, unobstructed camera path, and first-person identity.');
