globalThis.fetch=async()=>({ok:true,json:async()=>null});
import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);const {createCanvas}=require('@napi-rs/canvas');
const mobile=process.argv.includes('--mobile'),width=mobile?390:800,height=mobile?300:500;const html=fs.readFileSync(new URL('./gallery.html',import.meta.url),'utf8');class El{constructor(){this.textContent='';this.dataset={};this.listeners={};this.disabled=false}addEventListener(k,v){this.listeners[k]=v}getBoundingClientRect(){return{width,height,left:0,top:0}}focus(){}setPointerCapture(){}matches(){return false}}
const els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));const real=createCanvas(width,height),preview=createCanvas(64,80),map=createCanvas(112,136);for(const [id,node] of [['view',real],['preview',preview],['map',map]]){const e=els[id];for(const k of ['width','height'])Object.defineProperty(e,k,{get:()=>node[k],set:v=>node[k]=v});e.getContext=(...a)=>node.getContext(...a)}
const buttons=[...html.matchAll(/data-key="([^"]+)"/g)].map(m=>{const e=new El();e.dataset.key=m[1];return e});const blocked=process.argv.includes('--blocked');const keyboard={};globalThis.document={getElementById:id=>els[id],createElement:()=>createCanvas(64,80),querySelectorAll:()=>buttons,addEventListener:(k,v)=>keyboard[k]=v};globalThis.window={addEventListener(){}};const saved=new Map([['orbital-avatar-choice','16']]);globalThis.sessionStorage=blocked?{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)};globalThis.location={search:blocked?'?avatar=16':''};let frame;globalThis.requestAnimationFrame=f=>frame=f;
import {AVATARS} from './avatars.mjs';
await import('./gallery.mjs');assert.equal(els.selected.textContent,'ピンクのブタ');assert.match(els.galleryCount.textContent,/体のアバター/);assert.equal(els.cancel.href,'./?v=20261229r14&entry=1&avatar=16');let t=50;frame(t);fs.writeFileSync(mobile?'/tmp/orbital-gallery-mobile.png':'/tmp/orbital-gallery.png',real.toBuffer('image/png'));assert(real.toBuffer('image/png').length>5000);const clickPortrait=(clientX,id)=>{const e={pointerId:1,clientX,clientY:height*.452};els.view.onpointerdown(e);els.view.listeners.pointerup(e);assert.equal(els.selected.textContent,AVATARS[id][2]);assert.equal(saved.get('orbital-avatar-choice'),'16','click has not committed')};const dx=3.2*height*.86/7.94;clickPortrait(width/2-dx,15);clickPortrait(width/2+dx,20);clickPortrait(width/2,16);const evt={code:'KeyW',target:els.view,preventDefault(){}};keyboard.keydown(evt);for(let i=0;i<50;i++)frame(t+=50);keyboard.keyup(evt);const touch=buttons.find(b=>b.dataset.key==='KeyW');touch.onpointerdown({pointerId:2,preventDefault(){}});for(let i=0;i<51;i++)frame(t+=50);touch.listeners.pointerup();assert.equal(els.choose.disabled,false);els.choose.onclick();assert.equal(els.selected.textContent,AVATARS[16][2]);const turn={...evt,code:'ArrowRight'};keyboard.keydown(turn);for(let i=0;i<17;i++)frame(t+=50);keyboard.keyup(turn);keyboard.keydown(evt);for(let i=0;i<35;i++)frame(t+=50);keyboard.keyup(evt);if(!mobile)fs.writeFileSync('/tmp/orbital-gallery-window.png',real.toBuffer('image/png'));els.entrance.onclick();frame(t+=50);els.confirm.onclick();assert.equal(saved.get('orbital-avatar-choice'),'16');assert.equal(location.href,'./?v=20261229r14&entry=1&avatar=16');console.log('Gallery actual entry PASS: 3D native Canvas, saved avatar, keyboard walk, near selection, confirm ID.');
if(AVATARS.length>=37){
 // Walk the original east promenade around the old island, then cross the
 // new north vestibule and select from the first new island. No teleport.
 els.entrance.onclick();
 const frameTimes=[];
 const walk=(code,n)=>{
  const e={...evt,code},b=buttons.find(x=>x.dataset.key===code);
  if(mobile&&b)b.onpointerdown({pointerId:3,preventDefault(){}});else keyboard.keydown(e);
  for(let i=0;i<n;i++){const start=performance.now();frame(t+=50);frameTimes.push(performance.now()-start)}
  if(mobile&&b)b.listeners.pointerup();else keyboard.keyup(e);
 };
 walk('KeyD',45);walk('KeyW',112);walk('KeyA',45);fs.writeFileSync(mobile?'/tmp/orbital-r11-wing-mobile.png':'/tmp/orbital-r11-wing.png',real.toBuffer('image/png'));fs.writeFileSync('/tmp/orbital-r11-gallery-map.png',map.toBuffer('image/png'));walk('KeyA',21);walk('KeyW',10);assert.equal(els.choose.disabled,false,'new first portrait nearby');els.choose.onclick();assert.equal(els.selected.textContent,AVATARS[17][2],'first new portrait selected by actual route'); 
 // Continue along the west wall to the final new portrait.
 walk('KeyA',43);walk('KeyW',86);walk('ArrowLeft',17);
 assert.equal(els.choose.disabled,false,'37th portrait nearby');els.choose.onclick();assert.equal(els.selected.textContent,AVATARS[36][2],'37th portrait selected by actual route');
 fs.writeFileSync(mobile?'/tmp/orbital-r11-gallery-new-mobile.png':'/tmp/orbital-r11-gallery-new.png',real.toBuffer('image/png'));
 els.confirm.onclick();assert.equal(location.href,'./?v=20261229r14&entry=1&avatar=36');if(!blocked)assert.equal(saved.get('orbital-avatar-choice'),'36');
 frameTimes.sort((a,b)=>a-b);console.log('Expanded gallery native Canvas render ms median/p95:',frameTimes[Math.floor(frameTimes.length*.5)].toFixed(2),frameTimes[Math.floor(frameTimes.length*.95)].toFixed(2),'('+frameTimes.length+' frames)');
 console.log('Expanded gallery actual walking PASS: 18th and 37th portrait, '+(mobile?'touch movement':'keyboard movement')+', explicit new ID confirmation'+(blocked?', blocked-storage URL fallback':'')+'.');
}



