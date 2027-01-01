import {canWalk,groundHeight} from './station-world.mjs?v=20261230r19';

// カメラだけを動かす。プレイヤーの座標・方向・同期・扉判定には触れない。
export const CAMERA_MODES=['first','rear','front'];
export const CAMERA_LABELS={first:'一人称',rear:'背面',front:'正面'};
export const nextCameraMode=mode=>CAMERA_MODES[(CAMERA_MODES.indexOf(mode)+1)%CAMERA_MODES.length];
const DISTANCE=3.75,STEP=.125,MIN_AVATAR_DISTANCE=2.05;

// プレイヤーから視点までを少しずつ調べ、壁や家具を飛び越えず、安全な位置で止める。
// 部屋の外壁・狭い階段も同じ歩行判定を使い、さらに壁との余裕を確保する。
function cameraDistance(room,x,z,dx,dz){
 let safe=0;
 for(let t=STEP;t<=DISTANCE+.001;t+=STEP){
  const px=x+dx*t,pz=z+dz*t;
  if(!canWalk(room,px,pz))break;
  if([[-.14,-.14],[-.14,.14],[.14,-.14],[.14,.14]].every(([ox,oz])=>canWalk(room,px+ox,pz+oz)))safe=t;
  else if(safe>0)break;
 }
 return safe;
}

export function cameraPose(room,player,mode='first'){
 const {x,z,yaw}=player,ground=groundHeight(room,x,z);
 if(mode==='first'||!CAMERA_MODES.includes(mode))return{x,z,yaw,eye:ground+1.65,pitch:0,self:false,inset:false,distance:0};
 const facing=mode==='rear'?-1:1,dx=Math.sin(yaw)*facing,dz=-Math.cos(yaw)*facing;
 const distance=cameraDistance(room,x,z,dx,dz),cx=x+dx*distance,cz=z+dz*distance;
 const groundHere=groundHeight(room,cx,cz);
 const eye=Math.max(groundHere+1.4,Math.min(ground+2.2,groundHere+3.05));
 // 十分な距離が取れない場合は全身を小窓に収める。壁の向こうを透視しない。
 const inset=distance<MIN_AVATAR_DISTANCE;
 return{x:cx,z:cz,yaw:yaw+(mode==='front'?Math.PI:0),eye:inset?groundHere+1.65:eye,
  pitch:inset?0:Math.min(.55,Math.max(-.18,Math.atan2(eye-ground-.95,distance))),
  self:!inset,inset,distance};
}
