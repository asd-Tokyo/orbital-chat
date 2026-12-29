import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {AVATARS,paintCharacter} from './avatars.mjs';
import {avatarId} from './avatar-choice.mjs';
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
assert.equal(AVATARS.length,37);
const w=8*132,h=5*152,c=createCanvas(w,h),g=c.getContext('2d');
g.fillStyle='#152230';g.fillRect(0,0,w,h);g.textAlign='center';
const hashes=new Set();
for(let i=0;i<37;i++){assert.equal(avatarId(String(i)),i);const sprite=createCanvas(64,80),x=sprite.getContext('2d');paintCharacter(x,i);
 const rgba=x.getImageData(0,0,64,80).data;let n=0;for(let k=3;k<rgba.length;k+=4)if(rgba[k])n++;assert(n>400&&n<5120,'sprite nonempty and transparent '+i);
 const hash=Buffer.from(rgba).toString('base64');assert(!hashes.has(hash),'distinct sprite '+i);hashes.add(hash);
 const px=i%8*132,py=Math.floor(i/8)*152;g.fillStyle='#263a4b';g.fillRect(px+5,py+5,122,142);g.drawImage(sprite,px+25,py+8,82,103);g.fillStyle='#c5dae5';g.font='12px sans-serif';g.fillText(String(i)+' '+AVATARS[i][2],px+66,py+132,122)}
for(const i of [-1,37,99,17.5,'NaN','foo'])assert.equal(avatarId(i),null);
fs.writeFileSync('/tmp/ORBITAL-r11-37-avatars.png',c.toBuffer('image/png'));console.log('Avatar PASS: 37 stable valid IDs, 37 distinct non-empty transparent sprites, invalid IDs denied; contact sheet generated.');
