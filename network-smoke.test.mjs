import assert from 'node:assert/strict';import {StationNetwork} from './network.mjs';
globalThis.document={removeEventListener(){}};
const data=new Map(),watchers=new Set(),disconnects=new Map(),errors=[],events={};
let tick=0,serial=0;const now=()=>tick=Math.max(Date.now(),tick+1),roomOf=uid=>data.get('membership/'+uid)?.room;
function snapshot(prefix){const found={};for(const [k,v] of data)if(k.startsWith(prefix+'/')&&k.slice(prefix.length+1).split('/').length===1)found[k.slice(prefix.length+1)]=structuredClone(v);return Object.keys(found).length?found:null}
function emit(path){for(const w of [...watchers])if(path.startsWith(w.path+'/')&&roomOf(w.uid)===w.path.split('/')[1])w.cb({val:()=>snapshot(w.path)})}
function sdk(uid){return{
 ref:(_,p)=>{if(p==='')throw Error('invalid empty path');return p??'';},serverTimestamp:now,push:()=>({key:'-NMsg'+String(++serial).padStart(17,'0')}),get:async path=>({val:()=>data.get(path)||null}),async update(path,v){assert.equal(path,'');const key=Object.keys(v).find(k=>k.includes('/messages/'));assert.equal(Object.keys(v).length,3);for(const [k,x] of Object.entries(v))data.set(k,structuredClone(x));emit(key)},query:(path,...args)=>({path,args}),orderByChild:v=>['order',v],limitToLast:v=>['limit',v],
 onDisconnect(path){return {remove:async()=>{if(disconnects.has(uid+'fail'))throw Error('registration failed');disconnects.set(uid+':'+path,path)},cancel:async()=>disconnects.delete(uid+':'+path)}},
 async set(path,v){if(path.includes('/history/'))throw Error('legacy mock has no history store');assert.ok(path.endsWith('/'+uid),'own write');if(path.includes('/people/')||path.includes('/messages/'))assert.equal(roomOf(uid),path.split('/')[1],'room membership');data.set(path,structuredClone(v));emit(path)},
 async remove(path){assert.ok(path.endsWith('/'+uid),'own remove');data.delete(path);emit(path)},
 onValue(q,cb){assert.deepEqual(q.args,[['order','at'],['limit',100]],'bounded ordered queries');assert.equal(roomOf(uid),q.path.split('/')[1]);const w={path:q.path,uid,cb};watchers.add(w);cb({val:()=>snapshot(q.path)});return()=>watchers.delete(w)}
}}
function participant(uid){events[uid]={people:[],messages:[]};const n=new StationNetwork({people:p=>events[uid].people.push(p),message:(u,m)=>events[uid].messages.push([u,m]),connection(){},error:e=>errors.push(e)});Object.assign(n,{dbm:sdk(uid),uid,db:{},profile:{name:uid,avatar:0},connected:true,onlineConsent:true});return n}
const a=participant('alpha'),b=participant('beta');a.profile.avatar=36;b.profile.avatar=27;assert.equal(await a.move('plaza',{x:0,z:0,yaw:0}),true);assert.equal(await b.move('plaza',{x:2,z:0,yaw:0}),true);
assert.equal(roomOf('alpha'),'plaza');assert.equal(roomOf('beta'),'plaza');assert.ok(events.alpha.people.at(-1).beta);assert.ok(events.beta.people.at(-1).alpha);assert.equal(events.alpha.people.at(-1).beta.avatar,27);assert.equal(events.beta.people.at(-1).alpha.avatar,36);assert.equal(a.registered,true);assert.equal(disconnects.size,6);
await a.send('Hello!');assert.equal(events.alpha.messages.at(-1)[1].text,'Hello!');assert.equal(events.beta.messages.at(-1)[1].text,'Hello!');
// Firebase can report a local estimated serverTimestamp, then its corrected value.
const ownWatcher=[...watchers].find(w=>w.uid==='alpha'&&w.path.endsWith('/messages'));
const originalSet=a.dbm.update;
let delayedEcho;
a.dbm.update=async(path,writes)=>{
 await originalSet(path,writes);
 const key=Object.keys(writes).find(k=>k.includes('/messages/'));const v=writes[key];
 if(v){
  const echoTime=v.at+7;ownWatcher.cb({val:()=>({alpha:{...v,at:echoTime}})});
  delayedEcho=()=>ownWatcher.cb({val:()=>({alpha:{...v,at:echoTime+6}})});
 }
};
const selfCount=events.alpha.messages.length,otherCount=events.beta.messages.length;
await a.send('Repeated timestamp');assert.equal(events.alpha.messages.length,selfCount+1,'pre-ACK echoes do not duplicate own message');assert.equal(events.beta.messages.length,otherCount+1);
delayedEcho();assert.equal(events.alpha.messages.length,selfCount+1,'post-ACK echo does not duplicate own message');
await a.send('Repeated timestamp');assert.equal(events.alpha.messages.length,selfCount+2,'identical text intentionally sent twice remains two messages');
a.dbm.update=async()=>{throw Error('write denied')};
await assert.rejects(a.send('Failed send'));assert.equal(events.alpha.messages.length,selfCount+2,'failed sends not echoed');
a.dbm.update=originalSet;

