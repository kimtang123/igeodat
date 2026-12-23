const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const list=()=>p.$$eval('.vcard[data-open] .t', es=>es.map(e=>e.textContent.trim()));
  const pts =()=>p.$$eval('.vcard[data-open] .pt', es=>es.map(e=>e.textContent.trim()));
  const addYT=async(u,t)=>{ await oc(p); await p.fill('#inUrl',u); await p.fill('#inPoint',t);
     await p.click('#btnAdd'); await p.waitForTimeout(600); await p.click('#btnBack'); await p.waitForTimeout(300); };

  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(600);
  await addYT('https://youtu.be/dQw4w9WgXcQ','등기부등본 인터넷으로 떼기');
  await addYT('https://www.youtube.com/shorts/abcdefghijk','세면대 팝업 분해');
  console.log('A1 담은 목록:', await list());

  await p.click('[data-go="backup"]'); await p.waitForTimeout(300);
  const t0=Date.now();
  await p.click('#btnSyncOn');
  await p.waitForFunction(()=>!/동기화 중/.test(document.querySelector('#syncBody p').textContent), null, {timeout:30000});
  console.log('A2 켜는 데 걸린 시간:', ((Date.now()-t0)/1000).toFixed(1)+'초');
  console.log('A3 카드:', await p.$eval('#syncBody p', e=>e.textContent.trim()));
  console.log('   토스트:', await p.$eval('#toast',e=>e.textContent.trim()));
  const uid=await p.evaluate(()=>SY.uid); console.log('   uid:', uid);
  console.log('   SDK 내려받음:', await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/vendor\/firebase/.test(r.name)).map(r=>Math.round(r.transferSize/1024)+'KB')));

  // 같은 계정, 앱 데이터만 날린 기기
  await p.evaluate(()=>{ localStorage.removeItem('igeodat.v1'); localStorage.removeItem('igeodat.sync'); });
  await p.reload(); await p.waitForTimeout(800);
  console.log('B1 비운 뒤 목록:', await list());
  await p.click('[data-go="backup"]'); await p.waitForTimeout(300);
  await p.click('#btnSyncOn');
  await p.waitForFunction(()=>!/동기화 중/.test(document.querySelector('#syncBody p').textContent), null, {timeout:30000});
  console.log('B2 같은 uid 인가:', (await p.evaluate(()=>SY.uid))===uid);
  await p.click('[data-go="lib"]'); await p.waitForTimeout(500);
  console.log('B3 서버에서 받아온 목록:', await list());
  console.log('   핵심 한 줄:', await pts());
  console.log('   카테고리 칩:', await p.$$eval('#catChips .chip', es=>es.map(e=>e.textContent.trim()).slice(0,3)));

  // 고치고 지우고 → 다시 비우고 받기
  const ids=await p.$$eval('[data-del]', es=>es.map(e=>e.dataset.del));
  await p.click('[data-del="'+ids[0]+'"]'); await p.waitForTimeout(150);
  await p.click('[data-del="'+ids[0]+'"]'); await p.waitForTimeout(400);
  await addYT('https://youtu.be/zzzzzzzzzzz','B에서 새로 담은 것');
  await p.evaluate(()=>window.syncNow(true)); await p.waitForTimeout(4000);
  console.log('C0 B 목록:', await list());
  await p.evaluate(()=>{ localStorage.removeItem('igeodat.v1'); localStorage.removeItem('igeodat.sync'); });
  await p.reload(); await p.waitForTimeout(800);
  await p.click('[data-go="backup"]'); await p.waitForTimeout(300);
  await p.click('#btnSyncOn');
  await p.waitForFunction(()=>!/동기화 중/.test(document.querySelector('#syncBody p').textContent), null, {timeout:30000});
  await p.click('[data-go="lib"]'); await p.waitForTimeout(500);
  console.log('C1 다시 받은 목록:', await list());
  console.log('   지운 게 안 살아났나:', !(await pts()).some(t=>t.indexOf('등기부')>=0));

  // 변화 없을 때 네트워크
  let n=0; const h=r=>{ if(/firestore|identitytoolkit/.test(r.url())) n++; }; p.on('request',h);
  await p.evaluate(()=>window.syncNow(true)); await p.waitForTimeout(3500);
  console.log('C2 바뀐 것 없을 때 서버 요청 수:', n);
  console.log('UID_FOR_CLEANUP', uid);
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
