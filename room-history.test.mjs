import assert from 'node:assert/strict';
import {StationNetwork} from './network.mjs';
import {HISTORY_AGE_MS,HISTORY_LIMIT,recentRows,RoomHistory} from './room-history.mjs';
globalThis.document={removeEventListener(){}};
const data=new Map(),watchers=new Set(),events={},historyWrites=[];
let serial=0;let t=Date.now();const now=()=>t;
const roomOf=uid=>data.get('membership/'+uid)?.room;
function rows(prefix){return Object.fromEntries([...data].filter(([k])=>k.startsWith(prefix+'/')&&k.slice(prefix.length+1).indexOf('/')===-1).map(([k,v])=>[k.slice(prefix.length+1),structuredClone(v)]))}
function emit(path){for(const w of [...watchers])if(path.startsWith(w.path+'/')&&roomOf(w.uid)===w.path.split('/')[1])w.cb({val:()=>rows(w.path)})}
function sdk(uid){return {ref:(_,p)=>{if(p==='')throw Error('invalid empty path');return p??'';},serverTimestamp:now,push:()=>({key:'-NMessage'+String(++serial).padStart(16,'0')}),
 async update(path,writes){assert.equal(path,'');const keys=Object.keys(writes),mKey=keys.find(k=>k.includes('/messages/')),aKey=keys.find(k=>k.startsWith('archive/')),cKey='consent/'+uid+'/lastAt';assert.equal(keys.length,3);assert(mKey&&aKey&&keys.includes(cKey));const m=writes[mKey],a=writes[aKey];assert.equal(m.archiveId,aKey.split('/').at(-1));assert.equal(a.uid,uid);assert.equal(a.room,roomOf(uid));assert.equal(m.at,a.at);assert.equal(m.at,writes[cKey]);assert.equal(m.text,a.text);const previous=data.get(cKey)||0;if(m.at<previous+1000)throw Error('atomic throttle');if(data.has(aKey))throw Error('immutable');for(const [k,v] of Object.entries(writes))data.set(k,structuredClone(v));emit(mKey)},query:(path,...args)=>({path,args}),orderByChild:v=>['order',v],startAt:v=>['start',v],limitToLast:v=>['limit',v],onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
 async get(q){assert.equal(typeof q,'string','no collection query');const [_,room,kind,key]=q.split('/');assert.equal(room,roomOf(uid));if(kind==='history'){assert(/^([0-9]|1[0-9])$/.test(key),'only 20 direct slots');const v=data.get(q);if(v&&v.at<now()-HISTORY_AGE_MS)throw Object.assign(Error('Permission denied'),{code:'PERMISSION_DENIED'});return {val:()=>v||null}}assert.equal(key,uid);return{val:()=>data.get(q)||null}},

 async set(path,v){const parts=path.split('/');if(parts[2]==='history'){await Promise.resolve();const room=parts[1],slot=parts[3];assert.equal(room,roomOf(uid));assert(Number(slot)>=0&&Number(slot)<20);assert.equal(v.uid,uid);const canonical=data.get('rooms/'+room+'/messages/'+uid);assert.deepEqual(({name:v.name,text:v.text,at:v.at}),({name:canonical.name,text:canonical.text,at:canonical.at}));const old=rows('rooms/'+room+'/history'),record=old[slot];if(Object.values(old).some(m=>m.uid===uid&&v.at<m.at+1000))throw Error('replay/throttle');if(record&&record.at>=now()-598000&&(Object.keys(old).length<20||Object.values(old).some(m=>m.at<record.at)))throw Error('contention');data.set(path,structuredClone(v));historyWrites.push([room,slot,v.text]);return}
 assert.ok(path.endsWith('/'+uid));if(parts[2]==='messages'){assert.equal(parts[1],roomOf(uid));const prior=data.get(path);if(prior&&v.at<prior.at+1000)throw Error('throttle')};data.set(path,structuredClone(v));emit(path)},
 async remove(path){assert(path.endsWith('/'+uid));data.delete(path);emit(path)},
 onValue(q,cb){const w={path:q.path,uid,cb};watchers.add(w);cb({val:()=>rows(q.path)});return()=>watchers.delete(w)}
}}
function member(uid){events[uid]={messages:[],history:[]};const n=new StationNetwork({people(){},message:(uid,m)=>events[n.uid].messages.push([uid,m]),connection(){},error(e){throw e},history:(room,rs)=>events[uid].history.push([room,rs])});Object.assign(n,{dbm:sdk(uid),uid,db:{},profile:{name:uid,avatar:0},connected:true,onlineConsent:true,now});return n}
const a=member('alpha'),b=member('beta'),c=member('gamma');const pos={x:0,z:5,yaw:0};await a.move('plaza',pos);await b.move('plaza',pos);
for(let i=0;i<25;i++){t+=1250;await a.send('msg '+i)}
let stored=rows('rooms/plaza/history');assert.equal(Object.keys(stored).length,20);assert.deepEqual(recentRows(stored,t).map(m=>m.text),Array.from({length:20},(_,i)=>'msg '+(i+5)));
assert.equal(events.a?.history,undefined);assert.equal(events.alpha.history.length,1);assert.equal(events.beta.history.length,1);assert.equal(events.beta.messages.length,25);
t+=1250;await Promise.all([a.send('concurrent A'),b.send('concurrent B')]);stored=rows('rooms/plaza/history');assert.equal(Object.keys(stored).length,20);assert(recentRows(stored,t).some(m=>m.text==='concurrent A'));assert(recentRows(stored,t).some(m=>m.text==='concurrent B'));assert.equal(new Set(recentRows(stored,t).map(m=>m.id)).size,20);
await c.move('plaza',pos);assert.equal(events.gamma.history.at(-1)[1].length,20);assert.equal(events.gamma.history.at(-1)[1].at(-1).history,true);
assert(events.gamma.history.at(-1)[1].some(m=>m.id===events.alpha.messages.at(-1)[1].id),'same id live and historic');
await c.reconnect();assert.equal(events.gamma.history.length,1,'reconnect must not reload history');
await c.move('room1a',pos);assert.deepEqual(events.gamma.history.at(-1),['room1a',[]]);t+=1250;await c.send('annex only');assert(recentRows(rows('rooms/room1a/history'),t).some(m=>m.text==='annex only'));assert(!recentRows(rows('rooms/plaza/history'),t).some(m=>m.text==='annex only'));
await a.close();await b.close();assert.equal(Object.keys(rows('rooms/plaza/history')).length,20,'exit preserves only bounded ring');
t+=HISTORY_AGE_MS+2000;await c.move('plaza',pos);assert.deepEqual(events.gamma.history.at(-1),['plaza',[]],'expired messages never loaded');
t+=1250;await c.send('fresh after expiry');assert.equal(recentRows(rows('rooms/plaza/history'),t).length,1);assert.equal(Object.keys(rows('rooms/plaza/history')).length,20);
const orig=c.dbm.get;c.dbm.get=async q=>{if(q.endsWith('/history/4'))throw Error('Network disconnected');return orig(q)};
await assert.rejects(c.history.fetch('plaza'),/Network disconnected/,'non-permission errors not falsely treated as vacant');c.dbm.get=orig;
assert.equal([...data.keys()].filter(k=>k.startsWith('archive/')).length,29);assert.equal([...data.keys()].filter(k=>k.startsWith('archive/plaza/')).length,28);assert.equal([...data.keys()].filter(k=>k.startsWith('archive/room1a/')).length,1);
c.moderation.open=false;await assert.rejects(c.send('closed'),/入場許可/);assert.equal([...data.keys()].filter(k=>k.startsWith('archive/')).length,29);
c.moderation.open=true;c.moderation.blocked=true;await assert.rejects(c.send('blocked'),/入場許可/);c.moderation.blocked=false;c.onlineConsent=false;await assert.rejects(c.send('no consent'),/入場許可/);
await c.close();assert.equal(watchers.size,0);
console.log('Room history mock PASS: rolling 20 of 25, concurrent send contention, history/load once, live IDs, room isolated, exit retained bounded, expiry/no reload, overwrite expired, cleanup.',historyWrites.length,'writes');

