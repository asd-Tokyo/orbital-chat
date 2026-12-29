import assert from 'node:assert/strict';
import {avatarId,loadAvatarChoice,saveAvatarChoice,CHOICE_KEY} from './avatar-choice.mjs';
import {AVATARS} from './avatars.mjs';
const entries=new Map(),storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
for(let i=0;i<AVATARS.length;i++){assert.equal(avatarId(i),i);assert.equal(avatarId(String(i)),i)}
for(const bad of [-1,AVATARS.length,0.1,Infinity,'','00','-0',' 1','1.0','1e0',null,undefined,{},true])assert.equal(avatarId(bad),null);
assert.equal(loadAvatarChoice('',storage),0);
assert.equal(saveAvatarChoice(8,storage),true);assert.equal(entries.get(CHOICE_KEY),'8');
assert.equal(loadAvatarChoice('',storage),8);
assert.equal(loadAvatarChoice('?avatar=16',storage),16);assert.equal(entries.get(CHOICE_KEY),'16');
assert.equal(loadAvatarChoice('?avatar=99',storage),16);
assert.equal(saveAvatarChoice(15,undefined),false);const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
assert.equal(loadAvatarChoice('',blocked),0);assert.equal(loadAvatarChoice('?avatar=15',blocked),15);assert.equal(saveAvatarChoice(15,blocked),false);
console.log('Avatar ID selection: validated ' + AVATARS.length + ' IDs, malformed IDs rejected, URL/storage priority, blocked storage fallback pass');
