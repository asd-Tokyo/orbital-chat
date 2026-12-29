import {isAnnex,parentOf,childrenOf} from './room-model.mjs?v=20261229r16';
// ORBITAL original architecture: circular indoor hub, six radial door pairs,
// six descending stair passages, lower panoramic orbital corridor and one exterior spur.
const TAU=2*Math.PI,HUB_R=12,RING_IN=20,RING_OUT=28,LOW=-1.2;
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const polar=(r,a,y=0)=>[r*Math.cos(a),y,r*Math.sin(a)];
const angles=Array.from({length:6},(_,i)=>-Math.PI/2+i*Math.PI/3);
const stairs=angles.map(a=>a+Math.PI/6);
function radial(x,z,a){return {along:x*Math.cos(a)+z*Math.sin(a),across:-x*Math.sin(a)+z*Math.cos(a)}}
function stairAt(x,z){return stairs.map(a=>({a,...radial(x,z,a)})).find(q=>q.along>=10.7&&q.along<=21.0&&Math.abs(q.across)<=2.15)}
export function zoneAt(x,z){const r=Math.hypot(x,z);if(r<=HUB_R)return 'hub';if(r>=RING_IN&&r<=RING_OUT)return 'lower';if(x>=26.8&&x<=37&&Math.abs(z)<=2.2)return 'exterior';if(stairAt(x,z))return 'stairs';return 'void'}
export function plazaCell(x,z){return zoneAt(x,z)!=='void'}
export function exteriorCell(x,z){return zoneAt(x,z)==='exterior'}
export const PLAZA_CELLS=new Set();
for(let x=-38;x<38;x+=2)for(let z=-38;z<38;z+=2)if(plazaCell(x+1,z+1))PLAZA_CELLS.add(x+','+z);
const details=[
 ['room1','JOY / CAFÉ','#71d4cb'],['room2','NOCTURNE / THEATRE','#c0a2de'],['room3','QUIET / LIBRARY','#e0b78c'],
 ['room4','SKY PAVILION','#83c9ef'],['room5','KOI GARDEN','#c7d89c'],['room6','EARTH OBSERVATORY','#e8d681']
];
export const FACILITIES=angles.map((a,i)=>({room:details[i][0],label:details[i][1],color:details[i][2],angle:a}));
const ringDoor=(f,r,route)=>({x:r*Math.cos(f.angle),z:r*Math.sin(f.angle),rot:f.angle+Math.PI/2,target:f.room,route});
export const PLAZA_PORTALS=FACILITIES.flatMap(f=>[ringDoor(f,HUB_R-.42,'direct'),ringDoor(f,RING_OUT-.42,'lower')]);
export function roomPortals(room){
 if(room==='plaza')return PLAZA_PORTALS;
 if(isAnnex(room))return [{x:0,z:9,rot:Math.PI,target:parentOf(room),route:'annex-return'}];
 return [{x:0,z:9,rot:Math.PI,target:'plaza',route:'direct'},{x:10.4,z:3,rot:Math.PI/2,target:'plaza',route:'lower'},...childrenOf(room).map((r,i)=>({x:i?6:-6,z:9,rot:Math.PI,target:r.id,route:'annex'}))];
}
const obs=(x,z,w,d,tall=false)=>({x,z,w,d,tall});
const contains=(b,x,z,pad=0)=>Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad;
export const ROOM_OBSTACLES={
 room1:[obs(-5,-2,3.4,3.4),obs(5,-2,3.4,3.4),obs(-7,-7,3.4,2),obs(7,-7,3.4,2)],
 room2:[obs(-8,-.5,2.5,5),obs(8,-.5,2.5,5)],
 room3:[obs(-9,-3,2.3,8,true),obs(9,-3,2.3,8,true),obs(-4,-5,2.6,1.7),obs(4,-5,2.6,1.7)],
 room4:[obs(-9,-6,1.2,1.2,true),obs(9,-6,1.2,1.2,true),obs(-9,5,1.2,1.2,true),obs(9,5,1.2,1.2,true)],
 room5:[obs(0,-3.2,10.5,7.4)],
 room6:[obs(-6,-4,3.5,3.5,true),obs(6,-5,3.2,1.7)],
 room1b:[obs(-6,-3,3.5,3.5),obs(6,-5,3.5,3.5)],room3b:[obs(-6,-3,2.4,2.4,true),obs(6,-3,2.4,2.4,true)],room4a:[obs(-8,-4,2,2),obs(8,-4,2,2)],room4b:[obs(-8,-4,3,3),obs(8,0,3,3)],room5a:[obs(0,-4,8,5)],room5b:[obs(-5,-3,2.5,2.5),obs(5,1,2.5,2.5)]
};
export function canWalk(room,x,z,r=.23){if(room==='plaza')return[[-r,-r],[-r,r],[r,-r],[r,r]].every(([dx,dz])=>plazaCell(x+dx,z+dz));return Math.abs(x)<=(isAnnex(room)?8.7:10.7)&&z>=(isAnnex(room)?-8.7:-9.7)&&z<=8.7&&!(ROOM_OBSTACLES[room]||[]).some(b=>contains(b,x,z,r))}
export function groundHeight(room,x,z){
 if(room==='room2'){if(z<-5.5)return .45;if(z<-5)return .30;if(z<-4.5)return .15;return 0}
 if(room!=='plaza')return 0;
 const r=Math.hypot(x,z);if(r<4)return .36;if(r<4.4)return .24;if(r<4.8)return .12;if(r<=HUB_R)return 0;
 const q=stairAt(x,z);if(q&&q.along<16.1)return -Math.min(8,Math.max(0,Math.floor((q.along-12)*2)+1))*.15;
 return LOW;
}
export function moveWalk(room,x,z,dx,dz){if(canWalk(room,x+dx,z+dz))return{x:x+dx,z:z+dz};if(canWalk(room,x+dx,z))x+=dx;if(canWalk(room,x,z+dz))z+=dz;return{x,z}}
export function portalSpawn(d,depth=2.8){const nx=-Math.sin(d.rot),nz=Math.cos(d.rot);return{x:d.x+nx*depth,z:d.z+nz*depth,yaw:Math.atan2(nx,-nz)}}
export function returnSpawn(old,route='direct'){const d=PLAZA_PORTALS.find(p=>p.target===old&&p.route===route);return d?portalSpawn(d):{x:0,z:7,yaw:0}}
export function roomArrival(room,route='direct',from=null){if(room==='plaza')return{x:0,z:7,yaw:0};const ds=roomPortals(room),entry=route==='annex-return'?ds.find(d=>d.target===from):ds.find(d=>d.route===route);return portalSpawn(entry||ds[0],3.1)}
export function lineClear(room,a,b){const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.45);for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(room==='plaza'?!plazaCell(x,z):(ROOM_OBSTACLES[room]||[]).some(o=>o.tall&&contains(o,x,z)))return false}return true}
export function plazaGeometry({face,plane,quad,box,labels,prism}){
 const N=72,step=TAU/N,wallColors=['#61768b','#526879'],ceilColors=['#9baab2','#8b9da9'];
 const wedge=(r0,r1,a,b,y,c,stroke='#526677')=>face([polar(r0,a,y),polar(r1,a,y),polar(r1,b,y),polar(r0,b,y)],c,stroke);
 const arcWall=(r,a,b,y,h,c,stroke)=>{face([polar(r,a,y),polar(r,b,y),polar(r,b,y+h),polar(r,a,y+h)],c,stroke)};
 const gap=(a,r)=>stairs.some(t=>Math.abs(angleDiff(a,t))<Math.asin(2.25/r)+.02);
 for(let i=0;i<N;i++){
   const a=i*step,b=(i+1)*step,m=(a+b)/2,idx=Math.floor(i/3)%2;
   // Slender radial panel seams on floor and ceiling; central raised luminous dock remains walkable.
   wedge(0,5.0,a,b,0,'#718695','#657989');wedge(5.0,12,a,b,0,idx?'#85949f':'#738895');
   if(i%3===0){wedge(0,4.5,a,b+step*2,4.6,'#a1b0b7','#a1b0b7');wedge(4.5,12,a,b+step*2,4.6,ceilColors[idx])}
   if(i%3===0){wedge(7.2,8.7,a,b,4.56,'#cce6e6','#92b0b7');wedge(7.38,8.52,a+.013,b-.013,4.54,'#f0f5e9','#b9d3d5')}
   if(!gap(m,HUB_R)){arcWall(12,a,b,0,4.6,wallColors[idx],'#415769');arcWall(11.94,a+.005,b-.005,.52,3.05,idx?'#4d637a':'#5c7489','#30465d');arcWall(11.92,a+.012,b-.012,3.52,.06,'#a5b5bc','#839ca8');arcWall(11.92,a+.012,b-.012,.56,.06,'#2d435a','#263e54');arcWall(11.96,a,b,.31,.10,'#7fa4b1','#425d72');arcWall(11.96,a,b,3.72,.13,'#9eb3c0','#536f83')}
   // Continuous lower ring, enclosed and glazed. Rails and mullions form view openings.
   wedge(20,28,a,b,LOW,idx?'#788b9b':'#687e8e');wedge(20,28,a,b,LOW+4.4,idx?'#6d8292':'#7c909f');
   if(i%3===0)wedge(23,25,a+.01,b-.01,LOW+4.36,'#d0e4e3','#9ab6bc');
   if(!gap(m,RING_IN)){arcWall(20,a,b,LOW,4.4,'#455a70','#31465b');arcWall(20.04,a,b,LOW+.28,.09,'#729ba8','#425e72');for(const y of [1.1,2.0,2.9])arcWall(20.025,a,b,LOW+y,.045,'#2d445b','#31465b')}
   if(Math.abs(angleDiff(m,0))>.105){
    arcWall(28,a,b,LOW,.85,'#4a6073','#334c60');arcWall(28,a,b,LOW+3.38,1.02,'#4a6073','#334c60');
    if(i%2===0){const [x,y,z]=polar(27.97,a,LOW+.85);quad(x,y,z,.19,2.53,a+Math.PI/2,'#8faeb9','#527387')}
    arcWall(27.96,a,b,LOW+.92,.08,'#83a6b4','#54758b');arcWall(27.96,a,b,LOW+3.24,.07,'#88a9b6','#527387')
   }
 }
 // Luminous circular hub pad with three low steps.
 for(let i=0;i<36;i++){const a=i*TAU/36,b=(i+1)*TAU/36;for(const [r1,r2,h] of [[4.8,4.4,.12],[4.4,4,.24]]){wedge(r2,r1,a,b,h,'#8399a7','#40586a');arcWall(r1,a,b,h-.12,.12,'#496477','#2e4960')}arcWall(4,a,b,.24,.12,'#59778a','#37576b');wedge(0,4,a,b,.36,'#648092','#648092');wedge(3.46,3.75,a,b,.365,i%2?'#a1f3e7':'#57b6c3','#5c9ca5')}
 // The six spoke passages sit halfway between room doors. Walk down tangible steps to the ring.
 for(let k=0;k<stairs.length;k++){
   const a=stairs[k],u=[Math.cos(a),Math.sin(a)],v=[-Math.sin(a),Math.cos(a)],P=(d,l,y)=>[u[0]*d+v[0]*l,y,u[1]*d+v[1]*l];
   for(let d=11.3;d<20.7;d+=.5){const h=groundHeight('plaza',u[0]*(d+.25),u[1]*(d+.25)),next=Math.min(d+.5,20.8),prev=groundHeight('plaza',u[0]*(d-.25),u[1]*(d-.25));
    face([P(d,-2.15,h),P(next,-2.15,h),P(next,2.15,h),P(d,2.15,h)],'#9baab0','#566c80');
    if(h!==prev){face([P(d,-2.15,h),P(d,2.15,h),P(d,2.15,prev),P(d,-2.15,prev)],'#2e4861','#23384e');face([P(next-.15,-2.10,h+.012),P(next-.04,-2.10,h+.012),P(next-.04,2.1,h+.012),P(next-.15,2.1,h+.012)],'#eacb82','#9e8150')}
    face([P(d,-2.15,h+4.4),P(next,-2.15,h+4.4),P(next,2.15,h+4.4),P(d,2.15,h+4.4)],'#788c9b','#4f697f');
    for(const side of [-1,1]){const corn=(l,y)=>P(d,l,y),end=(l,y)=>P(next,l,y),w=side*2.15;face([corn(w,h),end(w,h),end(w,h+4.4),corn(w,h+4.4)],'#697f8e','#435c70');if(d<16.3){face([corn(w-side*.08,h+.78),end(w-side*.08,h+.78),end(w-side*.08,h+.88),corn(w-side*.08,h+.88)],'#b8cdd0','#6f909f')}}
   }
   const [x,,z]=P(11.65,0,0);labels.push({x,z,y:3.58,text:'↓ SCENIC CORRIDOR',color:'#c4e6ea',max:17,viewNormal:{x:-u[0],z:-u[1]}},{x,z,y:3.58,text:'CENTRAL HUB',color:'#c4e6ea',max:17,viewNormal:{x:u[0],z:u[1]}});
   const [xx,,zz]=P(20.3,0,0);labels.push({x:xx,z:zz,y:LOW+3.65,text:'↑ CENTRAL HUB',color:'#c4e6ea',max:15,viewNormal:{x:u[0],z:u[1]}},{x:xx,z:zz,y:LOW+3.65,text:'LOWER RING',color:'#c4e6ea',max:15,viewNormal:{x:-u[0],z:-u[1]}});
 }
 // Original exterior service platform, viewed through the ring windows or visited through an open threshold.
 for(let x=27;x<37;x+=2)plane(x,-2.2,Math.min(x+2,37),2.2,LOW,'#617b8b');
 for(const z of [-2.2,2.2])quad(32,LOW,z,10,.62,z<0?0:Math.PI,'#567080','#93b4bf');
 quad(37,LOW,0,4.4,.62,Math.PI/2,'#567080','#93b4bf');labels.push({x:33,z:0,y:.7,text:'OUTER WALK',color:'#c3e3e5',max:18});
 // The six independently designed faceted pods outside the ring, connected by radial trusses.
 const dome=(x,z,r,y,h,palette)=>{for(let i=0;i<16;i++){const a=i*TAU/16,b=(i+1)*TAU/16;face([[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y+h,z]],i%2?palette[0]:palette[1],palette[2]);face([[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y-h,z]],i%2?palette[1]:palette[0],palette[2])}};
 for(const f of FACILITIES){const a=f.angle,[x,,z]=polar(43,a),nx=-Math.cos(a),nz=-Math.sin(a);dome(x,z,4.6,1.3,4.0,['#aebfc9','#728a9e','#536d82']);for(let i=0;i<10;i++){const t=i*TAU/10,b=t+TAU/10;face([[x+4.6*Math.cos(t),1.0,z+4.6*Math.sin(t)],[x+4.6*Math.cos(b),1.0,z+4.6*Math.sin(b)],[x+4.6*Math.cos(b),1.7,z+4.6*Math.sin(b)],[x+4.6*Math.cos(t),1.7,z+4.6*Math.sin(t)]],f.color,'#516e84')}
  const P=(d,l,y)=>[Math.cos(a)*d-Math.sin(a)*l,y,Math.sin(a)*d+Math.cos(a)*l];for(let d=29;d<39;d+=1.3){face([P(d,-.8,.4),P(d+1.3,-.8,.4),P(d+1.3,-.8,1.4),P(d,-.8,1.4)],'#819aaa','#4b657c');face([P(d,.8,.4),P(d+1.3,.8,.4),P(d+1.3,.8,1.4),P(d,.8,1.4)],'#819aaa','#4b657c');face([P(d,-.8,1.4),P(d+1.3,-.8,1.4),P(d+1.3,.8,1.4),P(d,.8,1.4)],'#aabdc7','#5d7689')}
 }
 // Original stylized blue planetary globe beyond the pods, visible through the ring glass.
 for(let i=0;i<48;i++){const a=i*TAU/48,b=(i+1)*TAU/48;face([[0,3,-57],[17*Math.cos(a),3+17*Math.sin(a),-57],[17*Math.cos(b),3+17*Math.sin(b),-57]],i%4?'#4279ae':'#5996ce','#4279ae')}
 for(let j=0;j<6;j++){const x=-10+j*4,y=2+(j*2.7)%7,r=1.8+j%3*.55;for(let i=0;i<9;i++){const a=i*TAU/9,b=(i+1)*TAU/9;face([[x,y,-56.9],[x+r*Math.cos(a),y+r*Math.sin(a),-56.9],[x+r*Math.cos(b),y+r*Math.sin(b),-56.9]],'#7bac89','#6f9f89')}}

}
export const CAFE_SEASONS=['SPRING / 春','SUMMER / 夏','AUTUMN / 秋','WINTER / 冬'];
export function cafeSeason(elapsed){return Math.floor(Math.max(0,elapsed)/35)%4}
export function themedGeometry(room,accent,{face,plane,quad,box,labels,prism},season=0){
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
  // Café: warm paneling, coffee counter, two round tables with chairs and crockery.
  windows(20,.8,4.4);for(const x of [-11,11])for(let j=0;j<5;j++)quad(x-.75+j*.3,.52,-10.92,.04,3.7,0,'#b59b81','#a28d78');
  // An original miniature seasonal landscape behind the café glass.
  const palette=[{land:'#83af72',hills:'#9cbb8c',leaf:['#eeb7c1','#f5d9d8','#98b977']},{land:'#557e53',hills:'#708c65',leaf:['#467a43','#77a060','#a0b779']},{land:'#c2a276',hills:'#b28c69',leaf:['#ad643c','#df9a44','#eac175']},{land:'#dce6e7',hills:'#bacbd7',leaf:['#86a0a7','#b9cbd0','#dbe6e8']}][season%4];
  plane(-70,-48,70,-11.1,-.05,palette.land);
  for(let i=0;i<9;i++){let x=-38+i*9.5,z=-40-(i%3)*2,h=4+(i%4)*1.4;face([[x-9,0,z],[x,h,z],[x+9,0,z]],palette.hills,palette.hills)}
  for(let i=0;i<12;i++){let x=-18+i*3.3,z=-17-i%3*4,h=2.0+i%4*.35;
    box(x,0,z,.22,h,.22,['#6c5747','#8b6e57','#a18d73']);
    for(let k=0;k<3;k++)prism(x+(k-1)*.48,z+(k%2)*.5,.95-k*.12,h*.61+k*.18,1.2,7,palette.leaf);
    if(season===3)for(let j=0;j<3;j++)box(x+(j-1)*.45,.03,z+j*.3,.6,.09,.55,['#e1ebec','#d1dfe3','#f0f4f4']);
  }
  labels.push({x:0,y:.97,z:-10.72,text:CAFE_SEASONS[season%4],color:'#f9e5c7',max:29});
  for(const x of [-5,5]){
    box(x,0,-2,.38,.9,.38,['#776252','#8e755d','#d5bfa5']);
    for(let i=0;i<18;i++){const a=i*Math.PI/9,b=(i+1)*Math.PI/9;face([[x,.93,-2],[x+1.08*Math.cos(a),.93,-2+1.08*Math.sin(a)],[x+1.08*Math.cos(b),.93,-2+1.08*Math.sin(b)]],'#b6906e','#9a7758')}
    prism(x,-2,1.08,.84,.09,18,['#8b6b52','#ad8f70']);
    for(const u of [-1.25,1.25]){box(x+u,0,-2,.55,.45,.65,['#765d53','#ad8a7d','#d9b9a1']);box(x+u+Math.sign(u)*.21,.45,-2,.14,.65,.65,['#8a6e62','#b99889','#e5c6ac'])}
    for(const u of [-.45,.45]){prism(x+u,-2,.13,.93,.16,8,['#d7e4dc','#b4cbbe']);box(x+u+.15,1.0,-2,.1,.09,.08,['#d6e2d9','#b5c7bb','#f1f1e3'])}
  }
  for(const x of [-7,7]){box(x,0,-7,3.2,.9,1.8,['#997d61','#735d50','#e3c8a8']);for(let i=0;i<6;i++)box(x-1.35+i*.5,.9,-7,.22,.33,.24,['#c6b5a1','#9e8e81','#f0e1ce'])}
  for(const z of [-7,-2,3])for(const x of [-4,0,4])plane(x-.95,z-.7,x+.95,z+.7,4.55,'#fff0cf');
 }
 if(room==='room2'){
  // Theatre stage and auditorium; stage is three deterministic .15 m steps.
  quad(0,0,-11,24,4.6,0,'#3f293d','#82657e');
  for(let x=-11;x<12;x+=.6)quad(x,.45,-10.86,.32,4.1,0,x%1?'#774c69':'#64405b','#4b2e47');
  for(let i=0;i<3;i++){const z=-4.5-i*.5,y=(i+1)*.15;plane(-12,z-.5,12,z,y,'#7b5260');quad(0,y-.15,z,24,.15,0,'#593c51')}
  plane(-12,-11,12,-6,.45,'#8a6170');
  quad(0,1.4,-10.76,8,2.5,0,'#263345','#8979a9');
  for(let i=0;i<9;i++){const x=-3.6+i*.9;quad(x,3.7,-10.69,.5,.43,0,['#d7b56a','#c27cab','#629dbe'][i%3],'#b3acb4')}
  for(const side of [-1,1])for(let z=-2.4;z<2;z+=1){const x=side*8;box(x,0,z,2.3,.44,.8,['#50405e','#6c526a','#ac7692']);box(x,.44,z+.3,2.3,.55,.18,['#5c4260','#7b5b76','#a87995'])}
  for(const x of [-10,10])for(const z of [-8,-2,4])box(x,.01,z,.25,4.5,.25,['#604b68','#8a7598','#a18db5']);
 }
 if(room==='room3'){
  windows(18,.9,4.3);orb(-6,2.5,-22,3.3,'#a5b3c4','#8296b0');
  // Wood library alcoves and quiet low seats.
  for(const x of [-9,9]){box(x,0,-3,2.05,3.1,7.5,['#6c534a','#8a6d56','#bfa88d']);
    const d=x<0?1:-1;for(let z=-6.3;z<=.3;z+=.6){for(let y=.25;y<2.7;y+=.65){box(x+d*1.08,y,z,.18,.46,.34,[['#b38d70','#83a2aa','#c3b49b'][Math.floor((z+7)*5)%3],'#806e66','#b9a28e'])}}
  }
  for(const x of [-4,4]){box(x,0,-5,2.5,.45,1.5,['#35495e','#4c6277','#728da1']);box(x,.45,-5.6,2.5,.7,.3,['#45576d','#5c7288','#8da5b8'])}
  for(let x=-9;x<=9;x+=6)plane(x-1.8,-.16,x+1.8,.16,4.56,'#91bac9');
 }
 if(room==='room4'){
  quad(0,0,-11,24,.68,0,'#81a6b9','#d5e9ed');quad(0,.68,-11,24,.1,0,'#e1f0f0');
  for(let i=0;i<12;i++){const x=-31+i*5.2,z=-26-(i%3)*8,y=.6+(i%4)*1.4;for(let j=0;j<5;j++)orb(x+j*1.3,y+(j%2)*.28,z,1.15+(j%3)*.2,'#f0f6ed','#d5e7ee',12)}
  for(const x of [-9,9])for(const z of [-6,5]){box(x,0,z,.6,4.4,.6,['#a7c0ca','#779bb0','#e7f0e7']);box(x,0,z,1.1,.32,1.1,['#92b3c2','#7498af','#eaf2e8'])}for(let i=0;i<6;i++){const x=-9+i*3;box(x,4.3,-.5,2.9,.13,11.5,['#83aebc','#b5d7db','#d8eced'])}
  for(let z=-8;z<7;z+=2)plane(-.13,z,.13,z+.9,.013,'#eef7f1');
 }
 if(room==='room5'){
  quad(0,0,-11,24,.65,0,'#415d52','#9abc9e');quad(0,.65,-11,24,.09,0,'#8ba88c');
  for(let i=0;i<16;i++){const x=-15+i*2,z=-13-(i%3)*3,h=3.5+i%4*.7;box(x,0,z,.25,h,.25,['#624f43','#7d634b','#ad997c']);for(let k=0;k<3;k++)prism(x,z,1.35-k*.3,1.6+k*.75,h*.32,7,['#294c49','#3b6050','#4c6f58'])}
  plane(-5.7,-7.6,5.7,1.2,.012,'#708875');plane(-5.1,-7,5.1,.6,.019,'#367884');plane(-4.8,-6.7,4.8,.3,.023,'#438a91');
  for(let i=0;i<10;i++){const x=-4+i*.88,z=-5.8+i*1.72%5,c=i%2?'#e6ac70':'#f0e2c4';face([[x-.36,.031,z],[x,.031,z-.18],[x+.45,.031,z],[x,.031,z+.18]],c,'#946958');face([[x-.34,.032,z],[x-.65,.032,z-.2],[x-.65,.032,z+.2]],c,'#946958')}
  for(const x of [-11.1,11.1])for(const z of [-6,1,7]){box(x,0,z,.6,.75,.6,['#40534d','#69796a','#a1b49a']);box(x,.75,z,.45,.36,.45,['#a2bc9b','#d3dcb0','#e0e0bd']);box(x,1.11,z,.65,.12,.65,['#587369','#7a9480','#adbdab'])}
 }
 if(room==='room6'){
  windows(24,.65,4.5);orb(1.4,3.2,-29,7,'#477aaa','#6796be',48);
  for(let i=0;i<7;i++){const x=-3.5+i*1.4,y=2.2+i*1.6%3.2,r=.65+i%3*.2;orb(x,y,-28.9,r,'#608f75','#85aa84',8)}
  for(const [x,y,w] of [[-3,4.2,2.8],[2,1.2,2.5],[4.1,5.1,1.5]])quad(x,y,-28.8,w,.18,0,'#d6e3e5','#a8c5d4');
  box(-6,0,-4,2.4,.35,2.4,['#526b81','#354c63','#b3c6d2']);box(-6,.35,-4,.5,1.4,.5,['#506d83','#365269','#aac0d0']);for(let i=0;i<9;i++){const z=-3.25-i*.24,y=1.4+i*.2;box(-6,y,z,.84,.8,.3,['#89a6ba','#526f88','#d7e7e8'])}quad(-6,2.9,-5.3,.92,.85,0,'#1e3d64','#bdd7e4');box(6,0,-5,3.1,.9,1.5,['#36556e','#536e81','#b7d0d8']);quad(6,.92,-5.2,2.3,.65,0,'#172c45','#8acca9')
 }
 labels.push({x:0,y:open?1.15:4.2,z:-10.75,text:room==='room1'?'JOY ATRIUM':room==='room2'?'NOCTURNE HALL':room==='room3'?'QUIET CHAMBER':room==='room4'?'CLOUD DECK':room==='room5'?'KOI GARDEN':'EARTH VIEW',color:accent,max:30})
}



