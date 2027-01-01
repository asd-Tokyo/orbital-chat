import {setupChatResize} from './chat-resize.mjs?v=20261230r19';
import {ROOMS,MAIN_ROOMS,ANNEX_ROOMS,isAnnex,getRoom} from './room-model.mjs?v=20261230r19';
import {annexGeometry,annexBackdrop} from './annex-world.mjs?v=20261230r19';
import {crossedDoor,TRANSITION_COOLDOWN} from './door-transition.mjs?v=20261230r19';
import {PLAZA_CELLS,roomPortals,canWalk,zoneAt,roomArrival,groundHeight,cafeSeason,themedGeometry,moveWalk,returnSpawn,lineClear,plazaGeometry,exteriorCell} from './station-world.mjs?v=20261230r19';
import {StationNetwork} from './network.mjs?v=20270101r23';
import {PresenceChime,createPresenceTracker} from './presence-sound.mjs?v=20270101r22';
import {AVATARS,paintCharacter} from './avatars.mjs?v=20261230r19';
import {avatarViewIndex,createAvatarViewCache} from './avatar-directions.mjs?v=20261230r19';
import {loadAvatarChoice,saveAvatarChoice} from './avatar-choice.mjs?v=20270102r24';
import {setupPopulation,populationText,plazaArea} from './population.mjs?v=20270101r23';
import {cameraPose,nextCameraMode,CAMERA_LABELS} from './station-camera.mjs?v=20270102r24';
let choiceStorage;try{choiceStorage=globalThis.sessionStorage}catch{}
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false}),minimap=$('map').getContext('2d');

const chime=new PresenceChime();
const presenceTracker=createPresenceTracker();
const state={room:'plaza',x:0,z:7,yaw:0,active:false,offline:false,joining:false,leaving:false,moderationReason:'',avatar:loadAvatarChoice(globalThis.location?.search||'',choiceStorage),name:'',people:{},messages:[],historySuppressed:false,blocked:new Set(),net:null,lastSend:0,keys:new Set(),touch:new Set(),lastFrame:0,lastRoster:0,doorUntil:0,chatExpanded:false,panel:null};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),roomInfo=()=>ROOMS.find(r=>r.id===state.room),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const portals=()=>roomPortals(state.room);
const localPeople=()=>Object.entries(state.people).filter(([id,p])=>id!==state.net?.uid&&p&&typeof p.name==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&canWalk(state.room,p.x,p.z)&&Number.isFinite(p.at)&&(state.net?.now()||Date.now())-p.at<45000);
const nearDoor=()=>portals().find(p=>distance(p,state)<2.5&&lineClear(state.room,state,p));
const notice=text=>{$('notice').textContent=text;clearTimeout(state.noticeTimer);state.noticeTimer=setTimeout(()=>$('notice').textContent='',4000)};
const text=(el,value)=>{el.textContent=String(value??'')};
const population=setupPopulation((counts,status)=>{const label=status==='loading'?'確認中…':status==='paused'?'通信なし（集計対象外）':populationText(counts);text($('loginPopulation'),label);text($('headerPopulation'),label);renderRoomCounts(counts,status);}, {clock:()=>state.net?.now()||Date.now()});
const sprites=AVATARS.map((_,i)=>{const c=document.createElement('canvas');c.width=64;c.height=80;paintCharacter(c.getContext('2d'),i);return c});
const avatarViews=createAvatarViewCache(()=>document.createElement('canvas'),sprites);
for(let i=0;i<AVATARS.length;i++){const b=document.createElement('button');b.type='button';b.className='avatarOption';b.title=AVATARS[i][2];b.setAttribute('aria-label','アバター '+AVATARS[i][2]);b.setAttribute('aria-pressed',String(i===state.avatar));const preview=document.createElement('img');preview.src=sprites[i].toDataURL();preview.alt='';b.appendChild(preview);b.onclick=()=>{state.avatar=i;updateAvatarChoice();for(const [k,node] of [...$('avatarPicker').children].entries())node.setAttribute('aria-pressed',String(k===i));};$('avatarPicker').appendChild(b)}
function updateAvatarChoice(){saveAvatarChoice(state.avatar,choiceStorage);text($('avatarSelected'),AVATARS[state.avatar][2]);$('galleryLink').href='./gallery.html?v=20270102r24&avatar='+state.avatar}
updateAvatarChoice();
try{const url=new URL(location.href);if(url.searchParams.has('avatar')&&saveAvatarChoice(state.avatar,choiceStorage)){url.searchParams.delete('avatar');history.replaceState(null,'',url)}}catch{}
const roomButtons=[],roomCountLabels=new Map(),annexDetails=document.createElement('details'),annexGrid=document.createElement('div');annexDetails.className='annexDetails';annexGrid.className='annexOptions';const summary=document.createElement('summary');text(summary,'各ポッドの小部屋（12室）');annexDetails.append(summary,annexGrid);
function appendCount(node,r,key){const line=document.createElement('span');line.className='roomEnglish';const name=document.createElement('span');name.className='roomEnglishName';text(name,r.name);const count=document.createElement('b');count.className='roomPopulation';text(count,'(—)');line.append(name,count);roomCountLabels.set(key,count);node.append(line);}
function addRoom(r,host,key=r.id){const b=document.createElement('button');b.type='button';b.dataset.room=r.id;text(b,r.jp);appendCount(b,r,key);b.onclick=()=>moveRoom(r.id);host.append(b);roomButtons.push(b);return b;}
// 中央広場の既存ワイド枠を同じ幅の2枠にする。回廊は表示専用とし、従来の歩行・扉で移動。
const centralDirectory=document.createElement('div');centralDirectory.className='centralDirectory';
const hubButton=addRoom({...MAIN_ROOMS[0],jp:'中央ハブ'},centralDirectory,'central:hub');
const corridorTile=document.createElement('div');corridorTile.className='corridorTile';text(corridorTile,'宇宙回廊');corridorTile.title='階段・下層回廊・船外散策のオンライン人数';appendCount(corridorTile,{name:'ORBITAL CORRIDOR'},'central:corridor');centralDirectory.append(corridorTile);$('roomList').append(centralDirectory);
for(const r of MAIN_ROOMS.slice(1))addRoom(r,$('roomList'));for(const r of ANNEX_ROOMS)addRoom(r,annexGrid);$('roomList').append(annexDetails);
function renderRoomCounts(counts,status){for(const [id,el] of roomCountLabels){const value=id.startsWith('central:')?counts?.central?.[id.slice(8)]:counts?.rooms?.[id];text(el,Number.isInteger(value)?'('+value+')':'(—)');el.classList.toggle('occupied',value>0);}const annexTotal=counts?ANNEX_ROOMS.reduce((s,r)=>s+(counts.rooms?.[r.id]||0),0):null;text(summary,'各ポッドの小部屋（12室'+(annexTotal===null?'':'・計'+annexTotal+'人')+'）');const legacy=[];if(counts?.central?.unknown)legacy.push('中央区画の内訳不明 '+counts.central.unknown+'人（旧版）');if(counts?.unknown)legacy.push('部屋不明 '+counts.unknown+'人（旧版）');text($('roomCountNote'),status==='paused'?'通信なし：人数を確認できません':counts?['オンラインのみ・10秒更新',...legacy].join(' ／ '):'部屋人数を確認中／取得不可');}
population.start();
let cameraMode='first';
function setCameraMode(mode){cameraMode=mode;const b=$('viewModeButton');text(b,'視点：'+CAMERA_LABELS[mode]);b.title=mode==='first'?'現在：一人称（Vで切替）':mode==='rear'?'現在：三人称・背面（Vで切替）':'現在：三人称・正面（Vで切替）';b.setAttribute('aria-label',b.title);canvas.dataset.cameraMode=mode}
setCameraMode('first');
function cycleCamera(){if(!state.active||state.joining||!$('helpPanel').hidden||!$('musicPanel').hidden)return;setCameraMode(nextCameraMode(cameraMode));canvas.focus()}
$('viewModeButton').onclick=cycleCamera;
let shownArea=null;
function syncAreaDirectory(force=false){
 const area=plazaArea(state.room,state),current=state.active?area:null;
 if(!force&&shownArea===current)return;shownArea=current;
 hubButton.classList.toggle('active',current==='hub');corridorTile.classList.toggle('active',current==='corridor');
 text($('location'),current==='corridor'?'ORBITAL CORRIDOR':roomInfo().name);
}
function refreshRoom(){$('viewModeButton').disabled=!state.active||state.joining;text($('rosterHeading'),'IN THIS ROOM');if(isAnnex(state.room))annexDetails.open=true;for(const b of roomButtons){b.classList.toggle('active',b.dataset.room===state.room);b.disabled=!state.active||state.joining||(b.dataset.room===state.room&&state.room!=='plaza')}syncAreaDirectory(true);renderRoster()}

