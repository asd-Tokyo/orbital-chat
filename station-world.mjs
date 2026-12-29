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
// Deterministic elevation follows x/z; no new network field.
export function groundHeight(room,x,z){
 if(room!=='plaza')return 0;
 const r=Math.hypot(x,z+1.5);
 if(r<4)return .36;if(r<4.4)return .24;if(r<4.8)return .12;
 if(Math.abs(x)<4&&z<-10&&z>-16){const d=Math.min(-10-z,z+16);return Math.min(6,Math.floor(d*2)+1)*.15}
 return 0;
}
export function moveWalk(room,x,z,dx,dz){if(canWalk(room,x+dx,z+dz))return{x:x+dx,z:z+dz}; if(canWalk(room,x+dx,z))x+=dx;if(canWalk(room,x,z+dz))z+=dz;return{x,z}}
export function returnSpawn(old){const d=PLAZA_PORTALS.find(p=>p.target===old);return d?{x:d.x+(d.rot===Math.PI/2?-2:d.rot===-Math.PI/2?2:0),z:d.z+(d.rot===0?2:0),yaw:d.rot===0?Math.PI:d.rot===Math.PI/2?-Math.PI/2:Math.PI/2}:{x:0,z:5.5,yaw:0}}
export function lineClear(room,a,b){if(room!=='plaza')return true;const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.6);for(let i=1;i<n;i++)if(!plazaCell(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
export function plazaGeometry({face,plane,quad,box,labels}){
const shade=['#64727d','#7b8790'],walls=['#4e5c6c','#3e4d5e'],boundaries=[[-2,0,0,1,-Math.PI/2],[2,0,2,1,Math.PI/2],[0,-2,1,0,0],[0,2,1,2,Math.PI]];
for(const key of PLAZA_CELLS){const [x,z]=key.split(',').map(Number),out=exteriorCell(x+.5,z+.5),alt=Math.abs((x+z)/2)%2;
  plane(x,z,x+2,z+2,0,out?(alt?'#536d7b':'#405764'):shade[alt]);
  if(!out)plane(x,z,x+2,z+2,4.6,alt?'#596874':'#687786');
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
    }else{quad(wx,0,wz,2,4.6,rot,walls[alt]);const nx=rot===Math.PI/2?-1:rot===-Math.PI/2?1:0,nz=rot===0?1:rot===Math.PI?-1:0;for(let y=.45;y<4.5;y+=.7)quad(wx+nx*.025,y,wz+nz*.025,1.95,.035,rot,'#223346','#2b3d50');quad(wx+nx*.04,.27,wz+nz*.04,1.9,.09,rot,'#76a9af','#405b6b')}

  }
  if(!out&&alt){plane(x+.38,z+.66,x+1.62,z+1.34,4.57,'#263646');plane(x+.49,z+.76,x+1.51,z+1.24,4.55,'#c1dce2')}
}
// Three circular walkable steps and an illuminated original dock.
for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16,pt=(r,y,t)=>[Math.cos(t)*r,y,-1.5+Math.sin(t)*r];
 for(const [r1,r2,y] of [[4.8,4.4,.12],[4.4,4,.24]]){face([pt(r1,y,a),pt(r1,y,b),pt(r2,y,b),pt(r2,y,a)],i%2?'#8d9da8':'#6f8491','#33475c');face([pt(r1,y-.12,a),pt(r1,y-.12,b),pt(r1,y,b),pt(r1,y,a)],'#465e72','#1b3044')}
 face([pt(4,.24,a),pt(4,.24,b),pt(4,.36,b),pt(4,.36,a)],'#566c7d','#26394c');
 face([[0,.36,-1.5],pt(4,.36,a),pt(4,.36,b)],'#657b89','#657b89');
 face([pt(3.45,.365,a),pt(3.45,.365,b),pt(3.7,.365,b),pt(3.7,.365,a)],i%2?'#8ee9df':'#47aaba','#4c8993');
}
for(let i=0;i<12;i++){const z=-10-(i+1)*.5,h=groundHeight('plaza',0,z+.25),prev=groundHeight('plaza',0,z+.75);plane(-4,z,4,z+.5,h,'#8897a0');if(h!==prev)quad(0,Math.min(h,prev),z+.5,8,Math.abs(h-prev),0,'#37495a','#42566d');plane(-3.95,z+.40,3.95,z+.46,h+.005,'#d5c17c')}
for(const x of [-3.86,3.86])for(let i=0;i<12;i++){const z=-10-(i+.5)*.5,h=groundHeight('plaza',0,z);box(x,h,z,.11,.75,.11,['#8399a6','#485e71','#d6e3e3']);box(x,h+.72,z,.12,.1,.51,['#91aab4','#6d8591','#cedde0'])}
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

