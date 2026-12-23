const { chromium } = require('playwright');
const oc=async p=>{ try{ if(await p.locator('#catchModal').isVisible()) return; if(await p.locator('#btnCatch').isVisible()) await p.click('#btnCatch'); }catch(e){} };

const D=require('path').join(__dirname,'fixtures')+require('path').sep;
const SHOT=(()=>{const p=require('path').join(__dirname,'out');require('fs').mkdirSync(p,{recursive:true});return p+require('path').sep;})();
const YTSTUB='window.YT={Player:function(el,o){this.t=0;const s=this;setTimeout(()=>o.events&&o.events.onReady&&o.events.onReady({target:s}),10);return this},PlayerState:{PLAYING:1,PAUSED:2,ENDED:0}};YT.Player.prototype={destroy(){},playVideo(){},pauseVideo(){},seekTo(t){this.t=t},getCurrentTime(){return this.t||0},getDuration(){return 212},setPlaybackRate(){},getPlayerState(){return 2}};if(window.onYouTubeIframeAPIReady)window.onYouTubeIframeAPIReady();';
(async()=>{
  const b=await chromium.launch({args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,permissions:['clipboard-read','clipboard-write']});
  await ctx.route('**/iframe_api*', r=>r.fulfill({contentType:'application/javascript',body:YTSTUB}));
  await ctx.route('**i.ytimg.com/**', r=>r.abort());
  let oembedHits=0;
  await ctx.route('**/oembed*', r=>{ oembedHits++; r.fulfill({contentType:'application/json',body:JSON.stringify({title:'백스윙 톱에서 왼팔 펴는 법 | 김프로 레슨'})}); });
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.goto('http://127.0.0.1:8099/index.html'); await p.waitForTimeout(600);

  console.log('inTitle gone:', await p.locator('#inTitle').count()===0);
  console.log('placeholder:', JSON.stringify(await p.locator('#inUrl').getAttribute('placeholder')));
  await oc(p);
  console.log('paste btn:', await p.locator('#btnPaste').isVisible());
  await p.screenshot({path:SHOT+'catch_card.png', clip:{x:0,y:0,width:390,height:420}});

  // clipboard paste
  await p.evaluate(()=>navigator.clipboard.writeText('https://youtu.be/dQw4w9WgXcQ?t=42'));
  await p.click('#btnPaste'); await p.waitForTimeout(400);
  console.log('after paste, inUrl =', JSON.stringify(await p.inputValue('#inUrl')));
  console.log('toast =', JSON.stringify((await p.locator('.toast').textContent()).trim()));

  await oc(p); await p.fill('#inPoint','임팩트에서 왼손목 펴지 말 것');
  await p.click('#btnAdd'); await p.waitForTimeout(300);
  const prov=await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids[0].title);
  await p.waitForTimeout(900);
  const fin=await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids[0]);
  console.log('provisional title:', JSON.stringify(prov));
  console.log('after oembed  :', JSON.stringify(fin.title), '| point:', JSON.stringify(fin.point), '| start:', fin.start);
  console.log('oembed hits:', oembedHits);
  console.log('header title shows:', JSON.stringify(await p.locator('.phead .ttl').textContent()));
  await p.click('[data-ptab="info"]'); await p.waitForTimeout(300);
  console.log('memo title field:', JSON.stringify(await p.inputValue('#titleEdit')));

  // oembed failure -> keeps the 핵심 한 줄
  await ctx.unroute('**/oembed*');
  await ctx.route('**/oembed*', r=>r.abort());
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await oc(p); await p.fill('#inUrl','https://www.youtube.com/shorts/abcdefghijk');
  await oc(p); await p.fill('#inPoint','다운스윙 체중이동');
  await p.click('#btnAdd'); await p.waitForTimeout(1200);
  console.log('oembed failed ->', JSON.stringify(await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.find(v=>v.vid==='abcdefghijk').title)));

  // no point, no title
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await oc(p); await p.fill('#inUrl','https://youtu.be/zzzzzzzzzzz');
  await p.click('#btnAdd'); await p.waitForTimeout(1000);
  console.log('no point ->', JSON.stringify(await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.find(v=>v.vid==='zzzzzzzzzzz').title)));

  // local video still names itself from the file
  await p.click('#btnBack'); await p.waitForTimeout(300);
  await oc(p); await p.setInputFiles('#localFile', D+'clip_h.mp4'); await p.waitForTimeout(2300);
  console.log('local title ->', JSON.stringify(await p.evaluate(()=>JSON.parse(localStorage.getItem('igeodat.v1')).vids.find(v=>v.src==='local').title)));
  console.log('ERRS',JSON.stringify(errs.slice(0,5)));
  await b.close();
})();
