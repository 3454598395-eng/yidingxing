'use strict';
// Isolated browser profile. A generated PDF with extra PDF comments tests storage, not textbook rendering.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
(async()=>{
 const br=await chromium.launch({channel:'chrome'});
 try{
 const p=await br.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route(/^https?:/,r=>{errors.push('network');return r.abort()});
 await p.goto(pathToFileURL(path.resolve('index.html')).href);await p.waitForFunction("db&&document.querySelector('main.edition')");
 const data=await p.evaluate(async()=>{
   Opening.close();demo();await Shelf.init();
   const M=GroveModel,now=Date.now();
   state.grove35=Array.from({length:4000},(_,i)=>{
     const t=now-(4000-i)*12*3600000;
     const r=M.start({...M.standard,kind:i%12},t);return M.finish(r,t+25*M.MIN);
   });
   const q={stem:'离线测试',opts:['一','二'],ans:'B',images:[],exp:'仅供软件测试'};
   const pdf=await Paper30.pdf(await Paper30.layout({headline:'容量测试',rows:[q],kind:'off',size:12,space:1}));
   const last=new TextDecoder().decode(await pdf.slice(-512).arrayBuffer());
   const offset=Number(last.match(/startxref\s+(\d+)/)[1]);
   const trailer=await pdf.slice(offset).text();if(!trailer.startsWith('xref'))throw Error('fixture');
   const bytes=8*1024*1024;
   for(let i=0;i<24;i++){
     const id='stress'+i;
     const padding=Array.from({length:8},(_,j)=>('%'+String(10+i)+j+'.'.repeat(1019)+'\n').repeat(1024));
     const original=new Blob([pdf.slice(0,offset),...padding,trailer.replace('startxref\n'+offset,'startxref\n'+(offset+bytes))],{type:'application/pdf'});
     if(i===0||i===23){const test=await Shelf.pdfOpen(original);if(test.numPages!==1)throw Error('fixture');await test.destroy()}
     const d={id,section:'textbook',name:'测试 '+i,at:now,file:id+'.pdf',ext:'pdf',unit:'页',size:original.size,count:1};
     await Shelf.change(s=>s.docs.push(d),{id,data:{original}});
   }
   const start=performance.now(),full=await Migrate30.collect(true),inputs=Migrate30.encode(full);
   const packed=await Archive30.write(inputs,'full','test-only');
   const mid=performance.now();
   const result=await Migrate30.decode(await Archive30.read(packed.archive,'test-only'));
   const end=performance.now();
   for(const [id,doc] of full.docs)if(result.docs.get(id)?.original.size!==doc.original.size)throw Error('file '+id);
   const stats=M.stats(result.study.grove35,now,'year');
   if(packed.archive.size<24*bytes)throw Error('unexpected block duplicates');
   return {books:result.docs.size,bytes:packed.archive.size,grove:result.study.grove35.length,calendar:stats.done.length,writeMs:Math.round(mid-start),readMs:Math.round(end-mid)};
 });
 console.log(JSON.stringify(data));assert.equal(data.books,24);assert.equal(data.grove,4000);assert(data.calendar>0);assert.deepEqual(errors,[]);
 console.log('PASS generated storage fixture and multi-year focus history through full encrypted file and decode');
 }finally{await br.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
