// The fixture supplies a synthetic case. All pin, lab, expand and selection
// operations after setup go through the visible controls.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const dir='build/reading-flow30';fs.mkdirSync(dir,{recursive:true});
 const br=await chromium.launch({channel:'chrome'}),err=[];
 try{
  for(const [width,height] of [[390,844],[320,608],[844,390],[1024,768]]){
   const p=await br.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce',locale:'zh-CN'});
   p.on('pageerror',e=>err.push(e.message));await p.route(/^https?:/,r=>{err.push('outbound');r.abort()});
   p.setDefaultTimeout(6250);
   const tap=name=>p.getByRole('button',{name,exact:true}).first().tap(),ev=code=>p.evaluate(code);
   const source=p.locator('main .v-source'),labs=source.locator('details'),pin=p.locator('main .p30-pin');
   const ready=()=>p.waitForFunction('db&&document.querySelector("main.edition")');
   await p.goto(pathToFileURL(path.resolve('index.html')).href);await ready();
   await ev(`demo();Q[0].stem="入院后第 3 天，记录如下。\\n"+Array.from({length:26},(_,i)=>(i+1)+" 时　观察记录，请结合前后变化阅读资料。").join("\\n")+"\\n检查结果，指标甲 6.5 mmol/L，指标乙 126 g/L。\\n下一步应核对哪项记录？";start("病例",0,[Q[0]])`);
   await source.evaluate(el=>el.scrollTop=172);
   await tap('更多操作');await tap('划重点与查词');await p.locator('#vWord').fill('入院后第 3 天');await tap('临时固定');
   await pin.waitFor();await p.waitForTimeout(165);
   const geometry=async()=>{
     const [a,b]=await Promise.all([pin.boundingBox(),source.boundingBox()]);
     assert(a&&b&&a.y+a.height<=b.y+.5,'固定片段遮盖了原文的滚动区域');
     assert(b.height>=45,'原文可读区不足');assert(await ev('document.documentElement.scrollWidth<=innerWidth+1'));
   };
   await geometry();
   assert(Math.abs(await source.evaluate(el=>el.scrollTop)-172)<2);
   await tap('展开');await geometry();await tap('收起');await geometry();
   await labs.locator('summary').tap();await source.evaluate(el=>el.scrollTop=el.scrollHeight);
   await p.waitForTimeout(245);
   const inspect=()=>source.evaluate(el=>[el.scrollTop,el.scrollHeight,el.clientHeight,session.res[0].caseTop,el.parentElement.clientHeight,el.parentElement.parentElement.style.getPropertyValue('--ratioV')]);
   console.log('before',width,await inspect());
   await p.screenshot({path:dir+'/labs-'+width+'.png'});
   await p.reload();await ready();await ev('Practice30.resume(true)');await geometry();
   console.log('after',width,await inspect());
   await p.screenshot({path:dir+'/reopen-'+width+'.png'});
   assert(await labs.evaluate(el=>el.open),'检验表展开状态丢失');
   assert(await source.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop<=2),'原文位置丢失');
   await tap('取消固定');assert.equal(await pin.count(),0);
   assert(await labs.evaluate(el=>el.open));
   assert(await source.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop<=2));
   await p.close();console.log('PASS',width,height,'pin avoids text, reader anchor, expand and collapse, lab table and bottom restored, unpin');
  }
  assert.deepEqual(err,[]);
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
