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
 await tap('导入题库');await p.setInputFiles('#file',path.resolve('tests/选项辨析.json'));await tap(/^识别并预览/);await tap('确认入库');await p.locator('#bankName34').waitFor();await tap('保存名称');
 await tap('练习方式');await tap(/边做边学/);await tap('开始这一组');await ok("session.mode==='边做边学'&&document.querySelector('.prompt40')");
 await option('21:30');await tap('提交答案');await ok("session.res[0].done&&document.querySelector('.q-feedback')");await shot('learn');await tap('返回');
 await e("Q[0].kind='short';Q[0].opts=[];Q[0].ans='要点甲；要点乙；要点丙';start('自评',0,[Q[0]])");
 await tap('逐点背诵');await p.locator('#overlay summary').first().tap();await p.locator('#overlay input').first().check();await tap('随机抽查');
 await ok("document.querySelectorAll('#overlay summary').length===2&&Migrate30.study(state).recall40[Q[0].id].done[0]===0");
 await shot('recall');await tap('关闭');await tap('手写草稿');await ok("!!$('pad40')");await tap('返回作答');await tap('逐点背诵');await tap('对照全部并自评');await tap('已答对');
 await ok("state.log.length===2&&session.res[0].ok");await tap('返回');
 await e("start('整卷自测',0,[Q[0]])");await ok("!document.querySelector('main').innerText.includes('背诵')&&!document.querySelector('main').innerText.includes('要点甲')");
 await e('Cards32.show()');await tap('标记本题待复查');await ok('session.res[0].review40');await tap('关闭');await e('Practice30.leave()');
 await p.reload();await p.waitForFunction("db&&b?.draft30?.res[0]?.review40");
 assert.deepEqual(errors,[]);console.log('PASS local study group, partial recall, self rating, hidden exam answers, flagged question after restart');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