function renderRoster(){const people=localPeople(),host=$('roster');host.replaceChildren();const add=(name,avatar,d,id)=>{const row=document.createElement('div');row.className='person';const dot=document.createElement('span');dot.className='dot';dot.style.color=AVATARS[avatar]?.[0]||AVATARS[0][0];dot.style.background=dot.style.color;const label=document.createElement('span');text(label,name);const extra=document.createElement('small');text(extra,d);row.append(dot,label,extra);if(id){const mute=document.createElement('button');mute.type='button';mute.className='mute';mute.textContent=state.blocked.has(id)?'解除':'非表示';mute.title='この参加者のチャットを自分だけ非表示';mute.onclick=()=>{if(state.blocked.has(id))state.blocked.delete(id);else state.blocked.add(id);state.messages=state.messages.filter(m=>!state.blocked.has(m.uid));drawMessages();renderRoster()};row.append(mute)}host.append(row)};if(state.active)add(state.name,state.avatar,'自分');for(const [id,p] of people)add(p.name,p.avatar,distance(p,state).toFixed(1)+'m',id);text($('rosterCount'),(people.length+(state.active?1:0))+'人')}
function drawMessages(){const log=$('chatLog'),oldTop=Number(log.scrollTop)||0,atBottom=!Number.isFinite(log.scrollHeight)||log.scrollHeight-oldTop-(Number(log.clientHeight)||0)<32;log.replaceChildren();for(const m of state.messages){if($('range').value==='near'&&!m.near)continue;const node=document.createElement('div');node.className='msg';const n=document.createElement('strong'),time=document.createElement('time'),body=document.createElement('p');text(n,m.name);text(time,new Date(m.at).toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'})+(m.historical?' / 入室前':''));text(body,m.text);node.append(n,time,body);log.append(node)}if(!log.children.length){const p=document.createElement('p');p.className='muted';text(p,state.offline?'下見中はチャットを表示しません。':'直近10分の会話（最大20件）と新しい発言が表示されます。');log.append(p)}log.scrollTop=atBottom?log.scrollHeight:oldTop}
function addMessage(uid,m,historical=false){
 if(state.offline||state.blocked.has(uid)||!m||typeof m.text!=='string'||typeof m.name!=='string'||!Number.isFinite(m.at))return false;
 const value=m.text.slice(0,160);if(state.messages.some(v=>v.uid===uid&&v.text===value&&Math.abs(v.at-m.at)<80))return false;
 const p=state.people[uid],near=!historical&&(uid===state.net?.uid||!!p&&distance(p,state)<=6&&lineClear(state.room,state,p));
 state.messages.push({uid,name:m.name.slice(0,24),text:value,at:m.at,near,historical});
 return true;
}
function receive(uid,m){
 if((!state.active&&!state.joining)||state.offline||state.net?.room!==state.room)return;
 if(!addMessage(uid,m))return; // blocked/duplicate messages never chime
 const live=state.messages.at(-1),visible=$('range').value!=='near'||live.near;
 state.messages.sort((a,b)=>a.at-b.at);if(state.messages.length>60)state.messages.splice(0,state.messages.length-60);drawMessages();
 // Only a newly received, visible live message (including the confirmed local echo).
 // Historical loads, hidden tabs, room changes and old reconnection messages are silent.
 const age=(state.net?.now()||Date.now())-live.at;
 if(state.active&&!state.joining&&!state.leaving&&!document.hidden&&state.net?.connected&&visible&&age>=-5000&&age<=5000&&$('chatSoundEnabled').checked)chime.playChat();
}
function receiveHistory(room,rows){
 if(state.historySuppressed||room!==state.room||state.offline||(!state.active&&!state.joining)||state.net?.room!==room||!Array.isArray(rows))return;
 const now=state.net?.now()||Date.now(),recent=rows.filter(m=>m&&typeof m.uid==='string'&&Number.isFinite(m.at)&&m.at>=now-600000&&m.at<=now+5000).sort((a,b)=>a.at-b.at).slice(-20);
 for(const m of recent)addMessage(m.uid,m,true);
 state.messages.sort((a,b)=>a.at-b.at);if(state.messages.length>60)state.messages.splice(0,state.messages.length-60);drawMessages();
}
setupChatResize($);
$('range').onchange=drawMessages;$('clearChat').onclick=()=>{state.historySuppressed=true;state.messages=[];drawMessages()};
function spawn(room){return roomArrival(room,'direct')}
function setModerationNotice(reason=''){state.moderationReason=reason;text($('moderationStatus'),reason);$('moderationStatus').hidden=!reason;}
function moderationChanged(net,status){
 if(state.net!==net||state.offline||!status)return;
 const reason=status.open===false?'安全管理のためオンライン交流は一時休止中です。下見は可能です。再開後にオンライン入場をお試しください。':status.blocked===true?'この匿名セッションのオンライン交流は管理者により制限されました。下見は可能です。':'';
 setModerationNotice(reason);
 if(!reason)return;
 text($('loginStatus'),reason);$('send').disabled=true;$('message').disabled=true;
 // During initial login, start()/move() are still running. The server rejects a
 // revoked session and the join routine closes it. During play, stop immediately.
 if(state.active)void leave(reason,net);
}
async function moveRoom(id,door=null){
 if(!state.active||state.joining||state.leaving||!ROOMS.some(r=>r.id===id))return;
 if(id===state.room){if(id==='plaza'){Object.assign(state,spawn(id));state.doorUntil=state.lastFrame+TRANSITION_COOLDOWN;state.keys.clear();state.touch.clear();state.net?.setPosition(state);syncAreaDirectory(true);canvas.focus();notice('中央広場に戻りました。')}return;}
 const net=state.net,wasOffline=state.offline;state.joining=true;state.doorUntil=state.lastFrame+TRANSITION_COOLDOWN;state.keys.clear();state.touch.clear();refreshRoom();
 presenceTracker.reset();chime.stopChat();
 const old=state.room,route=door?.route||'direct',p=id==='plaza'?returnSpawn(old,route):roomArrival(id,route,old);
 state.room=id;Object.assign(state,p);state.people={};state.messages=[];state.historySuppressed=false;drawMessages();
 try{if(!wasOffline&&!await net.move(id,p))throw Error('接続を確認してください。');if(!state.active||state.net!==net)return;musicChange();notice(roomInfo().jp+'に移動しました。')}
 catch(e){if(!state.active||state.net!==net)return;notice('移動できません：'+e.message);if(net&&!net.room)await leave('',net);else {state.room=old;Object.assign(state,spawn(old))}}
 finally{if(state.active&&state.net===net){state.doorUntil=state.lastFrame+TRANSITION_COOLDOWN;state.joining=false;refreshRoom();canvas.focus()}}
}
const safeName=()=>String($('nickname').value||'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,24);
async function join(offline){
 if(state.joining||state.active||state.leaving)return;
 const name=safeName();
 if(!offline&&(!name||!$('consent').checked||!$('archiveConsent').checked)){text($('loginStatus'),'仮名を入力し、利用条件と会話記録への同意を確認してください。');return}
 presenceTracker.reset();if(!offline&&($('presenceSoundEnabled').checked||$('chatSoundEnabled').checked))chime.unlock();
 if(offline){population.start();}else setModerationNotice('');
 state.joining=true;$('join').disabled=true;$('offline').disabled=true;text($('loginStatus'),offline?'人数共有に接続中…':'接続中…');
 let net=null;
 try{
  state.name=offline?'Visitor':name||'Visitor';state.offline=offline;state.room='plaza';state.people={};state.messages=[];state.historySuppressed=false;Object.assign(state,spawn('plaza'));musicChange(true);
  const current=()=>state.net===net;
  net=new StationNetwork({connection:connected=>{if(current()){if(!connected)presenceTracker.reset();text($('connection'),connected?(offline?'PREVIEW / 人数のみ共有':'ONLINE / 匿名接続中'):'OFFLINE / 再接続待ち')}},error:e=>{if(current())notice('通信：'+e.message)},people:(p,meta)=>{if(current()){state.people=p;const events=presenceTracker.update(p,{room:meta?.room||state.room,self:net.uid,initial:meta?.initial});if(state.active&&!state.offline&&!state.joining&&!state.leaving&&!document.hidden&&net.connected&&$('presenceSoundEnabled').checked){chime.play(events)}renderRoster()}},population:()=>{if(current())population.refresh()},message:(uid,m)=>{if(current())receive(uid,m)},history:(room,rows)=>{if(current())receiveHistory(room,rows)},moderation:status=>{if(current())moderationChanged(net,status)}});state.net=net;
  if(!offline){
   await net.start({name:state.name,avatar:state.avatar},{consent:true});
   if(state.moderationReason)throw Error(state.moderationReason);
   if(!await net.move('plaza',spawn('plaza')))throw Error('接続が完了しませんでした。');
   if(state.moderationReason)throw Error(state.moderationReason);
   net.attendance.start('online').then(()=>{if(current())population.refresh()}).catch(()=>{});
  }else{
   try{await net.start({name:state.name,avatar:state.avatar});await net.attendance.start('solo');text($('connection'),'PREVIEW / 人数のみ共有');void population.refresh()}
   catch{await net.close().catch(()=>{});state.net=null;population.stop();text($('connection'),'PREVIEW / 通信なし')}
  }
  state.active=true;state.doorUntil=state.lastFrame+TRANSITION_COOLDOWN;$('login').hidden=true;canvas.focus();$('leave').hidden=false;$('send').disabled=offline;$('message').disabled=offline;refreshRoom();drawMessages();musicChange();
 }catch(e){
  $('bgm').pause();if(state.net===net)state.net=null;if(net)await net.close().catch(()=>{});state.people={};state.messages=[];drawMessages();text($('loginStatus'),state.moderationReason||e.message);text($('connection'),state.moderationReason?'オンライン交流停止中':'接続なし');
 }finally{state.joining=false;$('join').disabled=state.leaving;$('offline').disabled=state.leaving;refreshRoom()}
}
$('loginForm').onsubmit=e=>{e.preventDefault();return join(false)};$('offline').onclick=()=>join(true);
async function leave(reason='',expectedNet=state.net){
 // Detach callbacks first and clear immediately, even if remote cleanup is slow.
 if(state.leaving||state.net!==expectedNet)return;
 presenceTracker.reset();chime.stop();chime.stopChat();const net=state.net;state.leaving=true;state.active=false;setCameraMode('first');state.joining=false;state.net=null;state.offline=false;state.historySuppressed=false;state.blocked.clear();state.keys.clear();state.touch.clear();state.people={};state.messages=[];state.lastSend=0;
 $('send').disabled=true;$('message').disabled=true;$('message').value='';text($('chatStatus'),'1秒に1回まで送信できます。');drawMessages();state.room='plaza';Object.assign(state,spawn('plaza'));$('login').hidden=false;$('leave').hidden=true;$('join').disabled=true;$('offline').disabled=true;
 if(reason)setModerationNotice(reason);text($('loginStatus'),reason||'');text($('connection'),reason?'オンライン交流停止中':'接続なし');$('bgm').pause();$('helpPanel').hidden=true;$('musicPanel').hidden=true;$('musicButton').setAttribute('aria-expanded','false');refreshRoom();
 try{if(net)await net.close().catch(()=>{})}finally{state.leaving=false;$('join').disabled=false;$('offline').disabled=false;population.start();void population.refresh();refreshRoom()}
}
$('leave').onclick=()=>leave();
$('chatForm').onsubmit=async e=>{
 e.preventDefault();if(!state.active||state.offline||state.joining||state.leaving||state.moderationReason)return;
 const content=$('message').value.trim();if(!content||content.length>160)return;if(Date.now()-state.lastSend<1250){text($('chatStatus'),'送信間隔を1秒以上空けてください。');return}
 const net=state.net;state.lastSend=Date.now();$('send').disabled=true;
 try{await net.send(content);if(state.active&&state.net===net){$('message').value='';text($('chatStatus'),'送信しました。')}}
 catch(e){if(state.active&&state.net===net)text($('chatStatus'),'送信できません：'+e.message)}
 finally{if(state.active&&state.net===net&&!state.moderationReason){$('send').disabled=false;$('message').focus()}}
};
let volume=40,musicOn=true;try{const v=JSON.parse(localStorage.getItem('orbital-music')||'null');if(Number.isFinite(v?.volume))volume=clamp(Math.round(v.volume),0,100);if(typeof v?.enabled==='boolean')musicOn=v.enabled}catch{}
$('volume').value=volume;$('musicEnabled').checked=musicOn;
try{$('presenceSoundEnabled').checked=localStorage.getItem('orbital-presence-sound')!=='off'}catch{}
$('presenceSoundEnabled').onchange=()=>{const enabled=$('presenceSoundEnabled').checked;try{localStorage.setItem('orbital-presence-sound',enabled?'on':'off')}catch{}if(enabled)chime.unlock();else chime.stop()};
try{$('chatSoundEnabled').checked=localStorage.getItem('orbital-chat-sound')!=='off'}catch{}
$('chatSoundEnabled').onchange=()=>{const enabled=$('chatSoundEnabled').checked;try{localStorage.setItem('orbital-chat-sound',enabled?'on':'off')}catch{}if(enabled)chime.unlock();else chime.stopChat()};
function setVolume(){volume=clamp(Number($('volume').value)||0,0,100);$('bgm').volume=volume/100;text($('volumeValue'),volume+'%');try{localStorage.setItem('orbital-music',JSON.stringify({enabled:musicOn,volume}))}catch{}}
// The lower ring is part of plaza, not a separate room: use its physical zone.
let musicZoneMuted=false,musicAttempt=0;
const inSilentCorridor=()=>state.room==='plaza'&&zoneAt(state.x,state.z)==='lower';
function musicChange(gesture=false){
 const revision=++musicAttempt, muted=inSilentCorridor(), track=roomInfo().track,a=$('bgm'),src='./bgm/invention-'+track+'.mp3';
 musicZoneMuted=muted;
 text($('trackLabel'),'J. S. Bach – Invention No. '+track+' / BWV '+(771+track));
 if(a.getAttribute('src')!==src)a.src=src;
 setVolume();
 if(muted){a.pause();text($('musicStatus'),'回廊内：BGM停止中');return}
 if(musicOn&&!document.hidden&&(state.active||gesture)){
  a.play().then(()=>{if(revision===musicAttempt&&!inSilentCorridor()&&!document.hidden)text($('musicStatus'),'再生中')}).catch(()=>{if(revision===musicAttempt&&!inSilentCorridor()&&!document.hidden)text($('musicStatus'),'再生できません。BGM設定でONにし直してください。')});
 }else{a.pause();text($('musicStatus'),'停止中')}
}
function syncMusicZone(){
 if(!state.active)return;
 const muted=inSilentCorridor();
 // Silence on entering the ring immediately; resume only after a pending room move completes.
 if(muted!==musicZoneMuted&&(!state.joining||muted))musicChange();
}
$('bgm').addEventListener('error',()=>text($('musicStatus'),'音源は利用できません。無音で続行できます。'));$('volume').oninput=setVolume;$('musicEnabled').onchange=()=>{musicOn=$('musicEnabled').checked;musicChange()};$('musicButton').onclick=()=>{$('musicPanel').hidden=!$('musicPanel').hidden;$('musicButton').setAttribute('aria-expanded',String(!$('musicPanel').hidden))};$('musicClose').onclick=()=>{$('musicPanel').hidden=true;$('musicButton').setAttribute('aria-expanded','false');if(state.active)canvas.focus()};
$('helpButton').onclick=()=>{$('helpPanel').hidden=false;state.keys.clear();state.touch.clear()};$('helpClose').onclick=()=>{$('helpPanel').hidden=true;if(state.active)canvas.focus()};document.addEventListener('keydown',e=>{if(e.code==='Escape'){$('helpPanel').hidden=true;$('musicPanel').hidden=true;$('musicButton').setAttribute('aria-expanded','false');state.keys.clear();if(state.active)canvas.focus();return}if(e.target?.matches?.('input,textarea,select,button,[contenteditable],#roomPanel,#chatLog,#chatResize')||!state.active||!$('helpPanel').hidden||!$('musicPanel').hidden)return;if(e.code==='KeyV'){e.preventDefault();if(!e.repeat)cycleCamera();return}if(e.code==='KeyE'&&!e.repeat){e.preventDefault();enterDoor();return}if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();state.keys.add(e.code)}});document.addEventListener('keyup',e=>state.keys.delete(e.code));window.addEventListener('blur',()=>{state.keys.clear();state.touch.clear()});document.addEventListener('visibilitychange',()=>{if(document.hidden){state.keys.clear();state.touch.clear();musicAttempt++;$('bgm').pause();chime.stop();chime.stopChat()}else if(state.active)musicChange()});
function enterDoor(){const d=nearDoor();if(d)moveRoom(d.target,d);else notice('ドアに近づいてください。部屋一覧からも移動できます。')}$('enterDoor').onclick=enterDoor;
for(const [id,key] of [['turnLeft','turnLeft'],['turnRight','turnRight']])$(id).dataset.move=key;
for(const b of document.querySelectorAll('[data-move]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);state.touch.add(b.dataset.move)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>state.touch.delete(b.dataset.move))}
let drag=null;canvas.onpointerdown=e=>{if(!state.active)return;drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);canvas.focus()};canvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId||!state.active)return;state.yaw=wrap(state.yaw+(e.clientX-drag.x)*.006);drag.x=e.clientX;state.net?.setPosition(state)};for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);
function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a))}
function update(dt){if(!state.active||state.joining||!$('helpPanel').hidden||!$('musicPanel').hidden)return;const k=state.keys,p=state.touch,forward=Number(k.has('KeyW')||k.has('ArrowUp')||p.has('forward'))-Number(k.has('KeyS')||k.has('ArrowDown')||p.has('back')),strafe=Number(k.has('KeyD')||p.has('right'))-Number(k.has('KeyA')||p.has('left')),turn=Number(k.has('ArrowRight')||p.has('turnRight'))-Number(k.has('ArrowLeft')||p.has('turnLeft'));if(!forward&&!strafe&&!turn)return;state.yaw=wrap(state.yaw+turn*dt*1.8);const l=Math.max(1,Math.hypot(forward,strafe)),speed=dt*4/l;const before={x:state.x,z:state.z};Object.assign(state,moveWalk(state.room,state.x,state.z,Math.sin(state.yaw)*forward*speed+Math.cos(state.yaw)*strafe*speed,-Math.cos(state.yaw)*forward*speed+Math.sin(state.yaw)*strafe*speed));if(state.lastFrame>=state.doorUntil){const d=crossedDoor(before,state,portals());if(d&&lineClear(state.room,state,d)){void moveRoom(d.target,d);return}}state.net?.setPosition(state)}
// Software 3D: original vertex geometry, near-plane clipping, depth painting.
const W=()=>canvas.width,H=()=>canvas.height;
const starPoints=Array.from({length:240},(_,i)=>[(((i*9301+49297)%233280)/233280),(((i*12713+33247)%199233)/199233),.5+(i%3)*.5]);
let camC=1,camS=0,camPC=1,camPS=0,eyeY=1.65,lastCamRoom='',lastCamX=0,lastCamZ=0,lastCamMode='first',camera={x:0,z:7};
function transform(p){const x=p[0]-camera.x,z=p[2]-camera.z,dy=p[1]-eyeY,depth=x*camS-z*camC;return [x*camC+z*camS,dy*camPC+depth*camPS,depth*camPC-dy*camPS]}
function clip(poly,near=.13){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>=near,ib=b[2]>=near;if(ia)out.push(a);if(ia!==ib){const t=(near-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near])}}return out}
function screen(p){const f=H()*.92;return [W()/2+p[0]*f/p[2],H()*.46-p[1]*f/p[2]]}
let geo=[],labels=[],flatBase=[],flatDetails=[],solid=[],backdrop=[];
function face(v,color,stroke='#20394f'){const center=[0,1,2].map(i=>v.reduce((s,p)=>s+p[i],0)/v.length),radius=Math.max(...v.map(p=>Math.hypot(p[0]-center[0],p[1]-center[1],p[2]-center[2])));let shade=null;if(/^#[0-9a-f]{6}$/i.test(color)&&radius>1.25&&v.some(q=>Math.abs(q[1]-v[0][1])>.8)){const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),tint=f=>'#'+rgb.map(c=>Math.round(Math.max(0,Math.min(255,c*f))).toString(16).padStart(2,'0')).join('');shade=[tint(1.10),color,tint(.83)]}geo.push({v,color,stroke,center,radius,shade})}
function plane(x0,z0,x1,z1,y,color){face([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],color)}
function quad(x,y,z,w,h,rot,color,stroke){const c=Math.cos(rot),s=Math.sin(rot),a=[x-w*c/2,y,z-w*s/2],b=[x+w*c/2,y,z+w*s/2],d=[a[0],y+h,a[2]],e=[b[0],y+h,b[2]];face([a,b,e,d],color,stroke)}
function box(x,y,z,w,h,d,c){const a=x-w/2,b=x+w/2,k=z-d/2,l=z+d/2,t=y+h;face([[a,y,k],[b,y,k],[b,t,k],[a,t,k]],c[0]);face([[b,y,k],[b,y,l],[b,t,l],[b,t,k]],c[1]);face([[b,y,l],[a,y,l],[a,t,l],[b,t,l]],c[0]);face([[a,y,l],[a,y,k],[a,t,k],[a,t,l]],c[1]);plane(a,k,b,l,t,c[2])}
function prism(x,z,r,y,h,sides,colors){for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;face([[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x+r*Math.cos(b),y+h,z+r*Math.sin(b)],[x+r*Math.cos(a),y+h,z+r*Math.sin(a)]],colors[i%colors.length])}}
function buildGeometry(){
 geo=[];labels=[];const r=roomInfo(),accent=r.c,plaza=r.id==='plaza';
 const primitives={face,plane,quad,box,labels,prism};
 if(plaza)plazaGeometry(primitives);else if(isAnnex(r.id))annexGeometry(r.id,primitives);else themedGeometry(r.id,accent,primitives,seasonIndex);
 // Original rounded hatch: beveled silhouette, colored ring and center door.
 for(const p of portals()){
   const rr=ROOMS.find(a=>a.id===p.target),nx=-Math.sin(p.rot),nz=Math.cos(p.rot),base=groundHeight(state.room,p.x,p.z);
   const outline=(w,h,y,offset,color,stroke)=>{const corners=[[-w*.5,y+h*.2],[-w*.35,y],[w*.35,y],[w*.5,y+h*.2],[w*.5,y+h*.8],[w*.35,y+h],[-w*.35,y+h],[-w*.5,y+h*.8]];face(corners.map(([x,v])=>[p.x+nx*offset+x*Math.cos(p.rot),base+v,p.z+nz*offset+x*Math.sin(p.rot)]),color,stroke)};
   outline(3.16,3.8,0,.025,'#334b61','#253a50');outline(2.94,3.52,.14,.045,'#8a9eac','#cad9db');outline(2.63,3.25,.28,.065,rr.c,'#39576a');outline(2.33,2.97,.41,.09,'#192c41','#223c53');
   quad(p.x+nx*.12,base+1.37,p.z+nz*.12,2.05,.045,p.rot,'#5c798b','#46657b');
   labels.push({x:p.x+nx*.14,y:base+3.47,z:p.z+nz*.14,text:rr.name+(p.route==='lower'?' / SCENIC':p.route==='annex'?' / ANNEX':p.route==='annex-return'?' / RETURN':' / DIRECT'),color:rr.c,max:40});
   labels.push({x:p.x+nx*.17,y:base+1.63,z:p.z+nz*.17,text:(p.route==='lower'?'SCENIC / ':p.route==='annex'?'ANNEX / ':p.route==='annex-return'?'RETURN / ':'DIRECT / ')+rr.jp,color:'#e3fffa',max:13});
 }
 flatBase=[];flatDetails=[];solid=[];backdrop=[];for(const f of geo){const [x,y,z]=f.center;if((plaza&&(Math.hypot(x,z)>28.1&&zoneAt(x,z)==='void'))||(!plaza&&z<-11.01)){backdrop.push(f);continue}const h=f.v[0][1],flat=f.v.every(v=>v[1]===h)&&(h<.035||h>=4.55);if(!flat)solid.push(f);else if(h===0||h===4.6)flatBase.push(f);else flatDetails.push(f)}
}
function resize(){const rect=canvas.getBoundingClientRect(),scale=Math.min(1,780/Math.max(1,rect.width),560/Math.max(1,rect.height));const w=Math.max(240,Math.round(rect.width*scale)),h=Math.max(170,Math.round(rect.height*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}}
function paintFace(f){const points=clip(f.v.map(transform));if(points.length<3)return;const p=points.map(screen);if(Math.max(...p.map(v=>v[0]))<0||Math.min(...p.map(v=>v[0]))>W()||Math.max(...p.map(v=>v[1]))<0||Math.min(...p.map(v=>v[1]))>H())return;ctx.beginPath();ctx.moveTo(...p[0]);for(const v of p.slice(1))ctx.lineTo(...v);ctx.closePath();ctx.fillStyle=f.color;if(f.shade&&state.room!=='plaza'){const ys=p.map(v=>v[1]),y0=Math.max(-H(),Math.min(...ys)),y1=Math.min(H()*2,Math.max(...ys));if(y1-y0>70){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,f.shade[0]);g.addColorStop(.32,f.shade[1]);g.addColorStop(1,f.shade[2]);ctx.fillStyle=g}}ctx.fill();ctx.strokeStyle=f.stroke;ctx.lineWidth=.52;ctx.stroke()}
function paintLabel(l){if(l.viewNormal&&(camera.x-l.x)*l.viewNormal.x+(camera.z-l.z)*l.viewNormal.z<.1)return;if(!lineClear(state.room,camera,l))return;const q=transform([l.x,l.y,l.z]);if(q[2]<.35||q[2]>(l.max||40))return;const [x,y]=screen(q);if(x<0||x>W()||y<0||y>H())return;const fs=clamp(H()*.32/q[2],9,23);ctx.font='bold '+fs+'px monospace';const width=ctx.measureText(l.text).width+10;ctx.fillStyle='#101c31d9';ctx.fillRect(x-width/2,y-fs,width,fs+5);ctx.fillStyle=l.color;ctx.textAlign='center';ctx.fillText(l.text,x,y)}
function paintAvatar(p){if(!lineClear(state.room,camera,p))return;const q=transform([p.x,groundHeight(state.room,p.x,p.z),p.z]);if(q[2]<.35||q[2]>32)return;const [x,y]=screen(q),h=H()*.92*1.6/q[2],w=h*.6;if(x+w<0||x-w>W())return;const[a,sym]=AVATARS[p.avatar]||AVATARS[0];ctx.fillStyle='#10172c77';ctx.beginPath();ctx.ellipse(x,y,w*.55,h*.12,0,0,Math.PI*2);ctx.fill();const view=avatarViewIndex(p.yaw,p.x,p.z,camera.x,camera.z);ctx.drawImage(avatarViews.get(p.avatar,view),x-w*.65,y-h*.93,w*1.3,h*.93);const fs=clamp(h*.17,9,18);ctx.font='bold '+fs+'px monospace';ctx.textAlign='center';ctx.fillStyle='#081627e8';const label=p.self?'自分：'+p.name.slice(0,20):p.name.slice(0,24);const tw=ctx.measureText(label).width+10;ctx.fillRect(x-tw/2,y-h*.95-fs,tw,fs+6);ctx.fillStyle='#e4fff6';ctx.fillText(label,x,y-h*.95)}
let prevRoom='',seasonIndex=0,cafeElapsed=0;
function render(dt=.016){resize();camera=cameraPose(state.room,state,state.active?cameraMode:'first');camC=Math.cos(camera.yaw);camS=Math.sin(camera.yaw);camPC=Math.cos(camera.pitch);camPS=Math.sin(camera.pitch);
 const targetY=camera.eye;if(lastCamMode!==cameraMode||cameraMode!=='first'||lastCamRoom!==state.room||Math.hypot(lastCamX-state.x,lastCamZ-state.z)>3)eyeY=targetY;else eyeY+=(targetY-eyeY)*Math.min(1,dt*14);lastCamMode=cameraMode;lastCamRoom=state.room;lastCamX=state.x;lastCamZ=state.z;const changedRoom=prevRoom!==state.room;if(changedRoom){cafeElapsed=0;seasonIndex=0}if(state.room==='room1'&&state.active&&!state.joining)cafeElapsed+=dt;const newSeason=state.room==='room1'?cafeSeason(cafeElapsed):0;if(changedRoom||newSeason!==seasonIndex){prevRoom=state.room;seasonIndex=newSeason;buildGeometry()}const annexColor=annexBackdrop(state.room),sky=state.room==='room4'||state.room==='room1'||(annexColor&&annexColor!=='#193b47');ctx.fillStyle=annexColor||(sky?'#86bddc':state.room==='room5'?'#142c43':'#081321');ctx.fillRect(0,0,W(),H());if(sky){const g=ctx.createLinearGradient(0,0,0,H());g.addColorStop(0,annexColor||(state.room==='room1'&&seasonIndex===3?'#9db5cc':'#629ad1'));g.addColorStop(.68,'#b9e2ed');g.addColorStop(1,'#d8e8e8');ctx.fillStyle=g;ctx.fillRect(0,0,W(),H())}else{ctx.fillStyle='#9bb4d0';for(const [x,y,r] of starPoints)ctx.fillRect(x*W(),y*H(),r,r)}
 // Sort faces and billboard actors together by depth; labels follow their wall plane.
 const slope=W()/(H()*1.84),edge=Math.sqrt(1+slope*slope),visible=(f,q)=>q[2]+f.radius>=.13&&Math.abs(q[0])<=slope*q[2]+edge*f.radius;
 for(const {f,q} of backdrop.map(f=>({f,q:transform(f.center)})).filter(({f,q})=>visible(f,q)).sort((a,b)=>b.q[2]-a.q[2]))paintFace(f);
 for(const f of flatBase)if(visible(f,transform(f.center)))paintFace(f);
 for(const f of flatDetails)if(visible(f,transform(f.center)))paintFace(f);
 const elements=[];for(const f of solid){const q=transform(f.center);if(q[2]>-2&&visible(f,q))elements.push({depth:q[2],draw:()=>paintFace(f)})}
 for(const l of labels){const d=transform([l.x,l.y,l.z])[2];if(d>.1)elements.push({depth:d-.01,draw:()=>paintLabel(l)})}
 for(const [,p] of localPeople()){const d=transform([p.x,groundHeight(state.room,p.x,p.z),p.z])[2];if(d>.1)elements.push({depth:d,draw:()=>paintAvatar(p)})}
 // 自分も他者と同じ奥行き順で描画し、壁などの陰に隠れるようにする。
 if(camera.self){const p={x:state.x,z:state.z,yaw:state.yaw,avatar:state.avatar,name:state.name,self:true};elements.push({depth:transform([p.x,groundHeight(state.room,p.x,p.z),p.z])[2],draw:()=>paintAvatar(p)})}
 elements.sort((a,b)=>b.depth-a.depth);for(const e of elements)e.draw();
 // 狭い場所で背面／正面カメラが体に近づきすぎた時は、全身を小さい枠で確認出来る。
 if(camera.inset){
  const h=Math.min(90,H()*.32),w=h*.8,x=12,y=Math.max(43,H()*.23);
  ctx.fillStyle='#101c31d9';ctx.fillRect(x-4,y-3,w+8,h+19);
  ctx.drawImage(avatarViews.get(state.avatar,cameraMode==='rear'?4:0),x,y,w,h);
  ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillStyle='#e4fff6';ctx.fillText('自分（近接）',x+w/2,y+h+11);
 }
 const m=minimap,isPlaza=state.room==='plaza',sc=isPlaza?1.83:5.3,xx=x=>72+x*sc,zz=z=>72+z*sc;m.fillStyle='#0a1828';m.fillRect(0,0,144,144);m.strokeStyle='#5d8398';if(isPlaza){for(const key of PLAZA_CELLS){const [x,z]=key.split(',').map(Number);m.fillStyle=exteriorCell(x+1,z+1)?'#425951':zoneAt(x+1,z+1)==='lower'?'#375c75':zoneAt(x+1,z+1)==='stairs'?'#779b9f':groundHeight('plaza',x+1,z+1)>0?'#69777e':'#304d5d';m.fillRect(xx(x),zz(z),2*sc+.1,2*sc+.1)}}else if(isAnnex(state.room))m.strokeRect(xx(-9),zz(-9),18*sc,19*sc);else m.strokeRect(xx(-11),zz(-10),22*sc,19*sc);for(const p of portals()){m.fillStyle=ROOMS.find(r=>r.id===p.target).c;m.fillRect(xx(p.x)-3,zz(p.z)-3,6,6)}for(const [,p] of localPeople()){m.fillStyle=AVATARS[p.avatar]?.[0]||'#cde';m.beginPath();m.arc(xx(p.x),zz(p.z),2.5,0,Math.PI*2);m.fill()}
 m.save();m.translate(xx(state.x),zz(state.z));m.rotate(state.yaw);m.fillStyle='#ffee85';m.strokeStyle='#0f1828';m.lineWidth=1.5;m.beginPath();m.moveTo(0,-7);m.lineTo(5,6);m.lineTo(0,3);m.lineTo(-5,6);m.closePath();m.fill();m.stroke();m.restore();
}
function loop(t){const dt=Math.min(.05,Math.max(0,(t-state.lastFrame)/1000));state.lastFrame=t;update(dt);syncAreaDirectory();syncMusicZone();render(dt);if(t-state.lastRoster>700){state.lastRoster=t;renderRoster();const d=nearDoor();text($('doorHint'),d?'正面まで歩く → '+ROOMS.find(r=>r.id===d.target).jp+(d.route==='lower'?'（回廊経由）':d.route==='annex'?'（小部屋）':d.route==='annex-return'?'（主室へ）':'（直通）'):state.room==='plaza'?(zoneAt(state.x,state.z)==='hub'?'6方向の直通扉 / 間の階段から下層回廊へ':zoneAt(state.x,state.z)==='lower'?'窓付き下層回廊 / 6室への入口':zoneAt(state.x,state.z)==='stairs'?'階段 / 中央ハブと下層回廊を接続':'船外散策 / 回廊へ戻る'):'WASD / 矢印：移動 ・ドラッグ：視点');$('enterDoor').disabled=!d}requestAnimationFrame(loop)}
refreshRoom();musicChange();requestAnimationFrame(loop);
