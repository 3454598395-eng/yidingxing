const {chromium}=require('playwright-core'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 for(const file of [process.env.PREV, 'index.html']){
 const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2.8});
 await p.route(/^https?:/,r=>r.abort());await p.goto(pathToFileURL(path.resolve(file)).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
 await p.evaluate("Opening.close();demo();start();pick('B');submit();jump(1);pick('A');render('首页');");await p.waitForTimeout(700);
 const c=await p.context().newCDPSession(p);await c.send('Performance.enable');
 await c.send('Emulation.setCPUThrottlingRate',{rate:3});
 const metric=async()=>Object.fromEntries((await c.send('Performance.getMetrics')).metrics.map(({name,value})=>[name,value]));
 for(let i=0;i<2;i++)for(const name of ['题库','资料','复习','我的','首页']){
   const target=p.locator('nav').getByRole('button',{name,exact:true}),r=await target.boundingBox();
   const before=await metric();
   await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(630);
   if(i) {
    const after=await metric();
    console.log(path.basename(file),name,...['LayoutCount','RecalcStyleCount','LayoutDuration','RecalcStyleDuration','ScriptDuration','TaskDuration'].map(k=>+((after[k]-before[k])*(k.endsWith('Count')?1:1000)).toFixed(2)));
   }
 }
 await p.close()
 }
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
