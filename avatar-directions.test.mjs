import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import {AVATARS,paintCharacter} from './avatars.mjs';
import {avatarViewIndex,paintAvatarView,createAvatarViewCache} from './avatar-directions.mjs';
const require=createRequire(import.meta.url),{createCanvas}=require('@napi-rs/canvas'),TAU=Math.PI*2;
for(let base=0;base<8;base++)for(let v=0;v<8;v++){
 const yaw=base*TAU/8,angle=yaw+v*TAU/8;
 assert.equal(avatarViewIndex(yaw,4,5,4+Math.sin(angle)*3,5-Math.cos(angle)*3),v);
 assert.equal(avatarViewIndex(yaw+TAU,4,5,4+Math.sin(angle)*3,5-Math.cos(angle)*3),v);
}
assert.equal(avatarViewIndex(NaN,0,0,1,2),0);
assert.equal(avatarViewIndex(0,1,2,1,2),0);
assert.equal(avatarViewIndex(0,0,0,1,0),2);
assert.equal(avatarViewIndex(0,0,0,-1,0),6);
const cache=createAvatarViewCache(createCanvas),hash=c=>createHash('sha256').update(Buffer.from(c.getContext('2d').getImageData(0,0,64,80).data)).digest('hex');
const count=AVATARS.length;assert.equal(count,37);
const sheet=createCanvas(8*104,count*112),g=sheet.getContext('2d');
g.fillStyle='#131f30';g.fillRect(0,0,sheet.width,sheet.height);g.textBaseline='top';
let minAlpha=Infinity,maxAlpha=0,minimum=8;
const start=performance.now();
for(let id=0;id<count;id++){
 const original=createCanvas(64,80);paintCharacter(original.getContext('2d'),id);
 const seen=new Set();
 for(let v=0;v<8;v++){
  const sprite=cache.get(id,v);assert.equal(cache.get(id,v),sprite,'stable memoized ref');
  const ctx=sprite.getContext('2d'),pixels=ctx.getImageData(0,0,64,80).data;
  let area=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>127)area++;
  minAlpha=Math.min(minAlpha,area);maxAlpha=Math.max(maxAlpha,area);assert(area>250&&area<5000,id+':'+v+' silhouette visible');
  if(v===0)assert.equal(hash(sprite),hash(original),'front unchanged: '+id);
  seen.add(hash(sprite));
  g.drawImage(sprite,v*104+20,id*112+7,64,80);g.font='12px sans-serif';g.fillStyle='#c8e4ed';g.fillText(id+' / '+['front','3/4 R','R','rear R','back','rear L','L','3/4 L'][v],v*104+7,id*112+91);
 }
 assert(seen.size>=6,'directional variants distinct id '+id);minimum=Math.min(minimum,seen.size);
}
assert.equal(cache.size,37*8);assert.equal(cache.get(-1,0),cache.get(0,0));assert.equal(cache.get(99,-1),cache.get(0,7));
const front=createCanvas(64,80);const c2=createAvatarViewCache(createCanvas,[front]);assert.equal(c2.get(0,0),front);assert.equal(c2.size,0);
console.log('Avatar directions PASS: 128 angular mappings, 296 native Canvas directions; all 37 fronts pixel-identical, each ID ≥'+minimum+' different renders, alpha pixels '+minAlpha+'–'+maxAlpha+', cached sprites '+cache.size+', total test/draw '+Math.round(performance.now()-start)+'ms.');
if(process.argv.includes('--sheet'))fs.writeFileSync('/tmp/orbital-r14-directional-avatars.png',sheet.toBuffer('image/png'));
