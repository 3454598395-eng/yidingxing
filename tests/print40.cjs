'use strict';
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');r.abort()});p.setDefaultTimeout(5000);
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
 const results=await p.evaluate(async()=>{
   const a=[...Array(24)].map((_,i)=>({at:Date.now()-(24-i)*864e5,day:C.day(Date.now()-(24-i)*864e5),ok:i%2===0,beliefMarked:i<10,belief:0,id:'id'}));
   if(Insights40.patterns(a.slice(0,8)).includes('次日再练')||!Insights40.patterns(a).includes('50% · 10 次')||!Insights40.patterns(a).includes('次日再练'))throw Error('habits');
   const q={stem:'纸面选择题示例',images:[],kind:'single',ans:'C',opts:['one','two','three'],exp:'参考选项 C'};
   if(!valid(q))throw Error('invalid');
   state.papers40=[{bank:'统计',mode:'自测',items:[{q,r:{order:[2,0,1]}}]}];
   const old=Paper30.open;let rows;Paper30.open=(v)=>rows=v;Papers40.print(0);Paper30.open=old;
   if(rows[0].ans!=='A'||rows[0].opts[0]!=='three'||!rows[0].exp.includes('A→C'))throw Error('shuffle');
   const opt={rows,headline:'卷面展示',size:12,space:1,kind:'end',explain:true,sheet:true,cover:true,course:'课程'};
   const all=await Paper30.layout(opt);
   const sheets=await Paper30.layout({...opt,kind:'sheet',rows:Array.from({length:500},()=>q)});
   if(sheets.some(s=>s.label!=='答题纸')||JSON.stringify(sheets).includes('参考选项')||JSON.stringify(sheets).includes(q.stem))throw Error('leak');
   if(!JSON.stringify(sheets).includes('500.　'))throw Error('truncated');
   old(rows);return all.map(x=>x.label);
 });
 assert.deepEqual(results,['封面','练习','答题纸','答案']);
 await p.getByText('封面与答题纸',{exact:true}).click();await p.check('#paper40Cover');await p.check('#paper40Sheet');await p.fill('#paper40Course','示例大学 · 统计');
 await p.getByText('预览排版',{exact:true}).click();await p.waitForSelector('#paper30Image canvas');
 await p.getByText('答题纸',{exact:true}).click();await p.waitForFunction("document.querySelector('#paper30Info').textContent.includes('答题纸')");
 const [d]=await Promise.all([p.waitForEvent('download'),p.getByText('保存 PDF',{exact:true}).click()]);
 const data=fs.readFileSync(await d.path());assert.equal(data.subarray(0,5).toString(),'%PDF-');
 assert.deepEqual(errors,[]);console.log('PASS confidence grouping, review intervals, cover, shuffled answer, explanation legend, 500 answer rows, no key or stem in blank sheet, PDF download',data.length);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
