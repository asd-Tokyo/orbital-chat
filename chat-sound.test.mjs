import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PresenceChime} from './presence-sound.mjs';

// Exercise the real audio generator without requiring speakers or a microphone.
let buffers=[],started=[],stopped=0,gains=[];
class FakeAudio {
 constructor(){this.sampleRate=48000;this.currentTime=1;this.state='running';this.destination={}}
 createBuffer(channels,length,rate){assert.equal(channels,1);assert.equal(rate,48000);const data=new Float32Array(length);buffers.push(data);return {getChannelData:()=>data}}
 createBufferSource(){return {connect(){},disconnect(){},start(){started.push(this.buffer)},stop(){stopped++}}}
 createGain(){const g={gain:{value:0},connect(){},disconnect(){}};gains.push(g);return g}
}
globalThis.AudioContext=FakeAudio;
const chime=new PresenceChime();
assert.equal(chime.playChat(),false,'no sound before a user gesture');
chime.unlock();assert.equal(chime.playChat(),true);
assert.equal(buffers[0].length,2016);assert.equal(gains[0].gain.value,.038);
assert.equal(buffers[0][0],0);assert.ok(Math.abs(buffers[0].at(-1))<.0001);
assert.ok(buffers[0].some(x=>Math.abs(x)>.05));
assert.ok(Math.max(...buffers[0].map(Math.abs))*.038<.038);
assert.equal(chime.playChat(),false,'coalesce rapid bursts');
chime.ctx.currentTime+=.1;assert.equal(chime.playChat(),true);
chime.stop();assert.equal(stopped,0,'presence mute alone must not stop chat click');
chime.stopChat();assert.equal(stopped,2);
chime.ctx.state='suspended';assert.equal(chime.playChat(),false);
delete globalThis.AudioContext;

// Use the exact station receive and history functions with deterministic fake UI,
// no extra Firebase traffic, and no real participants.
const src=readFileSync(new URL('./station.mjs',import.meta.url),'utf8');
const receiveCode=src.slice(src.indexOf('function addMessage('),src.indexOf('setupChatResize($);'));
const now=1700000000000;let clicks=0,draws=0;
const state={active:true,joining:false,leaving:false,offline:false,room:'plaza',x:0,z:0,blocked:new Set(),people:{peer:{x:1,z:1},far:{x:10,z:0}},messages:[],historySuppressed:false,net:{uid:'self',room:'plaza',connected:true,now:()=>now}};
const opts={range:{value:'room'},chatSoundEnabled:{checked:true}},doc={hidden:false};
const receive=new Function('state','$','chime','doc','distance','lineClear','drawMessages','document',receiveCode+'\nreturn {receive,receiveHistory}')(state,id=>opts[id],{playChat(){clicks++}},doc,(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),()=>true,()=>draws++,doc);
const msg=(text,at=now)=>({name:'Test',text,at});
receive.receiveHistory('plaza',[{uid:'peer',...msg('history',now-1000)}]);assert.equal(clicks,0);assert.equal(state.messages.length,1);
receive.receive('peer',msg('live'));assert.equal(clicks,1);
receive.receive('peer',msg('live'));assert.equal(clicks,1,'duplicate ignored');
receive.receive('peer',msg('history',now-1000));assert.equal(clicks,1,'history overlap ignored');
receive.receive('self',msg('self'));assert.equal(clicks,2);
state.blocked.add('peer');receive.receive('peer',msg('muted'));assert.equal(clicks,2);state.blocked.clear();
opts.range.value='near';receive.receive('far',msg('far'));assert.equal(clicks,2);
receive.receive('peer',msg('near'));assert.equal(clicks,3);opts.range.value='room';
opts.chatSoundEnabled.checked=false;receive.receive('peer',msg('sound off'));assert.equal(clicks,3);opts.chatSoundEnabled.checked=true;
doc.hidden=true;receive.receive('peer',msg('hidden'));assert.equal(clicks,3);doc.hidden=false;
state.joining=true;receive.receive('peer',msg('joining'));assert.equal(clicks,3);state.joining=false;
state.leaving=true;receive.receive('peer',msg('leaving'));assert.equal(clicks,3);state.leaving=false;
state.offline=true;receive.receive('peer',msg('preview'));assert.equal(clicks,3);state.offline=false;
state.net.room='elsewhere';receive.receive('peer',msg('other room'));assert.equal(clicks,3);state.net.room='plaza';
state.net.connected=false;receive.receive('peer',msg('disconnected'));assert.equal(clicks,3);state.net.connected=true;
receive.receive('peer',msg('old reconnect',now-5001));assert.equal(clicks,3);
receive.receive('peer',msg('fresh'));assert.equal(clicks,4);
assert.ok(draws>clicks);assert.ok(!state.messages.some(m=>m.text==='muted'||m.text==='other room'||m.text==='preview'));
console.log('PASS: 42ms quiet transient, independent mute, burst coalescing, live/own/history/duplicate/blocked/near/muted/hidden/transition/preview/other room/reconnect checks.');
