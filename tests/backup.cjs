// Standalone browser tests. No real keys, network requests, or writes to a user profile.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../web');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:375,height:812},acceptDownloads:true});
    page.setDefaultTimeout(4000);
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.route(/^https?:/,r=>r.abort());
    const run=src=>page.evaluate(src);
    async function boot(){
      await page.goto(pathToFileURL(path.join(root,'../index.html')).href);
      await page.waitForFunction('db && document.querySelector("main").innerHTML.length');
      await run('Opening.close()');
    }
    await boot();
    await run(`demo();demo();state.i=1;
      state.url='https://example.invalid/config';state.model='testmodelprivate';key='session-secret';
      const item=state.banks[0].rows[0];
      item.star=true;item.note='错题笔记';item.flagReview=true;
      item.r=C.review(C.review(null,false),true);
      item.original={ans:'B',exp:'原始解析',problem:'需核对'};
      item.source='手动编辑';item.r.token='review-private';item.apiKey='nested-secret';
      state.banks[0].pos=2;
      state.log.push({id:item.id,day:C.day(),ok:false});
      state.banks[0].rows[1].images=['data:image/png;base64,iVBORw0KGgo='];
      save();render('设置')`);
    await page.locator('#legacySettings summary').click();
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByText('导出 JSON 备份',{exact:true}).click()]);
    assert.match(download.suggestedFilename(),/\.json$/);
    const raw=fs.readFileSync(await download.path(),'utf8'),blob=JSON.parse(raw);
    assert.doesNotMatch(raw,/testmodelprivate|session-secret|example.invalid|nested-secret|review-private/);
    assert.equal(blob.version,'2.0');assert.equal(blob.banks.length,2);
    const legacy=structuredClone(blob);
    delete legacy.format;delete legacy.version;
    Object.assign(legacy,{key:'bad',url:'https://bad.invalid',model:'bad'});
    legacy.banks[0].rows[0].original.token='bad';
    await page.fill('#bak',JSON.stringify(legacy));
    page.once('dialog',d=>d.dismiss());
    await run('recover()');assert.equal(await run('state.banks.length'),2);
    page.once('dialog',d=>d.accept());await run('recover()');
    assert.equal(await run('state.banks.length'),4);
    assert.equal(await run("key==='session-secret'&&state.url==='https://example.invalid/config'&&state.model==='testmodelprivate'&&state.i===1"),true);
    const restored=await run('state.banks[2]'),q=restored.rows[0];
    assert.notEqual(q.id,blob.banks[0].rows[0].id);
    assert.deepEqual(q.original,blob.banks[0].rows[0].original);
    assert.equal(q.star&&q.flagReview,true);assert.equal(q.note,'错题笔记');assert.equal(q.ans,'A');
    assert.equal(restored.pos,2);assert.deepEqual(q.r,blob.banks[0].rows[0].r);
    assert.deepEqual(restored.rows[1].images,blob.banks[0].rows[1].images);
    assert.equal(await run('state.log[1].id'),q.id);
    await run("render('设置')");
    await page.setInputFiles('#restore',{name:'备份.json',mimeType:'application/json',buffer:Buffer.from(raw)});
    page.once('dialog',d=>d.accept());await run('recover()');
    await page.reload();await boot();
    assert.equal(await run('state.banks.length'),6);assert.equal(await run('state.log.length'),3);
    assert.equal(await run('key'),'');
    const bad=await run(`(()=>{
      const failures=[];
      for(const change of [
        x=>x.i=99,x=>x.banks[0].pos=-1,x=>x.log[0].day='2026-02-31',
        x=>x.banks[0].rows[0].r.stage=7,x=>x.banks[0].rows[0].r.wrong=-1,
        x=>x.banks[0].rows[0].images=['https://example.invalid/1.png'],
        x=>x.banks[0].rows[0].ans='Z',x=>x.banks[0].rows[0].flagReview='yes',
        x=>x.banks[0].rows[1].id=x.banks[0].rows[0].id,
        x=>x.banks[0].rows[0].original.exp={key:'test'}
      ]){
        const x=JSON.parse(backupText());change(x);
        try{YdxBackup.parse(JSON.stringify(x));failures.push(String(change))}catch{}
      }
      return failures;
    })()`);assert.deepEqual(bad,[]);
    await run(`render('设置');
      window.webkit={messageHandlers:{ydxBackup:{postMessage:x=>window.iosJson=x}}};exportBackup();
      delete window.webkit;window.YdxAndroid={saveBackup:x=>window.androidJson=x};exportBackup();
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw Error()}}})`);
    assert.equal(await run('iosJson===backupText()&&androidJson===iosJson'),true);
    await run('copyBackup()');
    assert.equal(await run("!$('copyFallback').hidden&&$('copyFallback').selectionEnd===backupText().length"),true);
    assert.deepEqual(errors,[]);
    console.log('备份测试通过 · 浏览器下载、剪贴板失败回退、旧版粘贴、新版文件、取消、重载持久化、ID 映射、密钥隔离、越界拒绝、原生桥模拟。');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
