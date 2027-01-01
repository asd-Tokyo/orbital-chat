import fs from 'node:fs';
import assert from 'node:assert/strict';
const VERSION='20270102r24';
const changed=new Set(['station.css','entry-point.mjs','station.mjs','station-camera.mjs','avatar-choice.mjs','gallery.html','gallery.mjs']);
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const files=['index.html','gallery.html','privacy.html','station.mjs','network.mjs','avatar-choice.mjs','gallery.mjs','entry-point.mjs','door-transition.mjs','station-world.mjs','station-camera.mjs','room-model.mjs','annex-world.mjs','chat-resize.mjs','gallery-layout.mjs','population.mjs','avatar-directions.mjs','room-history.mjs','admin.html','admin.mjs'];
for(const file of files){
 const src=read('./'+file);
 assert(!src.includes('20261229r6')&&!src.includes('20261229r7')&&!src.includes('20261229r8')&&!src.includes('20261229r9')&&!src.includes('20261229r10')&&!src.includes('20261229r11')&&!src.includes('20261229r12')&&!src.includes('20261229r13')&&!src.includes('20261229r14')&&!src.includes('20261229r15')&&!src.includes('20261229r16'),file+' stale release link');
 const links=[...src.matchAll(/(?:src|href)=["'](\.\/[^"'#\s]+)["']|from\s+['"](\.\/[^'"]+)['"]/g)].map(m=>m[1]||m[2]);
 for(const href of links){
  const raw=href.split('?')[0];if(!/\.(?:mjs|css|html)$/.test(raw)||raw.endsWith('BGM_CREDITS.md')) continue;
  assert(href.includes('?v='+(changed.has(raw.slice(2))?VERSION:raw.endsWith('presence-sound.mjs')?'20270101r22':/\/(?:network|population)\.mjs$/.test(raw)?'20270101r23':'20261230r19')),file+' stale dependency '+href);
  assert(fs.existsSync(new URL(raw,import.meta.url)),file+' missing '+raw);
 }
}
assert(read('./index.html').includes('./entry-point.mjs?v='+VERSION),'gallery-first entry point');
assert(read('./entry-point.mjs').includes('./station.mjs?v='+VERSION),'dynamic station import');
assert(read('./station.mjs').includes('./gallery.html?v='+VERSION),'gallery entry URL');
assert(read('./gallery.mjs').includes('./?v='+VERSION),'gallery return URL');
console.log('Release PASS: entry, all browser module dependencies and gallery return use cache key '+VERSION+'.');



