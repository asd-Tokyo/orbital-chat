import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ROOMS} from './room-model.mjs';
import {countPopulation,populationText,setupPopulation,Attendance,TTL} from './population.mjs';
const now=1700000000000;const project=r=>({online:r.online,solo:r.solo});
assert.deepEqual(project(countPopulation({a:{mode:'online',at:now},b:{mode:'solo',at:now-1000},c:{mode:'online',at:now-TTL-1},d:{mode:'solo',at:now+5001},e:{mode:'unknown',at:now},f:{mode:'online',at:'123'}},now)),{online:1,solo:1});
assert.deepEqual(project(countPopulation(null,now)),{online:0,solo:0});
assert.match(populationText(null),/確認できません/);
assert.deepEqual(project(countPopulation(Object.fromEntries(Array.from({length:80},(_,i)=>[i,{mode:i%3===0?'solo':'online',at:now}])),now)),{online:53,solo:27});
let rendered=[],calls=0;
let watcher=setupPopulation((...args)=>rendered.push(args),{clock:()=>now,request:async(url)=>{calls++;assert.equal(url.searchParams.get('orderBy'),'"at"');assert.equal(url.searchParams.get('limitToLast'),'100');return {ok:true,json:async()=>({a:{mode:'online',at:now}})}}});
watcher.start();await new Promise(r=>setTimeout(r,0));assert.deepEqual([project(rendered.at(-1)[0]),rendered.at(-1)[1]],[{online:1,solo:0},'ready']);watcher.stop();await watcher.refresh();assert.equal(calls,1);assert.deepEqual(rendered.at(-1),[null,'paused']);
watcher=setupPopulation((...args)=>rendered.push(args),{request:async()=>({ok:false})});watcher.start();await new Promise(r=>setTimeout(r,0));assert.deepEqual(rendered.at(-1),[null,'unavailable']);watcher.stop();
let store=new Map,handles=new Set,net={uid:'abc',connected:true,closed:false,room:'plaza',registered:true,ref:x=>x,stamp:()=>now,dbm:{onDisconnect:p=>({remove:async()=>handles.add(p),cancel:async()=>handles.delete(p)}),set:async(p,v)=>store.set(p,v),remove:async p=>store.delete(p)}};
const attendance=new Attendance(net);await attendance.start('online');assert.deepEqual(store.get('population/abc'),{mode:'online',at:now,room:'plaza'});assert.equal(handles.size,1);await attendance.renew();assert.equal(store.size,1);net.room='room1a';attendance.last-=1200;await attendance.renew();assert.equal(store.get('population/abc').room,'room1a');assert.equal(store.size,1);await attendance.close();assert.equal(handles.size,0);assert.equal(store.size,0);
await attendance.start('solo');assert.equal(store.get('population/abc').mode,'solo');assert.equal(store.get('population/abc').room,undefined);attendance.disconnected();net.connected=false;store.clear();handles.clear();await attendance.renew();assert.equal(store.size,0);net.connected=true;await attendance.renew(true);assert.equal(store.size,1);await attendance.close();
const rules=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8')).rules;
assert.equal(rules['.read'],false);assert.equal(rules['.write'],false);assert.equal(rules.population.$uid.$other['.validate'],false);assert.match(rules.population.$uid['.write'],/auth.uid === \$uid/);assert.match(rules.population['.read'],/query.limitToLast <= 100/);
console.log('Population PASS: 80 session count, online/solo split, expiry, invalid data, read failure, offline stop, presence start/leave/reconnect, bounded rules.');


const many=Object.fromEntries(Array.from({length:80},(_,i)=>[i,{mode:i<5?'solo':'online',at:now,room:ROOMS[i%19].id}]));const tally=countPopulation(many,now);assert.equal(Object.values(tally.rooms).reduce((a,b)=>a+b,0),75);assert.equal(tally.unknown,0);assert.equal(tally.solo,5);assert.equal(tally.rooms.plaza,4);const test=countPopulation({a:{mode:'online',at:now,room:'plaza'},b:{mode:'online',at:now,room:'room6'},c:{mode:'online',at:now},d:{mode:'online',at:now,room:'invalid'},e:{mode:'solo',at:now,room:'plaza'},f:{mode:'online',at:now-TTL-1,room:'plaza'}},now);assert.equal(test.rooms.plaza,1);assert.equal(test.rooms.room6,1);assert.equal(test.unknown,2);assert.equal(test.online,4);assert.equal(test.solo,1);assert.match(rules.population.$uid.room['.validate'],/membership/);assert.match(rules.population.$uid['.validate'],/!newData.child\('room'\).exists\(\)/);console.log('Room counts PASS: 19 zones, 80 sessions, old client unknown, expired records, solo excluded, room change moves single record.');

