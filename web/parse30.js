'use strict';
// One pure parser for the offline Worker and the small-input fallback. No
// model calls, DOM, credentials or user-authored scripts cross this boundary.
const Parse30=(()=>{
 let current=null,last='none';
 function parse({result,keyText,external},emit){
   emit('识别题干和选项');
   const book=(!result.rows&&!result.images?.length)?TaggedBook.parse(result.text):null;
   if(book&&external)throw Error('本册自带答案且各章题号重置，请移除外部答案表后导入');
   const rows=book?.rows||result.rows||(!result.images?.length&&Quality.tagged(result.text))||C.parseText(result.text,result.images);
   rows.forEach(q=>{if(/【待核对】|【原图缺失】/.test([q.stem,...q.opts,q.ans,q.exp].join(''))){q.problem='识别稿含待核对或缺图标记';q.flagReview=true}});
   if(!book&&result.text&&(result.text.match(/【答案】/g)||[]).length>Math.max(rows.length,1))throw Error('读到的答案标记多于题目，已阻止合并。请按章节拆分或使用 AI 整理原文');
   if(!rows.length&&result.text&&!result.images?.length)return {repair:true};
   if(!rows.length)throw Error('没有识别到题目，请检查题号和题干');
   emit('核对 '+rows.length+' 道题的答案');
   Quality.mark(rows);
   const count=C.mergeKey(rows,keyText);
   emit('合并同题，保留答案冲突');
   Quality.disambiguate(rows);
   const pending=C.dedupe(rows);
   if(book){
     if(pending.duplicates)throw Error('仍有同名题目，请先核对来源');
     pending.pages=book.pages.filter(x=>x.keys.length);
   }
   return {pending,count,book:!!book};
 }
 function cancel(){current?.()}
 async function run(payload,progress){
   cancel();
   const {text,rows,images}=payload.result;
   const large=text?.length>=10000||rows?.length>=250;
   if(large&&!images?.length&&typeof Worker==='function'){
     const chunks=['core','quality','book'].map(k=>document.getElementById('ydx-'+k)?.textContent);
     if(chunks.every(Boolean)){
       const source=chunks.join('\n;\n')+'\nconst C=Core;\n'+parse.toString()+`
       self.onmessage=({data})=>{
         try{
           const parsed=parse(data,status=>self.postMessage({status}));
           const {pending,...meta}=parsed,rows=pending?.rows||[];
           for(let i=0;i<rows.length;i+=180)self.postMessage({rows:rows.slice(i,i+180),total:rows.length});
           if(pending)delete pending.rows;
           self.postMessage({meta,pending});
         }catch(e){self.postMessage({error:e.message})}
       }`;
       let worker,url;
       try{
         url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
         const value=await new Promise((resolve,reject)=>{
           worker=new Worker(url);
           const queue=[];
           current=()=>reject(new DOMException('取消识别','AbortError'));
           worker.onerror=e=>{e.preventDefault();resolve(null)};
           worker.onmessageerror=()=>resolve(null);
           worker.onmessage=({data:d})=>{
             if(d.status)return progress(d.status);
             if(d.error){const e=Error(d.error);e.inputError=true;return reject(e)}
             if(d.rows){queue.push(...d.rows);return progress('整理题目',queue.length,d.total)}
             resolve({...d.meta,pending:d.pending?{...d.pending,rows:queue}:null});
           };
           worker.postMessage(payload);
         });
         if(value){last='worker';return value}
       }catch(e){if(e.name==='AbortError'||e.inputError)throw e}
       finally{worker?.terminate();if(url)URL.revokeObjectURL(url);current=null}
     }
   }
   last='local';return parse(payload,progress);
 }
 return {run,cancel,last:()=>last};
})();
