'use strict';
// PREV points at an previous unmodified offline entry. The browser profile and
// fixtures are disposable. The real desktop app and its data are never opened.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
(async()=>{
 const before=process.env.PREV;assert(before&&fs.existsSync(before),'Set PREV to the previous index.html');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ydx36-')),launch=path.join(dir,'index.html');
 const b=await chromium.launch({channel:'chrome'});
 try{
  const ctx=await b.newContext({reducedMotion:'reduce',locale:'zh-CN'}),errors=[];
  const load=async source=>{
    fs.copyFileSync(source,launch);
    const p=await ctx.newPage();p.on('pageerror',err=>errors.push(err.message));
    await p.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()});
    await p.goto(pathToFileURL(launch).href);
    await p.waitForFunction("db&&document.querySelector('main .g-home')");
    return p;
  };
  const p=await load(before);
  const saved=await p.evaluate(async()=>{
    const at=Date.now()-86400000;
    const r=GroveModel.start({...GroveModel.standard,tag:'昨日复习',kind:2},at);
    state.grove35=[GroveModel.finish(r,at+25*60000)];
    Grove35.open(10);Grove35.choose(3);Grove35.tag('药理学');Grove35.favorite();Grove35.begin();
    state.sprout35.from-=185000;Grove35.pause();await save();
    return [state.grove35,state.groveFavorite35,state.focusChoice35,state.sprout35];
  });
  await p.close();
  const q=await load('index.html');
  assert.deepEqual(await q.evaluate(()=>[state.grove35,state.groveFavorite35,state.focusChoice35,state.sprout35]),saved);
  await q.locator('.g-home').click();
  assert.equal(await q.locator('#g35Clock').textContent(),'06:55');
  await q.getByRole('button',{name:'继续',exact:true}).click();
  await q.evaluate(()=>{state.sprout35.from-=416000;Grove35.tick();Grove35.tick()});
  assert.deepEqual(await q.evaluate(()=>state.grove35.map(({kind,tag,ms,ok})=>[kind,tag,ms,ok])),
     [[2,'昨日复习',1500000,true],[3,'药理学',600000,true]]);
  assert.deepEqual(errors,[]);
  console.log('PASS upgrade to 4.8 in the same temporary browser profile, record, favorite, selected settings and paused timer preserved. Resume and settle once with a simulated clock.');
 }finally{
  await b.close();fs.unlinkSync(launch);fs.rmdirSync(dir);
 }
})().catch(err=>{console.error(err);process.exitCode=1});

