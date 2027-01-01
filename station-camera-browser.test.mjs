import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const dir=path.dirname(fileURLToPath(import.meta.url)),origin='https://orbital-camera.test';
const executablePath=process.env.CHROMIUM_PATH||'/usr/bin/chromium',out=process.env.ORBITAL_SCREENSHOTS||'/tmp/orbital-camera-pictures';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-gpu']});
try{
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:430,height:900}:{width:1200,height:800},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Browser test only: measure draw calls on the actual application canvas, no app changes.
  await page.addInitScript(()=>{
   window.cameraFrames={self:0,inset:0,last:''};
   const rect=CanvasRenderingContext2D.prototype.fillRect;CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){if(this.canvas.id==='view'&&x===0&&y===0&&w===this.canvas.width&&h===this.canvas.height)window.cameraFrames.last='';return rect.call(this,x,y,w,h)};
   const text=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(s,...a){
    if(this.canvas.id==='view'&&s==='自分：Visitor'){window.cameraFrames.self++;window.cameraFrames.last='self';}
    if(this.canvas.id==='view'&&s==='自分（近接）'){window.cameraFrames.inset++;window.cameraFrames.last='inset';}
    return text.call(this,s,...a);
   };
  });
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==origin)return route.abort();
   const name=u.pathname.slice(1)||'index.html';
   if(!/^[a-zA-Z0-9._-]+$/.test(name))return route.abort();
   try{return route.fulfill({body:await fs.readFile(path.join(dir,name)),contentType:name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript'})}catch{return route.abort()}
  });
  await page.goto(origin+'/?entry=1&avatar=1'); // gallery's genuine commit URL
  await page.locator('#offline').click();await page.locator('#login').waitFor({state:'hidden'});
  const btn=page.locator('#viewModeButton'),view=page.locator('#view'),mode=()=>view.getAttribute('data-camera-mode');
  assert.equal(await mode(),'first');assert.equal(await btn.isEnabled(),true);
  const clicked=async()=>mobile?btn.tap():btn.click();
  const map=async()=>page.locator('#map').evaluate(e=>e.toDataURL());
  const startMap=await map();
  await clicked();assert.equal(await mode(),'rear');await page.waitForFunction(()=>cameraFrames.self>0);
  await view.screenshot({path:path.join(out,(mobile?'mobile':'desktop')+'-rear.png')});
  assert.equal(await map(),startMap,'view toggle must not move avatar or minimap marker');
  await clicked();assert.equal(await mode(),'front');
  const firstCount=await page.evaluate(()=>cameraFrames.self);await page.waitForFunction(n=>cameraFrames.self>n,firstCount);
  await view.screenshot({path:path.join(out,(mobile?'mobile':'desktop')+'-front.png')});
  assert.equal(await map(),startMap,'front mode leaves world position and heading unchanged');
  await clicked();assert.equal(await mode(),'first');assert.equal(await map(),startMap);
  if(!mobile){
   await view.focus();await page.keyboard.press('v');assert.equal(await mode(),'rear');
   await page.keyboard.down('s');await page.waitForFunction(()=>cameraFrames.last==='inset');await page.keyboard.up('s');
   assert.notEqual(await map(),startMap,'walking remains possible in third-person mode');
   await page.waitForFunction(()=>cameraFrames.last==='inset');await view.screenshot({path:path.join(out,'desktop-wall-inset.png')});
   await page.keyboard.down('w');await page.waitForTimeout(900);await page.keyboard.up('w');
  }else{
   // Real touch event on existing movement pad, rather than triggering click alone.
   await clicked();assert.equal(await mode(),'rear');
   const target=await page.getByRole('button',{name:'後退'}).boundingBox(),x=target.x+target.width/2,y=target.y+target.height/2;
   const cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   await page.waitForFunction(()=>cameraFrames.last==='inset');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   assert.notEqual(await map(),startMap,'touch movement in third-person');
   await page.waitForFunction(()=>cameraFrames.last==='inset');await view.screenshot({path:path.join(out,'mobile-wall-inset.png')});
   assert((await btn.boundingBox()).height>=34);
  }
  // Directory moves retain view mode, avatar, chat isolation and current mode.
  await page.locator('#roomList button[data-room="room1"]').click();
  await page.waitForFunction(()=>document.querySelector('#location').textContent==='JOY ATRIUM');
  assert.equal(await mode(),'rear');
  assert.equal(await page.locator('#rosterCount').innerText(),'1人');
  assert.equal(await page.locator('#message').isDisabled(),true);
  await page.locator('#leave').click();await page.locator('#login').waitFor({state:'visible'});
  assert.equal(await mode(),'first');assert.equal(await btn.isDisabled(),true);
  assert.deepEqual(errors,[]);
  console.log((mobile?'Touch mobile':'PC browser')+' PASS: actual entry and canvas, view cycles, own rendered sprite, collision inset, movement, minimap unchanged by switch, room change, exit/reset.');await page.close();
 }
}finally{await browser.close()}
