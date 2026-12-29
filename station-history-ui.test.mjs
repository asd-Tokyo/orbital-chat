globalThis.fetch=async()=>({ok:true,json:async()=>({a:{mode:'online',at:Date.now(),room:'plaza'},b:{mode:'online',at:Date.now(),room:'room6'},c:{mode:'online',at:Date.now(),room:'room1a'},d:{mode:'solo',at:Date.now()}})});
import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');class Element{constructor(id=''){this.id=id;this.children=[];this.hidden=['helpPanel','musicPanel','leave'].includes(id);this.value='';this.dataset={};this.style={};this.attrs={};this.classList={toggle(){}};this.disabled=false;this.checked=false;this.listeners={};this.textContent='';}append(...x){this.children.push(...x)}appendChild(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=String(v)}getAttribute(k){return this.attrs[k]??(k==='src'?this.src:null)}addEventListener(k,v){this.listeners[k]=v}getBoundingClientRect(){return {width:800,height:500}}focus(){document.activeElement=this}setPointerCapture(){}matches(){return false}pause(){this.paused=true}play(){this.playCalls=(this.playCalls||0)+1;this.paused=false;return Promise.resolve()}}
const els=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));const real=createCanvas(800,500),small=createCanvas(144,144);for(const [id,node] of [['view',real],['map',small]]){const e=els[id];for(const k of ['width','height'])Object.defineProperty(e,k,{get:()=>node[k],set:v=>node[k]=v});e.getContext=(...args)=>node.getContext(...args)}
const keyboard={};globalThis.document={hidden:false,activeElement:null,getElementById:id=>els[id],createElement:tag=>{if(tag==='canvas')return createCanvas(64,80);return new Element()},querySelectorAll:()=>[els.turnLeft,els.turnRight],addEventListener:(k,v)=>keyboard[k]=v};globalThis.window={addEventListener(){}};const savedMuted=process.argv.includes('--saved-muted'),prefs=new Map(savedMuted?[['orbital-music',JSON.stringify({enabled:false,volume:35})]]:[]);globalThis.localStorage={getItem:k=>prefs.get(k)||null,setItem:(k,v)=>prefs.set(k,v)};let frame;globalThis.requestAnimationFrame=f=>frame=f;globalThis.setTimeout=(fn)=>{return 1};globalThis.clearTimeout=()=>{};
const returned=process.argv.includes('--returned-avatar');globalThis.location={search:returned?'?avatar=16':''};const choices=new Map();globalThis.sessionStorage={getItem:k=>choices.get(k)??null,setItem:(k,v)=>choices.set(k,v)};
const mockSource=`
export class StationNetwork {
 constructor(cb){this.cb=cb;this.uid='self';this.room=null;this.now=()=>Date.now();this.attendance={start:async(mode)=>{this.mode=mode}};globalThis.testNetwork=this}
 async start(){this.cb.connection(true)}
 async move(room){this.room=room;const now=Date.now();this.cb.people({peer:{name:'Peer',avatar:16,x:0,z:2,yaw:0,at:now}});const rows=[{uid:'departed',name:'Former',text:'History in '+room,at:now-2000},{uid:'peer',name:'Peer',text:'Duplicate live',at:now-1000},{uid:'old',name:'Old',text:'Expired message',at:now-600001}];this.cb.message('peer',{name:'Peer',text:'Duplicate live',at:now-1000});this.cb.history(room,rows);return true}
 setPosition(){} async close(){} async send(){}
}`;
const {registerHooks}=await import('node:module');
const hook=registerHooks({resolve(specifier,context,next){if(specifier==='./network.mjs?v=20261230r19')return {url:'data:text/javascript,'+encodeURIComponent(mockSource),shortCircuit:true};return next(specifier,context)}});
await import('./station.mjs');
hook.deregister();
els.nickname.value='Test';els.consent.checked=true;els.archiveConsent.checked=true;
els.loginForm.onsubmit({preventDefault(){}});
for(let i=0;i<20&&!els.login.hidden;i++)await Promise.resolve();
assert.equal(els.login.hidden,true);
const messages=()=>els.chatLog.children.filter(el=>el.className==='msg').map(el=>el.children[2].textContent);
assert.deepEqual(messages(),['History in plaza','Duplicate live'],'previous rows available at initial join, one duplicate only, expired excluded');
els.range.value='near';els.range.onchange();assert.ok(!messages().includes('History in plaza'));
els.range.value='room';els.range.onchange();els.clearChat.onclick();assert.deepEqual(messages(),[]);
testNetwork.cb.history('plaza',[{uid:'other',name:'Other',text:'Late history',at:Date.now()}]);assert.deepEqual(messages(),[],'clear suppresses delayed history');
await els.roomList.children[6].onclick();assert.deepEqual(messages(),['History in room6','Duplicate live'],'new room gets only its own history');
testNetwork.cb.history('plaza',[{uid:'other',name:'Other',text:'Wrong room',at:Date.now()}]);assert.ok(!messages().includes('Wrong room'));
await els.leave.onclick();await els.offline.onclick();assert.equal(testNetwork.mode,'solo');assert.equal(els.connection.textContent,'PREVIEW / 人数のみ共有');assert.equal(els.message.disabled,true);assert.deepEqual(messages(),[]);
console.log('Station actual UI with mocked network PASS: initial history before active, duplicate/expiry filter, near filter, clear suppression, room switch, old callback rejection, count-only preview default.');

