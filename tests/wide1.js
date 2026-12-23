const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const LONG='드라이버 비거리 20m 늘리는 백스윙 톱 포지션 완전정복 | 레슨프로가 알려주는 체중이동과 하체리드의 모든것 #골프레슨 #드라이버 #비거리';
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2},loadModule(){},unloadModule(){},getOption(m,k){return k==="tracklist"?[{languageCode:"ko",displayName:"한국어(자동 생성)"}]:null},setOption(){}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844}});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  await ctx.route('**/oembed*', r=>r.fulfill({contentType:'application/json',body:JSON.stringify({title:LONG})}));
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  const scan=async(tag)=>{
    const r=await p.evaluate(()=>{
      const W=document.documentElement.clientWidth;
      const out=[];
      document.querySelectorAll('body *').forEach(function(el){
        const b=el.getBoundingClientRect();
        if(b.width>0 && b.right>W+1) out.push({
          sel: el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/).join('.'):''),
          right: Math.round(b.right), w: Math.round(b.width),
          txt: (el.textContent||'').trim().slice(0,30)
        });
      });
      return {W, scrollW: document.documentElement.scrollWidth, bodyScrollW: document.body.scrollWidth, over: out.slice(0,8)};
    });
    console.log(tag, 'clientW', r.W, 'scrollW', r.scrollW, 'bodyScrollW', r.bodyScrollW);
    r.over.forEach(o=>console.log('   넘침:', o.sel, 'right='+o.right, 'w='+o.w, JSON.stringify(o.txt)));
  };
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(500);
  await oc(p); await p.fill('#inUrl','https://youtu.be/dQw4w9WgXcQ'); await p.click('#btnAdd'); await p.waitForTimeout(1200);
  await scan('A 재생화면(긴 제목):');
  for(const k of ['bm','note','info','my']){ await p.click(`[data-ptab="${k}"]`); await p.waitForTimeout(250); await scan('B ptab='+k+':'); }
  await p.click('[data-ptab="play"]'); await p.waitForTimeout(200);
  await p.click('#btnCC'); await p.waitForTimeout(1200); await scan('C 자막 켠 뒤:');
  await p.click('#btnBack'); await p.waitForTimeout(600); await scan('D 보관함:');
  await oc(p); await p.setInputFiles('#localFile', D+'clip_v.mp4'); await p.waitForTimeout(2300); await scan('E 폰 영상:');
  console.log('ERRS',JSON.stringify(errs.slice(0,4)));
  await b.close();
})();
