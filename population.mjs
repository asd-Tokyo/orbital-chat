// Anonymous count-only attendance. No nickname, room, chat, position or cumulative log.
import {FIREBASE_CONFIG} from './firebase-config.mjs?v=20261229r12';
export const TTL=45000, POLL=10000;
export function countPopulation(records,now=Date.now()){
 let online=0,solo=0;
 for(const row of Object.values(records||{})){
  if(!row||!Number.isFinite(row.at)||row.at<now-TTL||row.at>now+5000)continue;
  if(row.mode==='online')online++;else if(row.mode==='solo')solo++;
 }
 return {online,solo};
}
export function populationText(result){
 if(!result)return '確認できません';
 return 'オンライン '+result.online+'人 ／ 下見（人数共有） '+result.solo+'人';
}
export function setupPopulation(render,{request=globalThis.fetch,clock=Date.now,interval=POLL}={}){
 let running=false,timer=null,generation=0,controller=null,pending=false;
 async function refresh(){
  if(!running||pending)return;pending=true;const id=generation;controller=new AbortController();
  const aborter=controller;const timeout=setTimeout(()=>aborter.abort(),8000);timeout?.unref?.();
  try{
   const url=new URL(FIREBASE_CONFIG.databaseURL+'/population.json');url.searchParams.set('orderBy','"at"');url.searchParams.set('limitToLast','100');
   const r=await request(url,{cache:'no-store',signal:controller.signal});
   if(!r.ok)throw Error('count unavailable');
   const rows=await r.json();
   if(rows!==null&&(typeof rows!=='object'||Array.isArray(rows)))throw Error('invalid result');
   if(running&&id===generation)render(countPopulation(rows,clock()),'ready');
  }catch{if(running&&id===generation)render(null,'unavailable')}
  finally{clearTimeout(timeout);if(id===generation){pending=false;controller=null}}
 }
 return {start(){if(running)return;running=true;generation++;render(null,'loading');void refresh();timer=setInterval(()=>{if(!globalThis.document?.hidden)void refresh()},interval);timer?.unref?.();},stop(){running=false;generation++;clearInterval(timer);controller?.abort();controller=null;pending=false;render(null,'paused')},refresh};
}
export class Attendance {
 constructor(net){this.net=net;this.mode=null;this.handle=null;this.writing=null;this.last=0;}
 async start(mode){this.mode=mode;return this.renew(true)}
 async renew(force=false){
  const n=this.net;if(!this.mode||!n.connected||n.closed||this.writing||(!force&&Date.now()-this.last<9000))return;
  const path=n.ref('population/'+n.uid),mode=this.mode;
  const work=(async()=>{
   if(!this.handle){const h=n.dbm.onDisconnect(path);await h.remove();if(n.closed||this.mode!==mode){await h.cancel();return;}this.handle=h;}
   if(!n.connected||n.closed||this.mode!==mode)return;
   await n.dbm.set(path,{mode,at:n.stamp()});this.last=Date.now();
  })();this.writing=work;
  try{await work}catch(e){if(this.handle){await this.handle.cancel().catch(()=>{});this.handle=null;}this.last=0;throw e}finally{if(this.writing===work)this.writing=null;}
 }
 disconnected(){this.handle=null;this.last=0}
 async close(){const n=this.net;this.mode=null;if(this.writing&&n.connected)await this.writing.catch(()=>{});if(n.connected&&n.uid){try{await n.dbm.remove(n.ref('population/'+n.uid));await this.handle?.cancel()}catch{}}this.handle=null}
}


