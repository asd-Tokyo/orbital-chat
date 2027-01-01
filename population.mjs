// Anonymous count-only attendance. No nickname, chat, exact position, or cumulative log.
import {FIREBASE_CONFIG} from './firebase-config.mjs?v=20261230r19';
import {ROOMS,isRoomId} from './room-model.mjs?v=20261230r19';
import {zoneAt} from './station-world.mjs?v=20261230r19';
// 中央広場は同じチャットルームのまま、匿名の人数記録だけを二分する。
// ハブを出て階段に入った瞬間から回廊側（船外の小区画も含む）に所属する。
export function plazaArea(room,pos){
 if(room!=='plaza'||!Number.isFinite(pos?.x)||!Number.isFinite(pos?.z))return null;
 const zone=zoneAt(pos.x,pos.z);
 return zone==='hub'?'hub':['stairs','lower','exterior'].includes(zone)?'corridor':null;
}
export const TTL=45000, POLL=10000;
export function countPopulation(records,now=Date.now()){
 let online=0,solo=0,unknown=0;const central={hub:0,corridor:0,unknown:0};const rooms=Object.fromEntries(ROOMS.map(r=>[r.id,0]));
 for(const row of Object.values(records||{})){
  if(!row||!Number.isFinite(row.at)||row.at<now-TTL||row.at>now+5000)continue;
  if(row.mode==='online'){online++;if(isRoomId(row.room)){rooms[row.room]++;if(row.room==='plaza')central[row.area==='hub'?'hub':row.area==='corridor'?'corridor':'unknown']++;}else unknown++;}else if(row.mode==='solo')solo++;
 }
 return {online,solo,rooms,unknown,central};
}
export function populationText(result){
 if(!result)return '確認できません';
 return 'オンライン '+result.online+'人 ／ 下見（人数共有） '+result.solo+'人';
}
export function setupPopulation(render,{request=globalThis.fetch,clock=Date.now,interval=POLL}={}){
 let running=false,timer=null,generation=0,controller=null,pending=false,queued=false;
 async function refresh(){
  if(!running)return;if(pending){queued=true;return;}pending=true;const id=generation;controller=new AbortController();
  const aborter=controller;const timeout=setTimeout(()=>aborter.abort(),8000);timeout?.unref?.();
  try{
   const url=new URL(FIREBASE_CONFIG.databaseURL+'/population.json');url.searchParams.set('orderBy','"at"');url.searchParams.set('limitToLast','100');
   const r=await request(url,{cache:'no-store',signal:controller.signal});
   if(!r.ok)throw Error('count unavailable');
   const rows=await r.json();
   if(rows!==null&&(typeof rows!=='object'||Array.isArray(rows)))throw Error('invalid result');
   if(running&&id===generation)render(countPopulation(rows,clock()),'ready');
  }catch{if(running&&id===generation)render(null,'unavailable')}
  finally{clearTimeout(timeout);if(id===generation){pending=false;controller=null;if(queued){queued=false;void refresh()}}}
 }
 return {start(){if(running)return;running=true;generation++;render(null,'loading');void refresh();timer=setInterval(()=>{if(!globalThis.document?.hidden)void refresh()},interval);timer?.unref?.();},stop(){running=false;generation++;clearInterval(timer);controller?.abort();controller=null;pending=false;queued=false;render(null,'paused')},refresh};
}
export class Attendance {
 constructor(net){this.net=net;this.mode=null;this.handle=null;this.writing=null;this.last=0;this.lastRoom=null;this.lastArea=null;}
 async start(mode){this.mode=mode;return this.renew(true)}
 async renew(force=false){
  const n=this.net;if(!this.mode||!n.connected||n.closed)return;const online=this.mode==='online',room=online?n.room:null,area=online?plazaArea(room,n.pos):null;if(online&&(!isRoomId(room)||!n.registered))return;if(this.writing){if(force||room!==this.lastRoom||area!==this.lastArea){await this.writing.catch(()=>{});return this.renew(false)}return;}if(!force&&room===this.lastRoom&&area===this.lastArea&&Date.now()-this.last<9000)return;
  const path=n.ref('population/'+n.uid),mode=this.mode;
  const work=(async()=>{
   if(!this.handle){const h=n.dbm.onDisconnect(path);await h.remove();if(n.closed||this.mode!==mode){await h.cancel();return;}this.handle=h;}
   // Respect the server's 1-second write limit even during rapid room transitions.
   const delay=1100-(Date.now()-this.last);if(this.last&&delay>0)await new Promise(resolve=>setTimeout(resolve,delay));
   if(!n.connected||n.closed||this.mode!==mode)return;
   const current=mode==='online'?n.room:null;if(mode==='online'&&(!n.registered||!isRoomId(current)))return;
   const currentArea=mode==='online'?plazaArea(current,n.pos):null;const record={mode,at:n.stamp()};if(current)record.room=current;if(currentArea)record.area=currentArea;
   await n.dbm.set(path,record);this.last=Date.now();this.lastRoom=current;this.lastArea=currentArea;
  })();this.writing=work;
  try{await work}catch(e){if(this.handle){await this.handle.cancel().catch(()=>{});this.handle=null;}this.last=0;throw e}finally{if(this.writing===work)this.writing=null;}
 }
 disconnected(){this.handle=null;this.last=0;this.lastRoom=null;this.lastArea=null}
 async close(){const n=this.net;this.mode=null;if(this.writing&&n.connected)await this.writing.catch(()=>{});if(n.connected&&n.uid){try{await n.dbm.remove(n.ref('population/'+n.uid));await this.handle?.cancel()}catch{}}this.handle=null;this.lastRoom=null;this.lastArea=null;this.last=0}
}




