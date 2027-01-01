import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createMockUserToken} from '@firebase/util';
const host=process.env.FIREBASE_DATABASE_EMULATOR_HOST;if(!/^127\.0\.0\.1:[0-9]+$/.test(host||''))throw Error('Local emulator only');
const ns='demo-orbital-central-rest',makeToken=uid=>createMockUserToken({sub:uid,firebase:{sign_in_provider:'anonymous'}},ns),a=makeToken('a'),b=makeToken('b');
const url=(path,auth,query={})=>{let u=new URL('http://'+host+'/'+path+'.json');u.searchParams.set('ns',ns);if(auth)u.searchParams.set('auth',auth);for(const [k,v] of Object.entries(query))u.searchParams.set(k,v);return u};
const req=(path,auth,method='GET',value,query)=>fetch(url(path,auth,query),{method,body:value===undefined?undefined:JSON.stringify(value),headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(10000)});
const stamp={'.sv':'timestamp'},record=(room,area)=>({mode:'online',at:stamp,room,...(area===undefined?{}:{area})});let checks=0;
async function ok(p){const r=await p;assert.equal(r.ok,true,await r.text());checks++}
async function no(p){const r=await p;assert.equal(r.ok,false,await r.text());checks++}
const rules=await fetch('http://'+host+'/.settings/rules.json?ns='+ns,{method:'PUT',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:fs.readFileSync('database.rules.json','utf8'),signal:AbortSignal.timeout(10000)});assert.equal(rules.ok,true,await rules.text());
for(const [uid,t,room] of [['a',a,'plaza'],['b',b,'room1']]){
 await ok(req('consent/'+uid,t,'PUT',{version:'r17',at:stamp,lastAt:0}));await ok(req('membership/'+uid,t,'PUT',{room,at:stamp}));
}
await no(req('population/a',null,'PUT',record('plaza','hub')));
await no(req('population/b',a,'PUT',record('plaza','hub')));
await no(req('population/a',a,'PUT',record('plaza','unknown')));
await no(req('population/a',a,'PUT',{mode:'solo',at:stamp,area:'hub'}));
await no(req('population/a',a,'PUT',{...record('plaza','hub'),x:0}));
await no(req('population/b',b,'PUT',record('room1','corridor')));
await no(req('population/b',b,'PUT',record('plaza','corridor')));
await ok(req('population/a',a,'PUT',record('plaza','hub')));
await no(req('population/a',a,'PUT',record('plaza','corridor')));
await new Promise(r=>setTimeout(r,1150));
await ok(req('population/a',a,'PUT',record('plaza','corridor')));
await ok(req('population/b',b,'PUT',record('room1')));
const response=await req('population',null,'GET',undefined,{orderBy:'"at"',limitToLast:'100'});assert.equal(response.ok,true);const r=await response.json();assert.equal(Object.keys(r).length,2);assert.equal(r.a.area,'corridor');assert.equal('area'in r.b,false);checks+=4;
await no(req('population/a',null));
await new Promise(r=>setTimeout(r,1150));await ok(req('population/a',a,'PUT',record('plaza')));await ok(req('population/a',a,'DELETE'));await ok(req('population/b',b,'DELETE'));await ok(req('population/a',a,'PUT',{mode:'solo',at:stamp}));await ok(req('population/a',a,'DELETE'));console.log('Local Firebase emulator REST PASS:',checks,'checks');
