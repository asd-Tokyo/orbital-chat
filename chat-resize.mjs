// Vertical split control. The directory and roster scroll separately from chat,
// so the composer remains at the bottom and no horizontal dimension is changed.
export function setupChatResize(get){
 const layout=get('stationLayout'), side=get('sidePanel'), panel=get('chatPanel'), handle=get('chatResize'), log=get('chatLog'), button=get('expandChat');
 if(!layout||!side||!panel||!handle||!log||!button)return null;
 const measure=(el,fallback)=>{const v=Number(el?.getBoundingClientRect?.().height);return v>0?v:fallback};
 const media=q=>globalThis.window?.matchMedia?.(q)?.matches||false;
 const portrait=()=>media('(pointer: coarse), (max-width: 800px)')&&!media('(orientation: landscape) and (max-height: 600px)');
 const setStyle=(key,value)=>{if(layout.style.setProperty)layout.style.setProperty(key,value);else layout.style[key]=value};
 const clearStyle=key=>{if(layout.style.removeProperty)layout.style.removeProperty(key);else delete layout.style[key]};
 const sizes=()=>{
   const total=measure(layout,500),mobile=portrait(), stageMin=Math.min(155,Math.max(76,total*.18)),reserve=mobile?52:56;
   const sideMax=mobile?Math.max(0,total-stageMin):measure(side,total);
   const max=Math.max(0,Math.floor(sideMax-reserve));
   const chrome=measure(handle,24)+measure(get('chatHeading'),20)+measure(get('chatTools'),36)+measure(get('chatForm'),40)+measure(get('chatStatus'),14)+(mobile?24:36);
   const min=Math.min(max,Math.max(mobile?170:180,Math.ceil(chrome+32)));
   return{min,max,mobile,total,sideMax,reserve};
 };
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 let chosen=null,restore=null,expanded=false,drag=null;
 const actual=()=>chosen??measure(panel,250);
 const scrollHold=fn=>{const top=Number(log.scrollTop)||0,bottom=(Number(log.scrollHeight)||0)-top-(Number(log.clientHeight)||0)<32;fn();log.scrollTop=bottom?log.scrollHeight:top};
 function mark(height,bounds){handle.setAttribute('aria-valuemin',String(bounds.min));handle.setAttribute('aria-valuemax',String(bounds.max));handle.setAttribute('aria-valuenow',String(Math.round(height)));handle.setAttribute('aria-valuetext',Math.round(height)+' px');button.setAttribute('aria-expanded',String(expanded));button.textContent=expanded?'履歴を戻す':'履歴を広げる';layout.classList.toggle('chat-expanded',expanded)}
 function apply(n){
   const b=sizes();chosen=clamp(Math.round(n),b.min,b.max);
   scrollHold(()=>{
     setStyle('--chat-height',chosen+'px');
     if(b.mobile){const sideHeight=Math.min(b.sideMax,Math.max(Math.min(b.sideMax,Math.max(220,b.total*.48)),chosen+b.reserve));setStyle('--mobile-side-height',Math.round(sideHeight)+'px')}
     else clearStyle('--mobile-side-height');
   });
   mark(chosen,b);return chosen;
 }
 function reset(){
   scrollHold(()=>{chosen=null;clearStyle('--chat-height');clearStyle('--mobile-side-height')});
   const b=sizes(),target=clamp(actual(),b.min,b.max);
   // Default is also constrained: narrow mobile screens can wrap the controls.
   apply(target);chosen=null;
 }
 button.onclick=()=>{
   if(expanded){expanded=false;const prev=restore;restore=null;if(prev==null)reset();else apply(prev)}
   else {restore=chosen;expanded=true;apply(sizes().max)}
 };
 function beginAdjustment(){if(expanded){expanded=false;restore=null}}
 handle.addEventListener('pointerdown',e=>{
   if((e.button!=null&&e.button!==0)||drag)return;
   e.preventDefault();beginAdjustment();drag={id:e.pointerId,y:e.clientY,height:actual()};handle.setPointerCapture?.(e.pointerId);handle.focus?.({preventScroll:true});mark(clamp(actual(),sizes().min,sizes().max),sizes())
 });
 handle.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;e.preventDefault();apply(drag.height+drag.y-e.clientY)});
 const stop=e=>{if(!drag||e.pointerId!==drag.id)return;drag=null};
 handle.addEventListener('pointerup',stop);handle.addEventListener('pointercancel',stop);handle.addEventListener('lostpointercapture',stop);
 handle.addEventListener('keydown',e=>{
   const b=sizes(),step=e.shiftKey?80:20;let n=actual();
   if(e.key==='ArrowUp')n+=step;else if(e.key==='ArrowDown')n-=step;else if(e.key==='Home')n=b.min;else if(e.key==='End')n=b.max;else if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation?.();button.onclick();return}else return;
   e.preventDefault();e.stopPropagation?.();beginAdjustment();apply(n);
 });
 globalThis.window?.addEventListener?.('resize',()=>{if(expanded)apply(sizes().max);else if(chosen!=null)apply(chosen);else reset()});
 reset();
 return{getHeight:actual,getBounds:sizes,setHeight:n=>{beginAdjustment();return apply(n)},reset:()=>{expanded=false;restore=null;reset()}};
}
