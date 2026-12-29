import {isRoomId} from './room-model.mjs?v=20261229r14';
import {FIREBASE_CONFIG} from './firebase-config.mjs?v=20261229r14';
import {Attendance} from './population.mjs?v=20261229r14';
import {RoomHistory,messageId,within} from './room-history.mjs?v=20261229r14';
const SDK='https://www.gstatic.com/firebasejs/10.12.5/';
export class StationNetwork {
 constructor(callbacks){this.cb=callbacks;this.uid='';this.room=null;this.profile=null;this.pos=null;this.connected=false;this.subs=[];this.removals=[];this.heartbeat=null;this.motion=null;this.closed=false;this.busy=false;this.positionWrite=null;this.lastPresence=0;this.registered=false;this.watchGeneration=0;this.attendance=new Attendance(this);this.history=new RoomHistory(this);}
 async start(profile){
  if(!FIREBASE_CONFIG?.projectId||!FIREBASE_CONFIG?.databaseURL)throw Error('オンライン設定が未公開です。下見モードをご利用ください。');
  const [app,auth,db]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-database.js')]);
  this.dbm=db;const a=app.getApps().length?app.getApp():app.initializeApp(FIREBASE_CONFIG);this.db=db.getDatabase(a);
  const au=auth.getAuth(a);await auth.setPersistence(au,auth.inMemoryPersistence);const cred=await auth.signInAnonymously(au);this.auth=au;this.authm=auth;this.uid=cred.user.uid;this.profile=profile;
  this.offConnected=db.onValue(db.ref(this.db,'.info/connected'),s=>{this.connected=s.val()===true;if(!this.connected){this.registered=false;this.attendance.disconnected();}this.cb.connection(this.connected);if(this.connected&&this.attendance.mode==='solo')this.attendance.renew(true).catch(()=>{});if(this.connected&&this.room&&!this.busy)this.reconnect().catch(e=>this.cb.error(e));});
  this.offOffset=db.onValue(db.ref(this.db,'.info/serverTimeOffset'),s=>this.offset=Number(s.val())||0);
  this.heartbeat=setInterval(()=>{this.renew().catch(e=>this.cb.error(e));if(this.attendance.mode==='solo'||this.registered)this.attendance.renew().catch(()=>{});},12000);
  this.visibility=()=>{if(!document.hidden&&this.connected&&this.room&&!this.busy)this.reconnect().catch(e=>this.cb.error(e));};
  document.addEventListener('visibilitychange',this.visibility);
  this.motion=setInterval(()=>{if(this.dirty)this.publish().catch(e=>this.cb.error(e))},260);
  const until=Date.now()+7500;while(!this.connected&&Date.now()<until)await new Promise(r=>setTimeout(r,100));
  if(!this.connected)throw Error('サーバーに接続できませんでした。');
 }
 now(){return Date.now()+(this.offset||0)}
 ref(path){return this.dbm.ref(this.db,path)}
 stamp(){return this.dbm.serverTimestamp()}
 memberPath(room=this.room){return 'rooms/'+room+'/people/'+this.uid}
 messagePath(room=this.room){return 'rooms/'+room+'/messages/'+this.uid}
 membershipPath(){return 'membership/'+this.uid}
 setPosition(pos){this.pos={x:pos.x,z:pos.z,yaw:pos.yaw};this.dirty=true}
 async writePresence(room){const previous=this.positionWrite;const work=(async()=>{if(previous)await previous.catch(()=>{});if(!this.connected||this.closed||this.room!==room)throw Error('位置同期を中断しました。');const wait=180-(Date.now()-this.lastPresence);if(wait>0)await new Promise(r=>setTimeout(r,wait));if(!this.connected||this.closed||this.room!==room)throw Error('位置同期を中断しました。');const payload={...this.profile,...this.pos,at:this.stamp()};await this.dbm.set(this.ref(this.memberPath(room)),payload);this.lastPresence=Date.now()})();this.positionWrite=work;try{await work}finally{if(this.positionWrite===work)this.positionWrite=null}}
 async publish(){if(!this.connected||!this.registered||!this.room||this.busy||this.positionWrite||!this.pos||this.closed)return;const room=this.room;this.dirty=false;try{await this.writePresence(room)}catch(e){this.dirty=true;throw e}}
 async renew(){if(!this.connected||!this.room||this.busy||this.closed)return;if(!this.registered){await this.reconnect();return}this.busy=true;const room=this.room;try{await this.dbm.set(this.ref(this.membershipPath()),{room,at:this.stamp()});await this.writePresence(room);}finally{this.busy=false}}
 stopListeners(){this.watchGeneration++;for(const off of this.subs)off();this.subs=[]}
 async register(room){const db=this.dbm;const p=[this.memberPath(room),this.messagePath(room),this.membershipPath()];const handles=p.map(path=>db.onDisconnect(this.ref(path)));try{await Promise.all(handles.map(h=>h.remove()));this.removals=handles}catch(e){await Promise.allSettled(handles.map(h=>h.cancel()));throw e}}
 async cleanup(room){this.registered=false;this.stopListeners();if(!room)return;const db=this.dbm;if(!this.connected)throw Error('通信が切断中です。再接続後に移動してください。');await db.remove(this.ref(this.memberPath(room)));await db.remove(this.ref(this.messagePath(room)));await db.remove(this.ref(this.membershipPath()));await Promise.allSettled(this.removals.map(h=>h.cancel()));this.removals=[]}
 async move(room,pos){
  if(!isRoomId(room))throw Error('無効な部屋です。');
  if(this.busy||this.closed||!this.connected)return false;
  this.busy=true;try{
   if(this.positionWrite)await this.positionWrite.catch(()=>{});if(this.room)await this.cleanup(this.room);
   this.room=room;this.pos={...pos};this.dirty=false;
   await this.register(room);await this.dbm.set(this.ref(this.membershipPath()),{room,at:this.stamp()});
   await this.writePresence(room);
   this.registered=true;this.watch(room,true);const generation=this.watchGeneration;try{const rows=await this.history.load(room);if(this.room===room&&!this.closed&&generation===this.watchGeneration)this.cb.history?.(room,rows)}catch{/* Older rules or unavailable history do not block entry. */}if(this.attendance.mode==='online')this.attendance.renew().then(()=>this.cb.population?.()).catch(()=>{});return true
  }catch(e){this.registered=false;this.stopListeners();if(this.connected)await Promise.allSettled([this.dbm.remove(this.ref(this.memberPath(room))),this.dbm.remove(this.ref(this.messagePath(room))),this.dbm.remove(this.ref(this.membershipPath()))]);this.room=null;throw e}
  finally{this.busy=false}
 }
 watch(room,fresh=false){this.stopListeners();const db=this.dbm,generation=this.watchGeneration;if(fresh||!this.seen){this.joinAt=this.now();this.seen=new Map()}this.subs.push(db.onValue(db.query(this.ref('rooms/'+room+'/people'),db.orderByChild('at'),db.limitToLast(100)),s=>{if(this.room===room&&!this.closed&&generation===this.watchGeneration)this.cb.people(s.val()||{})},e=>this.cb.error(e)));this.subs.push(db.onValue(db.query(this.ref('rooms/'+room+'/messages'),db.orderByChild('at'),db.limitToLast(100)),s=>{if(this.room!==room||this.closed||generation!==this.watchGeneration)return;const rows=Object.entries(s.val()||{}).sort((a,b)=>a[1].at-b[1].at);for(const [uid,m] of rows){if(uid===this.uid||typeof m.at!=='number'||m.at<this.joinAt-1000||this.seen.get(uid)>=m.at)continue;this.seen.set(uid,m.at);this.cb.message(uid,{...m,id:messageId(uid,m.at)})}},e=>this.cb.error(e)))}
 async reconnect(){if(!this.connected||!this.room||this.busy||this.closed)return;this.busy=true;this.registered=false;const room=this.room;try{await this.register(room);await this.dbm.set(this.ref(this.membershipPath()),{room,at:this.stamp()});await this.writePresence(room);this.registered=true;this.watch(room);if(this.attendance.mode==='online')this.attendance.renew(true).then(()=>this.cb.population?.()).catch(()=>{});}finally{this.busy=false}}
 async send(text){if(this.closed||this.busy||!this.registered||!this.room||!this.connected)throw Error('接続を確認してください。');const room=this.room;const payload={name:this.profile.name,text,at:this.stamp()};await this.dbm.set(this.ref(this.messagePath(room)),payload);let canonical=null;try{const v=(await within(this.dbm.get(this.ref(this.messagePath(room))),1000)).val();if(v?.name===payload.name&&v.text===text&&Number.isFinite(v.at))canonical=v}catch{/* v13 rules may deny direct own-record read. */}if(!this.closed&&this.room===room){const m=canonical||{...payload,at:this.now()};this.cb.message(this.uid,{...m,id:messageId(this.uid,m.at)});if(canonical)await this.history.append(room,canonical).catch(()=>false)}}
 async close(){this.closed=true;this.registered=false;clearInterval(this.heartbeat);clearInterval(this.motion);document.removeEventListener('visibilitychange',this.visibility);this.stopListeners();if(this.attendance.mode)await this.attendance.close();if(this.positionWrite&&this.connected)await this.positionWrite.catch(()=>{});if(this.room&&this.connected)await this.cleanup(this.room).catch(()=>{});this.offConnected?.();this.offOffset?.();if(this.auth)await this.authm.signOut(this.auth).catch(()=>{});this.room=null;}
}


