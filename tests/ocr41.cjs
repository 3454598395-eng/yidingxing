'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});const dir='build/check41/';fs.mkdirSync(dir,{recursive:true});
 try{
 for(const variant of ['portable','appassets']){
  const p=await browser.newPage({viewport:{width:390,height:844}}),external=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,220))});
  const base='https://appassets.androidplatform.net/assets/';
  await p.route(/^https?:/,r=>{
    const name=r.request().url();
    if(variant==='appassets'&&name===base+'index.html')return r.fulfill({path:'index.html',contentType:'text/html; charset=utf-8'});
    if(variant==='appassets'&&name.startsWith(base+'ocr41/'))return r.fulfill({path:'third_party/ocr41/'+path.basename(name),contentType:'application/octet-stream'});
    external.push(name.slice(0,110));return r.abort();
  });
  await p.goto(variant==='portable'?pathToFileURL(path.resolve('build/standalone.html')).href:base+'index.html');
  await p.waitForFunction("db&&document.querySelector('main.edition')");
  await p.evaluate("Opening.close();Chat41.open()");
  const pic=await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=960;c.height=240;
    const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,960,240);
    g.fillStyle='black';g.font='52px sans-serif';g.fillText('示例题目 2048',48,90);g.fillText('一小时有多少分钟',48,185);
    return c.toDataURL().split(',')[1]
  });
  const file=dir+'sample41.png';fs.writeFileSync(file,Buffer.from(pic,'base64'));
  await p.locator('#chPhoto41').setInputFiles(file);
  await p.waitForFunction("!!$('chInfo41').textContent&&!$('chInfo41').textContent.includes('正在')",null,{timeout:75000});
  const result=await p.locator('#ask41').inputValue();
  console.log(variant,result,await p.locator('#chInfo41').textContent(),errors,external);
  await p.screenshot({path:dir+'ocr-'+variant+'.png'});
  assert(result.includes('2048')&&result.replace(/\s+/g,'').includes('小时'));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
