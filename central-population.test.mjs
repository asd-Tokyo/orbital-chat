import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {plazaArea,countPopulation,Attendance,setupPopulation,TTL} from './population.mjs';
import {StationNetwork} from './network.mjs';
import {returnSpawn,zoneAt} from './station-world.mjs';
const now=Date.now();
assert.equal(plazaArea('plaza',{x:0,z:7}),'hub');
assert.equal(plazaArea('plaza',{x:12,z:0}),'hub');
assert.equal(plazaArea('plaza',{x:12.01,z:0}),'corridor');
assert.equal(zoneAt(12.01,0),'stairs');
assert.equal(plazaArea('plaza',{x:24,z:0}),'corridor');
assert.equal(plazaArea('plaza',{x:34,z:0}),'corridor');
assert.equal(plazaArea('plaza',{x:15,z:15}),'corridor');
assert.equal(plazaArea('plaza',{x:16,z:4}),null);
assert.equal(plazaArea('room1',{x:24,z:0}),null);
for(let i=1;i<=6;i++){
 assert.equal(plazaArea('plaza',returnSpawn('room'+i,'direct')),'hub');
 assert.equal(plazaArea('plaza',returnSpawn('room'+i,'lower')),'corridor');
}
function tally(entries){return countPopulation(entries,now)}
let initial={a:{room:'plaza',area:'hub',mode:'online',at:now},b:{room:'plaza',area:'corridor',mode:'online',at:now},c:{room:'plaza',mode:'online',at:now},d:{mode:'solo',at:now},e:{room:'room1',mode:'online',at:now},f:{room:'plaza',area:'hub',mode:'online',at:now-TTL-1}};
let r=tally(initial);assert.deepEqual(r.central,{hub:1,corridor:1,unknown:1});assert.equal(r.rooms.plaza,3);assert.equal(r.online,4);assert.equal(r.solo,1);
initial.a.area='corridor';r=tally(initial);assert.deepEqual(r.central,{hub:0,corridor:2,unknown:1});assert.equal(r.online,4);
initial.a={room:'room1',mode:'online',at:now};r=tally(initial);assert.deepEqual(r.central,{hub:0,corridor:1,unknown:1});assert.equal(r.rooms.room1,2);
const store=new Map(),writes=[],events=[];
let net=new StationNetwork({population:()=>events.push('population')});
Object.assign(net,{uid:'synthetic',room:'plaza',pos:{x:0,z:7,yaw:0},connected:true,registered:true,ref:x=>x,stamp:()=>now,dbm:{
 onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
 set:async(p,v)=>{store.set(p,{...v});writes.push([p,{...v}]);},
 remove:async p=>store.delete(p)
}});
await net.attendance.start('online');assert.equal(store.get('population/synthetic').area,'hub');assert.equal(writes.length,1);
const advance=()=>{net.attendance.last-=1200};
advance();net.setPosition({x:11.9,z:0,yaw:0});await new Promise(res=>setTimeout(res,0));assert.equal(writes.length,1);
net.setPosition({x:12.1,z:0,yaw:0});await new Promise(res=>setTimeout(res,0));assert.equal(store.get('population/synthetic').area,'corridor');assert.equal(writes.length,2);assert.equal(store.size,1);assert.equal(events.length,1);
net.setPosition({x:24,z:0,yaw:0});await new Promise(res=>setTimeout(res,0));assert.equal(writes.length,2);
advance();net.setPosition({x:11.9,z:0,yaw:0});await new Promise(res=>setTimeout(res,0));assert.equal(store.get('population/synthetic').area,'hub');assert.equal(writes.length,3);assert.equal(store.size,1);
// Rapid boundary crossing converges to the latest position after the rate-limited write.
net.setPosition({x:12.1,z:0,yaw:0});net.setPosition({x:11.9,z:0,yaw:0});net.setPosition({x:12.1,z:0,yaw:0});await net.attendance.writing;await new Promise(res=>setTimeout(res,5));assert.equal(store.get('population/synthetic').area,'corridor');assert.equal(store.size,1);
advance();net.room='room1';await net.attendance.renew();assert.equal(store.get('population/synthetic').area,undefined);assert.equal(store.get('population/synthetic').room,'room1');
await net.attendance.close();assert.equal(store.size,0);await net.attendance.start('solo');assert.equal(store.get('population/synthetic').area,undefined);assert.equal(store.get('population/synthetic').room,undefined);await net.attendance.close();
// A refresh made during an outstanding polling request is queued, not lost.
let resolveFirst,requestCount=0,rendered=[];
const watcher=setupPopulation((v,s)=>rendered.push([v,s]),{clock:()=>now,request:async()=>{requestCount++;if(requestCount===1)return new Promise(res=>resolveFirst=res);return{ok:true,json:async()=>({a:{room:'plaza',area:'corridor',mode:'online',at:now}})}}});
watcher.start();await watcher.refresh();resolveFirst({ok:true,json:async()=>({a:{room:'plaza',area:'hub',mode:'online',at:now}})});await new Promise(res=>setTimeout(res,5));assert.equal(requestCount,2);assert.equal(rendered.at(-1)[0].central.corridor,1);watcher.stop();
// Validate the precise added Firebase expressions using the same snapshot structure.
// Emulator security coverage is separate; this test never accesses a production DB.
const rule=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8')).rules.population.$uid;
class Snap{constructor(v,p=null){this.v=v;this.p=p}val(){return this.v}parent(){return this.p}child(k){return new Snap(this.v?.[k],this)}isString(){return typeof this.v==='string'}exists(){return this.v!==undefined&&this.v!==null}hasChildren(ks){return ks.every(k=>this.child(k).exists())}}
const validates=value=>{const root=new Snap(value),ctx={newData:root};if(!vm.runInNewContext(rule['.validate'],ctx))return false;if(value.area===undefined)return true;return vm.runInNewContext(rule.area['.validate'],{newData:root.child('area')})};
for(const area of ['hub','corridor'])assert.equal(validates({mode:'online',at:now,room:'plaza',area}),true);
assert.equal(validates({mode:'online',at:now,room:'room1',area:'hub'}),false);
assert.equal(validates({mode:'solo',at:now,area:'corridor'}),false);
assert.equal(validates({mode:'online',at:now,room:'plaza',area:'unknown'}),false);
assert.equal(validates({mode:'online',at:now,room:'plaza'}),true);
assert.equal(validates({mode:'solo',at:now}),true);
console.log('Central population PASS: geometry, all 6 direct/lower entrances, 2-area split, legacy, TTL, rapid boundary, same session only, other rooms, solo, queued refresh, narrowed rules.');
