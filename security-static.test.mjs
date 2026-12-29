/** Evaluates the actual rule expressions using a minimal RuleDataSnapshot
 * stand-in. This is an offline logic test, NOT the Firebase rules engine.
 * Run: node security-static.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rules=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8')).rules;
class Snap {
 constructor(v,p=null){this.v=v;this.p=p}
 parent(){return this.p}
 val(){return this.v??null}
 exists(){return this.v!==undefined&&this.v!==null}
 child(k){return new Snap(this.v?.[k],this)}
 isString(){return typeof this.v==='string'}
 isNumber(){return typeof this.v==='number'&&Number.isFinite(this.v)}
 hasChildren(keys){return keys.every(k=>this.child(k).exists())}
}
const now=1000000, present={name:'pilot',avatar:2,x:2,z:3,yaw:0,at:now};
const base={consent:{a:{version:"r17",at:now-10000,lastAt:now-2000}},membership:{a:{room:'plaza',at:now},b:{room:'room1',at:now}},rooms:{plaza:{people:{a:present}},room1:{people:{b:{...present,name:'moon'}}}}};
const auth={uid:'a',token:{firebase:{sign_in_provider:'anonymous'}}};
const ctx=(overrides={})=>{
 const c={auth,root:new Snap(base),now,$room:'plaza',$uid:'a',newData:new Snap(null),data:new Snap(null),query:{orderByChild:'at',limitToLast:100},...overrides};
 if(!c.root.v?.consent)c.root=new Snap({...c.root.v,consent:base.consent});
 const v=c.newData.val();
 if(v&&typeof v==='object'&&v.archiveId){
  const next=structuredClone(c.root.v),id=c.$room;next.archive??={};next.archive[id]??={};next.archive[id][v.archiveId]={uid:c.auth?.uid,room:id,name:v.name,text:v.text,at:v.at};
  next.consent[c.auth?.uid].lastAt=v.at;next.rooms[id]??={};next.rooms[id].messages??={};next.rooms[id].messages[c.$uid]=v;
  c.newData=new Snap(next).child('rooms').child(id).child('messages').child(c.$uid);
 }
 return c
};
import {ROOMS} from './room-model.mjs';
let n=0;
const evalRule=(r,c)=>typeof r==='boolean'?r:vm.runInNewContext(r,c,{timeout:1000});
const check=(r,c,expected,label)=>{assert.equal(evalRule(r,c),expected,label);n++};
const people=rules.rooms.$room.people,messages=rules.rooms.$room.messages,membership=rules.membership.$uid;
assert.equal(rules['.read'],false);assert.equal(rules['.write'],false);n+=2;
for (const r of [people['.read'],messages['.read']]) {
 check(r,ctx(),true,'same room bounded');
 check(r,ctx({auth:null}),false,'anonymous unauthenticated denied');
 check(r,ctx({auth:{...auth,token:{firebase:{sign_in_provider:'google.com'}}}}),false,'wrong provider');
 check(r,ctx({$room:'room1'}),false,'cross room');
 check(r,ctx({$room:'private'}),false,'unsupported room');
 check(r,ctx({query:{orderByChild:'name',limitToLast:100}}),false,'wrong query index');
 check(r,ctx({query:{orderByChild:'at',limitToLast:101}}),false,'too many records');
 check(r,ctx({query:{orderByChild:'at',limitToLast:null}}),false,'unbounded');
 check(r,ctx({root:new Snap({...base,membership:{...base.membership,a:{room:'plaza',at:now-46000}}})}),false,'membership expired');
}
check(membership['.write'],ctx(),true,'own membership');
check(membership['.write'],ctx({$uid:'b'}),false,'other membership');
check(membership['.validate'],ctx({newData:new Snap({room:'plaza',at:now})}),true,'required fields');
check(membership['.validate'],ctx({newData:new Snap({room:'plaza'})}),false,'missing timestamp');
check(membership.room['.validate'],ctx({newData:new Snap('room6')}),true,'allowed room');
check(membership.room['.validate'],ctx({newData:new Snap('room7')}),false,'invalid room');
assert.equal(membership.$other['.validate'],false);n++;
const p=people.$uid,m=messages.$uid,validMessage={name:'pilot',text:'hello',at:now,archiveId:'-NTestArchiveId12345'};
for (const [rec,val] of [[p,present],[m,validMessage]]) {
 check(rec['.write'],ctx({newData:new Snap(val)}),true,'own create');
 check(rec['.write'],ctx({$uid:'b',newData:new Snap(val)}),false,'other write');
 check(rec['.write'],ctx({$room:'room1',newData:new Snap(val)}),false,'other room write');
 check(rec['.write'],ctx({$room:'room1'}),true,'own cleanup after leaving');
 check(rec['.write'],ctx({$uid:'b'}),false,'other cleanup denied');
 check(rec['.validate'],ctx({newData:new Snap(val)}),true,'valid shape');
 check(rec['.validate'],ctx({newData:new Snap({name:'pilot',at:now})}),false,'invalid shape');
 assert.equal(rec.$other['.validate'],false);n++;
 check(rec.at['.validate'],ctx({newData:new Snap(now)}),true,'server timestamp');
 check(rec.at['.validate'],ctx({newData:new Snap(now-6000)}),false,'past timestamp');
 check(rec.at['.validate'],ctx({newData:new Snap(now+1001)}),false,'future timestamp');
}
check(p['.write'],ctx({newData:new Snap(present),data:new Snap({...present,at:now-99})}),false,'position throttle');
check(p['.write'],ctx({newData:new Snap(present),data:new Snap({...present,at:now-100})}),true,'position allowed');
check(m['.write'],ctx({newData:new Snap(validMessage),data:new Snap({...validMessage,at:now-999})}),false,'message throttle');
check(m['.write'],ctx({newData:new Snap(validMessage),data:new Snap({...validMessage,at:now-1000})}),true,'message allowed');
check(m['.write'],ctx({newData:new Snap(validMessage),root:new Snap({...base,rooms:{plaza:{people:{}}}})}),false,'presence required');
check(m['.write'],ctx({newData:new Snap(validMessage),root:new Snap({...base,rooms:{plaza:{people:{a:{...present,at:now-31000}}}}})}),false,'fresh presence required');
check(m.name['.validate'],ctx({newData:new Snap('pilot')}),true,'own nickname');
check(m.name['.validate'],ctx({newData:new Snap('different')}),false,'name must match roster');
check(m.text['.validate'],ctx({newData:new Snap('x'.repeat(160))}),true,'160 chars');
check(m.text['.validate'],ctx({newData:new Snap('x'.repeat(161))}),false,'161 chars');
for(let i=0;i<37;i++)check(p.avatar['.validate'],ctx({newData:new Snap(i)}),true,'valid avatar '+i);
check(p.avatar['.validate'],ctx({newData:new Snap(37)}),false,'out-of-range avatar');
for(const v of [-1,17.5,'36',null])check(p.avatar['.validate'],ctx({newData:new Snap(v)}),false,'invalid avatar '+v);
check(p.avatar['.validate'],ctx({newData:new Snap(7.5)}),false,'integer avatar');
check(p.x['.validate'],ctx({newData:new Snap(101)}),false,'x bounds');
check(p.z['.validate'],ctx({newData:new Snap(-101)}),false,'z bounds');
check(p.yaw['.validate'],ctx({newData:new Snap(11)}),false,'yaw bounds');
console.log(n+' offline actual-rule-expression logic checks passed (not Firebase engine).');

for(const {id} of ROOMS){
 const dataRoot={membership:{a:{room:id,at:now}},rooms:{[id]:{people:{a:present}}}};
 const c=ctx({$room:id,root:new Snap(dataRoot)});
 check(membership.room['.validate'],ctx({newData:new Snap(id)}),true,'valid '+id);
 for(const r of [people['.read'],messages['.read']]){check(r,c,true,'bounded in '+id);for(const {id:other} of ROOMS)if(other!==id)check(r,{...c,$room:other},false,'isolated '+id+' / '+other)}
 for(const [rec,val] of [[p,present],[m,validMessage]])check(rec['.write'],ctx({...c,newData:new Snap(val)}),true,'own write '+id);
}
for(const id of ['room1c','room7','room1a/../plaza','room0a','other'])check(membership.room['.validate'],ctx({newData:new Snap(id)}),false,'invalid '+id);
console.log('Extended static rule assertions:',n,'19 valid room IDs, pairwise read isolation, valid writes, invalid labels.');

