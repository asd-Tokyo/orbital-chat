import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {ROOMS} from './room-model.mjs';
const rules=JSON.parse(fs.readFileSync(new URL('./database.rules.json',import.meta.url),'utf8')).rules;
const hist=rules.rooms.$room.history,wr=hist.$slot['.write'],rd=hist.$slot['.read'];assert.equal(hist['.read'],undefined,'no collection read');
class Snap{constructor(v,parent=null){this.v=v;this.p=parent}val(){return this.v??null}exists(){return this.v!=null}child(k){return new Snap(this.v?.[k],this)}parent(){return this.p}isString(){return typeof this.v==='string'}isNumber(){return Number.isFinite(this.v)}hasChildren(ks){return ks.every(k=>this.child(k).exists())}}
const now=2000000,auth={uid:'a',token:{firebase:{sign_in_provider:'anonymous'}}},msg={name:'pilot',text:'hello',at:now},record={uid:'a',...msg};
function ctx({room='plaza',membershipRoom=room,old={},next=record,slot='0',parentNew,authValue=auth,memberAt=now,presenceAt=now,canonical=msg,query={orderByChild:'at',startAt:now-598000,limitToLast:20}}={}){
 const root={consent:{a:{version:'r17',at:now-10000,lastAt:now}},membership:{a:{room:membershipRoom,at:memberAt}},rooms:{[room]:{people:{a:{name:'pilot',at:presenceAt}},messages:{a:canonical},history:old}}};
 const merged=parentNew??{...old,[slot]:next};return {auth:authValue,root:new Snap(root),now,$room:room,$uid:'a',$slot:slot,data:new Snap(old[slot]),newData:new Snap(next,new Snap(merged)),query};
}
let checks=0;const check=(rule,c,expect,label)=>{assert.equal(vm.runInNewContext(rule,c,{timeout:1000}),expect,label);checks++};
for(const {id} of ROOMS){check(rd,ctx({room:id}),true,'empty room slot '+id);check(rd,ctx({room:id,old:{0:record}}),true,'fresh room slot '+id);check(wr,ctx({room:id}),true,'empty own slot '+id);for(const other of ROOMS)if(other.id!==id)check(rd,ctx({room:id,membershipRoom:other.id}),false,'cross '+id+' '+other.id)}
for(const [opts,expect,label] of [[{old:{0:{...record,at:now-600000}}},true,'exact 10min'],[{old:{0:{...record,at:now-600001}}},false,'expired'],[{old:{0:{...record,at:now+1001}}},false,'future'],[{old:{0:{...record,at:'recent'}}},false,'invalid at'],[{authValue:null},false,'unauth'],[{memberAt:now-45001},false,'stale member'],[{slot:'20'},false,'21st'],[{slot:'-1'},false,'negative'],[{slot:'x'},false,'non-numeric']])check(rd,ctx(opts),expect,label)
for(let i=0;i<20;i++)check(rd,ctx({slot:String(i),old:{[i]:record}}),true,'valid slot '+i);
for(const [opts,label] of [[{authValue:null},'unauth'],[{memberAt:now-45001},'membership expired'],[{presenceAt:now-30001},'presence expired'],[{room:'room7'},'unknown room'],[{slot:'20'},'21st slot'],[{slot:'x'},'extra slot'],[{next:null},'no deletion'],[{next:{...record,uid:'b'}},'forged uid'],[{next:{...record,name:'wrong'}},'forged name'],[{next:{...record,text:'wrong'}},'forged text'],[{next:{...record,at:now-22}},'forged at'],[{canonical:null},'no canonical message'],[{next:{...record,at:now-20001},canonical:{...msg,at:now-20001}},'old message'],[{old:{1:{...record,at:now-999}}},'throttle from another slot'],[{old:{1:record}},'duplicate existing'],[{parentNew:{0:record,1:record}},'multi-location duplicate']])check(wr,ctx(opts),false,label);
const full=Object.fromEntries(Array.from({length:20},(_,i)=>[i,{uid:'other'+i,name:'p',text:'t',at:now-40000+i*1000}]));
check(wr,ctx({old:full,slot:'0'}),true,'oldest full slot');check(wr,ctx({old:full,slot:'1'}),false,'cannot replace newer');
const partial={...full};delete partial[19];check(wr,ctx({old:partial,slot:'0'}),false,'free slot must be used');check(wr,ctx({old:partial,slot:'19'}),true,'free slot');check(wr,ctx({old:{0:{...full[0],at:now-599000}},slot:'0'}),true,'stale slot overwrite');
check(rules.rooms.$room.messages.$uid['.read'],ctx(),true,'own canonical read');check(rules.rooms.$room.messages.$uid['.read'],{...ctx(),$uid:'b'},false,'other direct read denied');
console.log('History rule expression PASS',checks,'checks, including 19-room isolation, strict per-slot age/limit, slot cap, rate, replay/multiwrite, forged fields, and no deletion; not Firebase engine.');

