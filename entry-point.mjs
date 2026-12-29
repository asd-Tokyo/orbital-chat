import {entryRoute} from './avatar-choice.mjs?v=20261229r17';
let storage;try{storage=globalThis.sessionStorage}catch{}
const route=entryRoute(globalThis.location?.search||'',storage);
if(route.ready){await import('./station.mjs?v=20261229r17')}
else{globalThis.location.replace(route.href)}



