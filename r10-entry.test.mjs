globalThis.fetch=async()=>({ok:true,json:async()=>null});
import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');class Element{constructor(id=''){this.id=id;this.children=[];this.hidden=['helpPanel','musicPanel','leave'].includes(id);this.value='';this.dataset={};this.style={};this.attrs={};this.classes=new Set();this.classList={toggle:(name,on)=>on?this.classes.add(name):this.classes.delete(name)};this.disabled=false;this.checked=false;this.listeners={};this.textContent='';this.scrollTop=0;this.scrollHeight=1000;this.clientHeight=150;}append(...x){this.children.push(...x)}appendChild(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??(k==='src'?this.src:null)}addEventListener(k,v){this.listeners[k]=v}getBoundingClientRect(){return {width:800,height:500}}focus(){document.activeElement=this}setPointerCapture(){}matches(){return false}pause(){this.paused=true}play(){this.playCalls=(this.playCalls||0)+1;this.paused=false;return Promise.resolve()}}
const els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));const real=createCanvas(800,500),small=createCanvas(144,144);for(const [id,node] of [['view',real],['map',small]]){const e=els[id];for(const k of ['width','height'])Object.defineProperty(e,k,{get:()=>node[k],set:v=>node[k]=v});e.getContext=(...args)=>node.getContext(...args)}
const buttons=[...html.matchAll(/data-move="([^"]+)"/g)].map(m=>{const e=new Element();e.dataset.move=m[1];return e});const keyboard={};globalThis.document={hidden:false,activeElement:null,getElementById:id=>els[id],createElement:tag=>{if(tag==='canvas')return createCanvas(64,80);return new Element()},querySelectorAll:()=>[...buttons,els.turnLeft,els.turnRight],addEventListener:(k,v)=>keyboard[k]=v};globalThis.window={addEventListener(){}};const savedMuted=process.argv.includes('--saved-muted'),prefs=new Map(savedMuted?[['orbital-music',JSON.stringify({enabled:false,volume:35})]]:[]);globalThis.localStorage={getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v)};let frame;globalThis.requestAnimationFrame=f=>frame=f;globalThis.setTimeout=(fn)=>{return 1};globalThis.clearTimeout=()=>{};

const mobile=process.argv.includes('--mobile');globalThis.location={search:'?v=20261229r18&entry=1&avatar=16',replace(){throw Error('Unexpected redirect after explicit gallery selection')}};const choices=new Map();globalThis.sessionStorage={getItem:k=>choices.get(k)??null,setItem:(k,v)=>choices.set(k,v)};await import('./entry-point.mjs');assert.equal(els.avatarSelected.textContent,'ピンクのブタ');assert.equal(choices.get('orbital-gallery-entry-v11'),'1');await els.offline.onclick();
els.chatLog.scrollTop=200;els.expandChat.onclick();assert.equal(els.expandChat.attrs['aria-expanded'],'true');assert(els.stationLayout.classes.has('chat-expanded'));assert.equal(els.chatLog.scrollTop,200);els.expandChat.onclick();assert(!els.stationLayout.classes.has('chat-expanded'));assert.equal(els.chatLog.scrollTop,200);
let t=100;const press=(code,n)=>{const moves={KeyW:'forward',KeyS:'back',KeyA:'left',KeyD:'right'},touch=mobile&&buttons.find(b=>b.dataset.move===moves[code]);if(touch)touch.onpointerdown({pointerId:2,preventDefault(){}});else keyboard.keydown({code,target:els.view,preventDefault(){}});for(let i=0;i<n;i++)frame(t+=50);if(touch)touch.listeners.pointerup();else keyboard.keyup({code})};


import {ANNEX_ROOMS,ROOMS} from './room-model.mjs';
const roomButtons=els.roomList.children[7].children[1].children;
assert.equal(roomButtons.length,12);
const bench=[];
for(let i=0;i<12;i++){
 const r=ANNEX_ROOMS[i];await roomButtons[i].onclick();frame(t+=50);
 assert.equal(els.location.textContent,r.name);
 assert.equal(els.bgm.src,'./bgm/invention-'+r.track+'.mp3');
 fs.writeFileSync('/tmp/orbital-r10-'+r.id+'.png',real.toBuffer('image/png'));
 for(let j=0;j<5;j++){const begin=performance.now();frame(t+=50);bench.push(performance.now()-begin)}
}
await els.roomList.children[1].onclick();for(let i=0;i<12;i++)frame(t+=50);
press('KeyA',30);press('KeyS',14);await Promise.resolve();frame(t+=50);
console.log('walked to',els.location.textContent);
assert.equal(els.location.textContent,'SUNBEAT');
for(let i=0;i<12;i++)frame(t+=50);press('KeyS',14);await Promise.resolve();frame(t+=50);assert.equal(els.location.textContent,'JOY ATRIUM');
bench.sort((a,b)=>a-b);console.log('r10 12 room entries/actual native Canvas: all title/audio mappings; sample median/p95 ms',bench[Math.floor(bench.length*.5)].toFixed(2),bench[Math.floor(bench.length*.95)].toFixed(2),'auto-walk and return',mobile?'touch':'keyboard');



