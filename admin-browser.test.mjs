import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const dir=path.dirname(fileURLToPath(import.meta.url)), origin='https://orbital-admin.test';
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-gpu']});
try{
const page=await browser.newPage({acceptDownloads:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));const now=Date.now();
const mockData={control:{open:true,at:now},blocked:{},archive:{plaza:{
  'test-msg-001':{room:'plaza',uid:'mockUser1',name:'test-nickname',text:'<img src=x onerror=window.bad=1> hello',at:now-60000},
  'test-msg-002':{room:'plaza',uid:'mockUser2',name:'older',text:'old',at:now-31*86400000}}}};
await page.addInitScript(data=>{globalThis.__mock={data,ops:[],authorized:false,memory:false};},mockData);
const js={
'firebase-app.js':`const a=[];export function getApps(){return a}export function initializeApp(_,name){const v={name};a.push(v);return v}`,
'firebase-auth.js':`export const inMemoryPersistence={};export function getAuth(){return {}}export async function setPersistence(_,p){__mock.memory=p===inMemoryPersistence}export async function signInWithEmailAndPassword(_,email){__mock.authorized=email==='moderator@orbital-chat.example'}export async function signOut(){__mock.authorized=false}`,
'firebase-database.js':`export function getDatabase(){return {}}export function ref(_,path=''){return path}export const serverTimestamp=()=>Date.now();export const orderByChild=k=>({kind:'order',k});export const startAt=v=>({kind:'start',v});export const startAfter=(v,k)=>({kind:'after',v,k});export const endAt=v=>({kind:'end',v});export const limitToFirst=v=>({kind:'limit',v});export const query=(p,...c)=>({p,c});function auth(){if(!__mock.authorized)throw Error('permission denied')};export async function get(q){auth();const d=__mock.data;let v;if(typeof q==='string'){if(q==='moderation/control')v=d.control;else if(q==='moderation/blocked')v=d.blocked;else throw Error('unexpected path');return {val:()=>v}}const room=q.p.split('/')[1];const desc=Object.fromEntries(q.c.map(c=>[c.kind,c]));const rows=Object.entries(d.archive[room]||{}).filter(([k,v])=>v.at<=(desc.end?.v??Infinity)&&(desc.after?(v.at>desc.after.v||v.at===desc.after.v&&k>desc.after.k):v.at>=(desc.start?.v??0))).sort((a,b)=>a[1].at-b[1].at||a[0].localeCompare(b[0])).slice(0,desc.limit.v);return {forEach:fn=>rows.forEach(([key,value])=>fn({key,val:()=>value}))}}export async function set(p,v){auth();__mock.ops.push(['set',p,v]);if(p==='moderation/control')__mock.data.control=v;else __mock.data.blocked[p.split('/').at(-1)]=v}export async function remove(p){auth();__mock.ops.push(['remove',p]);delete __mock.data.blocked[p.split('/').at(-1)]}export async function update(p,v){auth();__mock.ops.push(['update',p,v]);for(const k of Object.keys(v)){const [,r,id]=k.split('/');delete __mock.data.archive[r][id]}}`
};
await page.route('**/*',async route=>{const u=new URL(route.request().url());if(u.hostname==='www.gstatic.com'){const content=js[u.pathname.split('/').at(-1)];if(!content)return route.abort();return route.fulfill({body:content,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}})}if(u.origin===origin){const name=u.pathname.slice(1)||'admin.html';if(!/^[a-zA-Z0-9._-]+$/.test(name))return route.abort();try{const body=await fs.readFile(path.join(dir,name));return route.fulfill({body,contentType:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript'})}catch{return route.abort()}}return route.abort()});
const dialogActions=[];let confirmAnswers=[];page.on('dialog',async dialog=>{dialogActions.push(dialog.message());const answer=confirmAnswers.shift()??true;await (answer?dialog.accept():dialog.dismiss())});
await page.goto(origin+'/admin.html');await page.waitForFunction(()=>document.querySelector('#room').options.length===20);
assert.equal(await page.locator('#adminPanel').isVisible(),false);
await page.locator('#email').fill('nonadmin@example.invalid');await page.locator('#password').fill('mock-only');await page.locator('#loginBtn').click();await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('失敗'));assert.equal(await page.locator('#adminPanel').isVisible(),false);assert.equal(await page.locator('#password').inputValue(),'');
await page.locator('#email').fill('moderator@orbital-chat.example');await page.locator('#password').fill('mock-only');await page.locator('#loginBtn').click();await page.locator('#adminPanel').waitFor({state:'visible'});assert(await page.evaluate(()=>__mock.memory));
confirmAnswers=[true,false];await page.locator('#shutdown').click();assert.equal(await page.evaluate(()=>__mock.data.control.open),true);
confirmAnswers=[true,true];await page.locator('#shutdown').click();await page.waitForFunction(()=>document.querySelector('#openState').textContent==='停止中');assert.equal(await page.evaluate(()=>__mock.data.control.open),false);
await page.locator('#reopen').click();await page.waitForFunction(()=>document.querySelector('#openState').textContent==='公開中');
await page.locator('#loadArchive').click();await page.waitForFunction(()=>document.querySelector('#archiveRows').children.length===1);assert.equal(await page.locator('#archiveRows img').count(),0);assert.equal(await page.evaluate(()=>window.bad),undefined);assert(await page.locator('#archiveRows').innerText().then(s=>s.includes('<img src=x')));
await page.getByRole('button',{name:'UIDを選択'}).click();assert.equal(await page.locator('#blockUid').inputValue(),'mockUser1');await page.locator('#blockBtn').click();await page.waitForFunction(()=>__mock.data.blocked.mockUser1);await page.getByRole('button',{name:'解除',exact:true}).click();await page.waitForFunction(()=>!__mock.data.blocked.mockUser1);
const downloadPromise=page.waitForEvent('download');await page.locator('#download').click();const download=await downloadPromise;const stream=await download.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const exported=JSON.parse(Buffer.concat(chunks).toString());assert.equal(exported.count,1);assert(!('uid' in exported.records[0]));assert(!('name' in exported.records[0]));assert.equal(exported.records[0].participant,'P0001');
await page.locator('#archiveRows input').check();confirmAnswers=[true,false];await page.locator('#purgeSelected').click();assert(await page.evaluate(()=>!!__mock.data.archive.plaza['test-msg-001']));
confirmAnswers=[true,true];await page.locator('#purgeSelected').click();await page.waitForFunction(()=>!__mock.data.archive.plaza['test-msg-001']);assert.equal(await page.locator('#archiveRows tr').count(),0);
confirmAnswers=[true,true];await page.locator('#purgeExpired').click();await page.waitForFunction(()=>!__mock.data.archive.plaza['test-msg-002']);
await page.locator('#logout').click();await page.locator('#loginPanel').waitFor({state:'visible'});assert.equal(await page.locator('#archiveRows tr').count(),0);assert.equal(await page.evaluate(()=>__mock.authorized),false);assert.deepEqual(errors,[]);
console.log('admin.html browser mock PASS: denied non-admin, in-memory auth, emergency double-confirm/reopen, filtered archive, literal XSS text, block/unblock, pseudonymized download, selected/expired double-confirm purge, logout.');
}finally{await browser.close()}
