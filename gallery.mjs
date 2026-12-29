import {AVATARS,paintCharacter} from './avatars.mjs?v=4';
import {loadAvatarChoice,saveAvatarChoice} from './avatar-choice.mjs?v=5';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false}),state={x:0,z:8,yaw:0,selected:0,last:0},keys=new Set(),sprites=[],frames=[],faces=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let storage;try{storage=sessionStorage}catch{}
state.selected=loadAvatarChoice(location.search||'',storage);const initialSelected=state.selected;$('cancel').href='./?v=5&avatar='+initialSelected;
for(let i=0;i<AVATARS.length;i++){const c=document.createElement('canvas');c.width=64;c.height=80;paintCharacter(c.getContext('2d'),i);sprites.push(c)}
function face(v,c,s='#46566c'){faces.push({v,c,s})}function floor(x0,z0,x1,z1,y,c){face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],c)}
function card(x,z,rot,id){frames.push({x,z,rot,id,c:AVATARS[id][0]})}
function wall(x,y,z,w,h,rot,c){const a=Math.cos(rot),b=Math.sin(rot);face([[x-w*a/2,y,z+w*b/2],[x+w*a/2,y,z-w*b/2],[x+w*a/2,y+h,z-w*b/2],[x-w*a/2,y+h,z+w*b/2]],c)}
for(let x=-12;x<12;x+=2)for(let z=-12;z<12;z+=2){floor(x,z,x+2,z+2,0,((x+z)/2)%2?'#596864':'#6a7c73');floor(x,z,x+2,z+2,4.4,'#705f54')}
for(let x=-12;x<12;x+=3){wall(x+1.5,0,-12,3,4.4,0,'#c1ae95');wall(x+1.5,0,12,3,4.4,Math.PI,'#c1ae95');floor(x+.6,-11,x+2.4,-9.5,4.38,'#b4d7d8')}
for(let z=-12;z<12;z+=3){wall(-12,0,z+1.5,3,4.4,-Math.PI/2,'#baa88f');wall(12,0,z+1.5,3,4.4,Math.PI/2,'#baa88f');floor(-11,z+.6,-9.5,z+2.4,4.38,'#b4d7d8');floor(9.5,z+.6,11,z+2.4,4.38,'#b4d7d8')}
for(let i=0;i<5;i++)card(-9.2+i*4.6,-11.94,0,i);
for(let i=0;i<6;i++)card(-11.94,-9.5+i*3.8,-Math.PI/2,5+i);
for(let i=0;i<6;i++)card(11.94,-9.5+i*3.8,Math.PI/2,11+i);
for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8;face([[4*Math.cos(a),.012,4*Math.sin(a)],[4.2*Math.cos(a),.012,4.2*Math.sin(a)],[4.2*Math.cos(b),.012,4.2*Math.sin(b)],[4*Math.cos(b),.012,4*Math.sin(b)]],'#7ab8af','#537e7a')}
function tx([x,y,z]){const a=x-state.x,b=z-state.z,c=Math.cos(state.yaw),s=Math.sin(state.yaw);return[a*c+b*s,y-1.65,a*s-b*c]}
function clip(poly){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>.13,ib=b[2]>.13;if(ia)out.push(a);if(ia!==ib){const t=(.13-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.13])}}return out}
const screen=p=>[canvas.width/2+p[0]*canvas.height*.86/p[2],canvas.height*.47-p[1]*canvas.height*.86/p[2]];
function polygon(p,c,s){if(p.length<3)return;ctx.beginPath();ctx.moveTo(...p[0]);for(const v of p.slice(1))ctx.lineTo(...v);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=s;ctx.lineWidth=1;ctx.stroke()}
function renderFace(f){polygon(clip(f.v.map(tx)).map(screen),f.c,f.s)}
function corners(f,w,h,y){const a=Math.cos(f.rot),b=Math.sin(f.rot);return [[f.x-w*a/2,y,f.z+w*b/2],[f.x+w*a/2,y,f.z-w*b/2],[f.x+w*a/2,y+h,f.z-w*b/2],[f.x-w*a/2,y+h,f.z+w*b/2]].map(tx)}
function drawPortrait(f){const outer=corners(f,2.6,3,0.65),inner=corners(f,1.95,2.3,.96);const d=tx([f.x,1.7,f.z])[2];if(d<.1||outer.some(p=>p[2]<.15)||inner.some(p=>p[2]<.15))return;
 const o=outer.map(screen),p=inner.map(screen);polygon(o,f.id===state.selected?'#9ddcba':'#5d373d',f.c);polygon(p,'#101c29',f.c);
 // Map the flat portrait into two perspective-projected affine triangles.
 const img=sprites[f.id];function tri(a,b,c,ua,ub,uc){ctx.save();ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();ctx.clip();const den=ua[0]*(ub[1]-uc[1])+ub[0]*(uc[1]-ua[1])+uc[0]*(ua[1]-ub[1]);const ax=(a[0]*(ub[1]-uc[1])+b[0]*(uc[1]-ua[1])+c[0]*(ua[1]-ub[1]))/den,ay=(a[1]*(ub[1]-uc[1])+b[1]*(uc[1]-ua[1])+c[1]*(ua[1]-ub[1]))/den,bx=(a[0]*(uc[0]-ub[0])+b[0]*(ua[0]-uc[0])+c[0]*(ub[0]-ua[0]))/den,by=(a[1]*(uc[0]-ub[0])+b[1]*(ua[0]-uc[0])+c[1]*(ub[0]-ua[0]))/den;ctx.setTransform(ax,ay,bx,by,a[0]-ax*ua[0]-bx*ua[1],a[1]-ay*ua[0]-by*ua[1]);ctx.drawImage(img,0,0);ctx.restore()}
 tri(p[3],p[2],p[1],[0,0],[64,0],[64,80]);tri(p[3],p[1],p[0],[0,0],[64,80],[0,80]);
 const q=screen(tx([f.x,.78,f.z]));ctx.font='bold '+clamp(canvas.height*.2/d,9,19)+'px sans-serif';ctx.fillStyle=f.id===state.selected?'#172d31':'#dceeea';ctx.textAlign='center';ctx.fillText(AVATARS[f.id][2],q[0],q[1]);
 hits.push({poly:o,id:f.id,depth:d})
}
let hits=[];
function render(){const r=canvas.getBoundingClientRect(),scale=Math.min(1,960/r.width,620/r.height);const w=Math.max(240,Math.round(r.width*scale)),h=Math.max(160,Math.round(r.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.fillStyle='#102030';ctx.fillRect(0,0,canvas.width,canvas.height);hits=[];const elements=[];for(const f of faces){const d=f.v.reduce((n,p)=>n+tx(p)[2],0)/f.v.length;elements.push({d,run:()=>renderFace(f)})}for(const f of frames){elements.push({d:tx([f.x,1.7,f.z])[2]-.07,run:()=>drawPortrait(f)})}elements.sort((a,b)=>b.d-a.d);for(const a of elements)a.run()}
function select(id){if(!AVATARS[id])return;state.selected=id;const c=$('preview').getContext('2d');c.clearRect(0,0,64,80);paintCharacter(c,id);$('selected').textContent=AVATARS[id][2];$('status').textContent='選択中：'+AVATARS[id][2];}
function near(){return frames.map(f=>[f,Math.hypot(f.x-state.x,f.z-state.z),tx([f.x,1.65,f.z])]).filter(([,d,q])=>d<3.8&&q[2]>.2&&Math.abs(q[0])<q[2]*1.4).sort((a,b)=>a[1]-b[1])[0]?.[0]}
function choose(){const f=near();if(f)select(f.id);else $('status').textContent='展示の近くに移動するか、絵をクリックしてください。'}
$('choose').onclick=choose;$('confirm').onclick=()=>{try{location.href=saveAvatarChoice(state.selected,sessionStorage)?'./?v=5':'./?v=5&avatar='+state.selected}catch{location.href='./?v=5&avatar='+state.selected}}
document.addEventListener('keydown',e=>{if(e.target?.matches?.('button,input,select,a'))return;if(e.code==='KeyE'&&!e.repeat){choose();e.preventDefault();return}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){keys.add(e.code);e.preventDefault()}});document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))}
let drag=null;canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};canvas.setPointerCapture(e.pointerId);canvas.focus()};canvas.onpointermove=e=>{if(drag?.id!==e.pointerId)return;state.yaw=wrap(state.yaw+(e.clientX-drag.x)*.006);drag.x=e.clientX;drag.y=e.clientY};
function inside(p,poly){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],c=poly[j];if((a[1]>p[1])!==(c[1]>p[1])&&p[0]<(c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0])b=!b}return b}
canvas.addEventListener('pointerup',e=>{if(drag&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<7){const r=canvas.getBoundingClientRect(),p=[(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];const f=hits.filter(h=>inside(p,h.poly)).sort((a,b)=>a.depth-b.depth)[0];if(f)select(f.id)}drag=null});for(const ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);
function loop(t){const dt=Math.min(.05,Math.max(0,(t-state.last)/1000));state.last=t;state.yaw=wrap(state.yaw+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.8);
 const f=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown')),s=Number(keys.has('KeyD'))-Number(keys.has('KeyA')),v=dt*4/Math.max(1,Math.hypot(f,s));
 state.x=clamp(state.x+Math.sin(state.yaw)*f*v+Math.cos(state.yaw)*s*v,-11.25,11.25);state.z=clamp(state.z-Math.cos(state.yaw)*f*v+Math.sin(state.yaw)*s*v,-11.25,11.25);
 const n=near();$('hint').textContent=n?'E / '+AVATARS[n.id][2]+'を選ぶ':'WASD / 矢印・ドラッグで移動、絵をクリックで選択';$('choose').disabled=!n;render();requestAnimationFrame(loop)}
select(state.selected);canvas.focus();requestAnimationFrame(loop);
