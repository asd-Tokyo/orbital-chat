// ORBITAL original world: a central hub, long passage, exterior district and six facilities.
export const PLAZA_CELLS=new Set();
const tile=(x,z)=>x+','+z;
const rect=(x0,z0,x1,z1)=>{for(let x=x0;x<x1;x+=2)for(let z=z0;z<z1;z+=2)PLAZA_CELLS.add(tile(x,z))};
rect(-12,-10,12,10);rect(-4,-32,4,-10);rect(-32,-70,32,-32);rect(-42,-50,-32,-46);
export const FACILITIES=[
 {room:'room1',x:-29,z:-41,w:6,d:10,rot:-Math.PI/2,door:{x:-25.65,z:-41},label:'CAFÉ / JOY',colors:['#b79b83','#83695d','#e0cdb1'],h:4.3},
 {room:'room2',x:29,z:-41,w:6,d:10,rot:Math.PI/2,door:{x:25.65,z:-41},label:'THEATRE / NOCTURNE',colors:['#634b71','#382d4c','#a38ab4'],h:6.1},
 {room:'room3',x:-29,z:-55,w:6,d:10,rot:-Math.PI/2,door:{x:-25.65,z:-55},label:'LIBRARY / QUIET',colors:['#9a8067','#5c4d45','#c5b4a1'],h:4.8},
 {room:'room4',x:-12,z:-66,w:12,d:8,rot:0,door:{x:-12,z:-61.65},label:'SKY PAVILION',colors:['#a4cad9','#7197b1','#e2f2ed'],h:4.8},
 {room:'room5',x:12,z:-66,w:12,d:8,rot:0,door:{x:12,z:-61.65},label:'KOI GARDEN',colors:['#638a69','#426553','#adc7a1'],h:4.7},
 {room:'room6',x:29,z:-55,w:6,d:10,rot:Math.PI/2,door:{x:25.65,z:-55},label:'OBSERVATORY',colors:['#738a9f','#486579','#d1dce7'],h:5.8}
];
const contains=(b,x,z,pad=0)=>Math.abs(x-b.x)<b.w/2+pad&&Math.abs(z-b.z)<b.d/2+pad;
for(const k of [...PLAZA_CELLS]){const [x,z]=k.split(',').map(Number);if(FACILITIES.some(b=>contains(b,x+1,z+1)))PLAZA_CELLS.delete(k)}
export const PLAZA_PORTALS=FACILITIES.map(b=>({...b.door,rot:b.rot,target:b.room}));
export function roomPortals(room){return room==='plaza'?PLAZA_PORTALS:[{x:0,z:9,rot:Math.PI,target:'plaza'}]}
export function plazaCell(x,z){return PLAZA_CELLS.has(tile(Math.floor(x/2)*2,Math.floor(z/2)*2))&&!FACILITIES.some(b=>contains(b,x,z))}
export function exteriorCell(x,z){return plazaCell(x,z)&&z<=-32}
const obs=(x,z,w,d,tall=false)=>({x,z,w,d,tall});
export const ROOM_OBSTACLES={
 room1:[obs(-5,-2,3.4,3.4),obs(5,-2,3.4,3.4),obs(-7,-7,3.4,2),obs(7,-7,3.4,2)],
 room2:[obs(-8,-.5,2.5,5),obs(8,-.5,2.5,5)],
 room3:[obs(-9,-3,2.3,8,true),obs(9,-3,2.3,8,true),obs(-4,-5,2.6,1.7),obs(4,-5,2.6,1.7)],
 room4:[obs(-9,-6,1.2,1.2,true),obs(9,-6,1.2,1.2,true),obs(-9,5,1.2,1.2,true),obs(9,5,1.2,1.2,true)],
 room5:[obs(0,-3.2,10.5,7.4)],
 room6:[obs(-6,-4,3.5,3.5,true),obs(6,-5,3.2,1.7)]
};
export function canWalk(room,x,z,r=.23){if(room==='plaza')return[[-r,-r],[-r,r],[r,-r],[r,r]].every(([dx,dz])=>plazaCell(x+dx,z+dz));return Math.abs(x)<=10.7&&z>=-9.7&&z<=8.7&&!(ROOM_OBSTACLES[room]||[]).some(b=>contains(b,x,z,r))}
export function groundHeight(room,x,z){
 if(room==='room2'){if(z<-5.5)return .45;if(z<-5)return .30;if(z<-4.5)return .15;return 0}
 if(room!=='plaza')return 0;
 const r=Math.hypot(x,z+1.5);if(r<4)return .36;if(r<4.4)return .24;if(r<4.8)return .12;
 if(Math.abs(x)<4&&z<-10&&z>-16){const d=Math.min(-10-z,z+16);return Math.min(6,Math.floor(d*2)+1)*.15}return 0;
}
export function moveWalk(room,x,z,dx,dz){if(canWalk(room,x+dx,z+dz))return{x:x+dx,z:z+dz};if(canWalk(room,x+dx,z))x+=dx;if(canWalk(room,x,z+dz))z+=dz;return{x,z}}
export function returnSpawn(old){const d=PLAZA_PORTALS.find(p=>p.target===old);return d?{x:d.x+(d.rot===Math.PI/2?-2.8:d.rot===-Math.PI/2?2.8:0),z:d.z+(d.rot===0?2.8:0),yaw:d.rot===0?Math.PI:d.rot===Math.PI/2?-Math.PI/2:Math.PI/2}:{x:0,z:5.5,yaw:0}}
export function lineClear(room,a,b){const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.6);for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(room==='plaza'?!plazaCell(x,z):(ROOM_OBSTACLES[room]||[]).some(o=>o.tall&&contains(o,x,z)))return false}return true}
export function plazaGeometry({face,plane,quad,box,labels,prism}){
 const floorRect=(x0,z0,x1,z1,step,colors)=>{for(let x=x0;x<x1;x+=step)for(let z=z0;z<z1;z+=step){const i=(Math.round((x-x0+z-z0)/step))%2;plane(x,z,Math.min(x+step,x1),Math.min(z+step,z1),0,colors[i])}};
 floorRect(-12,-10,12,10,2,['#697882','#7e8990']);floorRect(-4,-32,4,-10,2,['#546777','#74818b']);floorRect(-32,-70,32,-32,4,['#87999f','#becacf']);floorRect(-42,-50,-32,-46,2,['#4b6171','#6d818c']);
 const panel=(x,z,w,rot,window=false)=>{
 const nx=rot===Math.PI/2?-1:rot===-Math.PI/2?1:0,nz=rot===0?1:rot===Math.PI?-1:0;
 if(window){quad(x,0,z,w,.85,rot,'#4f6272');quad(x,3.7,z,w,.9,rot,'#4f6272');for(const s of [-1,1])quad(x+s*(w/2-.09)*Math.cos(rot),.85,z-s*(w/2-.09)*Math.sin(rot),.18,2.85,rot,'#8fabb9')}
 else{quad(x,0,z,w,4.6,rot,'#435365','#263647');for(let y=.5;y<4.5;y+=.72)quad(x+nx*.02,y,z+nz*.02,w,.038,rot,'#243748','#314456')}
 quad(x+nx*.04,.23,z+nz*.04,w,.095,rot,'#8aabb3','#425e70');
 };
 for(let x=-12;x<12;x+=2){if(x<-4||x>=4)panel(x+1,-10,2,0);panel(x+1,10,2,Math.PI)}
 for(let z=-10;z<10;z+=2){panel(-12,z+1,2,-Math.PI/2);panel(12,z+1,2,Math.PI/2)}
 for(let z=-32;z<-10;z+=2){panel(-4,z+1,2,-Math.PI/2,z<-20);panel(4,z+1,2,Math.PI/2,z<-20)}
 for(let x=-12;x<12;x+=3)for(let z=-10;z<10;z+=3){plane(x,z,Math.min(x+3,12),Math.min(z+3,10),4.6,'#657584');plane(x+.82,z+.8,x+2.18,z+1.4,4.56,'#c2dce3')}
 for(let z=-32;z<-10;z+=2){plane(-4,z,4,z+2,4.6,'#526679');plane(-1.4,z+.65,1.4,z+1.25,4.55,'#cee1e3')}
 // Long corridor's open threshold, low edge railing around starfield district.
 for(const x of [-3.8,3.8]){box(x,0,-32,.4,4.6,.5,['#43647c','#7d96a5','#b6cbd1']);quad(x,3.6,-32,.4,.45,0,'#7ddcc9')}
 quad(0,4.15,-32,7.9,.45,0,'#6a8699','#afd3d6');
 for(let x=-32;x<32;x+=4){if(x<-4||x>=4)quad(x+2,0,-32,4,.55,Math.PI,'#4a6171');quad(x+2,0,-70,4,.55,0,'#4a6171')}
 for(let z=-70;z<-32;z+=4){quad(32,0,z+2,4,.55,Math.PI/2,'#4a6171');if(z+2<-50||z+2>-46)quad(-32,0,z+2,4,.55,-Math.PI/2,'#4a6171')}
 for(const z of [-50,-46])quad(-37,0,z,10,.55,z===-50?0:Math.PI,'#4a6171');quad(-42,0,-48,4,.55,-Math.PI/2,'#4a6171');
 for(let z=-64;z<-34;z+=3)plane(-.16,z,.16,z+1,.018,'#6ad2c8');
 // Circular hub and deterministic stair bridge. All routes keep x/z floor and bounds.
 for(let i=0;i<32;i++){const a=i*Math.PI/16,b=(i+1)*Math.PI/16,pt=(r,y,t)=>[Math.cos(t)*r,y,-1.5+Math.sin(t)*r];
 for(const [r1,r2,y] of [[4.8,4.4,.12],[4.4,4,.24]]){face([pt(r1,y,a),pt(r1,y,b),pt(r2,y,b),pt(r2,y,a)],'#7c929d','#344b60');face([pt(r1,y-.12,a),pt(r1,y-.12,b),pt(r1,y,b),pt(r1,y,a)],'#496276','#1b3044')}
 face([pt(4,.24,a),pt(4,.24,b),pt(4,.36,b),pt(4,.36,a)],'#566c7d','#26394c');face([[0,.36,-1.5],pt(4,.36,a),pt(4,.36,b)],'#657b89','#657b89');face([pt(3.45,.365,a),pt(3.45,.365,b),pt(3.7,.365,b),pt(3.7,.365,a)],i%2?'#8ee9df':'#47aaba','#4c8993')}
 for(let i=0;i<12;i++){const z=-10-(i+1)*.5,h=groundHeight('plaza',0,z+.25),prev=groundHeight('plaza',0,z+.75);plane(-4,z,4,z+.5,h,'#8897a0');if(h!==prev)quad(0,Math.min(h,prev),z+.5,8,Math.abs(h-prev),0,'#37495a');plane(-3.95,z+.40,3.95,z+.46,h+.005,'#d5c17c')}
 for(const x of [-3.86,3.86])for(let i=0;i<12;i++){const z=-10-(i+.5)*.5,h=groundHeight('plaza',0,z);box(x,h,z,.11,.75,.11,['#8399a6','#485e71','#d6e3e3']);box(x,h+.72,z,.12,.1,.51,['#91aab4','#6d8591','#cedde0'])}
 labels.push({x:0,y:4,z:-9,text:'ORBITAL / CENTRAL HUB',color:'#d9ffec',max:30},{x:0,y:4.0,z:-31.9,text:'EXTERIOR DISTRICT',color:'#a9efda',max:30});
 // Freestanding facilities are collision solids; each entrance is on its own facade.
 const dome=(x,z,r,y,h,color)=>{for(let i=0;i<12;i++){const a=i*Math.PI/6,b=(i+1)*Math.PI/6;face([[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y+h,z]],i%2?color[0]:color[1],color[2])}};
 for(const f of FACILITIES){
   box(f.x,0,f.z,f.w,f.h,f.d,f.colors);
   const {x,z}=f.door,rot=f.rot,nx=rot===Math.PI/2?-1:rot===-Math.PI/2?1:0,nz=rot===0?1:0;
   const bar=(u,y,w,h,c)=>quad(x+nx*.04+u*Math.cos(rot),y,z+nz*.04-u*Math.sin(rot),w,h,rot,c,'#39485a');
   bar(0,3.7,8.6,.6,f.colors[2]);for(const u of [-3.45,3.45]){bar(u,.8,1.5,2.5,'#263f54');for(let i=0;i<3;i++)bar(u,1.15+i*.58,1.3,.045,'#a5c8d3')}
   if(f.room==='room1'){for(let i=-4;i<=4;i++)bar(i,3.2,.9,.35,i%2?'#d9b78e':'#985f52');box(f.x,f.h,f.z,f.w+.6,.2,f.d+.6,['#b18163','#8c6b58','#dec29f'])}
   if(f.room==='room2'){dome(f.x,f.z,3.3,f.h,1.8,['#846ea4','#73558e','#bba4ca']);for(let i=-4;i<=4;i++)bar(i,4.5,.55,.24,i%2?'#ecc879':'#c68aa9')}
   if(f.room==='room3'){for(const u of [-4,-2,2,4])for(let y=.3;y<3.5;y+=.4)bar(u,y,.16,.25,'#cbb08e');box(f.x,f.h,f.z,f.w+.5,.3,f.d+.5,['#796352','#564b45','#d1bda5'])}
   if(f.room==='room4'){dome(f.x,f.z,4.7,f.h,1.3,['#b7d9e1','#8eb6ca','#dcece9']);for(const u of [-3.9,3.9])bar(u,0,.25,4.5,'#edf5e8')}
   if(f.room==='room5'){dome(f.x,f.z,4.7,f.h,1.7,['#739b7a','#456b57','#afd0ac']);for(const u of [-4,4])bar(u,.3,.22,3.6,'#a8bf91')}
   if(f.room==='room6'){dome(f.x,f.z,3.1,f.h,2.6,['#bdcfdf','#879fb2','#dae5ed']);box(f.x,f.h+.5,f.z,.2,2.5,.2,['#8599a9','#577489','#a6c3cd'])}
   labels.push({x:x+nx*.25,y:f.h-.17,z:z+nz*.25,text:f.label,color:'#dcf8ef',max:50});
 }
 // Original beacon sculptures and a distant station truss (nonwalkable scenery).
 for(const x of [-17,17])for(const z of [-38,-57]){for(let i=0;i<10;i++){const a=i*Math.PI/5,b=(i+1)*Math.PI/5;face([[x,1.9,z],[x+.55*Math.cos(a),1.25,z+.55*Math.sin(a)],[x+.55*Math.cos(b),1.25,z+.55*Math.sin(b)]],'#79d6de','#427e9d');face([[x,.6,z],[x+.55*Math.cos(b),1.25,z+.55*Math.sin(b)],[x+.55*Math.cos(a),1.25,z+.55*Math.sin(a)]],'#498bb1','#78c4d4')}}
 for(const side of [-1,1]){const x=side*45;box(x,-1,-23,6,4,26,['#728c9f','#425d77','#b4c8d7']);for(let z=-34;z<=-12;z+=5){box(x-side*3.2,1,z,.18,2.2,3.8,['#315a99','#436ab0','#9bbbd4'])}}
 box(0,-1,-82,30,6,7,['#718b9e','#486780','#b3c8d8']);for(let x=-14;x<=14;x+=7)box(x,.3,-78.35,5,3,.2,['#2c528d','#486daf','#86accd']);
 labels.push({x:-40,y:1.4,z:-48,text:'OUTER WALK',color:'#b6e1df',max:16});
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
