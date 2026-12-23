const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };
const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(){return null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';

/* 가짜 Firestore — 한 기기가 올린 걸 다른 기기가 받아 가는지 보려고,
   저장소를 localStorage 에 둬서 새로고침해도 남게 한다. */
const FAKE = `
window.__dev = window.__dev || "A";
function FS(){ try{ return JSON.parse(localStorage.getItem("__fake_fs")||"{}"); }catch(e){ return {}; } }
function FSW(o){ localStorage.setItem("__fake_fs", JSON.stringify(o)); }
window.__fsDump = ()=>FS();
window.fbLoad = async function(){
  const m = {
    initializeApp: ()=>({}),
    getAuth: ()=>{ const a={currentUser:null}; return a; },
    getFirestore: ()=>({}),
    signInAnonymously: async (auth)=>{
      let uid=localStorage.getItem("__fake_uid");
      if(!uid){ uid = "uid_"+window.__dev; localStorage.setItem("__fake_uid", uid); }
      auth.currentUser={uid:uid, email:null};
      return {user:auth.currentUser};
    },
    doc: (db,...p)=>({path:p.join("/")}),
    collection: (db,...p)=>({path:p.join("/")}),
    query: (c,...cons)=>({path:c.path, cons:cons}),
    where: (f,op,v)=>({f:f,op:op,v:v}),
    getDoc: async (ref)=>{ const d=FS()[ref.path]; return { exists:()=>!!d, data:()=>d }; },
    getDocs: async (q)=>{
      const all=FS(); const out=[];
      Object.keys(all).forEach(k=>{
        if(k.indexOf(q.path+"/")!==0) return;
        const rest=k.slice(q.path.length+1);
        if(rest.indexOf("/")>=0) return;
        const d=all[k];
        const ok=q.cons.every(c=> c.op===">" ? String(d[c.f]||"")>String(c.v) : true);
        if(ok) out.push({id:rest, data:()=>d});
      });
      window.__reads=(window.__reads||0)+out.length;
      return { forEach:(cb)=>out.forEach(cb), size:out.length };
    },
    writeBatch: ()=>{ const ops=[]; return {
      set:(ref,data)=>ops.push([ref.path,data]),
      commit: async ()=>{ const all=FS(); ops.forEach(([k,v])=>{ all[k]=JSON.parse(JSON.stringify(v)); }); FSW(all);
                          window.__writes=(window.__writes||0)+ops.length; }
    };},
    GoogleAuthProvider: function(){}, linkWithPopup: async()=>({user:{email:"me@example.com"}}),
    signInWithPopup: async()=>({user:{uid:"uid_G", email:"me@example.com"}}), signOut: async()=>{},
    onAuthStateChanged: ()=>{}
  };
  return { m:m, app:{}, auth:m.getAuth(), db:{} };
};`;

(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.abort());
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const list=()=>p.$$eval('.vcard[data-open] .t', es=>es.map(e=>e.textContent.trim()));
  const installFake=()=>p.evaluate(FAKE);
  const sync=()=>p.evaluate(()=>window.syncNow(false));
  const addYT=async(u,t)=>{ await oc(p); await p.fill('#inUrl',u); await p.fill('#inPoint',t);
                            await p.click('#btnAdd'); await p.waitForTimeout(500); await p.click('#btnBack'); await p.waitForTimeout(250); };
  /* 기기를 바꾼다: 앱 데이터만 지우고 가짜 서버는 남긴다 */
  const becomeDevice=async(name)=>{
    await p.evaluate(n=>{ const fs=localStorage.getItem("__fake_fs"); localStorage.clear();
      if(fs) localStorage.setItem("__fake_fs",fs); localStorage.setItem("__fake_uid","uid_shared"); }, name);
    await p.reload(); await p.waitForTimeout(700); await installFake();
  };

  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  await installFake();
  await p.evaluate(()=>localStorage.setItem("__fake_uid","uid_shared"));

  // ── A 기기
  await addYT('https://youtu.be/aaaaaaaaaaa','가 등기부 떼기');
  await addYT('https://youtu.be/bbbbbbbbbbb','나 수도꼭지 교체');
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2500); await p.click('#btnBack'); await p.waitForTimeout(400);
  console.log('A1 담은 목록:', await list());
  console.log('   동기화 켜기 전 SY.on:', await p.evaluate(()=>SY.on));

  await p.click('[data-go="backup"]'); await p.waitForTimeout(400);
  console.log('A2 백업탭 동기화 카드:', await p.locator('#syncBody').isVisible(), '| 버튼:', await p.$$eval('#syncBody button', es=>es.map(e=>e.textContent.trim())));
  await p.click('#btnSyncOn'); await p.waitForTimeout(1200);
  console.log('A3 켠 뒤:', await p.$eval('#syncBody p', e=>e.textContent.trim().slice(0,40)), '| 토스트:', await p.$eval('#toast',e=>e.textContent.trim()));
  let dump=await p.evaluate(()=>window.__fsDump());
  console.log('A4 서버에 올라간 문서:', Object.keys(dump).sort());
  console.log('   폰 영상은 안 올라갔나:', !Object.keys(dump).some(k=>{const d=dump[k]; return d && d.src==="local";}));
  console.log('   유튜브 문서 내용 확인:', Object.keys(dump).filter(k=>k.indexOf('/videos/')>0).map(k=>dump[k].point).sort());

  // ── B 기기 (같은 계정)
  await becomeDevice('B');
  console.log('B1 새 기기 목록(비어야 함):', await list(), '| SY.on:', await p.evaluate(()=>SY.on));
  await p.click('[data-go="backup"]'); await p.waitForTimeout(300);
  await p.click('#btnSyncOn'); await p.waitForTimeout(1500);
  await p.click('[data-go="lib"]'); await p.waitForTimeout(400);
  console.log('B2 받아온 목록:', await list(), '(폰 영상 clip_h 는 없어야 정상)');

  // B 에서 하나 고치고, 하나 지우고, 새로 담는다
  const ids=await p.$$eval('[data-del]', es=>es.map(e=>e.dataset.del));
  await p.click('[data-open="'+ids[0]+'"]'); await p.waitForTimeout(500);
  await p.click('[data-ptab="info"]'); await p.waitForTimeout(300);
  await p.fill('#pointEdit','나 수도꼭지 교체 — B에서 고침'); await p.waitForTimeout(300);
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await p.click('[data-del="'+ids[1]+'"]'); await p.waitForTimeout(200);
  await p.click('[data-del="'+ids[1]+'"]'); await p.waitForTimeout(400);
  await addYT('https://youtu.be/ccccccccccc','다 B에서 새로 담음');
  await p.evaluate(()=>window.syncNow(true)); await p.waitForTimeout(1200);
  console.log('B3 B 목록:', await list());
  dump=await p.evaluate(()=>window.__fsDump());
  console.log('   묘비 문서:', Object.keys(dump).filter(k=>dump[k] && dump[k].deleted).length, '개');

  // ── 다시 A 기기로 (A 의 데이터는 남아 있는 상태를 흉내내기 어려우니 새 기기 C 로 전체 수신 확인)
  await becomeDevice('C');
  await p.click('[data-go="backup"]'); await p.waitForTimeout(300);
  await p.click('#btnSyncOn'); await p.waitForTimeout(1500);
  await p.click('[data-go="lib"]'); await p.waitForTimeout(400);
  console.log('C1 새 기기가 받은 목록:', await list());
  console.log('   지운 것이 되살아나지 않았나:', !(await list()).some(t=>t.indexOf('등기부')>=0));
  console.log('   B 수정이 반영됐나:', await p.$$eval('.vcard[data-open] .pt', es=>es.map(e=>e.textContent.trim())));
  console.log('   카테고리:', await p.$$eval('#catChips .chip', es=>es.map(e=>e.textContent.trim())));

  // 두 번째 동기화는 읽기/쓰기가 거의 없어야 한다 (지문 비교가 먹히는지)
  await p.evaluate(()=>{ window.__writes=0; window.__reads=0; });
  await p.evaluate(()=>window.syncNow(true)); await p.waitForTimeout(900);
  console.log('C2 변경 없을 때 쓰기:', await p.evaluate(()=>window.__writes||0), '읽기:', await p.evaluate(()=>window.__reads||0));

  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
