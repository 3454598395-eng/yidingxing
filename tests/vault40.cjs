'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
const b=await chromium.launch({channel:'chrome'}),out='build/studio40';fs.mkdirSync(out,{recursive:true});
try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'zh-CN'});
 const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 await p.route(/^https?:/,r=>{errors.push('network');r.abort()});p.setDefaultTimeout(6000);
 const e=x=>p.evaluate(x),ok=async s=>assert(await e(s),s),tap=name=>p.getByRole('button',{name,exact:typeof name==='string'}).first().tap(),shot=async n=>{await p.waitForTimeout(260);await p.screenshot({path:out+'/'+n+'.png'})};
 const option=x=>p.locator('main .opt').filter({hasText:x}).tap();
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
 await tap('刷题');await tap('导入题库');await p.setInputFiles('#file',path.resolve('tests/选项辨析.json'));await tap(/^识别并预览/);await tap('确认入库');await p.locator('#bankName34').waitFor();await tap('保存名称');
 p.on('dialog',x=>x.accept());
 await e("Q[0].note='本地记录';save();Backup30.open();Vault40.pin()");await p.waitForSelector('#manual40 .v-item');
 await e("window.old40=Migrate30.study(state);old40.banks[0].rows[0].note='来自电脑';old40.log.push({id:Q[0].id,day:C.day(),at:Date.now(),ok:true});window.incoming40={study:old40,at:Date.now(),kind:'light'};Backup30.preview(incoming40)");
 await tap('选择内容或合并学习记录');await tap('合并全部题库与记录');await p.selectOption('#pick400','file');await shot('merge');
 await tap('确认合并');await p.waitForFunction('state.log.length===1');await ok("Q[0].note==='来自电脑'&&Q.length===3");
 await e("Backup30.preview(incoming40);Vault40.choose();Vault40.plan(-1)");await tap('确认合并');await p.waitForFunction("$('overlay').hidden");await ok("state.log.length===1");
 await e("Backup30.open();Vault40.view('manual')");await tap('选择内容或合并学习记录');await e("Vault40.bank(0)");await p.locator('#v40rows summary').first().tap();await tap('取回此题');await p.waitForFunction("Q[0].note==='本地记录'");await ok("state.log.length===1");
 await p.reload();await p.waitForFunction("db&&Q.length===3");await ok("state.log.length===1&&Q[0].note==='本地记录'");
 assert.deepEqual(errors,[]);console.log('PASS version pin, conflict choice, no duplicate after second merge, single-question recovery with history, relaunch');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
