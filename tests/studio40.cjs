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
 await e("render('题库')");await tap(/自由组卷/);await p.fill('#c40limit','2');await p.uncheck('#c40shuffle');await ok("$('submit40').textContent.includes('2 题')");await shot('compose');
 await tap('存为方案');await p.fill('#presetName40','小测');await tap('存为方案');await ok('state.builders40[0].limit===2');await p.locator('#submit40').tap();
 await ok('session.rows.length===2&&Modes34.paper(session)');await option('21:30');await tap('下一题');await tap('检查并交卷');await tap('确认交卷');await tap('完成');
 await e("render('我的')");await tap(/学习时间轴/);await ok("$('overlay').innerText.includes('答错')");await shot('timeline');await tap('关闭');
 await e("render('复习')");await tap(/易混清单/);await tap(/易混选项/);await ok("Insights40.model(Q)[0].tags.includes(7)&&!Insights40.model(Q)[0].tags.includes(1)");await shot('confusions');
 await tap(/复测前/);await ok("session.res[0].two");await tap('返回');
 await e("Compose40.open(0)");await p.getByText('选题偏好与避重复').tap();await p.check('#c40avoid');await ok("$('submit40').textContent.includes('1 题')");
 await p.selectOption('#c40mode','exam');await p.fill('#c40minutes','15');await p.locator('#submit40').tap();await ok("session.end&&session.options.minutes===15&&session.rows[0]===Q[2]");
 await ok('Migrate30.study(state).builders40[0].name==="小测"');
 console.log('PASS custom exam, presets, self-test, skip repeats, daily timeline, two-choice remediation, persisted presets');
 assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
