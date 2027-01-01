// Shared chooser commitment; numeric ID only, never nickname or identity.
import {AVATARS} from './avatars.mjs?v=20261230r19';
export const CHOICE_KEY='orbital-avatar-choice';
export function avatarId(value){
 if(typeof value==='string' && !/^(0|[1-9]\d*)$/.test(value))return null;
 if(typeof value!=='string'&&typeof value!=='number')return null;
 const n=Number(value);
 return Number.isSafeInteger(n)&&n>=0&&n<AVATARS.length?n:null;
}
export function loadAvatarChoice(search='',storage){
 let id=null;
 try{id=avatarId(new URLSearchParams(search).get('avatar'))}catch{}
 if(id!==null){saveAvatarChoice(id,storage);return id}
 try{id=avatarId(storage?.getItem(CHOICE_KEY))}catch{}
 return id??0;
}
export function saveAvatarChoice(value,storage){
 const id=avatarId(value);if(id===null||!storage||typeof storage.setItem!=='function')return false;
 try{storage?.setItem(CHOICE_KEY,String(id));return true}catch{return false}
}

export const ENTRY_KEY='orbital-gallery-entry-v11';
const PREVIOUS_ENTRY_KEY='orbital-gallery-entry-v10';
// A new browser session enters the gallery first. Explicit numeric choice is
// carried in the URL, so blocked storage cannot cause a redirect loop.
export function entryRoute(search='',storage){
 const q=new URLSearchParams(search),requested=avatarId(q.get('avatar'));
 if(q.get('entry')==='1'&&requested!==null){saveAvatarChoice(requested,storage);try{storage?.setItem(ENTRY_KEY,'1')}catch{};return {ready:true,id:requested}}
 let previous=null,ready=false;try{previous=avatarId(storage?.getItem(CHOICE_KEY));ready=storage?.getItem(ENTRY_KEY)==='1'||storage?.getItem(PREVIOUS_ENTRY_KEY)==='1'}catch{}
 if(ready&&previous!==null)return {ready:true,id:previous};
 const id=requested??previous;
 return {ready:false,href:'./gallery.html?v=20270101r23'+(id===null?'':'&avatar='+id)}
}



