const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),C=require('../web/core.js');
const ctx=vm.createContext({TextEncoder,Blob,Uint32Array,DataView,C,esc:s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/export.js'),'utf8')+'\nthis.e=Booklet',ctx);
const r=C.parseText(fs.readFileSync(path.join(__dirname,'病例题组与共用选项.txt'),'utf8'));
(async()=>{
 for(const t of ['exam','key']){
  const bytes=await ctx.e.docx(ctx.e.compose(r,t,t==='exam'?'空白试卷':'独立答案')).arrayBuffer();
  fs.writeFileSync(path.join(process.argv[2],t+'.docx'),Buffer.from(bytes));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
