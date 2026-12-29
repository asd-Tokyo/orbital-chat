// World plan is shared by geometry, movement, portals and mini-map.
export const PLAZA_CELLS = new Set();
const tile=(x,z)=>x+','+z;
function rect(x0,z0,x1,z1){for(let x=x0;x<x1;x+=2)for(let z=z0;z<z1;z+=2)PLAZA_CELLS.add(tile(x,z))}
rect(-12,-10,12,10); // central hall
rect(-22,-22,22,-16); rect(-22,16,22,22);
rect(-22,-16,-16,16); rect(16,-16,22,16);
rect(-4,-16,4,-10); rect(-4,10,4,16); rect(-16,-4,-12,4); rect(12,-4,16,4);
rect(18,22,22,28); rect(-8,28,22,32); // exterior service path, continuous and bounded
export const PLAZA_PORTALS=[
{x:-14,z:-21.4,rot:0,target:'room1'},{x:0,z:-21.4,rot:0,target:'room2'},
{x:14,z:-21.4,rot:0,target:'room3'},{x:21.4,z:-7,rot:Math.PI/2,target:'room4'},
{x:21.4,z:8,rot:Math.PI/2,target:'room5'},{x:-21.4,z:0,rot:-Math.PI/2,target:'room6'}];
export function roomPortals(room){return room==='plaza'?PLAZA_PORTALS:[{x:0,z:9,rot:Math.PI,target:'plaza'}]}
export function plazaCell(x,z){return PLAZA_CELLS.has(tile(Math.floor(x/2)*2,Math.floor(z/2)*2))}
export function exteriorCell(x,z){return plazaCell(x,z)&&z>=22}
export function canWalk(room,x,z,r=.23){return room==='plaza'?[[-r,-r],[-r,r],[r,-r],[r,r]].every(([dx,dz])=>plazaCell(x+dx,z+dz)):Math.abs(x)<=10.7&&z>=-9.7&&z<=8.7}
export function moveWalk(room,x,z,dx,dz){if(canWalk(room,x+dx,z+dz))return{x:x+dx,z:z+dz}; if(canWalk(room,x+dx,z))x+=dx;if(canWalk(room,x,z+dz))z+=dz;return{x,z}}
export function returnSpawn(old){const d=PLAZA_PORTALS.find(p=>p.target===old);return d?{x:d.x+(d.rot===Math.PI/2?-2:d.rot===-Math.PI/2?2:0),z:d.z+(d.rot===0?2:0),yaw:d.rot===0?Math.PI:d.rot===Math.PI/2?-Math.PI/2:Math.PI/2}:{x:0,z:3,yaw:0}}
export function lineClear(room,a,b){if(room!=='plaza')return true;const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.6);for(let i=1;i<n;i++)if(!plazaCell(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
export function plazaGeometry({face,plane,quad,box,labels}){
const shade=['#657a88','#81919c'],walls=['#788f9b','#607988'],boundaries=[[-2,0,0,1,-Math.PI/2],[2,0,2,1,Math.PI/2],[0,-2,1,0,0],[0,2,1,2,Math.PI]];
for(const key of PLAZA_CELLS){const [x,z]=key.split(',').map(Number),out=exteriorCell(x+.5,z+.5),alt=Math.abs((x+z)/2)%2;
  plane(x,z,x+2,z+2,0,out?(alt?'#536d7b':'#405764'):shade[alt]);
  if(!out)plane(x,z,x+2,z+2,4.6,alt?'#263b4d':'#334d61');
  for(const [dx,dz,ox,oz,rot] of boundaries){if(PLAZA_CELLS.has(tile(x+dx,z+dz)))continue;
    const wx=x+ox,wz=z+oz;
    if(out){quad(wx,0,wz,2,.65,rot,'#657c85','#293e51');quad(wx,.65,wz,2,.08,rot,'#a9e3e5','#477686');continue;}
    const outer=x<=-22||x>=20||z<=-22||z>=20;
    // Open panoramic rectangular glazing: mullions and real exterior geometry beyond the wall.
    if(outer&&!(z>=20&&x>=18)){
      quad(wx,0,wz,2,.85,rot,walls[alt]);quad(wx,3.65,wz,2,.95,rot,walls[alt]);
      quad(wx+.93*Math.cos(rot),.85,wz-.93*Math.sin(rot),.14,2.8,rot,'#91b0c0');
      quad(wx-.93*Math.cos(rot),.85,wz+.93*Math.sin(rot),.14,2.8,rot,'#91b0c0');
      quad(wx,1.05,wz,2,.06,rot,'#769db1');quad(wx,3.52,wz,2,.06,rot,'#769db1');
    }else{quad(wx,0,wz,2,4.6,rot,walls[alt]);quad(wx,.28,wz,2,.09,rot,'#66cdbb','#446572')}

  }
  if(!out&&alt) plane(x+.67,z+.67,x+1.33,z+1.33,4.57,'#cce9eb');
}
labels.push({x:0,y:4,z:-9,text:'ORBITAL / CENTRAL DOCK',color:'#d9ffec',max:30});
labels.push({x:19.8,y:2.6,z:21.8,text:'MAINTENANCE',color:'#9eacaf',max:7});
labels.push({x:0,y:2.4,z:31.8,text:'EXTERIOR SERVICE WALK',color:'#9bd8df',max:15});
for(const z of [24,26,28,30]) plane(18.95,z,19.05,z+1,0.014,'#a4e6b5');
for(let x=-6;x<18;x+=3) plane(x,29.95,x+1,30.05,.014,'#a4e6b5');
// Original geometric external station: high-contrast hull, truss and solar arrays.
for(const side of [-1,1]){
 const z=side===-1?-37:40;
 box(0,-1,z,26,5,6,['#7c95aa','#47627d','#c0d1d6']);
 box(0,1,z+side*3,39,.55,.9,['#7193a9','#3d5b73','#bbd7e2']);
 for(const x of [-17,-10,10,17]){
  box(x,1,z,1.2,4.2,1.2,['#89a5b8','#516c86','#d4e7eb']);
  for(let i=0;i<3;i++)box(x,1.2+i*1.1,z-side*3.2,4.1,.88,.14,['#264f90','#355eaa','#80a6db']);
 }
 for(const x of [-9,-3,3,9])box(x,1.5,z-side*3.14,2.5,1.3,.12,['#143b58','#2a536e','#86b6cb']);
}
for(const x of [-37,37]){box(x,-.5,-4,6,5,18,['#668297','#476078','#adc4d1']);box(x,2,-4,9,.5,25,['#89aeb9','#577589','#d0e4e8']);for(let z=-13;z<=13;z+=5)box(x+(x<0?3.1:-3.1),.8,z,.12,1.8,2.7,['#24518e','#4272ac','#9cbfc9']);}
}