export function themedGeometry(room,accent,{face,plane,quad,box,labels,prism}){
 const style={
 room1:{floor:['#d4ac8a','#8fc5bd'],wall:['#eedfbd','#b9cdd1'],ceil:['#e6e3d2','#d6d5c4'],edge:'#8ca8b7'},
 room2:{floor:['#51485e','#3e374d'],wall:['#665b73','#463e58'],ceil:['#352e45','#473a55'],edge:'#9d82ad'},
 room3:{floor:['#324757','#43566a'],wall:['#43556b','#57677b'],ceil:['#314259','#394b60'],edge:'#7e9fb5'},
 room4:{floor:['#b9dbe5','#d5e8e9'],wall:['#98bacd','#b8d6de'],ceil:['#adcfdf','#cde3ec'],edge:'#eaf4e8'},
 room5:{floor:['#3f644c','#56795b'],wall:['#2a4c48','#375c52'],ceil:['#203b4c','#2b4250'],edge:'#9dbf9b'},
 room6:{floor:['#405c72','#527184'],wall:['#69889a','#536e84'],ceil:['#35475c','#52677a'],edge:'#b0d5da'}
 }[room];
 const open=room==='room4'||room==='room5';
 const arch=(x,z,r,h)=>{const p=(r,t)=>[x+r*Math.cos(t),h+r*.33*Math.sin(t),z];for(let i=0;i<16;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16;face([p(r,a),p(r,b),p(r-.27,b),p(r-.27,a)],i%2?'#9889ad':'#887897','#4b405b')}};
 for(let x=-12;x<12;x+=3)for(let z=-11;z<10;z+=3){const i=((x+12+z+11)/3)%2;plane(x,z,x+3,Math.min(z+3,10),0,style.floor[i]);if(!open)plane(x,z,x+3,Math.min(z+3,10),4.6,style.ceil[i])}
 for(let z=-11;z<10;z+=3){const zz=z+1.5,w=Math.min(3,10-z),i=Math.round((z+11)/3)%2;for(const x of [-12,12]){const rot=x<0?-Math.PI/2:Math.PI/2,inside=x<0?.05:-.05;quad(x,0,zz,w,open?.8:4.6,rot,style.wall[i],style.edge);if(open){quad(x+inside,.8,zz,w,.12,rot,style.edge);if(z%6===-5)box(x+inside,.9,zz,.18,.7,.18,[style.wall[i],style.wall[1-i],style.edge])}else{quad(x+inside,.4,zz,w,.12,rot,style.edge);quad(x+inside,3.8,zz,w,.07,rot,style.edge)}}}
 for(let x=-12;x<12;x+=3){const xx=x+1.5,i=Math.round((x+12)/3)%2;quad(xx,0,10,3,open?1.2:4.6,Math.PI,style.wall[i],style.edge);if(!open)plane(x+.5,7.4,x+2.5,9.5,4.57,'#c5dfe2')}
 const windows=(width,h=.85,top=4.4)=>{quad(0,0,-11,width,h,0,style.wall[0]);quad(0,top,-11,width,4.6-top,0,style.wall[1]);for(const x of [-width/2,width/2])quad(x,.85,-11,.22,3.7,0,style.edge);for(let x=-width/2+3;x<width/2;x+=3)quad(x,h,-10.94,.12,top-h,0,style.edge);if(width<24)for(const side of [-1,1])quad(side*(width/2+(24-width)/4),0,-11,(24-width)/2,4.6,0,style.wall[0])};
 const orb=(x,y,z,r,col1,col2,n=32)=>{for(let i=0;i<n;i++){const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;face([[x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],[x+r*Math.cos(b),y+r*Math.sin(b),z]],i%3?col1:col2,col1)}};
 if(room==='room1'){
  for(let i=0;i<8;i++){const x=-10.5+i*3;quad(x,0,-11,3,4.6,0,style.wall[i%2],style.edge);quad(x,.55,-10.94,2.5,3.1,0,['#e9a5a2','#98c8bf','#efc67b','#9aafd1'][i%4],'#8fa5b1')}
  for(const x of [-9,9])for(const z of [-7,-1,5]){box(x,0,z,.58,4.6,.58,['#c7b39d','#9baeb3','#eff1df']);box(x-.01,0,z,2.5,.43,1.4,['#cf9f88','#a8bdaf','#d9ceaa'])}
  for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;face([[4.8*Math.cos(a),.01,-1.5+4.8*Math.sin(a)],[4.8*Math.cos(b),.01,-1.5+4.8*Math.sin(b)],[4.2*Math.cos(b),.01,-1.5+4.2*Math.sin(b)],[4.2*Math.cos(a),.01,-1.5+4.2*Math.sin(a)]],i%2?'#f7e3b7':'#e3ada8','#d3c3b2')}
  for(const z of [-7,-2,3])for(const x of [-4,0,4])plane(x-.95,z-.7,x+.95,z+.7,4.55,'#fff0cf');
 }
 if(room==='room2'){
  quad(0,0,-11,24,4.6,0,'#514760','#8b799f');
  for(const x of [-9,9])for(const z of [-8,-2,4])box(x,0,z,.7,4.5,.7,['#50445f','#6b5b7c','#a18db5']);
  for(const z of [-8,-3,2,7])arch(0,z,8,1.6);
  for(let i=0;i<12;i++){const x=-5.5+i,h=2.2+1.2*Math.cos(x/6*Math.PI/2);quad(x,.55,-10.8,.89,h,0,['#75539b','#aa7666','#4b84ab','#7a719c'][i%4],'#3a304f')}
  orb(0,3.4,-10.75,.85,'#bca8cc','#c9ae82',24);for(const x of [-8,8])box(x,0,-6,2.5,.45,1.3,['#443750','#59435f','#886d93']);
 }
 if(room==='room3'){
  windows(18,.9,4.3);orb(-6,2.5,-22,3.3,'#a5b3c4','#8296b0');
  for(const x of [-9,9])for(const z of [-6,0,6]){box(x,0,z,2.7,.45,2.1,['#35495e','#4c6277','#728da1']);box(x,.45,z-.75,2.7,.7,.3,['#45576d','#5c7288','#8da5b8'])}
  for(let x=-9;x<=9;x+=6)plane(x-1.8,-.16,x+1.8,.16,4.56,'#91bac9');
 }
 if(room==='room4'){
  quad(0,0,-11,24,.68,0,'#81a6b9','#d5e9ed');quad(0,.68,-11,24,.1,0,'#e1f0f0');
  for(let i=0;i<12;i++){const x=-31+i*5.2,z=-26-(i%3)*8,y=.6+(i%4)*1.4;for(let j=0;j<5;j++)orb(x+j*1.3,y+(j%2)*.28,z,1.15+(j%3)*.2,'#f0f6ed','#d5e7ee',12)}
  for(const x of [-9,9]){box(x,0,-6,2.9,.32,3.4,['#90aebd','#b3d0d9','#edf5ef']);box(x,.32,-7.3,2.9,.65,.25,['#a6c5ce','#c5e0e3','#f1f7ef'])}
  for(let z=-8;z<7;z+=2)plane(-.13,z,.13,z+.9,.013,'#eef7f1');
 }
 if(room==='room5'){
  quad(0,0,-11,24,.65,0,'#415d52','#9abc9e');quad(0,.65,-11,24,.09,0,'#8ba88c');
  for(let i=0;i<16;i++){const x=-15+i*2,z=-13-(i%3)*3,h=3.5+i%4*.7;box(x,0,z,.25,h,.25,['#624f43','#7d634b','#ad997c']);for(let k=0;k<3;k++)prism(x,z,1.35-k*.3,1.6+k*.75,h*.32,7,['#294c49','#3b6050','#4c6f58'])}
  plane(-5.7,-7.6,5.7,1.2,.012,'#708875');plane(-5.1,-7,5.1,.6,.019,'#367884');plane(-4.8,-6.7,4.8,.3,.023,'#438a91');
  for(let i=0;i<10;i++){const x=-4+i*.88,z=-5.8+i*1.72%5,c=i%2?'#e6ac70':'#f0e2c4';face([[x-.36,.031,z],[x,.031,z-.18],[x+.45,.031,z],[x,.031,z+.18]],c,'#946958');face([[x-.34,.032,z],[x-.65,.032,z-.2],[x-.65,.032,z+.2]],c,'#946958')}
  for(const x of [-8,8])for(const z of [-6,1,7]){box(x,0,z,.6,.75,.6,['#40534d','#69796a','#a1b49a']);box(x,.75,z,.45,.36,.45,['#a2bc9b','#d3dcb0','#e0e0bd']);box(x,1.11,z,.65,.12,.65,['#587369','#7a9480','#adbdab'])}
 }
 if(room==='room6'){
  windows(24,.65,4.5);orb(1.4,3.2,-29,7,'#477aaa','#6796be',48);
  for(let i=0;i<7;i++){const x=-3.5+i*1.4,y=2.2+i*1.6%3.2,r=.65+i%3*.2;orb(x,y,-28.9,r,'#608f75','#85aa84',8)}
  for(const [x,y,w] of [[-3,4.2,2.8],[2,1.2,2.5],[4.1,5.1,1.5]])quad(x,y,-28.8,w,.18,0,'#d6e3e5','#a8c5d4');
  for(const x of [-8,8]){box(x,0,-4.7,3.2,.45,1.8,['#244c68','#325d77','#80aebc']);box(x,.45,-5.2,3.2,.58,.45,['#305976','#50768f','#6fc4db'])}
 }
 labels.push({x:0,y:open?1.15:4.2,z:-10.75,text:room==='room1'?'JOY ATRIUM':room==='room2'?'NOCTURNE HALL':room==='room3'?'QUIET CHAMBER':room==='room4'?'CLOUD DECK':room==='room5'?'KOI GARDEN':'EARTH VIEW',color:accent,max:30})
}
