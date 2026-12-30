'use strict';
// Geometry companion to the real Android keyboard run. Use Chrome's viewport
// resize to check the Android-only sheet independently of any installed IME.
const assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'}),errors=[];
 try{
   for(const [width,height,ime] of [[320,610,335],[371,804,467],[393,852,470],[430,932,535],[844,390,228]]){
     const p=await br.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
     p.setDefaultTimeout(8000);
     p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
     await p.addInitScript(()=>{window.YdxAndroid={readText(){}}});
     await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);
     await p.waitForFunction('db&&document.querySelector("main.edition")');
     if(await p.locator('.xh-skip').isVisible())await p.locator('.xh-skip').tap();
     const tap=name=>p.getByRole('button',{name,exact:typeof name==='string'}).tap();
     await tap('导入题库');await p.setInputFiles('#file',path.resolve(__dirname,'选项辨析.json'));
     await tap(/^识别并预览/);await tap('确认入库');
     const field=p.locator('#bankName34');
     await p.waitForFunction("!!$('bankName34')&&document.activeElement===$('bankName34')");
     assert.deepEqual(await field.evaluate(x=>[x.selectionStart,x.selectionEnd]),[0,4]);
     const first=await field.boundingBox();
     await p.setViewportSize({width,height:ime});await p.waitForTimeout(130);
     const after=await field.boundingBox(),panel=p.locator('.m34-android-name');
     assert(await panel.evaluate(x=>x.clientWidth+1>=x.scrollWidth&&x.getBoundingClientRect().bottom<=innerHeight+1));
     assert(after.y>=0&&after.y+after.height<=ime+1);
     if(ime>=460)assert(Math.abs(first.y-after.y)<=1,'unexpected movement during keyboard resize');
     await field.fill('测试组');await tap('保存名称');
     await p.waitForFunction("b?.name==='测试组'&&$('overlay').hidden");
     await p.setViewportSize({width,height});await p.reload();
     await p.waitForFunction("db&&b?.name==='测试组'&&Q.length===3");
     console.log('PASS simulated Android resize',width,height,'to',ime,'visible field and scrollable actions, save and reload');
     await p.close();
   }
   assert.deepEqual(errors,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
