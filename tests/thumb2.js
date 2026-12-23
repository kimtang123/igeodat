const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const keys=p=>p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('igeodat');
  r.onsuccess=()=>{const s=r.result.transaction('blobs','readonly').objectStore('blobs');const k=s.getAllKeys();k.onsuccess=()=>res(k.result.map(String).sort());};}));
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:'window.YT={Player:function(){return{destroy(){}}},PlayerState:{}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();'}));
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  await oc(p); await p.setInputFiles('#localFile', D+'clip_v.mp4'); await p.waitForTimeout(2500);
  await p.click('#btnBack'); await p.waitForTimeout(500);
  console.log('1 after add:', await keys(p));
  await p.evaluate(()=>new Promise(res=>{const r=indexedDB.open('igeodat');
    r.onsuccess=()=>{const t=r.result.transaction('blobs','readwrite');const s=t.objectStore('blobs');
      const k=s.getAllKeys();k.onsuccess=()=>{k.result.filter(x=>String(x).indexOf('thumb:')===0).forEach(x=>s.delete(x));};
      t.oncomplete=()=>res(1);};}));
  console.log('2 after wipe:', await keys(p));
  await p.reload(); await p.waitForTimeout(400);
  console.log('3 right after reload img:', await p.evaluate(()=>Array.from(document.querySelectorAll('img[data-thumb]')).map(i=>(i.src||'(none)').slice(0,5)+' nat='+i.naturalWidth)));
  await p.waitForTimeout(4000);
  console.log('4 after regen img:', await p.evaluate(()=>Array.from(document.querySelectorAll('img[data-thumb]')).map(i=>(i.src||'(none)').slice(0,5)+' nat='+i.naturalWidth+'x'+i.naturalHeight)));
  console.log('5 keys:', await keys(p));
  console.log('ERRS',JSON.stringify(errs.slice(0,5)));
  await b.close();
})();
