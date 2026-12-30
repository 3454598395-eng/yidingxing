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
 await p.evaluate('Opening.close()');await tap('刷题');await tap('导入题库');await p.setInputFiles('#file',path.resolve('tests/选项辨析.json'));await tap(/^识别并预览/);await tap('确认入库');await p.locator('#bankName34').waitFor();await tap('保存名称');
 await e("Opening.close();state.appearance={...state.appearance,name:'世豪'};save()");
 for(let [area,n] of [['首页','daily'],['题库','library'],['整理中心','desk'],['复习','review'],['设置','settings'],['我的','profile']]){
   await e(`render('${area}')`);await p.waitForTimeout(280);await shot(n);
   await ok('document.documentElement.scrollWidth<=innerWidth+2');
 }
 await e("Backup30.open()");await shot('vault');await tap('关闭');
 await e("render('首页');Grove35.open()");await tap('青竹');await shot('locked');await ok("$('g35Start').textContent.includes('还需')");
 await tap('杏花');await tap('选项');await p.locator('.sounds40 summary').tap();await p.locator('.sounds40 input').first().fill('22');await tap('试听 10 秒');await shot('sounds');await tap('全部静音');await ok('!state.sound40.length');
 await e("dismiss();let t=Date.now()-12*86400000;state.grove35=Array.from({length:12},(_,i)=>{let a=t+86400000*i;return GroveModel.finish(GroveModel.start({...GroveModel.standard,kind:i},a),a+1500000)});Grove35.open()");
 await tap('青竹');await ok("!$('g35Start').textContent.includes('还需')");await shot('bamboo');await tap('我的杏林');await tap('年');await shot('newtrees');
 await e("dismiss();render('首页');start('练习',0,[Q[0]])");await option('21:30');await tap('提交答案');await tap('返回');
 await p.emulateMedia({colorScheme:'dark'});await e('state.reading={...state.reading,theme:"dark"};Flow.style();render("首页")');await shot('night');
 await e("Year30.open(new Date().getFullYear())");await shot('year');await tap('关闭');
 await e("render('我的')");await shot('profile-dark');
 assert.deepEqual(errors,[]);console.log('PASS navigation, trial trees and real unlock logic with synthetic history, local audio mixer and mute, dark appearance, annual history');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
