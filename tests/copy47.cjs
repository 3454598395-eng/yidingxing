'use strict';
// Disposable origins, no access to an existing store or external network.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 try{
  async function open(data='',has=false){
   const p=await browser.newPage({locale:'zh-CN',viewport:{width:390,height:844},reducedMotion:'reduce'});
   p.setDefaultTimeout(9500);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('dialog',d=>d.accept());
   const url='https://offline.invalid/test';
   await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html; charset=utf-8',path:path.resolve(process.env.APP||'index.html')}):r.abort());
   await p.addInitScript(({data,has})=>{
    window.disk={data,has,pieces:0,saves:0,off:false};
    window.YdxAndroid={
     storage40(op){if(op==='saved')disk.has=true;return disk.has?'1':'0'},
     studyCopy47(op,arg){
       switch(op){
        case 'status':return disk.off?'off':disk.data?'1800000000000':'0';
        case 'cancel':disk.tmp='';return 'ok';
        case 'clear':disk.data='';return 'ok';
        case 'disable':disk.data='';disk.off=true;return 'ok';
        case 'enable':disk.off=false;return 'ok';
        case 'begin':disk.size=+arg;disk.tmp='';disk.pieces=0;return 'ok';
        case 'append':if(disk.fail&&disk.pieces>0)return 'error';disk.pieces++;disk.tmp+=atob(arg);return 'ok';
        case 'finish':if(disk.tmp.length!==disk.size)return 'error';disk.data=btoa(disk.tmp);disk.saves++;return 'ok';
        case 'open':disk.i=0;return String(atob(disk.data).length);
        case 'next':const from=disk.i;disk.i+=98304;return btoa(atob(disk.data).slice(from,disk.i));
       }
       return 'error';
     }
    };
   },{data,has});
   await p.goto(url);
   return p;
  }
  const a=await open();
  await a.waitForSelector('main .dream-home');
  await a.evaluate(()=>{
    demo();state.testPriv='SKIP_ME_PRIVATE_SECRET';state.campusCache='NOT_FOR_FILES';
    b.name='大段测试';Q[0].note='多段'.repeat(23000);save();
    start('整卷自测',0,Q.slice(0,2));jump(1);pick('A');pick('C');
  });
  await a.locator('button.flag46').click();
  await a.evaluate("render('首页')");
  await a.waitForFunction('disk.saves>0');
  assert(await a.evaluate('disk.pieces>1'));
  const good=await a.evaluate('disk.data');
  const raw=Buffer.from(good,'base64');
  assert(!raw.includes('SKIP_ME_PRIVATE_SECRET')&&!raw.includes('NOT_FOR_FILES'));
  assert(raw.includes('大段测试'));
  console.log('PASS independent copy uses scoped light file, multi-part save, no private test fields');
  await a.evaluate("disk.fail=true;Q[1].note='打断写入';save();Backup30.open()");
  await a.waitForFunction("document.querySelector('#copy47')?.textContent.includes('读写失败')");
  assert.equal(await a.evaluate('disk.data'),good);
  console.log('PASS aborted multi-part update preserves last copy');
  await a.evaluate("StudyCopy47.manage();StudyCopy47.toggle(false);save()");
  await a.waitForTimeout(1150);
  assert(await a.evaluate('disk.off&&!disk.data&&b.draft30.res[1].review40&&b.rows.length===6'));
  await a.evaluate("disk.fail=false;StudyCopy47.toggle(true)");
  await a.waitForFunction('disk.data.length>0');
  console.log('PASS disable removes the archive and prevents recreation, enable works');
  await a.close();
  const b=await open(good,true);
  await b.getByRole('button',{name:'核对独立恢复副本'}).click();
  await b.locator('#bkReview').waitFor();
  assert(await b.evaluate("!state.banks.length&&$('bkReview').innerText.includes('1 组练习草稿')&&$('bkReview').innerText.includes('仅学习数据')"));
  await b.getByRole('button',{name:'先不恢复'}).click();
  assert(await b.evaluate("!state.banks.length&&disk.saves===0&&!$('bkReview')"));
  assert.equal(await b.evaluate('disk.data'),good);
  await b.getByRole('button',{name:/独立恢复副本/}).click();
  await b.getByRole('button',{name:'预览恢复副本'}).click();
  await b.locator('#bkReview').waitFor();
  assert(await b.evaluate("!state.banks.length&&disk.saves===0"));
  console.log('PASS cancel without applying, reopen from backup center, original copy intact');
  await b.getByRole('button',{name:'确认替换并恢复'}).click();
  await b.waitForFunction('b?.draft30&&b.name==="大段测试"&&!$("bkReview")');
  assert(await b.evaluate("b.draft30.res[1].v==='AC'&&b.draft30.res[1].review40&&!b.draft30.res[1].done"));
  console.log('PASS lost database with native copy, verified preview first, explicit restore, AC and review flag');
  await b.close();
  raw[raw.length-1]^=1;
  const c=await open(raw.toString('base64'),true);
  await c.getByRole('button',{name:'核对独立恢复副本'}).click();
  await c.waitForFunction("$('copy47')&&$('msg').textContent");
  assert(await c.evaluate("!state.banks.length&&!$('bkReview')&&!disk.saves"));
  console.log('PASS damaged archive cannot be confirmed, no writes to empty profile');
  await c.close();
  const d=await open();
  d.setDefaultTimeout(20000);
  await d.waitForSelector('main .dream-home');
  await d.evaluate(()=>{
   demo();b.name='大题库样例';
   const first=Q[0];
   for(let i=Q.length;i<5001;i++)Q.push({...first,id:'bulk'+i});
   save();Backup30.open();
  });
  await d.waitForFunction("document.querySelector('#copy47')?.innerText.includes('5,000')");
  assert.equal(await d.evaluate('disk.saves'),0);
  await d.getByRole('button',{name:/独立恢复副本/}).click();
  await d.getByRole('button',{name:'立即更新'}).click();
  await d.waitForFunction("disk.saves===1&&document.getElementById('copy47status')?.textContent.includes('已更新')");
  await d.getByRole('button',{name:'预览恢复副本'}).click();
  await d.waitForSelector('#bkReview');
  assert.equal(await d.evaluate('Backup30.current().study.banks[0].rows.length'),5001);
  console.log('PASS 5001 questions wait for manual save and reopen the complete preview');
  await d.close();
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});

