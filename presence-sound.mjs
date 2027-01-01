// Room presence feedback. No database writes, no audio assets.
export function createPresenceTracker(){
 let previous=null, previousRoom=null;
 return {reset(){previous=null;previousRoom=null},update(people,{room,self,initial=false}={}){
  const ids=new Set(Object.entries(people||{}).filter(([id,p])=>id!==self&&p&&typeof p.name==='string').map(([id])=>id));
  const baseline=initial||previous===null||room!==previousRoom;
  const result=baseline?{joined:0,left:0}:{joined:[...ids].filter(id=>!previous.has(id)).length,left:[...previous].filter(id=>!ids.has(id)).length};
  previous=ids;previousRoom=room;return result;
 }};
}
export class PresenceChime {
 constructor(){this.ctx=null;this.nodes=new Set();this.next=0;this.chatNodes=new Set();this.nextChat=0}
 unlock(){try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;this.ctx ||= new Audio();if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})}catch{}}
 stop(){for(const n of this.nodes){try{n.stop()}catch{}}this.nodes.clear();this.next=0}
 // A dry, quiet "ka" (42 ms), generated locally, not a musical chime.
 // It has its own envelope and stop control, independent of BGM and presence sounds.
 stopChat(){for(const n of this.chatNodes){try{n.stop()}catch{}}this.chatNodes.clear();this.nextChat=0}
 playChat(){
  const c=this.ctx;if(!c||c.state!=='running'||c.currentTime<this.nextChat)return false;
  try{
   const duration=.042,length=Math.max(1,Math.round(c.sampleRate*duration));
   const buffer=c.createBuffer(1,length,c.sampleRate),data=buffer.getChannelData(0);
   // Fixed-seed noise, differentiated to remove low frequencies; fast decay, no tail.
   let seed=0x1f123bb5,previous=0;
   for(let i=0;i<length;i++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const n=seed/2147483648-1,t=i/c.sampleRate;data[i]=(n-previous)*.5*Math.min(1,t/.0015)*Math.exp(-t/.010)*Math.max(0,1-t/duration);previous=n;}
   const source=c.createBufferSource(),gain=c.createGain();source.buffer=buffer;
   gain.gain.value=.038;source.connect(gain);gain.connect(c.destination);
   this.chatNodes.add(source);source.onended=()=>{this.chatNodes.delete(source);source.disconnect();gain.disconnect()};
   source.start();this.nextChat=c.currentTime+.09;return true;
  }catch{return false} // Sound must never interrupt chat rendering.
 }
 play({joined=0,left=0}={}){
  const c=this.ctx;if(!c||c.state!=='running'||(!joined&&!left))return;
  const now=c.currentTime;if(this.next>now+.5)return;
  let t=Math.max(now+.01,this.next);
  const tone=(frequency,time)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=frequency;g.gain.setValueAtTime(.001,time);g.gain.exponentialRampToValueAtTime(.075,time+.015);g.gain.exponentialRampToValueAtTime(.001,time+.15);o.connect(g);g.connect(c.destination);this.nodes.add(o);o.onended=()=>{this.nodes.delete(o);o.disconnect();g.disconnect()};o.start(time);o.stop(time+.16)};
  // Coalesce a group arriving/leaving in one snapshot into one chime of each type.
  for(const pair of [joined?[660,880]:null,left?[520,350]:null])if(pair){tone(pair[0],t);tone(pair[1],t+.105);t+=.29}
  this.next=t;
 }
}

