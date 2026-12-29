// Original procedural annex interiors. No historical bitmap, geometry or logo is used.
import {getRoom} from './room-model.mjs?v=20261230r19';
const styles={
 pop:{floor:['#dbbd64','#b46d83','#77b8b8'],wall:['#e3d3aa','#cf9fb4'],ceil:['#6585b3','#a09cc6'],trim:'#fcdf9b'},
 cocoa:{floor:['#b67b6e','#a56762'],wall:['#b8a5ba','#c7b8b4'],ceil:['#8b91bc','#a0add1'],trim:'#754a49',sky:true},
 umbra:{floor:['#202632','#303342'],wall:['#1b2331','#362c3d'],ceil:['#263146','#1f2733'],trim:'#80586e'},
 stage:{floor:['#4b3746','#69495b'],wall:['#362d3d','#563d59'],ceil:['#2b293a','#41364a'],trim:'#a488bd'},
 portrait:{floor:['#d9d6b9','#465b57'],wall:['#866e58','#a38b6c'],ceil:['#9da9af','#aeb7b7'],trim:'#c4ad86'},
 concept:{floor:['#c3c9ca','#657482'],wall:['#e0ded4','#b0b8bc'],ceil:['#949faa','#a5bac0'],trim:'#9e8ab5'},
 sky:{floor:['#c0e2e8','#8ab3ca'],wall:['#9ac0d1','#c4e2e0'],ceil:['#b7d5e3','#dcece9'],trim:'#e9f3e8',open:true,sky:true},
 tech:{floor:['#253f4c','#415661'],wall:['#273c50','#395468'],ceil:['#384c5d','#53697a'],trim:'#60b6bd'},
 bamboo:{floor:['#5d7753','#729061'],wall:['#3d6050','#68825f'],ceil:['#2b4a43','#435b46'],trim:'#b5c69b',open:true},
 twilight:{floor:['#987d73','#ad9b7c'],wall:['#8c817a','#baa395'],ceil:['#655d80','#8b788e'],trim:'#a47167',sky:true},
 festival:{floor:['#e09b61','#ca6a79','#c5ad6a'],wall:['#e7e1ce','#c4d2ca'],ceil:['#9b83ad','#b5a3c5'],trim:'#e2bc84'},
 stars:{floor:['#293d58','#3e4f67'],wall:['#26364e','#42566e'],ceil:['#31415b','#465c73'],trim:'#9abbcf'}
};
export function annexBackdrop(room){const t=getRoom(room)?.theme;return t==='twilight'?'#b58a9a':t==='bamboo'?'#193b47':styles[t]?.sky?'#83bddc':null}
export function annexGeometry(room,{face,plane,quad,box,labels,prism}){
 const desc=getRoom(room),t=desc.theme,p=styles[t],open=!!p.open;
 const wall=(x,y,z,w,h,rot,c,stroke)=>quad(x,y,z,w,h,rot,c,stroke||p.trim);
 const panel=(x,z,rot,w=3,wood=false)=>{
   wall(x,0,z,w,4.6,rot,p.wall[0],'#4b5f6a');
   const nx=-Math.sin(rot),nz=Math.cos(rot);
   wall(x+nx*.035,.28,z+nz*.035,w-.12,3.98,rot,p.wall[1],p.trim);
   wall(x+nx*.055,4.13,z+nz*.055,w-.16,.07,rot,p.trim);
   if(wood){for(let j=0;j<13;j++){const u=-w*.46+j*w*.071;const y=.38+(j%3)*.13;wall(x+nx*.07+u*Math.cos(rot),y,z+nz*.07+u*Math.sin(rot),.018+(j%3)*.011,3.7-(j%3)*.22,rot,j%2?'#876d57':'#c2a17a')}}else if(t==='umbra'){for(let row=0;row<7;row++)for(let j=0;j<3;j++){let u=-w/2+(.5+j+(row%2)*.35)*w/3;wall(x+nx*.055+u*Math.cos(rot),.42+row*.5,z+nz*.055+u*Math.sin(rot),w*.29,.46,rot,(row+j)%3?'#5a4559':'#4c3a4b','#392f3d')}}
 };
 const frame=(x,z,rot,w,h,y,color)=>{const nx=-Math.sin(rot),nz=Math.cos(rot);wall(x,y,z,w+.24,h+.24,rot,'#8e6d53','#51453b');wall(x+nx*.04,y+.12,z+nz*.04,w,h,rot,'#192a38','#c1a78e');wall(x+nx*.075,y+.21,z+nz*.075,w-.2,h-.2,rot,color,'#6c8090')};
 for(let x=-9;x<9;x+=2.25)for(let z=-9;z<10;z+=2.4){const i=Math.abs(Math.round((x+9)/2.25+(z+9)/2.4))%p.floor.length;plane(x,z,Math.min(x+2.25,9),Math.min(z+2.4,10),0,p.floor[i]);if(!open)plane(x,z,Math.min(x+2.25,9),Math.min(z+2.4,10),4.6,p.ceil[i%2])}
 for(let z=-9;z<10;z+=3.2)for(const x of [-9,9]){const center=Math.min(z+1.6,9.5),rot=x<0?-Math.PI/2:Math.PI/2,w=Math.min(3.2,10-z);if(open){wall(x,0,center,w,.68,rot,p.wall[0]);wall(x,.68,center,w,.13,rot,p.trim)}else panel(x,center,rot,w,t==='portrait'||t==='cocoa'||t==='twilight')}
 for(let x=-9;x<9;x+=3)panel(x+1.5,10,Math.PI,3,t==='portrait'||t==='cocoa');
 const window=(w=16)=>{wall(0,0,-9,w,.82,0,p.wall[0]);wall(0,3.9,-9,w,.7,0,p.wall[0]);for(let x=-w/2;x<=w/2;x+=2.5)wall(x,.82,-8.97,.12,3.08,0,p.trim);for(const sign of [-1,1])wall(sign*(w/2+(18-w)/4),0,-9,(18-w)/2,4.6,0,p.wall[1])};
 const solidRear=()=>{for(let x=-9;x<9;x+=3)panel(x+1.5,-9,0,3,t==='portrait'||t==='cocoa')};
 const orb=(x,y,z,r,c1,c2,n=18)=>{for(let i=0;i<n;i++){const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;face([[x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],[x+r*Math.cos(b),y+r*Math.sin(b),z]],i%3?c1:c2,c1)}};
 const lantern=(x,z,c)=>{box(x,0,z,.5,.7,.5,['#46515a','#59636b','#9dadae']);box(x,.7,z,.39,.35,.39,[c,'#ead5a4','#f6e5bb']);box(x,1.05,z,.58,.11,.58,['#5f7077','#778c94','#b7cbca'])};
 if(!open)for(const x of [-5,0,5])for(const z of [-6,-1,4]){plane(x-.75,z-.55,x+.75,z+.55,4.58,'#2d4054');plane(x-.6,z-.43,x+.6,z+.43,4.55,t==='umbra'?'#bd7590':t==='tech'?'#82e1d9':t==='stage'?'#d9b0e4':'#f0e8cc')}
 if(['cocoa','sky','bamboo','twilight','stars'].includes(t))window(t==='stars'?18:16);else solidRear();
 if(t==='pop'||t==='festival'){
   for(let i=0;i<6;i++){const x=-7.5+i*3;frame(x,-8.89,0,2.15,2.85,.55,['#c86582','#6bb9b1','#e3b85e','#89a5cf'][i%4]);orb(x,2.2,-8.75,.79,['#f2df9e','#9ad8cf','#dfa1b7'][i%3],'#f6e0b6',8);wall(x,1.35,-8.72,1.3,.12,0,'#3f5366')}
   for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8;face([[3.5*Math.cos(a),.013,3.5*Math.sin(a)],[4*Math.cos(a),.013,4*Math.sin(a)],[4*Math.cos(b),.013,4*Math.sin(b)],[3.5*Math.cos(b),.013,3.5*Math.sin(b)]],['#efbd79','#e1839e','#94c6ca'][i%3],'#bca18f')}
 }
 if(t==='cocoa'){
   for(const x of [-6,6]){const zz=x<0?-3:-5;box(x,0,zz,.35,.8,.35,['#7c624b','#957859','#d5bb96']);for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8;face([[x,.88,zz],[x+1.1*Math.cos(a),.88,zz+1.1*Math.sin(a)],[x+1.1*Math.cos(b),.88,zz+1.1*Math.sin(b)]],'#a07550','#8c694e')}prism(x,zz,1.1,.8,.08,16,['#8b6951','#ac8965']);
   for(const u of [-1.27,1.27]){box(x+u,0,zz,.78,.42,1.25,['#776a91','#5c567b','#a18fb6']);box(x+u+Math.sign(u)*.25,.42,zz,.25,.65,1.25,['#776a91','#5c567b','#a18fb6'])}
   for(const u of [-.35,.35])prism(x+u,zz,.14,.88,.17,10,['#f0e8dd','#c7d2d0'])}
   for(const x of [-7.8,7.8])for(let j=-2;j<=2;j++)wall(x+j*.12,.55,-8.87,.14,3.3,0,j%2?'#713749':'#b95f6b','#753e4d')
 }
 if(t==='umbra'){for(let i=0;i<7;i++){const x=-7.5+i*2.5;frame(x,-8.89,0,1.9,3.1,.5,'#242633');orb(x,2.1,-8.72,.56,'#9a556d','#553f61',6)}for(const x of [-8.7,8.7])for(const z of [-6,0,6])wall(x,.25,z,.25,3.9,x<0?-Math.PI/2:Math.PI/2,'#7d6077')}
 if(t==='stage'){wall(0,.35,-8.85,17,3.7,0,'#5e3a54');for(let x=-8;x<=8;x+=.55)wall(x,.5,-8.8,.22,3.5,0,'#8d5e78');frame(0,-8.72,0,7.2,2.2,1.25,'#242f4a');for(let i=0;i<10;i++){const x=-7.2+i*1.6,c=['#efb750','#d17ca2','#6fbacb','#97ce9a'][i%4];wall(x,3.6,-8.62,.6,.5,0,c);face([[x-.65,.014,-5],[x+.65,.014,-5],[x+.45,.014,-3.9],[x-.45,.014,-3.9]],c,c);face([[x-.16,3.6,-8.55],[x+.16,3.6,-8.55],[x+.65,0,-5],[x-.65,0,-5]],c+'24','#66566b00')}}
 if(t==='portrait'){for(let i=0;i<6;i++){const x=-7.5+i*3;frame(x,-8.8,0,1.8,2.8,.55,'#30384a');orb(x,2.38,-8.63,.46,['#c6ab8d','#b7c3bb','#a8b9d0'][i%3],'#d8c7b1',10);wall(x,1.15,-8.58,.75,.8,0,['#668081','#a27d70','#8e91a8'][i%3])}}
 if(t==='concept'){for(const x of [-6,6]){box(x,0,-3,2.1,.75,2.1,['#52636b','#6e7c83','#b5bfc1']);for(let i=0;i<8;i++){const a=i*Math.PI/4,b=(i+1)*Math.PI/4;face([[x,3.1,-3],[x+.86*Math.cos(a),1.3,-3+.86*Math.sin(a)],[x+.86*Math.cos(b),1.3,-3+.86*Math.sin(b)]],['#bca0d2','#91b8c0','#b7b98c'][i%3],'#687d92')}}
  for(let i=0;i<6;i++){const x=-7.5+i*3;frame(x,-8.88,0,2.2,2.6,.7,'#c9d0cc');orb(x,2.05,-8.71,.68,['#926aaf','#5f94a1','#c0a66e'][i%3],'#91a1a7',5)}}
 if(t==='sky'){for(const x of [-8,8]){box(x,0,-4,1.8,.35,1.8,['#7b9eb3','#a8cdd3','#e1ede6'])}for(let i=0;i<9;i++){const x=-23+i*5.3,z=-20-i%3*7,y=1.0+i%4*.8;for(let j=0;j<3;j++)orb(x+j*1.25,y+j%2*.25,z,1.25,'#eef5ec','#d1e6ef',9)}for(let z=-7;z<8;z+=1.5)plane(-.12,z,.12,z+.8,.013,'#dff6ef')}
 if(t==='tech'){for(const x of [-8,8]){const zz=x<0?-4:0;box(x,0,zz,2.6,1,2.5,['#345b68','#426978','#7eaaa9']);wall(x,1.1,zz-.8,2.2,1.5,0,'#1d2f42','#7acbd0');for(let j=0;j<5;j++)wall(x-.8+j*.4,1.25,zz-.74,.26,.85+(j%3)*.13,0,['#5bbbbb','#e6bd79','#a1d5cd'][j%3])}for(let i=0;i<11;i++){const x=-8+i*1.6;wall(x,.7,-8.86,.12,2.8,0,'#5ec3bf');wall(x,1.15+i%4*.5,-8.82,1.4,.075,0,'#7cd7ca')}}
 if(['cocoa','bamboo','twilight'].includes(t)){const colors=t==='twilight'?['#ba815d','#d6ab77','#e2bf8f']:t==='bamboo'?['#436d4b','#5b8c64','#9cb588']:['#76a064','#679556','#aac681'];plane(-25,-28,25,-11.1,-.05,t==='twilight'?'#c0a77d':'#789d66');for(let i=0;i<14;i++){const x=-20+i*3.1,z=-15-i%3*3,h=2+i%4*.4;box(x,0,z,.19,h,.19,['#655744','#796750','#a29072']);for(let k=0;k<3;k++)prism(x+(k-1)*.35,z,h*.35,h*.6+k*.25,1.1,7,colors)}}
 if(t==='bamboo'){plane(-4,-6.5,4,-1.5,.014,'#587e78');plane(-3.6,-6.1,3.6,-1.9,.022,'#468b91');for(let i=0;i<8;i++){const x=-3+i*.85,z=-4+i%3*.6;face([[x-.32,.031,z],[x+.36,.031,z-.13],[x+.28,.031,z+.16]],'#e7ba82','#956c57')}for(const x of [-8.7,8.7])for(const z of [-5,0,5])lantern(x,z,'#a9c7a0')}
 if(t==='twilight'){for(const x of [-5,5]){const zz=x<0?-3:1;box(x,0,zz,2.2,.43,2.2,['#886d64','#6c585d','#c4ac92']);box(x,.43,zz-.7,2.2,.7,.25,['#7c6571','#8f7083','#c5a0b1'])}}
 if(t==='stars'){orb(-3,3,-26,5,'#4277ad','#6797bd',30);for(let i=0;i<12;i++){const x=-5+i*.85,y=1.9+i%3*.8;orb(x,y,-25.9,.38,'#81aa8c','#98b59b',7)}for(const x of [-8.7,8.7])for(const z of [-6,0,6])lantern(x,z,'#91b7d9')}
 labels.push({x:0,z:-8.7,y:open?1.2:4.15,text:desc.name,color:desc.c,max:28});
}



