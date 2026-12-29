// Fixed 20-slot, bounded ephemeral room history. No new background service.
// Old clients continue their latest-per-sender chat; history is best effort.
export const HISTORY_LIMIT=20,HISTORY_AGE_MS=1200000;
const QUERY_MARGIN=7000,MAX_ATTEMPTS=5;
export function within(p,ms=1500){let timer;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('History timeout')),ms)})]).finally(()=>clearTimeout(timer))}
export const messageId=(uid,at)=>String(uid)+':'+String(at);
export function recentRows(records, now){
 return Object.entries(records||{}).filter(([slot,m])=>/^(?:[0-9]|1[0-9])$/.test(slot)&&m&&typeof m.uid==='string'&&typeof m.name==='string'&&typeof m.text==='string'&&Number.isFinite(m.at)&&m.at>=now-HISTORY_AGE_MS&&m.at<=now+1000).map(([_,m])=>({...m,id:messageId(m.uid,m.at),history:true})).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)).slice(-HISTORY_LIMIT);
}
function slotOrder(records,now){
 const missing=[],available=[];
 for(let i=0;i<HISTORY_LIMIT;i++){
  const m=records?.[i];if(!m||!Number.isFinite(m.at)||m.at<now-HISTORY_AGE_MS+QUERY_MARGIN)missing.push(i);
  else available.push([i,m.at]);
 }
 return [...missing,...available.sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(x=>x[0])];
}
export class RoomHistory {
 constructor(net){this.net=net}
 path(room){return 'rooms/'+room+'/history'}
 async fetch(room){
  const n=this.net,db=n.dbm;if(!db?.get||!db.startAt)return {};
  const cutoff=n.now()-HISTORY_AGE_MS+QUERY_MARGIN;
  // Server enforces the lower bound and limit; local filter repeats age check.
  const q=db.query(n.ref(this.path(room)),db.orderByChild('at'),db.startAt(cutoff),db.limitToLast(HISTORY_LIMIT));
  return (await within(db.get(q),4000)).val()||{};
 }
 async load(room){const records=await this.fetch(room);return recentRows(records,this.net.now())}
 async append(room,m){
  const n=this.net,db=n.dbm;
  if(!db?.get||!db.startAt||!Number.isFinite(m?.at))return false;
  const payload={uid:n.uid,name:m.name,text:m.text,at:m.at},id=messageId(n.uid,m.at),tried=new Set();
  for(let i=0;i<MAX_ATTEMPTS;i++){
   if(n.closed||n.room!==room||!n.connected||!n.registered||n.now()-m.at>18000){n.historyReport?.('append-expired-failed',Error('Disconnected, moved, or message older than 18s before write'));return false;}
   let records;try{n.historyReport?.("fetch");records=await this.fetch(room);n.historyReport?.("fetch-ok:"+Object.keys(records).length)}catch(e){n.historyReport?.("fetch-failed",e);return false}
   if(n.closed||n.room!==room||!n.connected||!n.registered||n.now()-m.at>18000){n.historyReport?.('append-expired-failed',Error('Moved, disconnected or expired after query'));return false}
   if(recentRows(records,n.now()).some(x=>x.id===id))return true;
   const order=slotOrder(records,n.now());let slot=order.find(x=>!tried.has(x));
   if(slot===undefined){tried.clear();slot=order[0]}
   // If full, only the actual oldest slot is a lawful candidate; retries refetch.
   if(Object.keys(records).length>=HISTORY_LIMIT)slot=order[0];
   tried.add(slot);
   try{n.historyReport?.('slot-write');await within(db.set(n.ref(this.path(room)+'/'+slot),payload),4000);return true}catch(e){n.historyReport?.('slot-write-failed',e);
    if(i+1<MAX_ATTEMPTS)await new Promise(r=>setTimeout(r,35*(i+1)));
   }
  }
  return false;
 }
}

