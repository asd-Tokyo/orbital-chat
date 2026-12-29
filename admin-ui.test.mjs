import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mountAdmin} from './admin.mjs';
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.listeners={};this.textContent='';this.value='';this.checked=false;this.hidden=false;this.disabled=false;}
 append(...v){for(const c of v){if(c.tag==='#fragment')this.children.push(...c.children);else this.children.push(c)}}
 replaceChildren(...v){this.children=[];this.append(...v)}
 setAttribute(){}
 addEventListener(k,fn){this.listeners[k]=fn}
 emit(k){this.listeners[k]?.({preventDefault(){}})}
 focus(){}scrollIntoView(){}remove(){}click(){}
}
const html=fs.readFileSync(new URL('./admin.html',import.meta.url),'utf8'),ids=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
ids.room.value='all';ids.adminPanel.hidden=true;ids.archiveTable.hidden=true;ids.jsonPanel.hidden=true;ids.email.value='moderator@orbital-chat.example';
const doc={getElementById:id=>ids[id],createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('#fragment'),body:new Element('body')};
const now=Date.now(),archive=[{room:'plaza',id:'test1',uid:'mock1',name:'name1',text:'<script>unsafe()</script>',at:now-60000},{room:'plaza',id:'test2',uid:'mock2',name:'name2',text:'old',at:now-31*86400000}];
let authorized=false,open=true,blocks={},answer=[],dialogCount=0,downloaded=null;
const fakeAPI={
 logout:async()=>{authorized=false},control:async()=>({open,at:now}),blocks:async()=>blocks,setOpen:async v=>({open:open=v,at:now}),block:async uid=>{blocks[uid]={at:now}},unblock:async uid=>{delete blocks[uid]},
 fetchPage:async(room,from,to,cursor,count)=>archive.filter(r=>r.room===room&&r.at>=from&&r.at<=to).slice(0,count).map(r=>({id:r.id,value:r})),
 purge:async rows=>{for(const row of rows){const i=archive.findIndex(r=>r.room===row.room&&r.id===row.id);if(i>=0)archive.splice(i,1)}return rows.length}
};
const oldCreate=URL.createObjectURL,oldRevoke=URL.revokeObjectURL;URL.createObjectURL=blob=>{downloaded=blob;return 'blob:mock'};URL.revokeObjectURL=()=>{};
const pause=async()=>{for(let i=0;i<50;i++)await Promise.resolve()};
try{
 mountAdmin(doc,async email=>{if(email!=='moderator@orbital-chat.example')throw Error('denied');authorized=true;return fakeAPI},()=>now,()=>{dialogCount++;return answer.shift()??true});
 ids.displayArchive.emit('click');ids.displayJson.emit('click');assert(ids.jsonPanel.hidden);assert.equal(ids.jsonPreview.textContent,'');assert.equal(ids.archiveRows.children.length,0);
 ids.email.value='wrong@example.invalid';ids.password.value='mock';ids.loginForm.emit('submit');await pause();assert.equal(ids.adminPanel.hidden,true);assert.equal(ids.password.value,'');assert(ids.status.textContent.includes('失敗'));
 ids.email.value='moderator@orbital-chat.example';ids.password.value='mock';ids.loginForm.emit('submit');await pause();assert.equal(ids.adminPanel.hidden,false);assert(authorized);assert(ids.displayArchive.disabled&&ids.displayJson.disabled);ids.displayJson.emit('click');assert(ids.jsonPanel.hidden);assert.equal(ids.jsonPreview.textContent,'');
 answer=[true,false];const prev=dialogCount;ids.shutdown.emit('click');await pause();assert.equal(dialogCount-prev,2);assert.equal(open,true);
 answer=[true,true];ids.shutdown.emit('click');await pause();assert.equal(open,false);assert.equal(ids.openState.textContent,'停止中');
 ids.reopen.emit('click');await pause();assert.equal(open,true);
 ids.loadArchive.emit('click');await pause();assert.equal(ids.archiveRows.children.length,0);assert(ids.archiveTable.hidden);assert(ids.jsonPanel.hidden);assert(!ids.displayArchive.disabled&&!ids.displayJson.disabled);
 ids.displayJson.emit('click');assert(!ids.jsonPanel.hidden);let preview=JSON.parse(ids.jsonPreview.textContent);assert.equal(preview.count,1);assert.equal(preview.records[0].participant,'P0001');assert(!('uid'in preview.records[0]));assert(!('name'in preview.records[0]));assert.equal(preview.records[0].text,'<script>unsafe()</script>');assert.equal(ids.jsonPreview.children.length,0);
 ids.rawExport.checked=true;ids.rawExport.emit('change');assert(ids.jsonPanel.hidden);assert.equal(ids.jsonPreview.textContent,'');answer=[false];ids.displayJson.emit('click');assert(ids.jsonPanel.hidden);assert.equal(ids.jsonPreview.textContent,'');answer=[true];ids.displayJson.emit('click');preview=JSON.parse(ids.jsonPreview.textContent);assert.equal(preview.records[0].uid,'mock1');assert.equal(preview.records[0].name,'name1');
 ids.closeJson.emit('click');assert(ids.jsonPanel.hidden);assert.equal(ids.jsonPreview.textContent,'');ids.rawExport.checked=false;ids.rawExport.emit('change');
 ids.displayArchive.emit('click');assert(!ids.archiveTable.hidden);assert.equal(ids.archiveRows.children.length,1);const tr=ids.archiveRows.children[0];assert.equal(tr.children[4].textContent,'<script>unsafe()</script>');assert.equal(tr.children[4].children.length,0);
 tr.children[5].children[0].emit('click');assert.equal(ids.blockUid.value,'mock1');ids.blockForm.emit('submit');await pause();assert(blocks.mock1);ids.blockedList.children[0].children[1].emit('click');await pause();assert(!blocks.mock1);
 ids.download.emit('click');await pause();const exported=JSON.parse(await downloaded.text());assert.equal(exported.count,1);assert.equal(exported.records[0].participant,'P0001');assert(!('uid'in exported.records[0]));assert(!('name'in exported.records[0]));
 const check=ids.archiveRows.children[0].children[0].children[0];check.checked=true;check.emit('change');answer=[true,false];ids.purgeSelected.emit('click');await pause();assert.equal(archive.length,2);answer=[true,true];ids.purgeSelected.emit('click');await pause();assert.equal(archive.length,1);assert.equal(ids.archiveRows.children.length,0);
 answer=[true,true];ids.purgeExpired.emit('click');await pause();assert.equal(archive.length,0);
 ids.displayJson.emit('click');ids.logout.emit('click');await pause();assert(!authorized);assert(ids.jsonPanel.hidden&&ids.archiveTable.hidden);assert.equal(ids.jsonPreview.textContent,'');ids.displayJson.emit('click');assert.equal(ids.jsonPreview.textContent,'');assert.equal(ids.adminPanel.hidden,true);assert.equal(ids.archiveRows.children.length,0);
 console.log('r19 admin entry DOM mock PASS: explicit fetch/display/JSON separated, pseudonymized default, raw confirmation, pre-auth/after-logout guards, failed/success login, double-confirm shutdown/reopen, filtered logs, unescaped text as literal, block/unblock, pseudonym JSON, selected/expired purge, logout.');
}finally{URL.createObjectURL=oldCreate;URL.revokeObjectURL=oldRevoke}
