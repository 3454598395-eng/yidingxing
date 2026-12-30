'use strict';
// Compare text layers, independent of answer validity. Do not log the source.
const path=require('node:path'),fs=require('node:fs'),{execFileSync}=require('node:child_process');
function read(file,visual){
 return JSON.parse(execFileSync(process.env.PYTHON||'python3',[path.join(__dirname,'pharma-reference.py'),file,...(visual?[]:['--text'])],{maxBuffer:16*1024*1024}));
}
function compareRows(ref,rows,out,visual){
 if(ref.length!==rows.length)throw Error('原卷分题数量与入库数量不同');
 const clean=s=>String(s??'').normalize('NFKC').replace(/\s+/gu,'');
 const counts={},differences=[];
 for(const [i,x] of rows.entries()){
   const r=ref[i],diff=[];
   function compare(field,a,b){
     const metric=counts[field]??={total:0,matched:0};metric.total++;
     if(clean(a)===clean(b))metric.matched++;else diff.push(field);
   }
   compare('题号和页码',x.page+'-'+x.n,r.page+'-'+r.n);
   compare('章节',x.section,r.section);
   compare('题干',x.stem,r.stem);
   if(x.opts.length||r.opts.length)compare('选项',x.opts.join('|'),r.opts.join('|'));
   compare('答案字母',x.letter,r.letter);
   compare('答案内容',x.ans,r.hint||r.letter);
   compare('原解析',x.exp,r.exp);
   if(x.note||r.note)compare('备注',x.note,r.note);
   if(diff.length)differences.push({index:i+1,page:r.page,number:r.n,fields:diff});
 }
 const result={method:(visual?'按字形位置排序的 PDFium':'文本顺序的 PDFium')+' 与应用导入结果对照，NFKC 归一化，忽略空白。不评价医学正确性。',counts,differences};
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,visual?'PDFium.json':'PDFium-initial.json'),JSON.stringify(result,null,2));
 return result;
}
module.exports={read,check(file,ref,rows,out){
 compareRows(read(file,false),rows,out,false);
 const result=compareRows(ref,rows,out,true);
 if(result.differences.length)throw Error('PDFium 对照存在差异，见 PDFium.json');
}};
