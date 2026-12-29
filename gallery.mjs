import {AVATARS,paintCharacter} from './avatars.mjs?v=20261229r15';
import {START,LIMIT,ISLANDS,PORTRAITS,buildGallery,moveWalk,visiblePortrait} from './gallery-layout.mjs?v=20261229r15';
import {loadAvatarChoice,saveAvatarChoice} from './avatar-choice.mjs?v=20261229r15';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false}),state={...START,selected:0,last:0},keys=new Set(),sprites=[],frames=[],faces=[];
import {setupPopulation,populationText} from './population.mjs?v=20261229r15';
const galleryAttendance=setupPopulation((counts,status)=>{$('galleryPopulation').textContent=status==='loading'?'全体人数：確認中…':populationText(counts)});galleryAttendance.start();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let storage;try{storage=sessionStorage}catch{}
state.selected=loadAvatarChoice(location.search||'',storage);const initialSelected=state.selected;$('cancel').href='./?v=20261229r15&entry=1&avatar='+initialSelected;
for(let i=0;i<AVATARS.length;i++){const c=document.createElement('canvas');c.width=64;c.height=80;paintCharacter(c.getContext('2d'),i);sprites.push(c)}
function face(v,c,s='#46566c'){const centre=[0,1,2].map(i=>v.reduce((n,p)=>n+p[i],0)/v.length),radius=Math.max(...v.map(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1],p[2]-centre[2])));faces.push({v,c,s,centre,radius})}function floor(x0,z0,x1,z1,y,c){face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],c)}
function card(x,z,rot,id){frames.push({x,z,rot,id,c:AVATARS[id][0]})}
function wall(x,y,z,w,h,rot,c){const a=Math.cos(rot),b=Math.sin(rot);face([[x-w*a/2,y,z+w*b/2],[x+w*a/2,y,z-w*b/2],[x+w*a/2,y+h,z-w*b/2],[x-w*a/2,y+h,z+w*b/2]],c)}
buildGallery({face,floor,wall});
for(const p of PORTRAITS)frames.push({...p,c:AVATARS[p.id][0]});
let viewC=1,viewS=0;
function tx([x,y,z]){const a=x-state.x,b=z-state.z;return[a*viewC+b*viewS,y-1.65,a*viewS-b*viewC]}
function clip(poly){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>.13,ib=b[2]>.13;if(ia)out.push(a);if(ia!==ib){const t=(.13-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.13])}}return out}
const screen=p=>[canvas.width/2+p[0]*canvas.height*.86/p[2],canvas.height*.47-p[1]*canvas.height*.86/p[2]];
function polygon(p,c,s){if(p.length<3)return;ctx.beginPath();ctx.moveTo(...p[0]);for(const v of p.slice(1))ctx.lineTo(...v);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=s;ctx.lineWidth=1;ctx.stroke()}
function renderFace(f){const p=clip(f.v.map(tx)).map(screen);if(!p.length||p.every(v=>v[0]<0)||p.every(v=>v[0]>canvas.width)||p.every(v=>v[1]<0)||p.every(v=>v[1]>canvas.height))return;polygon(p,f.c,f.s)}
function corners(f,w,h,y){const a=Math.cos(f.rot),b=Math.sin(f.rot);return [[f.x-w*a/2,y,f.z+w*b/2],[f.x+w*a/2,y,f.z-w*b/2],[f.x+w*a/2,y+h,f.z-w*b/2],[f.x-w*a/2,y+h,f.z+w*b/2]].map(tx)}
function drawPortrait(f){if(!visiblePortrait(state,f))return;const outer=corners(f,2.6,3,0.65),inner=corners(f,1.95,2.3,.96);const d=tx([f.x,1.7,f.z])[2];if(d<.1||outer.some(p=>p[2]<.15)||inner.some(p=>p[2]<.15))return;
 const o=outer.map(screen),p=inner.map(screen);polygon(o,f.id===state.selected?'#9ddcba':'#5d373d',f.c);polygon(p,'#101c29',f.c);
 // Map the flat portrait into two perspective-projected affine triangles.
 const img=sprites[f.id];function tri(a,b,c,ua,ub,uc){ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.clip();const den=ua[0]*(ub[1]-uc[1])+ub[0]*(uc[1]-ua[1])+uc[0]*(ua[1]-ub[1]);const ax=(a[0]*(ub[1]-uc[1])+b[0]*(uc[1]-ua[1])+c[0]*(ua[1]-ub[1]))/den,ay=(a[1]*(ub[1]-uc[1])+b[1]*(uc[1]-ua[1])+c[1]*(ua[1]-ub[1]))/den,bx=(a[0]*(uc[0]-ub[0])+b[0]*(ua[0]-uc[0])+c[0]*(ub[0]-ua[0]))/den,by=(a[1]*(uc[0]-ub[0])+b[1]*(ua[0]-uc[0])+c[1]*(ub[0]-ua[0]))/den;ctx.setTransform(ax,ay,bx,by,a[0]-ax*ua[0]-bx*ua[1],a[1]-ay*ua[0]-by*ua[1]);ctx.drawImage(img,0,0);ctx.restore()}
 tri(p[3],p[2],p[1],[0,0],[64,0],[64,80]);tri(p[3],p[1],p[0],[0,0],[64,80],[0,80]);
 const q=screen(tx([f.x,.78,f.z]));ctx.font='bold '+clamp(canvas.height*.2/d,9,19)+'px sans-serif';ctx.fillStyle=f.id===state.selected?'#172d31':'#dceeea';ctx.textAlign='center';ctx.fillText(AVATARS[f.id][2],q[0],q[1]);
 hits.push({poly:o,id:f.id,depth:d})
}
let hits=[];
function drawMap(){const map=$('map');if(!map)return;const c=map.getContext('2d'),w=map.width,h=map.height,scale=Math.min((w-16)/(LIMIT.x*2),(h-14)/(LIMIT.maxZ-LIMIT.minZ)),ox=w/2,oz=(h-(LIMIT.maxZ-LIMIT.minZ)*scale)/2-LIMIT.minZ*scale;const pos=(x,z)=>[ox+x*scale,oz+z*scale];c.clearRect(0,0,w,h);c.fillStyle='#0f1d2ad9';c.fillRect(0,0,w,h);c.strokeStyle='#7d9fac';const [a,b]=pos(-LIMIT.x,LIMIT.minZ);c.strokeRect(a,b,LIMIT.x*2*scale,(LIMIT.maxZ-LIMIT.minZ)*scale);for(const i of ISLANDS){const [x,y]=pos(i.x0,i.z0);c.fillStyle='#526474';c.fillRect(x,y,(i.x1-i.x0)*scale,(i.z1-i.z0)*scale)}for(const p of PORTRAITS){const [x,y]=pos(p.x,p.z);c.fillStyle=p.id===state.selected?'#ffd8a0':'#88c0b7';c.fillRect(x-1,y-1,2,2)}const [x,y]=pos(state.x,state.z);c.fillStyle='#fff1a4';c.beginPath();c.moveTo(x+Math.sin(state.yaw)*5,y-Math.cos(state.yaw)*5);c.lineTo(x+Math.cos(state.yaw)*3-Math.sin(state.yaw)*3,y+Math.sin(state.yaw)*3+Math.cos(state.yaw)*3);c.lineTo(x-Math.cos(state.yaw)*3-Math.sin(state.yaw)*3,y-Math.sin(state.yaw)*3+Math.cos(state.yaw)*3);c.closePath();c.fill()}
function render(){viewC=Math.cos(state.yaw);viewS=Math.sin(state.yaw);const r=canvas.getBoundingClientRect(),scale=Math.min(1,960/r.width,620/r.height);const w=Math.max(240,Math.round(r.width*scale)),h=Math.max(160,Math.round(r.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.fillStyle='#07101a';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#c5d8e7';for(let i=0;i<120;i++)ctx.fillRect((i*127.31%1)*canvas.width,(i*89.173%1)*canvas.height,i%8===0?2:1,i%8===0?2:1);hits=[];const elements=[];for(const f of faces){const q=tx(f.centre),d=q[2];if(d+f.radius<.13||Math.abs(q[0])-f.radius>(d+f.radius)*canvas.width/(canvas.height*1.72))continue;elements.push({d,run:()=>renderFace(f)})}for(const f of frames){elements.push({d:tx([f.x,1.7,f.z])[2]-.07,run:()=>drawPortrait(f)})}elements.sort((a,b)=>b.d-a.d);for(const a of elements)a.run();drawMap()}
function select(id){if(!AVATARS[id])return;state.selected=id;const c=$('preview').getContext('2d');c.clearRect(0,0,64,80);paintCharacter(c,id);$('selected').textContent=AVATARS[id][2];$('status').textContent='選択中：'+AVATARS[id][2];}
function near(){return frames.map(f=>[f,Math.hypot(f.x-state.x,f.z-state.z),tx([f.x,1.65,f.z])]).filter(([f,d,q])=>visiblePortrait(state,f)&&d<3.8&&q[2]>.2&&Math.abs(q[0])<q[2]*1.4).sort((a,b)=>a[1]-b[1])[0]?.[0]}
function choose(){const f=near();if(f)select(f.id);else $('status').textContent='展示の近くに移動するか、絵をクリックしてください。'}
$('choose').onclick=choose;$('confirm').onclick=()=>{saveAvatarChoice(state.selected,storage);location.href='./?v=20261229r15&entry=1&avatar='+state.selected}
document.addEventListener('keydown',e=>{if(e.target?.matches?.('button,input,select,a'))return;if(e.code==='KeyE'&&!e.repeat){choose();e.preventDefault();return}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){keys.add(e.code);e.preventDefault()}});document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
let drag=null;canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus()};canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;state.yaw=wrap(state.yaw+(e.clientX-drag.x)*.006);drag.x=e.clientX;drag.y=e.clientY};
function inside(p,poly){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],c=poly[j];if((a[1]>p[1])!==(c[1]>p[1])&&p[0]<(c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0])b=!b}return b}
canvas.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<7){const r=canvas.getBoundingClientRect(),p=[(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];const f=hits.filter(h=>inside(p,h.poly)).sort((a,b)=>a.depth-b.depth)[0];if(f)select(f.id)}drag=null});for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);
function loop(t){const dt=Math.min(.05,Math.max(0,(t-state.last)/1000));state.last=t;state.yaw=wrap(state.yaw+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.8);
 const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),s=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),v=dt*4/Math.max(1,Math.hypot(f,s));
 Object.assign(state,moveWalk(state.x,state.z,Math.sin(state.yaw)*f*v+Math.cos(state.yaw)*s*v,-Math.cos(state.yaw)*f*v+Math.sin(state.yaw)*s*v));
 const n=near();$('hint').textContent=n?'E / '+AVATARS[n.id][2]+'を選ぶ':'WASD / 矢印・ドラッグで移動、絵をクリックで選択';$('choose').disabled=!n;render();requestAnimationFrame(loop)}
$('galleryCount').textContent=AVATARS.length+'体のアバター';$('entrance').onclick=()=>{Object.assign(state,START);keys.clear();canvas.focus();$('status').textContent='展示室の入口に戻りました。'};select(state.selected);canvas.focus();requestAnimationFrame(loop);