const oldCallback=[...watchers].find(w=>w.uid==='beta'&&w.path.endsWith('/messages')).cb;assert.equal(await b.move('room3',{x:0,z:5,yaw:0}),true);assert.equal(roomOf('beta'),'room3');assert.equal(data.has('rooms/plaza/people/beta'),false);assert.equal(data.has('rooms/plaza/messages/beta'),false);
const bm=events.beta.messages.length,am=events.alpha.messages.length;await a.send('Plaza only');assert.equal(events.beta.messages.length,bm);oldCallback({val:()=>({alpha:{text:'stale',name:'alpha',at:Date.now()+100}})});assert.equal(events.beta.messages.length,bm,'old callback ignored');await b.send('Room 3 only');assert.equal(events.alpha.messages.length,am+1,'room isolated');assert.equal(events.beta.messages.at(-1)[1].text,'Room 3 only');
b.connected=false;b.registered=false;await assert.rejects(b.send('Offline'));b.connected=true;disconnects.set('betafail',true);await assert.rejects(b.reconnect());assert.equal(b.registered,false);await assert.rejects(b.send('No registration'));disconnects.delete('betafail');await b.renew();assert.equal(b.registered,true);
b.setPosition({x:2,z:3,yaw:.1});await Promise.all([b.publish(),b.renew()]);assert.deepEqual(data.get('rooms/room3/people/beta').x,2);await a.move('room1a',{x:0,z:5,yaw:0});await b.move('room1b',{x:0,z:5,yaw:0});
const before=events.beta.messages.length;await a.send('Annex A only');assert.equal(events.beta.messages.length,before);
await b.move('room1a',{x:0,z:5,yaw:0});await b.send('Joined same annex');assert.equal(events.alpha.messages.at(-1)[1].text,'Joined same annex');
await assert.rejects(a.move('room1c',{x:0,z:5,yaw:0}));assert.equal(roomOf('alpha'),'room1a');
await b.close();assert.equal(roomOf('beta'),undefined);assert.equal(data.has('rooms/room1a/messages/beta'),false);await a.close();assert.equal([...data.keys()].filter(k=>!k.startsWith('archive/')&&!k.startsWith('consent/')).length,0);assert([...data.keys()].some(k=>k.startsWith('archive/')));assert.equal(watchers.size,0);assert.equal(disconnects.size,0);assert.equal(errors.length,0);console.log('Network adapter mock: 2 users, same-room chat, room isolation, stale callback protection, disconnect registration, failed reconnect send guard, heartbeat, serialized position, cleanup passed.');

