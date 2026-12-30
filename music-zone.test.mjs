import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const TAU=2*Math.PI,HUB_R=12,RING_IN=20,RING_OUT=28,LOW=-1.2;
const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const polar=(r,a,y=0)=>[r*Math.cos(a),y,r*Math.sin(a)];
const angles=Array.from({length:6},(_,i)=>-Math.PI/2+i*Math.PI/3);
const stairs=angles.map(a=>a+Math.PI/6);
function radial(x,z,a){return {along:x*Math.cos(a)+z*Math.sin(a),across:-x*Math.sin(a)+z*Math.cos(a)}}
function stairAt(x,z){return stairs.map(a=>({a,...radial(x,z,a)})).find(q=>q.along>=10.7&&q.along<=21.0&&Math.abs(q.across)<=2.15)}
function zoneAt(x,z){const r=Math.hypot(x,z);if(r<=HUB_R)return 'hub';if(r>=RING_IN&&r<=RING_OUT)return 'lower';if(x>=26.8&&x<=37&&Math.abs(z)<=2.2)return 'exterior';if(stairAt(x,z))return 'stairs';return 'void'}

const source=readFileSync('station.mjs','utf8');
const music=source.slice(source.indexOf('let musicZoneMuted='),source.indexOf("\n$('bgm').addEventListener"));
let paused=true,plays=0,pauses=0;const state={room:'plaza',x:0,z:7,active:true,joining:false};const document={hidden:false};let musicOn=true;const labels={};const a={get paused(){return paused},getAttribute(){return this.src},pause(){paused=true;pauses++},play(){paused=false;plays++;return Promise.resolve()}};const $=id=>id==='bgm'?a:id;const text=(k,v)=>labels[k]=v;const roomInfo=()=>({track:1});const setVolume=()=>{};
const {musicChange,syncMusicZone}=eval(music+'\n({musicChange,syncMusicZone})');
musicChange();assert.equal(paused,false);assert.equal(plays,1);
state.x=24;state.z=0;syncMusicZone();assert.equal(paused,true);assert.equal(labels.musicStatus,'回廊内：BGM停止中');const n=pauses;syncMusicZone();assert.equal(pauses,n);
musicChange();assert.equal(paused,true);
state.x=0;state.z=7;syncMusicZone();assert.equal(paused,false);assert.equal(plays,2);
state.x=24;syncMusicZone();musicOn=false;state.x=0;syncMusicZone();assert.equal(paused,true);
musicOn=true;state.x=24;syncMusicZone();state.room='room1';state.joining=true;syncMusicZone();assert.equal(paused,true);state.joining=false;syncMusicZone();assert.equal(paused,false);
state.room='plaza';state.joining=true;state.x=24;syncMusicZone();assert.equal(paused,true);
state.joining=false;state.x=0;document.hidden=true;syncMusicZone();assert.equal(paused,true);
console.log('BGM transition tests PASS: hub, corridor, repeat frames, user OFF, room transition, hidden tab.');
