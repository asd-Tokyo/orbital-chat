import {FIREBASE_CONFIG} from './firebase-config.mjs?v=20261230r19';
import {ROOMS,isRoomId} from './room-model.mjs?v=20261230r19';
const SDK='https://www.gstatic.com/firebasejs/10.12.5/';
export const RETENTION_MS=30*24*60*60*1000, PAGE_SIZE=500, MAX_SCAN=10000;
const VALID_UID=/^[A-Za-z0-9_-]{1,128}$/;
const VALID_KEY=/^[^.#$\[\]\/\x00-\x1f\x7f]{1,200}$/u;
const text=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const dateLocal=(time)=>{const d=new Date(time);return new Date(time-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
const humanTime=(at)=>Number.isFinite(at)?new Date(at).toLocaleString('ja-JP',{hour12:false}):'不明';
const roomName=(id)=>ROOMS.find(r=>r.id===id)?.jp||id;
export function validUid(v){return typeof v==='string'&&VALID_UID.test(v)}
export function cleanRecord(room,id,v){
 if(!isRoomId(room)||!VALID_KEY.test(id)||!v||v.room!==room||!validUid(v.uid)||typeof v.name!=='string'||typeof v.text!=='string'||!Number.isSafeInteger(v.at)||v.at<0)return null;
 return {room,id,uid:v.uid,name:text(v.name,24),text:text(v.text,160),at:v.at};
}
export function filterArchive(rows,keyword=''){
 const k=keyword.trim().toLocaleLowerCase();return k?rows.filter(r=>[r.name,r.uid,r.text,r.room,roomName(r.room)].some(v=>v.toLocaleLowerCase().includes(k))):rows.slice();
}
export function exportArchive(rows,raw=false,now=Date.now()){
 const aliases=new Map();let i=0;
 const records=rows.slice().sort((a,b)=>a.at-b.at||a.room.localeCompare(b.room)||a.id.localeCompare(b.id)).map(r=>{
  if(raw)return {room:r.room,id:r.id,uid:r.uid,name:r.name,at:r.at,time:new Date(r.at).toISOString(),text:r.text};
  if(!aliases.has(r.uid))aliases.set(r.uid,'P'+String(++i).padStart(4,'0'));
  return {room:r.room,participant:aliases.get(r.uid),at:r.at,time:new Date(r.at).toISOString(),text:r.text};
 });
 return {schema:'orbital-moderation-archive-v1',exportedAt:new Date(now).toISOString(),identifiers:raw?'raw':'file-local-pseudonyms',warning:'発言本文に個人情報が含まれている可能性があります。外部AI等への送信前に必ず確認・削除してください。',count:records.length,records};
}
export function deleteUpdates(rows){
 const out=Object.create(null);for(const r of rows){if(!isRoomId(r.room)||typeof r.id!=='string'||!VALID_KEY.test(r.id))throw Error('無効な削除対象です。');out['archive/'+r.room+'/'+r.id]=null}return out;
}
/** Read bounded pages per room; each page cursor includes timestamp AND key to handle timestamp ties. */
export async function scanArchive(fetchPage,{rooms,from=0,to=Date.now(),max=MAX_SCAN}){
 if(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<0||from>to||!Number.isSafeInteger(max)||max<1)throw Error('検索範囲が無効です。');
 const result=[];let scanned=0,incomplete=false;
 for(const room of rooms){
  if(!isRoomId(room))throw Error('無効なルームです。');
  let cursor=null;
  for(;;){
   const remaining=max-scanned;if(remaining<=0){incomplete=true;break}
   const count=Math.min(PAGE_SIZE,remaining),page=await fetchPage(room,from,to,cursor,count);
   if(!Array.isArray(page)||page.length>count)throw Error('ログ取得結果が不正です。');
   scanned+=page.length;
   for(const {id,value} of page){const r=cleanRecord(room,id,value);if(r&&r.at>=from&&r.at<=to)result.push(r)}
   if(page.length<count)break;
   const last=page.at(-1);if(!Number.isSafeInteger(last?.value?.at)||typeof last?.id!=='string'||!VALID_KEY.test(last.id))throw Error('ログ取得カーソルが不正です。');
   if(cursor&&(last.value.at<cursor.at||(last.value.at===cursor.at&&last.id===cursor.id)))throw Error('ページングに失敗しました。');
   cursor={at:last.value.at,id:last.id};
   if(scanned>=max){incomplete=true;break}
  }
  if(incomplete)break;
 }
 return {rows:result.sort((a,b)=>a.at-b.at||a.room.localeCompare(b.room)||a.id.localeCompare(b.id)),scanned,incomplete};
}
export async function loginAdmin(email,password){
 const [app,auth,db]=await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-database.js')]);
 const a=app.getApps().find(v=>v.name==='orbital-admin-console')||app.initializeApp(FIREBASE_CONFIG,'orbital-admin-console');
 const au=auth.getAuth(a);const database=db.getDatabase(a);await auth.setPersistence(au,auth.inMemoryPersistence);
 try{
  await auth.signInWithEmailAndPassword(au,email,password);
  // This is a real server-side administrator-only read, not a client role guess.
  await db.get(db.ref(database,'moderation/blocked'));
  return createAdminAPI({db,database,auth,au});
 }catch(e){await auth.signOut(au).catch(()=>{});throw e}
}
export function createAdminAPI({db,database,auth,au}){
 const ref=(path='')=>path ? db.ref(database,path) : db.ref(database);
 const read=async path=>(await db.get(ref(path))).val();
 return {
  logout:()=>auth.signOut(au),
  control:()=>read('moderation/control'),
  blocks:()=>read('moderation/blocked'),
  setOpen:async open=>{if(typeof open!=='boolean')throw Error('無効な状態です。');await db.set(ref('moderation/control'),{open,at:db.serverTimestamp()});return read('moderation/control')},
  block:async uid=>{if(!validUid(uid))throw Error('UIDが無効です。');await db.set(ref('moderation/blocked/'+uid),{at:db.serverTimestamp()})},
  unblock:async uid=>{if(!validUid(uid))throw Error('UIDが無効です。');await db.remove(ref('moderation/blocked/'+uid))},
  fetchPage:async(room,from,to,cursor,count)=>{
   if(!isRoomId(room)||!Number.isInteger(count)||count<1||count>PAGE_SIZE)throw Error('検索条件が無効です。');
   const constraints=[db.orderByChild('at'),cursor?db.startAfter(cursor.at,cursor.id):db.startAt(from),db.endAt(to),db.limitToFirst(count)];
   const s=await db.get(db.query(ref('archive/'+room),...constraints));const page=[];s.forEach(child=>{page.push({id:child.key,value:child.val()})});return page;
  },
  purge:async rows=>{const updates=deleteUpdates(rows);const entries=Object.entries(updates);let done=0;for(let i=0;i<entries.length;i+=PAGE_SIZE){await db.update(ref(),Object.fromEntries(entries.slice(i,i+PAGE_SIZE)));done+=Math.min(PAGE_SIZE,entries.length-i)}return done}
 };
}
export function mountAdmin(doc=globalThis.document,login=loginAdmin,clock=Date.now,approve=globalThis.confirm?.bind(globalThis)){
 const $=id=>doc.getElementById(id),doubleConfirm=(first,second)=>approve(first)&&approve(second),stat=(s,error=false)=>{$('status').textContent=s;$('status').dataset.error=String(error)},key=r=>r.room+'/'+r.id;
 let api=null,busy=false,shown=[],all=[],incomplete=false,fetched=false,tableVisible=false;const chosen=new Set();
 const buttons=['logout','shutdown','reopen','refreshControl','blockBtn','loadArchive','displayArchive','displayJson','selectAll','download','downloadSelected','purgeSelected','purgeExpired'];
 function updateArchiveButtons(){for(const id of ['displayArchive','displayJson','download'])$(id).disabled=busy||!api||!fetched;for(const id of ['selectAll','downloadSelected','purgeSelected'])$(id).disabled=busy||!api||!fetched||!tableVisible}
 function setBusy(v){busy=v;for(const id of buttons)$(id).disabled=v||!api;$('loginBtn').disabled=v;updateArchiveButtons();if(!v&&api)toggleControls(lastControl)}
 function hideJson(){$('jsonPreview').textContent='';$('jsonPanel').hidden=true;$('jsonInfo').textContent=''}
 function resetViews(){fetched=false;tableVisible=false;$('archiveTable').hidden=true;$('archiveRows').replaceChildren();hideJson();updateArchiveButtons()}
 let lastControl=null;
 function toggleControls(c){lastControl=c;const el=$('openState');const state=c?.open;el.dataset.state=state===true?'open':state===false?'closed':'unknown';el.textContent=state===true?'公開中':state===false?'停止中':'未設定（停止扱い）';$('shutdown').disabled=busy||!api||state===false;$('reopen').disabled=busy||!api||state===true}
 function clearUI(){all=[];shown=[];chosen.clear();incomplete=false;resetViews();$('archiveRows').replaceChildren();$('blockedList').replaceChildren();$('blockCount').textContent='';$('resultInfo').textContent='未取得';$('blockUid').value='';$('keyword').value='';$('rawExport').checked=false;$('includeExpired').checked=false;toggleControls(null)}
 async function run(fn,success){if(!api||busy)return;setBusy(true);try{await fn();if(success)stat(success)}catch(e){stat('処理に失敗しました。一部処理済みの場合があります。権限・接続を確認し、状態を更新してから再試行してください。',true)}finally{setBusy(false)}}
 function draw(){
  shown=filterArchive(all,$('keyword').value);
  $('resultInfo').textContent='取得 '+all.length+' 件 / 表示 '+shown.length+' 件 / 選択 '+shown.filter(r=>chosen.has(key(r))).length+' 件'+(incomplete?'（上限に達しました。期間・部屋を絞り直してください）':'');
  if(!fetched||!tableVisible){$('archiveRows').replaceChildren();$('archiveTable').hidden=true;return} $('archiveTable').hidden=false;
  const frag=doc.createDocumentFragment();
  for(const r of shown){
   const tr=doc.createElement('tr'),cell=()=>{const td=doc.createElement('td');tr.append(td);return td},check=doc.createElement('input');check.type='checkbox';check.checked=chosen.has(key(r));check.setAttribute('aria-label','選択 '+humanTime(r.at)+' '+r.name);check.addEventListener('change',()=>{if(check.checked)chosen.add(key(r));else chosen.delete(key(r));$('resultInfo').textContent='取得 '+all.length+' 件 / 表示 '+shown.length+' 件 / 選択 '+shown.filter(a=>chosen.has(key(a))).length+' 件'+(incomplete?'（上限到達）':'')});cell().append(check);
   cell().textContent=humanTime(r.at);cell().textContent=roomName(r.room);const u=cell();u.textContent=r.name;const uid=doc.createElement('small');uid.textContent=r.uid;u.append(uid);cell().textContent=r.text;
   const b=doc.createElement('button');b.type='button';b.className='secondary';b.textContent='UIDを選択';b.addEventListener('click',()=>{$('blockUid').value=r.uid;$('blockUid').focus();$('blockUid').scrollIntoView?.({block:'center'})});cell().append(b);frag.append(tr);
  }$('archiveRows').replaceChildren(frag);
 }
 async function refreshBlocks(){const blocked=await api.blocks(),list=$('blockedList');list.replaceChildren();const entries=Object.entries(blocked||{}).filter(([uid])=>validUid(uid));$('blockCount').textContent='('+entries.length+'件)';for(const [uid,val] of entries){const li=doc.createElement('li'),desc=doc.createElement('span');desc.textContent=uid+' / '+humanTime(val?.at);const b=doc.createElement('button');b.type='button';b.className='secondary';b.textContent='解除';b.addEventListener('click',()=>{if(approve('この匿名 UID の制限を解除しますか？'))void run(async()=>{await api.unblock(uid);await refreshBlocks()},'制限を解除しました。')});li.append(desc,b);list.append(li)}}
 const resetRange=()=>{const t=clock();$('from').value=dateLocal(t-RETENTION_MS);$('to').value=dateLocal(t+60000)};resetRange();
 for(const r of ROOMS){const option=doc.createElement('option');option.value=r.id;option.textContent=r.jp+' / '+r.name;$('room').append(option)}
 $('loginForm').addEventListener('submit',async e=>{e.preventDefault();if(busy||api)return;const email=$('email').value.trim(),password=$('password').value;$('password').value='';setBusy(true);stat('認証中…');try{api=await login(email,password);clearUI();resetRange();toggleControls(await api.control());await refreshBlocks();$('loginPanel').hidden=true;$('adminPanel').hidden=false;stat('管理者権限を確認しました。')}catch{await api?.logout().catch(()=>{});api=null;clearUI();$('loginPanel').hidden=false;$('adminPanel').hidden=true;stat('認証または管理者権限の確認に失敗しました。',true)}finally{setBusy(false)}});
 $('logout').addEventListener('click',()=>void run(async()=>{try{await api.logout()}finally{api=null;clearUI();$('email').value='moderator@orbital-chat.example';$('password').value='';$('loginPanel').hidden=false;$('adminPanel').hidden=true}},'ログアウトしました。'));
 for(const [id,open] of [['shutdown',false],['reopen',true]])$(id).addEventListener('click',()=>{if(!api||busy)return;if(open?!approve('オンライン公開を再開しますか？'):!doubleConfirm('オンライン利用者全員の参加と会話を停止しますか？','緊急停止を実行します。全ユーザーが退室し、再開までオンライン利用を制限します。よろしいですか？'))return;void run(async()=>{const c=await api.setOpen(open);toggleControls(c);if(c?.open!==open)throw Error('状態が確認できません。')},open?'オンライン公開を再開しました。':'オンライン利用を停止しました。')});
 $('refreshControl').addEventListener('click',()=>void run(async()=>{toggleControls(await api.control());await refreshBlocks()},'状態を更新しました。'));
 $('blockForm').addEventListener('submit',e=>{e.preventDefault();const uid=$('blockUid').value.trim();if(!validUid(uid)){stat('有効な匿名 UID を指定してください。',true);return}if(!approve('指定の匿名 UID のオンライン利用を制限しますか？'))return;void run(async()=>{await api.block(uid);await refreshBlocks();$('blockUid').value=''},'制限しました。')});
 $('loadArchive').addEventListener('click',()=>void run(async()=>{
  all=[];chosen.clear();incomplete=false;resetViews();$('resultInfo').textContent='取得中…';const from=Date.parse($('from').value),to=Date.parse($('to').value),cut=clock()-RETENTION_MS;
  const start=$('includeExpired').checked?from:Math.max(from,cut);
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(to)||start>to)throw Error('日時範囲が無効です。');
  const rooms=$('room').value==='all'?ROOMS.map(r=>r.id):[$('room').value];stat('ログを取得しています…');const res=await scanArchive(api.fetchPage,{rooms,from:start,to});all=res.rows;incomplete=res.incomplete;fetched=true;draw();updateArchiveButtons();stat(incomplete?'取得上限に達しました。期間・部屋を絞り直してください。':'ログを取得しました。');
 }));
 $('displayArchive').addEventListener('click',()=>{if(!api||busy||!fetched)return;tableVisible=true;draw();updateArchiveButtons();stat('取得済みログを表示しました。')});
 $('displayJson').addEventListener('click',()=>{if(!api||busy||!fetched)return;hideJson();const raw=$('rawExport').checked;if(raw&&!approve('UID・表示名を含む原本JSONを画面に表示します。周囲から見られないことを確認してください。続行しますか？'))return;const content=exportArchive(shown,raw,clock());$('jsonPreview').textContent=JSON.stringify(content,null,2);$('jsonInfo').textContent=(raw?'原本形式（UID・表示名あり）':'仮名化形式（UID・表示名を連番に置換）')+' / '+shown.length+'件。本文に個人情報が含まれる場合があります。';$('jsonPanel').hidden=false;stat('JSONを表示しました。')});
 $('closeJson').addEventListener('click',hideJson);
 $('rawExport').addEventListener('change',hideJson);
 $('keyword').addEventListener('input',()=>{hideJson();draw()});
 $('selectAll').addEventListener('click',()=>{if(!api||busy)return;const allSelected=shown.length>0&&shown.every(r=>chosen.has(key(r)));for(const r of shown)allSelected?chosen.delete(key(r)):chosen.add(key(r));draw()});
 function selected(){return shown.filter(r=>chosen.has(key(r)))}
 function download(rows){if(!api||busy||!fetched||!rows.length){stat('保存するログがありません。',true);return}const raw=$('rawExport').checked;if(!approve(raw?'UID・表示名を含む原本形式を端末に保存します。個人情報に注意してください。続行しますか？':'仮名化したJSONを端末に保存します。本文内の個人情報は残る場合があります。続行しますか？'))return;const blob=new Blob([JSON.stringify(exportArchive(rows,raw,clock()),null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=doc.createElement('a');a.href=url;a.download='orbital-log-'+new Date(clock()).toISOString().replace(/[:.]/g,'-')+'.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);stat(rows.length+'件を端末内へ保存しました。')}
 $('download').addEventListener('click',()=>download(shown));$('downloadSelected').addEventListener('click',()=>download(selected()));
 $('purgeSelected').addEventListener('click',()=>{const rows=selected();if(!rows.length){stat('削除するログを選択してください。',true);return}if(!doubleConfirm(rows.length+'件の選択ログを完全に削除しますか？','削除したログは復元できません。本当に削除しますか？'))return;void run(async()=>{const n=await api.purge(rows);const gone=new Set(rows.map(key));all=all.filter(r=>!gone.has(key(r)));for(const k of gone)chosen.delete(k);hideJson();draw();stat(n+'件を削除しました。')})});
 $('purgeExpired').addEventListener('click',()=>void run(async()=>{
  const cutoff=clock()-RETENTION_MS-1;stat('全ルームの期限切れログを検索中…');const res=await scanArchive(api.fetchPage,{rooms:ROOMS.map(r=>r.id),from:0,to:cutoff});
  const rows=res.rows.filter(r=>r.at<=cutoff);if(!rows.length){stat('削除対象の期限切れログはありません。');return}
  if(!doubleConfirm('30日を超過した '+rows.length+' 件のログを削除しますか？'+(res.incomplete?'（上限到達：残りは再度実行してください）':''),'削除したログは復元できません。本当に削除しますか？')){stat('削除を中止しました。');return}
  const n=await api.purge(rows);const gone=new Set(rows.map(key));all=all.filter(r=>!gone.has(key(r)));for(const k of gone)chosen.delete(k);hideJson();draw();stat(n+'件を削除しました。'+(res.incomplete?'残りを削除するには再度実行してください。':''));
 }));
 setBusy(false);
}
if(typeof document!=='undefined')mountAdmin();
