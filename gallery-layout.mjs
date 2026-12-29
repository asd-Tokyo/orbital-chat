// Independent original gallery plan. Rectangular exhibit islands, glazed observation promenade.
import {AVATARS} from "./avatars.mjs?v=20261229r18";
const BAY_SIZE=20,EXTRA_BAYS=Math.ceil(Math.max(0,AVATARS.length-17)/BAY_SIZE);
export const LIMIT={x:15,z:14,minZ:-14-20*EXTRA_BAYS,maxZ:14};
export const ISLANDS=[{x0:-5,x1:5,z0:-2,z1:2},{x0:-11,x1:-7,z0:-8,z1:-4}];
export const START={x:0,z:10,yaw:0};
const card=(id,x,z,rot,nx,nz)=>({id,x,z,rot,nx,nz});
const BASE=[
 card(0,-3.2,2.06,0,0,1),card(2,0,2.06,0,0,1),card(1,3.2,2.06,0,0,1),
 card(3,-3.2,-2.06,Math.PI,0,-1),card(4,0,-2.06,Math.PI,0,-1),card(5,3.2,-2.06,Math.PI,0,-1),
 card(6,-5.06,0,-Math.PI/2,-1,0),card(7,5.06,0,Math.PI/2,1,0),
 card(8,-9,-3.94,0,0,1),card(9,-9,-8.06,Math.PI,0,-1),card(10,-11.06,-6,-Math.PI/2,-1,0),card(11,-6.94,-6,Math.PI/2,1,0),
 card(12,-14.94,4,Math.PI/2,1,0),card(13,-14.94,8,Math.PI/2,1,0),
 card(14,-8,13.94,Math.PI,0,-1),card(15,0,13.94,Math.PI,0,-1),card(16,8,13.94,Math.PI,0,-1)
];
// New bays extend north. Display positions are stable; the entry row uses the requested three portraits.
const added=[];
for(let bay=0;bay<EXTRA_BAYS;bay++){
 const shift=-20*bay;
 for(const z of [-19.5+shift,-28.5+shift]){
  const a={x0:-6.8,x1:6.8,z0:z-1.8,z1:z+1.8};
  ISLANDS.push(a);
  for(const x of [-4.3,0,4.3])added.push([x,a.z1+.06,0,0,1]);
  for(const x of [-4.3,0,4.3])added.push([x,a.z0-.06,Math.PI,0,-1]);
  added.push([a.x0-.06,z,-Math.PI/2,-1,0],[a.x1+.06,z,Math.PI/2,1,0]);
 }
 for(const z of [-16.5,-21.5,-26.5,-31.5])added.push([-14.94,z+shift,Math.PI/2,1,0]);
}
const FRONT_SWAPS=new Map([[0,15],[15,0],[2,16],[16,2],[1,20],[20,1]]);
export const PORTRAITS=[...BASE,...added.slice(0,Math.max(0,AVATARS.length-BASE.length)).map((p,i)=>card(BASE.length+i,...p))].map(p=>({...p,id:FRONT_SWAPS.get(p.id)??p.id}));
export function canWalk(x,z,r=.3){return Math.abs(x)<=LIMIT.x-r&&z>=LIMIT.minZ+r&&z<=LIMIT.maxZ-r&&!ISLANDS.some(a=>x>a.x0-r&&x<a.x1+r&&z>a.z0-r&&z<a.z1+r)}
export function moveWalk(x,z,dx,dz){const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));for(let i=0;i<n;i++){const a=dx/n,b=dz/n;if(canWalk(x+a,z+b)){x+=a;z+=b}else{if(canWalk(x+a,z))x+=a;if(canWalk(x,z+b))z+=b}}return{x,z}}
function crossesRect(x,z,qx,qz,a){let t0=0,t1=1;for(const [p,d,min,max] of [[x,qx-x,a.x0,a.x1],[z,qz-z,a.z0,a.z1]]){if(Math.abs(d)<1e-9){if(p<min||p>max)return false;continue}const tA=(min-p)/d,tB=(max-p)/d;t0=Math.max(t0,Math.min(tA,tB));t1=Math.min(t1,Math.max(tA,tB));if(t0>t1)return false}return t0<.999&&t1>.001}
export function visiblePortrait(state,f){return (state.x-f.x)*f.nx+(state.z-f.z)*f.nz>.09&&!ISLANDS.some(a=>crossesRect(state.x,state.z,f.x,f.z,a))}
export function buildGallery({face,floor,wall}){
 const height=4.8;
 function box(x,z,w,d,y,h,a,b,c){wall(x,y,z-d/2,w,h,0,a);wall(x,y,z+d/2,w,h,Math.PI,a);wall(x-w/2,y,z,d,h,-Math.PI/2,b);wall(x+w/2,y,z,d,h,Math.PI/2,b);floor(x-w/2,z-d/2,x+w/2,z+d/2,y+h,c)}
 for(let x=-15;x<15;x+=3)for(let z=LIMIT.minZ;z<LIMIT.maxZ;z+=2){const alt=(Math.floor((x+15)/3)+Math.floor((z-LIMIT.minZ)/2))%2;floor(x,z,x+3,z+2,0,alt?'#343b40':'#454e50');floor(x+.13,z+.13,x+2.87,z+1.87,.012,alt?'#9a9f8e':'#4e5e60');floor(x,z,x+3,z+2,height,alt?'#59616a':'#69717a');if(alt)floor(x+.65,z+.5,x+2.35,z+1.5,height-.025,'#b7d7d9')}
 for(let x=-15;x<15;x+=3){wall(x+1.5,0,14,3,height,Math.PI,'#c9c3a9');wall(x+1.5,0,13.98,3,.35,Math.PI,'#65554c')}
 for(let z=LIMIT.minZ;z<LIMIT.maxZ;z+=2){wall(-15,0,z+1,2,height,Math.PI/2,'#c0bba8');wall(-14.98,0,z+1,2,.35,Math.PI/2,'#69554b')}
 function glaze(x,z,w,rot){wall(x,0,z,w,.64,rot,'#586675');wall(x,4.0,z,w,.8,rot,'#697881');for(const side of [-1,1])wall(x+side*w*.47*Math.cos(rot),.62,z-side*w*.47*Math.sin(rot),.16,3.4,rot,'#9eb3b9');for(const side of [-1,1]){const a=Math.cos(rot),b=Math.sin(rot),p=side*w*.45;face([[x+p*a,.65,z-p*b],[x+(p-side*.5)*a,.65,z-(p-side*.5)*b],[x+p*a,1.12,z-p*b]],'#90a7af');face([[x+p*a,4,z-p*b],[x+(p-side*.5)*a,4,z-(p-side*.5)*b],[x+p*a,3.53,z-p*b]],'#90a7af')}}
 for(let x=-15;x<15;x+=5)glaze(x+2.5,LIMIT.minZ,5,0);
 for(let z=LIMIT.minZ;z<LIMIT.maxZ;z+=4.6666666667){const width=Math.min(4.6666666667,LIMIT.maxZ-z);if(width>.05)glaze(15,z+width/2,width,-Math.PI/2)}
 for(const [i,a] of ISLANDS.entries()){let x=(a.x0+a.x1)/2,z=(a.z0+a.z1)/2,w=a.x1-a.x0,d=a.z1-a.z0;box(x,z,w,d,0,4.27,i%2?'#c5bda5':'#77564d',i%2?'#a99f89':'#62443f','#a6a29a');for(let xx=a.x0+.2;xx<a.x1;xx+=.7){wall(xx,0,a.z1+.012,.024,4.26,0,i%2?'#b5ac98':'#9a775d');wall(xx,0,a.z0-.012,.024,4.26,Math.PI,i%2?'#b5ac98':'#9a775d')}}
 function sphere(x,y,z,r){const colors=['#6c7f90','#8295a3','#92a8b2','#a6bcc2','#bac9cc'];for(let a=0;a<8;a++)for(let b=0;b<12;b++){const point=(i,j)=>{const t=-Math.PI/2+i*Math.PI/8,p=j*Math.PI/6;return[x+r*Math.cos(t)*Math.cos(p),y+r*Math.sin(t),z+r*Math.cos(t)*Math.sin(p)]};face([point(a,b),point(a+1,b),point(a+1,b+1),point(a,b+1)],a===3||a===4?'#345a77':colors[(b+a)%colors.length],'#63788a')}}
 for(const [x,y,z,r] of [[-10,3,LIMIT.minZ-14,4],[1,4,LIMIT.minZ-18,5],[12,2,LIMIT.minZ-13,3.1],[30,2,-7,4],[29,4,5,4.5]])sphere(x,y,z,r);
 for(let bay=0;bay<EXTRA_BAYS;bay++)sphere(29,3,-23-20*bay,4.6);
 box(0,LIMIT.minZ-16,25,.65,2.2,.65,'#7595a2','#435e73','#b1c1c4');box(29,-1,.6,20,1.6,.6,'#7595a2','#435e73','#b1c1c4');
 for(const x of [-16,-12,12,16])for(let i=0;i<3;i++)box(x,LIMIT.minZ-13,3.1,.18,i*1.25+.2,1.0,'#254b79','#3b6493','#6b98c6')
}



