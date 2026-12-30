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
 const turn=async v=>{await tap('整卷自测');await tap('开始自测');await option(v);await tap('下一题');await tap('下一题');await tap('检查并交卷');await tap('确认交卷');await p.waitForSelector('#paper34');};
 await turn('21:30');await ok("state.log.length===1&&!Q[1].r&&!Q[2].r&&Q[0].r.wrong===1");
 await ok("state.papers40[0].items.map(v=>v.status).join(',')==='答错,未答,未答'");
 await shot('exam');await tap('完成');await shot('home');
 await ok("!document.querySelector('.s30-finish')?.innerText.includes('目标已完成')");
 await tap('想做什么');const query=async q=>{await p.fill('#command',q);await p.locator('#command').press('Enter');await p.waitForTimeout(260)};
 await query('把所有题库的错题打乱做 10 道');await ok("$('intent').innerText.includes('匹配 1 题')&&!$('intent').innerText.includes('含「打乱」')");await shot('search');
 await query('先复习 10 分钟错题，再做 5 道新题');await ok("$('intent').innerText.includes('开始这组练习')");await shot('plan');await tap('关闭');
 await turn('21:15');await tap('完成');await p.reload();await p.waitForFunction('db&&Q.length');
 await ok("state.log.length===2&&rate(state.log)==='50%'&&state.papers40.length===2");
 await ok("Find.parse('错题，排除没做过的').rows.length===1&&Find.parse('这次考试我没做的题').rows.length===2");
 await e("Q[0].stem='后来修改的文字';save();Papers40.show(1)");
 await ok("!$('overlay').innerText.includes('后来修改')");await shot('archive');await e('Papers40.retry(1)');await tap(/21:15/);
 p.on('dialog',d=>d.accept());await tap('提交重练');await ok("state.papers40.length===3&&state.papers40[0].items[0].r.ok&&state.log.length===2");
 await tap('关闭');await ok("(async()=>{const d=await Migrate30.collect(false);return d.study.papers40?.length===3})()");
 await e("render('首页');demo()");await tap('整卷自测');await tap('开始自测');await option('心脏');
 await tap('交卷');await tap('确认交卷');await p.waitForSelector('#paper34');await tap('未答 5');
 await tap('完成');await p.reload();await p.waitForFunction('db&&state.papers40?.length===4');await e('Papers40.show(0)');
 await tap('未答 5');await ok("document.querySelectorAll('#overlay details').length===5");
 await tap('待核对 2');await ok("document.querySelectorAll('#overlay details').length===2 && $('overlay').innerText.includes('待核对 · 未答')");
 assert.deepEqual(errors,[]);console.log('PASS overlapping blanks and unverified items before and after relaunch');
 console.log('PASS distinct blanks, revised grades, shuffle and exclusion, segmented commands, persistence, snapshot and retry, local backup');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
