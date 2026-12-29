import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const R=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8')).rules;
const room='plaza',uid='studentA',id='-NTestMessageId123456',now=2000000,adminUid='De23nQGnG2aoswD3245Owyfn4tM2';
const anon={uid,token:{firebase:{sign_in_provider:'anonymous'}}},admin={uid:adminUid,token:{firebase:{sign_in_provider:'password'}}};
class Snap{constructor(v,p=null){this.v=v;this.p=p}val(){return this.v??null}exists(){return this.v!=null}child(k){return new Snap(this.v?.[k],this)}parent(){return this.p}isString(){return typeof this.v==='string'}isNumber(){return Number.isFinite(this.v)}isBoolean(){return typeof this.v==='boolean'}hasChildren(ks){return ks.every(k=>this.child(k).exists())}}
const path=(data,p)=>p.split('/').filter(Boolean).reduce((s,k)=>s.child(k),new Snap(data));const clone=structuredClone;
const old={moderation:{control:{open:true,at:now-1000}},consent:{[uid]:{version:'r17',at:now-50000,lastAt:now-2000}},membership:{[uid]:{room,at:now}},rooms:{[room]:{people:{[uid]:{name:'guest',avatar:0,x:0,z:0,yaw:0,at:now}}}}};
const pub={name:'guest',text:'Hello',at:now,archiveId:id},record={uid,room,name:pub.name,text:pub.text,at:now};
function nextRoot(base=old){const n=clone(base);n.rooms[room].messages={[uid]:pub};n.archive={[room]:{[id]:record}};n.consent[uid].lastAt=now;return n}
const msgPath='rooms/'+room+'/messages/'+uid,arcPath='archive/'+room+'/'+id,consPath='consent/'+uid;
function ctx(p,{before=old,after=nextRoot(before),auth=anon,slot='0',messageId=id,roomId=room,userId=uid}={}){return {auth,root:new Snap(before),data:path(before,p),newData:path(after,p),now,$room:roomId,$uid:userId,$messageId:messageId,$slot:slot,query:{orderByChild:'at',limitToLast:100}}}
let checks=0;
function check(expr,c,expected,label){const actual=typeof expr==='boolean'?expr:vm.runInNewContext("String.prototype.matches=function(r){return r.test(this)}; "+expr,c,{timeout:1000});assert.equal(actual,expected,label);checks++}
const msg=R.rooms.$room.messages.$uid,arc=R.archive.$room.$messageId,con=R.consent.$uid;
function atomic(before=old,after=nextRoot(before),expect=true,label='atomic'){
 for(const [rule,p] of [[msg,msgPath],[arc,arcPath],[con,consPath]])check(rule['.write'],ctx(p,{before,after}),expect,label+' '+p)
}
atomic();
check(msg['.validate'],ctx(msgPath),true,'canonical archiveId required');
check(arc['.validate'],ctx(arcPath),true,'archive shape valid');
check(con['.validate'],ctx(consPath),true,'consent update valid');
const legacy=clone(old);legacy.rooms[room].messages={[uid]:{name:'guest',text:'legacy',at:now}};
check(msg['.write'],ctx(msgPath,{after:legacy}),false,'legacy non-atomic blocked');
const partial=nextRoot();delete partial.archive;check(msg['.write'],ctx(msgPath,{after:partial}),false,'no archive, no live message');
const noCanon=nextRoot();delete noCanon.rooms[room].messages;check(arc['.write'],ctx(arcPath,{after:noCanon}),false,'archive cannot be written alone');
const noRate=nextRoot();noRate.consent[uid].lastAt=now-2000;check(msg['.write'],ctx(msgPath,{after:noRate}),false,'no rate update');
const forge=nextRoot();forge.archive[room][id].uid='other';check(msg['.write'],ctx(msgPath,{after:forge}),false,'wrong archive uid');check(arc['.write'],ctx(arcPath,{after:forge}),false,'wrong archive uid');
const badText=nextRoot();badText.archive[room][id].text='forged';check(msg['.write'],ctx(msgPath,{after:badText}),false,'mismatched archive data');check(arc['.write'],ctx(arcPath,{after:badText}),false,'mismatched canonical');
const tooFast=clone(old);tooFast.consent[uid].lastAt=now-999;atomic(tooFast,nextRoot(tooFast),false,'rate even after removing live message');
for(const mode of ['shutdown','blocked','noConsent']){
 const x=clone(old);if(mode==='shutdown')x.moderation.control.open=false;if(mode==='blocked')x.moderation.blocked={[uid]:{at:now}};if(mode==='noConsent')delete x.consent[uid];
 const after=nextRoot(mode==='noConsent'?old:x);
 check(msg['.write'],ctx(msgPath,{before:x,after}),false,mode+' send');check(arc['.write'],ctx(arcPath,{before:x,after}),false,mode+' archive');
 check(R.membership.$uid['.write'],ctx('membership/'+uid,{before:x,after}),false,mode+' join');
 check(R.rooms.$room.people['.read'],ctx('rooms/'+room+'/people',{before:x,after}),false,mode+' read');
 check(R.rooms.$room.history.$slot['.read'],ctx('rooms/'+room+'/history/0',{before:x,after}),false,mode+' history read');
 const del=clone(x);delete del.membership[uid];check(R.membership.$uid['.write'],ctx('membership/'+uid,{before:x,after:del}),true,mode+' cleanup membership');
}
const first=clone(old);delete first.consent[uid];const created=clone(first);created.consent[uid]={version:'r17',at:now,lastAt:0};check(con['.write'],ctx(consPath,{before:first,after:created}),true,'consent create');check(con['.validate'],ctx(consPath,{before:first,after:created}),true,'consent schema');
const reset=clone(old);reset.consent[uid].lastAt=0;check(con['.write'],ctx(consPath,{after:reset}),false,'no rate reset');
const deleted=clone(old);delete deleted.consent[uid];check(con['.write'],ctx(consPath,{after:deleted}),false,'no anon consent delete');check(con['.write'],ctx(consPath,{after:deleted,auth:admin}),true,'admin retention purge');
const archOld=nextRoot();const modified=clone(archOld);modified.archive[room][id].text='edit';check(arc['.write'],ctx(arcPath,{before:archOld,after:modified,auth:admin}),false,'admin cannot edit archive');check(arc['.write'],ctx(arcPath,{before:archOld,after:modified,auth:anon}),false,'anon cannot edit archive');
const purged=clone(archOld);delete purged.archive[room][id];check(arc['.write'],ctx(arcPath,{before:archOld,after:purged,auth:admin}),true,'admin delete');check(arc['.write'],ctx(arcPath,{before:archOld,after:purged,auth:anon}),false,'anon cannot delete');
for(const auth of [null,anon,{...admin,token:{firebase:{sign_in_provider:'anonymous'}}},{...admin,uid:'wrong'},admin]){
 const yes=auth===admin;check(R.archive['.read'],ctx('archive',{auth}),yes,'archive admin only');check(R.moderation.blocked['.read'],ctx('moderation/blocked',{auth}),yes,'block list admin only');check(R.moderation.control['.write'],ctx('moderation/control',{auth}),yes,'shutdown admin only');check(R.consent['.read'],ctx('consent',{auth}),yes,'consent listing admin only')
}
check(R.moderation.blocked.$uid['.read'],ctx('moderation/blocked/'+uid),true,'own blocked status');check(R.moderation.blocked.$uid['.read'],ctx('moderation/blocked/other',{userId:'other'}),false,'other blocked status private');
check(R.moderation.control.open['.validate'],{...ctx('moderation/control/open'),newData:new Snap(false)},true,'control bool');
console.log('Moderation/consent/atomic private archive PASS',checks,'rule expression assertions; offline simulated snapshots, not actual Firebase emulator.');
