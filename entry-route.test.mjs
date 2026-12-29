import assert from 'node:assert/strict';
import {entryRoute,ENTRY_KEY,CHOICE_KEY} from './avatar-choice.mjs';
import {AVATARS} from './avatars.mjs';
const entries=new Map(),storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
assert.equal(entryRoute('',storage).href,'./gallery.html?v=20261230r19');
entries.set(CHOICE_KEY,'16');assert.equal(entryRoute('',storage).href,'./gallery.html?v=20261230r19&avatar=16');
assert.equal(entryRoute('?entry=1&avatar=99',storage).ready,false);
assert.deepEqual(entryRoute('?entry=1&avatar=16',storage),{ready:true,id:16});
assert.equal(entries.get(ENTRY_KEY),'1');assert.deepEqual(entryRoute('',storage),{ready:true,id:16});
const oldEntries=new Map([[CHOICE_KEY,'16'],['orbital-gallery-entry-v10','1']]);const oldStorage={getItem:k=>oldEntries.get(k)??null,setItem:(k,v)=>oldEntries.set(k,v)};assert.deepEqual(entryRoute('',oldStorage),{ready:true,id:16},'r10 committed choice survives update');
const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
assert.equal(entryRoute('',blocked).ready,false);
for(let id=0;id<AVATARS.length;id++)assert.deepEqual(entryRoute('?v=20261230r19&entry=1&avatar='+id,blocked),{ready:true,id});
for(const bad of ['','00',String(AVATARS.length),'-1','1.5','x'])assert.equal(entryRoute('?entry=1&avatar='+bad,blocked).ready,false);
globalThis.sessionStorage=blocked;globalThis.location={search:'',replace:h=>{globalThis.redirect=h}};await import('./entry-point.mjs');assert.equal(globalThis.redirect,'./gallery.html?v=20261230r19');
console.log('Entry route PASS: new session gallery-first, old choice retained but not bypassed, ' + AVATARS.length + ' explicit commits, reload/storage blocked, malformed query rejected, actual entry module redirect.');



