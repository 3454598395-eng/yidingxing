const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const dest=process.env.OUT||'build/walk';fs.mkdirSync(dest,{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
const p=await browser.newPage({viewport:{width:+process.env.W||390,height:+process.env.H||844},hasTouch:true,isMobile:true,locale:'zh-CN',colorScheme:process.env.DARK?'dark':'light',reducedMotion:'reduce',serviceWorkers:'block'});
p.setDefaultTimeout(8000);let errors=[];
p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('request');return r.abort()});
await p.goto(pathToFileURL(path.resolve(process.env.APP||'index.html')).href);await p.waitForSelector("main.edition");await p.evaluate(()=>Opening.close());
const run=async (key,cmd)=>{if(cmd)await p.evaluate(cmd);await p.evaluate("window.scrollTo(0,0);toast('')");await p.waitForTimeout(320);await p.screenshot({path:dest+'/'+key+'.png'});
console.log(key,await p.evaluate(()=>document.documentElement.scrollWidth+' '+[...document.querySelectorAll('main button,main input,main select,#overlay:not([hidden]) button')].filter(el=>el.clientWidth&&el.getBoundingClientRect().top<innerHeight&&(el.offsetWidth<44||el.offsetHeight<44)).slice(0,9).map(el=>[el.className.split(' ')[0],el.offsetWidth,el.offsetHeight].join('.')).join(' ')))};
await run('first');await run('welcome',"render('首页')");await run('home','demo()');for(const [k,cmd] of Object.entries({bank:'题库',review:'复习',files:'资料',learn:'学习',settings:'我的',ai:'整理中心',imp:'导入',school:'教务',cx:'学习通'}))await run(k,"render('"+cmd+"')");
await run('account',"render('教务');Campus41.manage('教务')");await run('chat',"dismiss();render('我的');Chat41.open()");await run('quiz',"dismiss();render('首页');start()");console.log('errors',errors);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
