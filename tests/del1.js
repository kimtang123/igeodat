const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const SHOT=(()=>{const p=require('path').join(__dirname,'out');require('fs').mkdirSync(p,{recursive:true});return p+require('path').sep;})();
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const list=()=>p.$$eval('.vcard .t', es=>es.map(e=>e.textContent.trim()));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);

  for(const [u,t] of [['https://youtu.be/aaaaaaaaaaa','가 백스윙'],['https://youtu.be/bbbbbbbbbbb','나 임팩트']]){
    await oc(p); await p.fill('#inUrl',u); await oc(p); await p.fill('#inPoint',t); await p.click('#btnAdd'); await p.waitForTimeout(500);
    await p.click('#btnBack'); await p.waitForTimeout(300);
  }
  // 폰 영상도 하나
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2500);
  await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('A 목록:', await list());
  console.log('   줄마다 버튼:', await p.$$eval('.vside', es=>es.map(e=>[...e.querySelectorAll('button')].map(x=>x.textContent.trim()).join('|'))));

  // 오늘 연습에 하나 담아두고(삭제 때 큐에서도 빠져야 한다)
  const ids=await p.$$eval('[data-open]', es=>es.map(e=>e.dataset.open));
  const target=ids[0];                      // 맨 위 = 폰 영상
  await p.click('[data-q="'+target+'"]'); await p.waitForTimeout(300);
  console.log('B 큐:', await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).queue.length));
  console.log('   IDB 영상 있나:', await p.evaluate(id=>new Promise(res=>{const r=indexedDB.open('igeodat');r.onsuccess=()=>{const db=r.result;const g=db.transaction('blobs').objectStore('blobs').get('vid:'+id);g.onsuccess=()=>res(!!g.result);g.onerror=()=>res('err')}}), target));

  // 한 번 눌러도 지워지지 않는다
  await p.click('[data-del="'+target+'"]'); await p.waitForTimeout(300);
  console.log('C 한 번 누른 뒤 버튼:', await p.$eval('[data-del="'+target+'"]', e=>e.textContent.trim()+' / '+e.title));
  console.log('   토스트:', await p.$eval('#toast', e=>e.textContent.trim()));
  console.log('   목록 그대로:', await list());

  // 두 번째로 누르면 지워진다
  await p.click('[data-del="'+target+'"]'); await p.waitForTimeout(600);
  console.log('D 지운 뒤 목록:', await list());
  console.log('   토스트:', await p.$eval('#toast', e=>e.textContent.trim()));
  console.log('   큐:', await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).queue.length));
  console.log('   IDB 영상 남았나(바로):', await p.evaluate(id=>new Promise(res=>{const r=indexedDB.open('igeodat');r.onsuccess=()=>{const db=r.result;const g=db.transaction('blobs').objectStore('blobs').get('vid:'+id);g.onsuccess=()=>res(!!g.result);g.onerror=()=>res('err')}}), target));

  // 3초 지나면 '정말?' 상태가 저절로 풀린다
  const t2=(await p.$$eval('[data-del]', es=>es.map(e=>e.dataset.del)))[0];
  await p.click('[data-del="'+t2+'"]'); await p.waitForTimeout(300);
  console.log('E 누름:', await p.$eval('[data-del="'+t2+'"]', e=>e.textContent.trim()));
  await p.waitForTimeout(3200);
  console.log('   3초 뒤 되돌아옴:', await p.$eval('[data-del="'+t2+'"]', e=>e.textContent.trim()));
  await p.click('[data-del="'+t2+'"]'); await p.waitForTimeout(200);
  await p.waitForTimeout(3400);
  console.log('   그 뒤 목록(안 지워져야 함):', await list());

  // 보고 있는 영상을 지우면 플레이어도 정리돼야 한다
  const t3=(await p.$$eval('[data-del]', es=>es.map(e=>e.dataset.del)))[0];
  await p.click('[data-open="'+t3+'"]'); await p.waitForTimeout(600);
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await p.click('[data-del="'+t3+'"]'); await p.waitForTimeout(200);
  await p.click('[data-del="'+t3+'"]'); await p.waitForTimeout(600);
  console.log('F 보던 영상 지운 뒤:', await list(), 'view=', await p.evaluate(()=>document.body.dataset.view));

  console.log('G scrollW', await p.evaluate(()=>document.documentElement.scrollWidth), 'client', await p.evaluate(()=>document.documentElement.clientWidth));
  await p.screenshot({path:SHOT+'del_lib.png', clip:{x:0,y:200,width:390,height:460}});
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
