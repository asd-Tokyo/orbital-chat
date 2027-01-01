import {isRoomId} from './room-model.mjs?v=20261230r19';
import {FIREBASE_CONFIG} from './firebase-config.mjs?v=20261230r19';
import {Attendance,plazaArea} from './population.mjs?v=20270101r23';
import {RoomHistory,messageId,within} from './room-history.mjs?v=20261230r19';
const SDK='https://www.gstatic.com/firebasejs/10.12.5/';
export class StationNetwork {
 constructor(callbacks){this.cb=callbacks;this.uid='';this.room=null;this.profile=null;this.pos=null;this.connected=false;this.subs=[];this.removals=[];this.heartbeat=null;this.motion=null;this.closed=false;this.busy=false;this.positionWrite=null;this.lastPresence=0;this.registered=false;this.watchGeneration=0;this.attendance=new Attendance(this);this.history=new RoomHistory(this);this.historyState={stage:'idle',detail:''};this.ownCanonical=null;this.lastCanonAt=null;this.onlineConsent=false;this.moderation={open:true,blocked:false};this.moderationOff=[];}
 historyReport(stage,error=null){const detail=error?String(error.code||error.message||error).slice(0,120):'';this.historyState={stage,detail};if(error)console.warn('[ORBITAL history]',stage,detail);this.cb.historyStatus?.(this.historyState)}
 canOnline(){return this.onlineConsent&&this.moderation.open===true&&!this.moderation.blocked&&!this.closed}
 async watchModeration(){
  const db=this.dbm,control=this.ref('moderation/control'),blocked=this.ref('moderation/blocked/'+this.uid);
  const change=(field,value)=>{if(this.closed)return;this.moderation={...this.moderation,[field]:value};this.cb.moderation?.({...this.moderation});};
  // Fail closed for an online entry if its moderation status cannot be read.
  const [c,b]=await Promise.all([within(db.get(control),4000),within(db.get(blocked),4000)]);
  this.moderation={open:c.val()?.open!==false,blocked:b.exists()};this.cb.moderation?.({...this.moderation});
  this.moderationOff.push(db.onValue(control,s=>change('open',s.val()?.open!==false),()=>change('open',false)));
  this.moderationOff.push(db.onValue(blocked,s=>change('blocked',s.exists()),()=>change('blocked',true)));
 }
 async start(profile,{consent=false}={}){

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
  if(consent){
   await this.watchModeration();
   if(this.closed||!this.moderation.open||this.moderation.blocked)throw Error('現在オンライン入場は停止されています。');
   await db.set(this.ref('consent/'+this.uid),{version:'r17',at:this.stamp(),lastAt:0});
   this.onlineConsent=true;
   if(!this.canOnline())throw Error('現在オンライン入場は停止されています。');
  }
 }
 now(){return Date.now()+(this.offset||0)}
 ref(path){return path ? this.dbm.ref(this.db,path) : this.dbm.ref(this.db)}
 stamp(){return this.dbm.serverTimestamp()}
 memberPath(room=this.room){return 'rooms/'+room+'/people/'+this.uid}
 messagePath(room=this.room){return 'rooms/'+room+'/messages/'+this.uid}
 membershipPath(){return 'membership/'+this.uid}
 setPosition(pos){
  const previous=plazaArea(this.room,this.pos);this.pos={x:pos.x,z:pos.z,yaw:pos.yaw};this.dirty=true;
  // 同じplaza内の移動でも匿名人数の区分が変わる時だけ通知する。
  // 毎フレーム/視点回転時には書き込まない。既存の1秒間隔制限も維持する。
  if(this.attendance.mode==='online'&&this.connected&&this.registered&&previous!==plazaArea(this.room,this.pos))this.attendance.renew().then(()=>this.cb.population?.()).catch(()=>{});
 }
 async writePresence(room){const previous=this.positionWrite;const work=(async()=>{if(previous)await previous.catch(()=>{});if(!this.connected||!this.canOnline()||this.room!==room)throw Error('位置同期を中断しました。');const wait=180-(Date.now()-this.lastPresence);if(wait>0)await new Promise(r=>setTimeout(r,wait));if(!this.connected||!this.canOnline()||this.room!==room)throw Error('位置同期を中断しました。');const payload={...this.profile,...this.pos,at:this.stamp()};await this.dbm.set(this.ref(this.memberPath(room)),payload);this.lastPresence=Date.now()})();this.positionWrite=work;try{await work}finally{if(this.positionWrite===work)this.positionWrite=null}}
 async publish(){if(!this.connected||!this.registered||!this.room||this.busy||this.positionWrite||!this.pos||!this.canOnline())return;const room=this.room;this.dirty=false;try{await this.writePresence(room)}catch(e){this.dirty=true;throw e}}
 async renew(){if(!this.connected||!this.room||this.busy||!this.canOnline())return;if(!this.registered){await this.reconnect();return}this.busy=true;const room=this.room;try{await this.dbm.set(this.ref(this.membershipPath()),{room,at:this.stamp()});await this.writePresence(room);}finally{this.busy=false}}
 stopListeners(){this.watchGeneration++;for(const off of this.subs)off();this.subs=[]}
 async register(room){const db=this.dbm;const p=[this.memberPath(room),this.messagePath(room),this.membershipPath()];const handles=p.map(path=>db.onDisconnect(this.ref(path)));try{await Promise.all(handles.map(h=>h.remove()));this.removals=handles}catch(e){await Promise.allSettled(handles.map(h=>h.cancel()));throw e}}
 async cleanup(room){this.registered=false;this.stopListeners();if(!room)return;const db=this.dbm;if(!this.connected)throw Error('通信が切断中です。再接続後に移動してください。');await db.remove(this.ref(this.memberPath(room)));await db.remove(this.ref(this.messagePath(room)));await db.remove(this.ref(this.membershipPath()));await Promise.allSettled(this.removals.map(h=>h.cancel()));this.removals=[]}
 async move(room,pos){
  if(!isRoomId(room))throw Error('無効な部屋です。');
  if(this.busy||!this.canOnline()||!this.connected)return false;
  this.busy=true;try{
   if(this.positionWrite)await this.positionWrite.catch(()=>{});if(this.room)await this.cleanup(this.room);
   this.room=room;this.pos={...pos};this.dirty=false;
   await this.register(room);await this.dbm.set(this.ref(this.membershipPath()),{room,at:this.stamp()});
   await this.writePresence(room);
   this.registered=true;this.watch(room,true);const generation=this.watchGeneration;try{this.historyReport('load');const rows=await this.history.load(room);if(this.room===room&&!this.closed&&generation===this.watchGeneration){this.cb.history?.(room,rows);this.historyReport('loaded:'+rows.length)}}catch(e){this.historyReport('load-failed',e)}if(this.attendance.mode==='online')this.attendance.renew().then(()=>this.cb.population?.()).catch(()=>{});return true
  }catch(e){this.registered=false;this.stopListeners();if(this.connected)await Promise.allSettled([this.dbm.remove(this.ref(this.memberPath(room))),this.dbm.remove(this.ref(this.messagePath(room))),this.dbm.remove(this.ref(this.membershipPath()))]);this.room=null;throw e}
  finally{this.busy=false}
 }
 watch(room,fresh=false){this.stopListeners();const db=this.dbm,generation=this.watchGeneration;let initialPeople=true;if(fresh||!this.seen){this.joinAt=this.now();this.seen=new Map();this.ownCanonical=null}this.subs.push(db.onValue(db.query(this.ref('rooms/'+room+'/people'),db.orderByChild('at'),db.limitToLast(100)),s=>{if(this.room===room&&!this.closed&&generation===this.watchGeneration){this.cb.people(s.val()||{},{room,initial:initialPeople});initialPeople=false}},e=>this.cb.error(e)));this.subs.push(db.onValue(db.query(this.ref('rooms/'+room+'/messages'),db.orderByChild('at'),db.limitToLast(100)),s=>{if(this.room!==room||this.closed||generation!==this.watchGeneration)return;const rows=Object.entries(s.val()||{}).sort((a,b)=>a[1].at-b[1].at);for(const [uid,m] of rows){if(uid===this.uid){if(Number.isFinite(m?.at))this.ownCanonical={room,m};continue}if(typeof m.at!=='number'||m.at<this.joinAt-1000||this.seen.get(uid)>=m.at)continue;this.seen.set(uid,m.at);this.cb.message(uid,{...m,id:messageId(uid,m.at)})}},e=>this.cb.error(e)))}
 async reconnect(){if(!this.connected||!this.room||this.busy||!this.canOnline())return;this.busy=true;this.registered=false;const room=this.room;try{await this.register(room);await this.dbm.set(this.ref(this.membershipPath()),{room,at:this.stamp()});await this.writePresence(room);this.registered=true;this.watch(room);if(this.attendance.mode==='online')this.attendance.renew(true).then(()=>this.cb.population?.()).catch(()=>{});}finally{this.busy=false}}
 async send(text){
  if(!this.canOnline()||this.busy||!this.registered||!this.room||!this.connected)throw Error('接続・入場許可を確認してください。');
  const room=this.room,db=this.dbm,archiveId=db.push(this.ref('archive/'+room)).key;
  if(!archiveId||!this.canOnline())throw Error('送信を中止しました。');
  const stamp=this.stamp(),payload={name:this.profile.name,text,at:stamp,archiveId},sentAt=this.now();
  // The public live message, private immutable moderation archive and
  // monotonic consent send-time must either all commit or all fail.
  await db.update(this.ref(''),{[this.messagePath(room)]:payload,['archive/'+room+'/'+archiveId]:{uid:this.uid,room,name:payload.name,text,at:stamp},['consent/'+this.uid+'/lastAt']:stamp});
  if(!this.canOnline()||this.room!==room)return;
  const match=v=>v?.name===payload.name&&v.text===text&&v.archiveId===archiveId&&Number.isFinite(v.at)&&v.at!==this.lastCanonAt;
  const cached=()=>this.ownCanonical?.room===room&&match(this.ownCanonical.m)&&this.ownCanonical.m.at>=sentAt-2000?this.ownCanonical.m:null;
  let canonical=null,delivered=false;
  const echo=m=>{if(!delivered&&this.canOnline()&&this.room===room){delivered=true;this.cb.message(this.uid,{...m,id:messageId(this.uid,m.at)})}};
  const task=(async()=>{
    for(let attempt=0;attempt<2&&!canonical;attempt++){
     try{this.historyReport('canonical-read');const v=(await within(this.dbm.get(this.ref(this.messagePath(room))),attempt?1500:4000)).val();if(match(v)){canonical=v;this.historyReport('canonical-ok')}else this.historyReport('canonical-missing',Error('Canonical record missing or mismatched'))}catch(e){this.historyReport('canonical-failed',e)}
     if(!canonical&&cached()){canonical=cached();this.historyReport('canonical-watcher-fallback')}
    }
    if(!canonical){canonical=cached();if(canonical)this.historyReport('canonical-watcher-fallback')}
    if(!this.canOnline()||this.room!==room)return;
    echo(canonical||{...payload,at:sentAt});
    if(canonical){this.lastCanonAt=canonical.at;try{const ok=await this.history.append(room,canonical);if(ok)this.historyReport('stored');else if(!this.historyState.stage.endsWith('failed'))this.historyReport('append-failed',Error('No eligible slot or expired message'))}catch(e){this.historyReport('append-failed',e)}}
  })();
  // Don't hold up the compose UI over five seconds; any in-flight operation is
  // still checked against the exact canonical message and active room by rules.
  try{await within(task,5000)}catch(e){echo(canonical||cached()||{...payload,at:sentAt});this.historyReport('append-deferred',e)}
 }

 async close(){this.closed=true;this.onlineConsent=false;for(const off of this.moderationOff)off();this.moderationOff=[];this.registered=false;clearInterval(this.heartbeat);clearInterval(this.motion);document.removeEventListener('visibilitychange',this.visibility);this.stopListeners();if(this.attendance.mode)await this.attendance.close();if(this.positionWrite&&this.connected)await this.positionWrite.catch(()=>{});if(this.room&&this.connected)await this.cleanup(this.room).catch(()=>{});this.offConnected?.();this.offOffset?.();if(this.auth)await this.authm.signOut(this.auth).catch(()=>{});this.room=null;}
}



