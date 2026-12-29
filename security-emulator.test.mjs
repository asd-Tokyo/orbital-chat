/**
 * Run against the Firebase RTDB Emulator only; never writes production data.
 * npm install --no-save @firebase/rules-unit-testing firebase
 * FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:9000 node security-emulator.test.mjs
 * Requires an already running RTDB emulator, e.g. firebase emulators:start.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initializeTestEnvironment, assertSucceeds, assertFails} from '@firebase/rules-unit-testing';
import {ref, set, update, push, get, remove, query, orderByChild, limitToLast, serverTimestamp, onDisconnect, goOffline, goOnline} from 'firebase/database';

if (!process.env.FIREBASE_DATABASE_EMULATOR_HOST) {
  throw new Error('Tests require FIREBASE_DATABASE_EMULATOR_HOST; refusing production use.');
}
const [host, portText] = process.env.FIREBASE_DATABASE_EMULATOR_HOST.split(':');
const env = await initializeTestEnvironment({
  projectId:'demo-orbital-rules', database:{
    host,port:Number(portText),rules:fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8')
  }
});
let passed=0;
const pass = async (p) => { await assertSucceeds(p); passed++; };
const fail = async (p) => { await assertFails(p); passed++; };
const token = {firebase:{sign_in_provider:'anonymous'}};
const a=env.authenticatedContext('a',token).database(), b=env.authenticatedContext('b',token).database();
const unauth=env.unauthenticatedContext().database();
const admin=env.authenticatedContext('De23nQGnG2aoswD3245Owyfn4tM2',{firebase:{sign_in_provider:'password'}}).database();
const google=env.authenticatedContext('g',{firebase:{sign_in_provider:'google.com'}}).database();
const roomRef=(db,room,kind)=>ref(db,`rooms/${room}/${kind}`);
const person=(db,room,uid)=>ref(db,`rooms/${room}/people/${uid}`);
const msg=(db,room,uid)=>ref(db,`rooms/${room}/messages/${uid}`);
const member=(db,uid)=>ref(db,`membership/${uid}`);
const roster=(db,room)=>query(roomRef(db,room,'people'),orderByChild('at'),limitToLast(100));
const inbox=(db,room)=>query(roomRef(db,room,'messages'),orderByChild('at'),limitToLast(100));
const membership=(room)=>({room,at:serverTimestamp()});
const presence=(name='pilot',extras={})=>({name,avatar:1,x:1,z:2,yaw:0,at:serverTimestamp(),...extras});
const message=(name='pilot',text='hello',extras={})=>({name,text,at:serverTimestamp(),...extras});
const consent=(db,uid)=>set(ref(db,'consent/'+uid),{version:'r17',at:serverTimestamp(),lastAt:0});
function atomicSend(db,room,uid,name='pilot',text='hello',extras={}){
 const id=push(ref(db,'archive/'+room)).key,at=serverTimestamp();
 return update(ref(db),{['rooms/'+room+'/messages/'+uid]:{name,text,at,archiveId:id,...extras},['archive/'+room+'/'+id]:{uid,room,name,text,at},['consent/'+uid+'/lastAt']:at});
}
try {
  await env.clearDatabase();
  // Default deny, correct provider, and no unauthenticated registration/data.
  await fail(get(ref(unauth,'/'))); await fail(get(roster(unauth,'plaza')));
  await fail(set(member(unauth,'a'),membership('plaza')));
  await fail(set(member(google,'g'),membership('plaza')));
  await fail(set(member(a,'b'),membership('plaza')));
  await fail(set(member(a,'a'),membership('plaza'))); // legacy without consent
  await pass(consent(a,'a'));await pass(consent(b,'b'));
  await fail(set(member(a,'a'),membership('private')));
  await fail(set(member(a,'a'),{room:'plaza',at:Date.now()-100000}));
  await fail(set(member(a,'a'),{...membership('plaza'),extra:'no'}));
  await fail(get(roster(a,'plaza'))); await fail(set(person(a,'plaza','a'),presence()));
  await pass(set(member(a,'a'),membership('plaza')));
  await pass(set(member(b,'b'),membership('room1')));
  await pass(get(member(a,'a'))); await fail(get(member(a,'b')));
  await pass(get(roster(a,'plaza'))); await fail(get(roster(a,'room1')));
  await pass(get(roster(b,'room1'))); await fail(get(roster(b,'plaza')));
  await fail(set(person(a,'room1','a'),presence()));
  await fail(set(person(a,'plaza','b'),presence()));
  await fail(set(person(a,'private','a'),presence()));
  await fail(set(person(a,'plaza','a'),presence('',{})));
  await fail(set(person(a,'plaza','a'),presence('a'.repeat(25))));
  await fail(set(person(a,'plaza','a'),presence('pilot',{avatar:37})));
  await fail(set(person(a,'plaza','a'),presence('pilot',{avatar:2.5})));
  await fail(set(person(a,'plaza','a'),presence('pilot',{x:101})));
  await fail(set(person(a,'plaza','a'),presence('pilot',{z:-101})));
  await fail(set(person(a,'plaza','a'),presence('pilot',{yaw:11})));
  await fail(set(person(a,'plaza','a'),presence('pilot',{at:Date.now()+100000})));
  await fail(set(person(a,'plaza','a'),presence('pilot',{secret:'no'})));
  await fail(set(msg(a,'plaza','a'),message()));
  for(let i=0;i<37;i++){await pass(set(person(a,'plaza','a'),presence('pilot',{avatar:i})));await pass(remove(person(a,'plaza','a')));}
  await pass(set(person(a,'plaza','a'),presence()));
  await pass(set(person(b,'room1','b'),presence('moon')));
  await fail(set(person(a,'plaza','a'),presence('pilot',{at:Date.now()-100000})));
  await fail(set(msg(a,'room1','a'),message()));
  await fail(set(msg(a,'plaza','b'),message()));
  await fail(set(msg(a,'plaza','a'),message('wrong-name')));
  await fail(set(msg(a,'plaza','a'),message('pilot','')));
  await fail(set(msg(a,'plaza','a'),message('pilot','a'.repeat(161))));
  await fail(set(msg(a,'plaza','a'),message('pilot','hello',{unknown:'x'})));
  await fail(set(msg(a,'plaza','a'),message())); // r16 sender lacks archive
  await pass(atomicSend(a,'plaza','a'));
  await fail(get(ref(a,'archive')));await pass(get(ref(admin,'archive')));
  await fail(atomicSend(a,'plaza','a','pilot','too fast'));
  await pass(get(inbox(a,'plaza'))); await fail(get(inbox(b,'plaza')));
  await fail(remove(msg(b,'plaza','a')));
  await fail(remove(person(b,'plaza','a')));
  await new Promise(r=>setTimeout(r,1200));
  await pass(atomicSend(a,'plaza','a','pilot','second'));
  const latest = await get(inbox(a,'plaza')); assert.equal(Object.keys(latest.val()||{}).length,1); assert.equal(latest.child('a/text').val(),'second'); passed++;
  // Room switch and expiry: no old-room data read, writes go to new room only.
  await pass(remove(msg(a,'plaza','a'))); await pass(remove(person(a,'plaza','a')));
  await pass(set(member(a,'a'),membership('room1')));
  await fail(get(roster(a,'plaza'))); await pass(get(roster(a,'room1')));
  await pass(set(person(a,'room1','a'),presence()));
  await new Promise(r=>setTimeout(r,1200));await pass(atomicSend(a,'room1','a'));
  await env.withSecurityRulesDisabled(async c=>set(member(c.database(),'a'),{room:'room1',at:Date.now()-60000}));
  await fail(get(roster(a,'room1'))); await fail(set(person(a,'room1','a'),presence()));
  await fail(set(msg(a,'room1','a'),message('pilot','expired')));
  await pass(remove(msg(a,'room1','a'))); await pass(remove(person(a,'room1','a')));
  await pass(remove(member(a,'a')));
  await pass(set(member(a,'a'),membership('room1')));
  await env.withSecurityRulesDisabled(async c=>set(person(c.database(),'room1','a'),presence('pilot',{at:Date.now()-60000})));
  await fail(set(msg(a,'room1','a'),message()));
  await fail(get(ref(a,'/rooms'))); await fail(get(ref(a,'/membership')));
  // If query bounding is enabled, these unbounded/cross-index reads must fail.
  const rules=JSON.parse(fs.readFileSync(new URL('./database.rules.json', import.meta.url),'utf8')).rules;
  if(rules.rooms.$room.people['.read'].includes('query.limitToLast')) {
    await fail(get(roomRef(a,'room1','people')));
    await fail(get(query(roomRef(a,'room1','people'),orderByChild('at'),limitToLast(101))));
    await fail(get(query(roomRef(a,'room1','people'),orderByChild('name'),limitToLast(100))));
    await fail(get(roomRef(a,'room1','messages')));
    await pass(get(inbox(a,'room1')));
  }
  // Register disconnect cleanup before records; verify another same-room
  // anonymous viewer sees presence/message disappear on physical disconnect.
  const c=env.authenticatedContext('c',token).database();await pass(consent(c,'c'));
  await pass(onDisconnect(member(c,'c')).remove());
  await pass(onDisconnect(person(c,'room1','c')).remove());
  await pass(onDisconnect(msg(c,'room1','c')).remove());
  await pass(set(member(c,'c'),membership('room1')));
  await pass(set(person(c,'room1','c'),presence('comet')));
  await pass(atomicSend(c,'room1','c','comet','disconnect test'));
  assert.equal((await get(inbox(b,'room1'))).child('c/text').val(),'disconnect test');passed++;
  goOffline(c);
  let cleaned=false;
  for(let i=0;i<20;i++){
   const [peopleSnap,msgSnap]=await Promise.all([get(roster(b,'room1')),get(inbox(b,'room1'))]);
   if(!peopleSnap.child('c').exists()&&!msgSnap.child('c').exists()){cleaned=true;break}
   await new Promise(r=>setTimeout(r,100));
  }
  assert.ok(cleaned,'server removed presence and latest message after disconnect');passed++;
  goOnline(c);
  assert.equal((await get(member(c,'c'))).exists(),false);passed++;
  await pass(set(ref(admin,'moderation/control'),{open:false,at:serverTimestamp()}));
  await fail(get(roster(b,'room1')));await fail(atomicSend(b,'room1','b','moon','closed'));await fail(set(member(b,'b'),membership('room1')));
  await pass(set(ref(admin,'moderation/control'),{open:true,at:serverTimestamp()}));
  await pass(set(ref(admin,'moderation/blocked/b'),{at:serverTimestamp()}));await fail(get(roster(b,'room1')));await fail(set(member(b,'b'),membership('room1')));await pass(remove(ref(admin,'moderation/blocked/b')));
  await pass(get(roster(b,'room1')));
  const archive=(await get(ref(admin,'archive/plaza'))).val();assert(Object.keys(archive).length>=2);const aid=Object.keys(archive)[0];
  await fail(set(ref(admin,'archive/plaza/'+aid),{...archive[aid],text:'tamper'}));await pass(remove(ref(admin,'archive/plaza/'+aid)));
  console.log(`${passed} Firebase RTDB emulator permission/validation checks passed.`);
} finally {await env.cleanup();}

