// Original 8-direction billboard sprites. The gallery portrait remains unchanged.
import {AVATARS,paintCharacter} from './avatars.mjs?v=20261229r17';
const TAU=Math.PI*2;
const validId=id=>Number.isInteger(id)&&id>=0&&id<AVATARS.length?id:0;
const validView=view=>Number.isInteger(view)?((view%8)+8)%8:0;
// yaw=0 points north (-z). Relative bearing increases toward screen-right
// when the observer stands on the peer's right. Camera yaw is irrelevant:
// the billboard is seen from the line between their actual world positions.
export function avatarViewIndex(peerYaw,peerX,peerZ,observerX,observerZ){
 if(![peerYaw,peerX,peerZ,observerX,observerZ].every(Number.isFinite))return 0;
 const dx=observerX-peerX,dz=observerZ-peerZ;
 if(dx*dx+dz*dz<1e-10)return 0;
 return validView(Math.round((Math.atan2(dx,-dz)-peerYaw)*8/TAU));
}
// Directions 1,2,3 are right-front, right-profile, right-rear; 5..7 mirror
// these. Profile and rear are distinct original drawings, not narrowed fronts.
export function paintAvatarView(g,id,view=0){
 id=validId(id);view=validView(view);if(view===0){paintCharacter(g,id);return}
 const mirror=view>=5,sector=mirror?8-view:view,side=sector===2,rear=sector>=3,fullRear=sector===4;
 const c=AVATARS[id][0],ink='#29273c',tan='#f4c6a0',skinShadow='#c89078',cream='#f7edce';
 const w=side?.57:sector===1||sector===3?.79:1;
 g.save();if(mirror){g.translate(64,0);g.scale(-1,1)}
 const E=(x,y,rx,ry,a,b=a,line=ink)=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);if(a!==b){const d=g.createRadialGradient(x-rx*.3,y-ry*.38,.5,x,y,Math.max(rx,ry));d.addColorStop(0,a);d.addColorStop(1,b);g.fillStyle=d}else g.fillStyle=a;g.fill();if(line){g.strokeStyle=line;g.lineWidth=.85;g.stroke()}};
 const P=(v,a,line=ink)=>{g.beginPath();for(let i=0;i<v.length;i++)i?g.lineTo(...v[i]):g.moveTo(...v[i]);g.closePath();g.fillStyle=a;g.fill();if(line){g.strokeStyle=line;g.lineWidth=.85;g.stroke()}};
 const R=(x,y,a,b,col,line=ink)=>{g.fillStyle=col;g.fillRect(x,y,a,b);if(line){g.strokeStyle=line;g.lineWidth=.85;g.strokeRect(x,y,a,b)}};
 const L=(v,col,thick=1)=>{g.beginPath();for(let i=0;i<v.length;i++)i?g.lineTo(...v[i]):g.moveTo(...v[i]);g.lineCap='round';g.lineJoin='round';g.strokeStyle=col;g.lineWidth=thick;g.stroke()};
 const eyes=(x,y,sz=1)=>{E(x,y,3.7*sz,4.6*sz,cream,cream,null);E(x+1*sz,y,2.25*sz,3.2*sz,'#413649','#241f32',null);E(x+.4*sz,y-1.4*sz,.8*sz,.9*sz,'#fff','#fff',null)};
 const eyePair=(x,y,sz=1)=>{if(rear)return;if(!side)eyes(x-11*w,y,sz*.85);eyes(x+2*w,y,sz)};
 const smile=(x,y)=>{if(!rear)L([[x-3,y],[x,y+1.4],[x+3,y]],'#8f4e54',1)};
 const boots=(color='#424559',y=73)=>{if(side){E(27,y-2,6,5,color,'#252537');E(36,y,9,5,color,'#29283a')}else{E(32-10*w,y,8*w+1,5,color,'#272537');E(32+10*w,y,8*w+1,5,color,'#272537')}};
 function personBody(a,b,sk=tan,pack=false){
  boots(b);E(32,57,17*w,18,a,b);
  if(rear){L([[32,43],[32,70]],b,1.3);if(pack){R(23,43,18*w,20,b);R(25,46,14*w,13,a)}}
  if(!side)E(32-17*w,55,5.5,12,a,b);
  E(32+15*w,55,6,12,a,b);E(32+15*w,64,4.5,4.6,sk,skinShadow);
  if(!rear)L([[34+8*w,47],[37+9*w,60]],b,1.2);
 }
 function head(hair,shadow='#714d46',sk=tan,shape='short'){
  E(31,24,20*w+1,22,hair,shadow);
  if(rear){if(shape==='long'){P([[17,19],[16,40],[25,46],[39,44],[48,39],[45,19]],hair,shadow)}L([[25,9],[28,26],[24,39]],shadow,1.4);L([[37,9],[40,25],[39,40]],shadow,1.1);return}
  E(35,28,16*w+1,18,sk,skinShadow);
  if(side){P([[43,23],[49,31],[44,34],[44,40],[36,44],[31,36]],sk,skinShadow);E(29,31,4,5,sk,skinShadow);eyes(40,25,.9);smile(43,37)}
  else{E(22,29,3,5,sk,skinShadow);eyePair(37,26);smile(38,37)}
  if(shape==='long'){P([[16,12],[16,40],[24,44],[27,22],[38,16],[42,18],[37,9]],hair,shadow)}
  else P([[17,12],[29,5],[43,11],[48,18],[38,16],[30,22],[23,18],[19,27]],hair,shadow);
 }
 function animalBody(a,b){boots(b);E(32,57,18*w+1,19,a,b);if(!rear&&!side)E(33,58,9,10,cream,'#d4bda4',null);if(!side)E(32-15*w,58,5,10,a,b);E(32+13*w,58,6,11,a,b)}
 function ears(kind,a,b,inner='#e5a7b5'){
  const x1=32-13*w,x2=32+13*w;
  for(const x of side?[28]:[x1,x2]){
   if(kind==='long'){E(x,14,6,14,a,b);if(!rear)E(x,13,3.5,10,inner,inner,null)}
   else if(kind==='point'){P([[x-6,23],[x-7,4],[x+8,16],[x+7,26]],a);if(!rear)P([[x-4,9],[x+4,18],[x-3,21]],inner,null)}
   else{E(x,17,8,9,a,b);if(!rear)E(x,17,4,5,inner,inner,null)}
  }
 }
 function animalHead(a,b,muzzle,kind='round',snout='round'){
  ears(kind,a,b,muzzle);E(32,30,23*w+1,20,a,b);
  if(rear){L([[28,19],[30,35],[35,40]],b,1.2);return}
  const hx=side?43:39;
  if(snout==='beak')P([[hx-6,34],[hx+9,38],[hx-2,44]],muzzle);
  else if(snout==='long')P([[hx-7,31],[hx+11,35],[hx+5,44],[hx-9,42]],muzzle);
  else E(hx,39,side?9:11,7,muzzle,'#c6a894');
  if(snout!=='beak')E(hx+4,36,2.9,2.4,ink,ink,null);
  eyePair(side?39:35,26,.86);smile(hx+1,44);
 }
 const star=(x,y,r,col)=>{const a=[];for(let i=0;i<10;i++){const q=i*Math.PI/5-Math.PI/2,k=i%2?r*.4:r;a.push([x+k*Math.cos(q),y+k*Math.sin(q)])}P(a,col,null)};
 if(id<8||id===12){
  const base=id===12?'#a1b1bd':c,shadow=id===12?'#657b88':'#526a7c';
  const hw=22*w;R(32-hw,18,hw*2,36,base);R(32-17*w,28,34*w,43,shadow);
  // The side of the robot head/torso has depth and a panel seam.
  if(!fullRear){P([[32-hw,18],[32-hw+6,13],[32+hw+4,13],[32+hw,18]],base);R(32-hw,18,hw*2,36,base)}
  R(32-15*w,59,12*w,18,base);R(32+4*w,59,12*w,18,base);
  if(rear){R(32-13*w,23,26*w,22,shadow);L([[32-8*w,29],[32+8*w,29]],base,2);L([[32-8*w,36],[32+8*w,36]],base,2);R(32-9*w,51,18*w,10,base)}
  else{R(side?36:26,24,side?9:17,12,'#142c40');R(side?40:30,27,4,5,'#e7fff4');if(!side)R(37,27,3,5,'#e7fff4')}
  if(id===12){R(30,5,4,12,base);E(32,5,4,4,'#e37f74');R(32-18*w-6,47,6,17,shadow);R(32+17*w,47,6,17,shadow)}
 }else switch(id){
 case 8: // penguin
  E(32,47,23*w+1,30,'#283240','#161d29');if(!rear)E(side?39:35,52,12*w+2,20,cream,'#d0d4c9',null);
  E(32,22,22*w+1,18,'#29313c','#171b25');
  if(!rear){E(side?40:37,24,9,11,cream,'#d7dfdc',null);eyePair(39,25,.72);P([[39,30],[52,34],[40,40]],'#efb64d')}
  E(32-12*w,52,6,13,'#303846','#181d29');E(32+11*w,54,6,13,'#303846','#181d29');boots('#e8aa4c',75);break;
 case 9: // bear
  animalBody('#ba9068','#855e46');animalHead('#c29872','#946b4c','#e8c8a3');if(rear)E(32,61,4,5,'#c39973','#805d46');break;
 case 10: { // Fish: existing front portrait is a stylized side; other views are volumetric.
  const width=side?23:sector===3?18:fullRear?13:17;
  P([[19,41],[3,22],[4,59]],'#d26d43');E(34,40,width,21,'#efa956','#c86b42');P([[28,20],[35,6],[42,22]],'#dd8a54');P([[27,55],[37,69],[42,54]],'#dd8a54');
  if(!rear){L([[34,25],[38,42],[31,57]],'#b96643',2);E(47,34,5,6,cream);E(49,34,2.7,3.5,ink,ink,null);L([[51,43],[56,43]],'#9f4b3b',1.3)}
  else{L([[32,24],[28,40],[35,57]],'#b96643',2);if(fullRear)P([[29,30],[44,40],[29,52]],'#e88f52')}
  break;}
 case 11: // turned wooden pawn; asymmetric highlights move around its round body.
  E(32,73,20,5,'#d0c2a2','#685b4d');P([[14,70],[20,57],[26,38],[38,38],[44,57],[50,70]],'#c3b79e');P([[32-w*5,39],[32+w*1,39],[37,68],[23,68]],'#e7dcc2',null);E(32,35,12,5,'#a79579','#766451');E(32,20,15,16,'#d9cfb2','#9c8c70');E(side?37:rear?30:35,15,4,5,'#f1e6cb','#e2d7bb',null);break;
 case 13: { // butterfly wing planes are foreshortened as a pair.
  const s=side?.28:sector===3?.66:fullRear?1:.76;
  for(const d of [-1,1]){P([[32+d*2,39],[32+d*12*s,10],[32+d*28*s,4],[32+d*30*s,26],[32+d*22*s,43],[32+d*29*s,61],[32+d*17*s,70],[32+d*2,48]],rear?'#9869bd':'#b77dd0');P([[32+d*5,37],[32+d*13*s,16],[32+d*25*s,11],[32+d*22*s,30]],rear?'#c4a0e5':'#e6bded',null);E(32+d*16*s,53,4*s+1,6,'#f1c873','#daab83',null)}
  E(32,42,5,17,'#4d3558','#312739');E(32,23,5,5,'#4d3558','#312739');L([[30,22],[25,12]],ink);L([[34,22],[40,12]],ink);if(!rear)eyes(34,24,.45);break;}
 case 14:
  E(32,41,23*w+1,29,'#dfb29a','#a87f68');if(rear){E(32,32,20*w,20,'#5b493f','#443833');L([[27,16],[26,43]],'#83695a',2)}
  else{P([[15,29],[18,17],[33,12],[46,18],[50,25],[36,22],[23,25]],'#5c443d');P([[40,35],[51,45],[41,48]],'#b88b72');eyePair(39,35);E(41,56,7,2.8,'#a35f5a','#87464a',null)}break;
 case 15:
  boots('#5d5045');P([[23,35],[41,35],[52,71],[12,71]],'#557f88');if(!rear)P([[32,42],[42,41],[45,68],[27,69]],'#efe2c8');
  E(32+13*w,49,5,11,'#81a0a4','#4d7981');E(32+15*w,59,4,4,tan,skinShadow);
  head('#9d7149','#775137','#ebc09f','long');R(23,8,19,3,'#b85e70');P([[31,9],[24,2],[23,9],[30,12]],'#b85e70');P([[33,9],[40,2],[41,9],[34,12]],'#b85e70');if(rear)P([[24,47],[39,45],[45,56],[31,52],[19,56]],'#efe2c8');break;
 case 16: // pig's prominent snout, ears and coat from side/rear
  personBody('#3e747a','#294e58','#f0a9bc');if(!rear){P([[28,45],[41,47],[38,68],[31,54]],'#d9c8aa',null);R(36,57,2,2,'#e8cf9d',null)}
  ears('point','#f0a9bc','#da8a9f','#bc6f85');E(31,29,23*w+1,21,'#f7bac7','#dd8ca3');
  if(!rear){E(side?46:41,37,11,8,'#e994aa','#bc738a');E(side?50:45,37,2.2,2.9,'#8a4a63','#8a4a63',null);if(!side)E(38,37,2,2.6,'#8a4a63','#8a4a63',null);eyePair(37,25,.8)}else L([[27,19],[30,31],[33,39]],'#d98da0',1.2);
  L([[52,52],[52,75]],'#896a49',3);L([[49,52],[55,52]],'#e1c08e',2);break;
 case 17:
  personBody('#e8e5d4','#91a9b8',cream,true);E(32,27,24*w+2,24,'#f6f5dc','#9dbec9');if(rear){E(32,26,16*w+1,17,'#d3e2de','#8faeb7');L([[26,16],[37,16],[42,25]],'#fff',2);R(30,38,6,5,'#7f9daa')}
  else{E(side?39:36,26,14*w+4,19,'#88acba','#38566f');E(side?41:37,29,10*w+3,14,'#f2cba8','#c8907d');eyePair(40,25,.72);smile(42,36);L([[32,13],[38,11]],'#fff',2)}break;
 case 18:
  boots('#665075');P([[25,41],[39,41],[48,72],[17,72]],'#645398');if(rear)L([[27,50],[36,67]],'#9c7ac0',2);
  head('#b6b9c5','#838597','#efc69e');P([[12,27],[52,27],[40,1],[30,13]],'#7762ad');E(32,27,25*w,4,'#a58acb','#62477e');star(rear?30:39,16,4.5,'#f6d993');L([[48,49],[56,30]],'#e1bb84',2);star(57,27,5,'#f3dc85');break;
 case 19:
  personBody('#cf7d75','#8e5264');head('#b05237','#763f39',tan,'long');E(22,25,7,13,'#e07848','#963f38');if(!rear)P([[27,48],[42,48],[34,55]],'#f4dcc4');break;
 case 20:
  personBody('#739ab7','#445a78');head('#6e4f42');E(32,13,24*w+1,7,'#f2ebd5','#b7bdc0');R(32-17*w,14,34*w,4,'#3c617b');if(rear)P([[22,44],[42,44],[38,56],[26,56]],'#e6e6d8');else P([[30,47],[43,47],[35,57]],'#f6e9d6');break;
 case 21:
  personBody('#f0b65c','#b45a58');head('#b9774e');P([[11,18],[10,5],[27,12],[32,1],[42,12],[54,4],[52,22]],'#d486a6');for(const [x,y] of [[10,5],[32,3],[54,4]])E(x,y,3.8,3.8,'#f4d685','#c49c58');if(!rear)E(43,33,4,3.8,'#df615b','#9d5358');if(!rear)P([[26,45],[34,50],[43,45],[43,55],[34,53],[26,56]],'#f0dfb6');break;
 case 22:
  personBody('#c8a266','#866d4b',cream,true);E(32,28,24*w+2,25,'#d5ba7d','#89714c');if(rear){R(29,14,7,31,'#937a55');E(32,28,13*w,14,'#b79a65','#8a7150')}
  else{E(39,28,15*w+1,17,'#655c55','#473f40');E(41,29,12*w+1,11,'#a5d3cb','#4c7d89');eyePair(42,28,.67);L([[34,22],[39,18]],'#e2efdb',2)}E(19,29,5,8,'#bba164','#8d714a');break;
 case 23: // fox
  E(17,61,15,9,'#d9985b','#a8654b');E(7,58,7,5,'#f3ecd1','#d1c29e');animalBody('#d49251','#a96649');animalHead('#edb26c','#b66f4a','#f4e9ce','point','long');break;
 case 24: // cat
  L([[20,61],[9,53],[7,40],[10,37]],'#8c8797',7);animalBody('#bbb7b5','#777887');animalHead('#d0cbc8','#9995a2','#dfabb3','point');if(!rear)L([[43,34],[53,32],[54,39],[44,37]],'#656674',1);break;
 case 25:
  E(18,64,7,6,'#fff0e4','#c9a9bb');animalBody('#f2dbdd','#bb9aaa');animalHead('#fff0e4','#d8b9c6','#f0b9c4','long');break;
 case 26:
  E(32,55,23*w,20,'#98bf69','#60905c');boots('#b3d47e',71);E(32,33,25*w+1,20,'#b5d67d','#729f69');
  for(const x of side?[39]:[32-13*w,32+13*w]){E(x,19,10,11,'#acd17e','#6f9a62');if(!rear)eyes(x+1,19,1.2)}if(!rear)L([[34,39],[42,42],[50,39]],'#386656',1.8);if(rear)E(32,51,10*w+2,8,'#86a96a','#6b8b60');break;
 case 27:
  animalBody('#a78866','#685646');animalHead('#bf9f78','#826549','#e9bd6b','point','beak');if(rear){for(let y=44;y<68;y+=6)L([[23,y],[32,y+3],[41,y]],'#d2b693',1.5)}else E(32-12*w,52,7,13,'#b19370','#685646');break;
 case 28: // turtle shell is dominant from rear; long side neck.
  boots('#91b38b',66);E(31,53,24*w+1,20,'#86ae85','#5e805e');const shellX=rear?32:23;E(shellX,52,17*w+3,17,'#678e6e','#466b58');P([[shellX-12*w,43],[shellX,36],[shellX+12*w,43],[shellX+12*w,61],[shellX,68],[shellX-12*w,61]],'#9db079','#587461');L([[shellX-10*w,43],[shellX,51],[shellX+10*w,43],[shellX,51],[shellX,66]],'#587461',1.5);E(rear?32:40,27,15*w+1,18,'#c0d19a','#7eac7d');if(!rear){eyePair(42,25,.75);smile(45,35)}break;
 case 29:
  boots('#996a65');P([[25,34],[39,34],[46,69],[18,69]],'#e7d1b3');E(32,35,16*w+1,17,'#f7e0c1','#d3a992');if(!rear){eyePair(38,36,.8);smile(40,46)}E(32,19,30*w+2,17,'#e6a09a','#b76072');E(32,26,27*w+2,6,'#b86673','#92536a');for(const [x,y,r] of [[25,13,5],[34,7,6],[43,16,4]])E(x,y,r,r*.7,'#f9dec3','#e4b39a',null);break;
 case 30: // teapot handle/spout rotate rather than one face simply flipping.
  if(!fullRear){E(15,45,9,15,'#c0d6d5','#7f9baf');E(15,45,4,9,'#34485a','#34485a',null);P([[45,34],[62,27],[58,49],[47,54]],'#c0d6d5')}
  E(32,46,24*w+1,26,'#e8e6d2','#93b4bd');E(32,20,18*w+1,8,'#a9c8c9','#8ba0a9');E(32,12,5,5,'#f2c77b','#aa956a');if(!rear){eyePair(39,42,.85);smile(41,51)}else L([[24,60],[39,60]],'#91b9b5',3);break;
 case 31:
  personBody('#a0cda1','#5b9b81','#a0cda1');E(32,28,25*w+1,25,'#b4df9e','#699b83');for(const x of side?[29]:[19,45]){L([[x,12],[x-4,4]],'#699b83',2);E(x-4,4,4,4,'#e1bd7f','#aa9b63')}
  if(!rear){E(40,28,side?11:14,15,cream,'#cddfc8');E(43,29,6,8,'#6986b3','#344a6f');E(44,29,3,4,ink,ink,null);E(42,25,2,2,'#fff','#fff',null);smile(43,43)}break;
 case 32:
  for(let i=0;i<(side?4:6);i++){const x=32+(i-(side?1.5:2.5))*8*w;L([[x,48],[x+(i%2?4:-3),60],[x,76]],i%2?'#b4a1d9':'#9c8acc',3)}
  E(32,36,28*w+2,22,'#d1c1f0','#8a78b4');E(32,42,27*w+1,10,'#c9b4e8','#a18ec9');if(!rear){eyePair(39,34,.85);smile(41,44)}else L([[23,33],[30,27],[38,30]],'#ac9acf',1.7);break;
 case 33: {
  const s=side?.35:sector===3?.72:fullRear?1:.75;
  P([[32,18],[32-31*s,40],[32-11*s,54],[32,66],[32+11*s,54],[32+31*s,40]],'#88aec8');P([[32,23],[32-24*s,40],[32,55],[32+24*s,40]],rear?'#7395af':'#b4d8da');E(32,39,16*w,12,'#8bb6c3','#557f9e');if(!rear){eyePair(37,37,.7);smile(39,44)}L([[33,64],[40,71],[36,78]],'#4c799a',2.6);break;}
 case 34:
  P([[20,54],[8,67],[9,44],[23,38]],'#c66a65');if(!side)P([[44,54],[56,67],[55,44],[41,38]],'#c66a65');P([[25,63],[39,63],[42,75],[32,79],[22,75]],'#f2c17c');E(32,39,17*w+2,28,'#e8d8bd','#a79595');P([[32,1],[32-14*w,25],[32+14*w,25]],'#df8c80');if(!rear){E(side?40:36,35,10*w+1,12,'#7caabe','#3d657e');L([[36,30],[39,28]],'#ecf6ee',2)}else{R(28,34,8,16,'#ad9693');L([[29,36],[35,36],[35,48]],'#e4d2b4',1.2)}break;
 case 35:
  E(32,43,24,22,'#d7bf8c','#a4876d');L([[12,35],[26,39],[44,39],[53,36]],'#a28c71',2);const tilt=side?7:sector===3?14:18;L([[6,49+tilt/4],[20,56],[46,48],[62,49-tilt]],'#d5c6a1',8);L([[6,49+tilt/4],[20,56],[46,48],[62,49-tilt]],'#f2dca7',4);if(!rear){eyePair(39,38,.8);smile(41,46)}else L([[17,29],[30,32],[47,30]],'#b29272',2);star(11,13,6,'#f3db91');star(54,12,5,'#d9d2f0');break;
 case 36:
  E(32,59,9,18,'#93b46b','#628a59');P([[29,54],[12,46],[15,60],[28,65]],'#a3c47c');P([[35,55],[53,45],[50,60],[36,66]],'#9dc17d');for(let i=0;i<9;i++){const a=i*TAU/9;E(32+Math.cos(a)*19*w,29+Math.sin(a)*19,8*w+1,12,'#f2d683','#d99a66')}
  E(32,29,17*w+1,17,rear?'#a8c67a':'#e7b47a',rear?'#6e925d':'#d18d68');if(!rear){eyePair(37,27,.75);smile(39,37)}else{L([[25,23],[32,34],[39,23]],'#6b9260',2)}boots('#779b62',74);break;
 }
 g.restore();
}
// Lazy finite cache: at most 37×8 tiny transparent canvases. Existing front
// atlas can be passed to avoid allocating the front portraits twice.
export function createAvatarViewCache(createCanvas,frontSprites=[]){
 const cache=new Map();
 return {get(id,view){id=validId(id);view=validView(view);if(view===0&&frontSprites[id])return frontSprites[id];const key=id*8+view;if(!cache.has(key)){const canvas=createCanvas(64,80);canvas.width=64;canvas.height=80;paintAvatarView(canvas.getContext('2d'),id,view);cache.set(key,canvas)}return cache.get(key)},get size(){return cache.size}};
}
