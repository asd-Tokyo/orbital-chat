import assert from 'node:assert/strict';
import fs from 'node:fs';
import {setupChatResize} from './chat-resize.mjs';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('./station.css',import.meta.url),'utf8');
assert.match(html,/id="chatResize"[^>]*role="separator"[^>]*aria-orientation="horizontal"/);
assert.match(css,/\.chatResize\{[^}]*touch-action:none/);
assert.match(css,/\.roomPanel\{[^}]*overflow:auto/);
assert.match(css,/\.chatPanel #chatForm\{[^}]*position:sticky/);
assert.doesNotMatch(css,/chat-expanded[^}]*grid-template-columns/,'no horizontal resize CSS');
let count=0;
function fixture(mobile=false,landscape=false,total=720){
 const events={},styles=new Map(),ids=['stationLayout','sidePanel','chatPanel','chatResize','chatLog','expandChat','chatHeading','chatTools','chatForm','chatStatus'], els={};
 const dims={stationLayout:total,sidePanel:total,chatResize:mobile?32:24,chatHeading:20,chatTools:mobile?70:36,chatForm:36,chatStatus:14};
 for(const id of ids){
  const attrs=new Map(),listeners={};
  els[id]={attrs,listeners,scrollTop:200,scrollHeight:1000,clientHeight:150,
   getBoundingClientRect(){let height=dims[id]||0;if(id==='chatPanel')height=parseInt(styles.get('--chat-height'))||260;if(id==='sidePanel'&&mobile&&!landscape)height=parseInt(styles.get('--mobile-side-height'))||Math.max(220,total*.48);return{height,width:320}},
   classList:{toggle(){}},setAttribute(k,v){attrs.set(k,v)},addEventListener(k,f){listeners[k]=f},
   setPointerCapture(id){this.captured=id},focus(){this.focused=true},
   style:{setProperty(k,v){styles.set(k,v)},removeProperty(k){styles.delete(k)}}
  };
 }
 globalThis.window={matchMedia(q){return {matches:q.includes('orientation')?landscape:mobile}},addEventListener(k,f){events[k]=f}};
 const api=setupChatResize(id=>els[id]);assert.ok(api);
 const {chatResize:h,expandChat:b,chatLog:log}=els;
 const ev=(v={})=>({pointerId:7,button:0,clientY:400,preventDefault(){this.prevented=true},stopPropagation(){this.stopped=true},...v});
 const key=(key,rest={})=>h.listeners.keydown(ev({key,...rest}));
 const styleHeight=()=>parseInt(styles.get('--chat-height'));
 assert.equal(log.scrollTop,200);assert.equal(b.attrs.get('aria-expanded'),'false');
 const original=styleHeight(),limits=api.getBounds();
 h.listeners.pointerdown(ev());assert.equal(h.captured,7);assert.ok(h.focused);h.listeners.pointermove(ev({clientY:360}));assert.equal(styleHeight(),Math.min(original+40,limits.max));h.listeners.pointermove(ev({clientY:350,pointerId:9}));assert.equal(styleHeight(),Math.min(original+40,limits.max));
 h.listeners.pointerup(ev());h.listeners.pointermove(ev({clientY:200}));assert.equal(styleHeight(),Math.min(original+40,limits.max));assert.equal(log.scrollTop,200);
 h.listeners.pointerdown(ev());h.listeners.pointermove(ev({clientY:-99999}));assert.equal(styleHeight(),limits.max);h.listeners.pointercancel(ev());h.listeners.pointermove(ev({clientY:99999}));assert.equal(styleHeight(),limits.max);
 key('Home');assert.equal(styleHeight(),limits.min);key('ArrowUp');assert.equal(styleHeight(),Math.min(limits.min+20,limits.max));key('ArrowDown',{shiftKey:true});assert.equal(styleHeight(),limits.min);key('End');assert.equal(styleHeight(),limits.max);assert.equal(h.attrs.get('aria-valuenow'),String(limits.max));
 key('Home');b.onclick();assert.equal(styleHeight(),limits.max);assert.equal(b.attrs.get('aria-expanded'),'true');b.onclick();assert.equal(styleHeight(),limits.min);assert.equal(b.attrs.get('aria-expanded'),'false');
 key('End');log.scrollTop=850;key('ArrowDown');assert.equal(log.scrollTop,log.scrollHeight,'bottom anchor remains');
 dims.stationLayout=total-130;dims.sidePanel=total-130;events.resize();assert.ok(styleHeight()<=api.getBounds().max);
 assert.ok(!styles.has('--chat-width'));
 if(mobile&&!landscape){assert.ok(styles.has('--mobile-side-height'));assert.ok(parseInt(styles.get('--mobile-side-height'))<=api.getBounds().sideMax+1)}else assert.ok(!styles.has('--mobile-side-height'));
 count++;
}
fixture();fixture(true);fixture(true,true,390);fixture(true,false,400);
console.log('r11 chat resize PASS:',count,'desktop/portrait touch/landscape/short viewports, pointer drag/cancel/multi-pointer, keyboard min/max, scroll anchor and restore, responsive bounds; DOM logic mock + CSS structure (not real browser).');
