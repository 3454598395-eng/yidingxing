'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'}),errors=[];
 const out='build/backup30';fs.mkdirSync(out,{recursive:true});
 try{
   async function create(){
     const p=await browser.newPage({viewport:{width:393,height:812},isMobile:true,hasTouch:true,locale:'zh-CN',reducedMotion:'reduce'});
     p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.on('dialog',d=>d.accept());
     p.setDefaultTimeout(12000);
     await p.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
     await p.goto(pathToFileURL(path.resolve('index.html')).href);
     await p.waitForFunction("db&&document.querySelector('main.edition')");await p.evaluate("Opening.close()");
     return p;
   }
   const A=await create(),B=await create();
   const a=s=>A.evaluate(s),b=s=>B.evaluate(s);
   const shot=(p,n)=>p.screenshot({path:out+'/'+n+'.png'});
   const check=async f=>assert(await b(f),f);
   await a(`demo();state.url='https://local.invalid';state.keepKey=true;state.model='mock';state.appearance={token:'NEVER_TOKEN_IN_BACKUP'};key='NEVER_KEY_IN_BACKUP';b.references=[{title:'书名',unit:'章',pages:['第一段'],size:3}];b.name='A 的题库';Q[0].note='保留笔记';state.portfolio30=[{id:C.id(),type:'对照',body:'保留',title:'知识笔记',star:true}];start();pick('A');submit();start('专项',0,[Q[4]]);session.res[0].v='未提交';Practice30.change();render('资料');Shelf.add()`);
   await A.locator('#sFiles').setInputFiles({name:'样本.txt',mimeType:'text/plain',buffer:Buffer.from('资料正文。'.repeat(182000))});
   await A.locator('#sSave').click();await A.waitForFunction('document.querySelector("[data-book]")');
   await a(`Shelf.change(d=>{d.sections.push({id:'sub',parent:'textbook',name:'另一个分区'});Object.assign(d.docs[0],{section:'sub',pos:2,offset30:.26,marks:[2,1],notes30:[{n:2,text:'资料',note:'颜色',color:3}]})})`);
   await a('render("首页");Backup30.open()');await shot(A,'center');
   const full=path.resolve(out,'test-full.ydx'),delta=path.resolve(out,'test-delta.ydx'),light=path.resolve(out,'test-light.ydx');
   async function output(kind,password,target,base){
     await a(`Backup30.form('${kind}')`);
     if(base){await A.locator('#bkBase').setInputFiles(base);await A.locator('#bkBasePwd').fill('12345678')}
     await A.locator('#bkPwd').fill(password);await A.locator('#bkAgain').fill(password);
     const dl=A.waitForEvent('download');await A.locator('#bkForm .primary').click();await (await dl).saveAs(target);
   }
   await output('full','12345678',full);
   assert(!fs.readFileSync(full).includes(Buffer.from('保留笔记')));
   await a("Q[0].note='新笔记';save()");
   await output('delta','abcdefgh',delta,full);
   assert(fs.statSync(delta).size<fs.statSync(full).size/10,'incremental should reuse pages and originals');
   await output('light','',light);const raw=fs.readFileSync(light);
   for(const v of ['NEVER_KEY','NEVER_TOKEN','local.invalid','资料正文'])assert(!raw.includes(Buffer.from(v)));
   assert(raw.includes(Buffer.from('新笔记')));
   console.log('PASS encrypted export, differential reuse, plain light backup, credential exclusion',fs.statSync(full).size,fs.statSync(delta).size);
   await b("demo();state.url='https://device-b.invalid';key='private-b';b.name='B 原来';save();render('首页')");
   async function load(file,password,base,fail){
     await b('Backup30.form()');await B.locator('#bkFile').setInputFiles(file);await B.locator('#bkPwd').fill(password);
     if(base){
       await B.locator('#bkForm summary').click();await B.locator('#bkBase').setInputFiles(base);
       await B.locator('#bkBasePwd').fill('12345678');
     }
     await B.locator('#bkForm .primary').click();
     await B.waitForFunction("!!$('bkReview')||(!$('bkForm').querySelector('.primary').disabled&&$('bkStatus').textContent)");
     if(fail){assert.match(await b("$('bkStatus').textContent"),fail);await check("b.name==='B 原来'&&!$('bkReview')");return}
     if(!await b("!!$('bkReview')"))throw Error(await b("$('bkStatus').textContent"));
   }
   const commit=async()=>{await B.locator('#bkReview .primary').click();await B.waitForFunction("!$('bkReview')")};
   await load(full,'oops',null,/密码/);
   await load(delta,'abcdefgh',null,/完整备份/);
   const damaged=fs.readFileSync(full);damaged[damaged.length-17]^=76;
   await load({name:'broken.ydx',mimeType:'application/octet-stream',buffer:damaged},'12345678',null,/密码|损/);
   const edited=Buffer.from(raw);edited[edited.length-1]^=5;
   await load({name:'incomplete.ydx',mimeType:'application/octet-stream',buffer:edited},'',null,/损|校验/);
   await check("Shelf.get('main').then(v=>v.banks[0].name==='B 原来')");
   console.log('PASS wrong password, no base, corrupted sealed and plain files refuse to restore');
   await load(full,'12345678');await shot(B,'preview');await check("b.name==='B 原来'");
   await b(`window.originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(x,k){if(k==='materials-v1')throw Error('simulated write failure');return originalPut.apply(this,arguments)}; Backup30.commit()`);
   await check(`!$('bkStatus').textContent.includes('正在')&&b.name==='B 原来'`);
   await b('IDBObjectStore.prototype.put=originalPut');
   await check("Shelf.get('main').then(v=>v.banks[0].name==='B 原来')");
   await check("Shelf.get('materials-v1').then(v=>!v)");
   await commit();
   await check("b.name==='A 的题库'&&state.url==='https://device-b.invalid'&&key==='private-b'&&state.log.length===1&&Q[0].note==='保留笔记'&&b.references[0].pages[0]==='第一段'&&state.portfolio30[0].body==='保留'");
   await B.reload();await B.waitForFunction("db&&b?.name==='A 的题库'");
   await check("Shelf.get('materials-v1').then(s=>s.sections[0].parent==='textbook'&&s.docs[0].marks[0]===2&&s.docs[0].offset30===.26&&s.docs[0].notes30[0].note==='颜色')");
   await check("Shelf.get('materials-v1').then(async s=>(await (await Shelf.get('material:'+s.docs[0].id)).original.text())==='资料正文。'.repeat(182000))");
   await b('Practice30.resume(true)');await check("session.res[idx].v==='未提交'&&!session.res[idx].done");
   await b("render('首页');Backup30.open()");await b("Backup30.local('rollback')");await commit();
   await check("b.name==='B 原来'");await check("Shelf.get('materials-v1').then(x=>!x.docs.length)");
   console.log('PASS simulated transaction abort, retry, blob equality after reload, bookmark and draft recovery, restoration rollback');
   await load(delta,'abcdefgh',full);await commit();
   await check("b.name==='A 的题库'&&Q[0].note==='新笔记'");
   await b("Shelf.change(s=>s.docs[0].name='B 的书架')");
   await load(light,'');await commit();
   await check("Shelf.get('materials-v1').then(s=>s.docs[0].name==='B 的书架')");
   const security=await b(`(async()=>{
     const pack=await Migrate30.collect(true),reject=fn=>{try{fn();return false}catch{return true}};
     const noBanks=Migrate30.study({banks:[]}).banks.length===0;
     const wrongBase=await Archive30.read((await Archive30.write(Migrate30.encode(pack),'full')).archive);
     const full=await Archive30.read((await Archive30.write(Migrate30.encode(pack),'full','87654321')).archive,'87654321');
     const d=await Archive30.write(Migrate30.encode(pack),'delta','',full);
     let mismatch=false;try{await Archive30.read(d.archive,'',wrongBase)}catch(e){mismatch=e.message.includes('对应')||e.message.includes('配套')}
     pack.catalog.sections[0].parent='sub';
     pack.study.banks[0].rows[0].id="xyz')";
     return [noBanks,mismatch,reject(()=>Migrate30.catalog(pack.catalog)),reject(()=>Migrate30.study(pack.study))];
   })()`);
   assert.deepEqual(security,[true,true,true,true]);
   console.log('PASS exact base binding, cumulative delta, keep shelf on light restore, cycle and identifier checks');
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
