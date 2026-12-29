// Shared chooser commitment; numeric ID only, never nickname or identity.
import {AVATARS} from './avatars.mjs?v=20261229r7';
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
