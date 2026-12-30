'use strict';
// Apple clients keep using Vision. Android uses packaged assets. The portable
// edition carries the identical offline files in inert script tags.
const Local41=(()=>{
 const names=['tesseract.min.js','worker.min.js','tesseract-core-lstm.wasm.js','chi_sim.traineddata.gz','eng.traineddata.gz'];
 const bundled=()=>!!$('local41-0')||location.origin==='https://appassets.androidplatform.net';
 async function data(i){
   if($('local41-'+i)){
     const raw=atob($('local41-'+i).textContent),a=new Uint8Array(raw.length);
     for(let j=0;j<a.length;j++)a[j]=raw.charCodeAt(j);
     return a;
   }
   if(!bundled()||!names[i])throw Error('本机识字资源不可用');
   const reply=await fetch('./ocr41/'+names[i],{credentials:'omit',redirect:'error',cache:'no-store'});
   if(!reply.ok)throw Error('本机识字资源载入失败');
   return new Uint8Array(await reply.arrayBuffer());
 }
 async function runtime(){
   if(window.Tesseract)return;
   const url=URL.createObjectURL(new Blob([await data(0)],{type:'text/javascript'}));
   try{await new Promise((ok,no)=>{
     const s=document.createElement('script');s.src=url;s.onload=ok;s.onerror=no;document.head.append(s);
   })}finally{URL.revokeObjectURL(url)}
 }
 let job=null;
 function cancel(){if(job){job.cancel();job=null}}
 async function read(canvas){
   if(!bundled()){
     if(!window.TextDetector)throw Error('缺少本机识字资源');
     return (await new TextDetector().detect(canvas)).map(x=>x.rawValue).join('\n');
   }
   cancel();
   const urls=[];let worker,stopped=false,stop,timeout;
   const handle=job={cancel(){stopped=true;worker?.terminate();stop?.(Error('识别取消'))}};
   const url=parts=>{const u=URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));urls.push(u);return u};
   try{
     await runtime();
     const [source,core,cn,en]=await Promise.all([1,2,3,4].map(data));
     if(stopped)throw Error();
     // The worker can only retrieve the two bundled dictionaries. Refuse any
     // fallback requests, including external training and software downloads.
     const encoded=bytes=>{
       let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);
     };
     const bootstrap=`const dictionaries={'chi_sim.traineddata.gz':'${encoded(cn)}','eng.traineddata.gz':'${encoded(en)}'};
       self.fetch=async uri=>{
         const name=String(uri).split('/').pop();
         if(!Object.hasOwn(dictionaries,name))throw Error("unbundled file");
         const raw=atob(dictionaries[name]),a=new Uint8Array(raw.length);
         for(let i=0;i<a.length;i++)a[i]=raw.charCodeAt(i);
         return new Response(a);
       };
       self.importScripts=()=>{throw Error("no external scripts")};
     `;
     const workerPath=url([bootstrap,'\n',core,'\n',source]);
     const deadline=new Promise((_,reject)=>{stop=reject;timeout=setTimeout(()=>reject(Error('识别超时')),60000)});
     const run=async()=>{
       worker=await window.Tesseract.createWorker('chi_sim+eng',1,{workerPath,workerBlobURL:false,corePath:workerPath+'#core.js',
         langPath:'https://appassets.androidplatform.net/assets/ocr41',cacheMethod:'none',gzip:true,errorHandler:e=>stop(e)});
       if(stopped){await worker.terminate();throw Error()}
       await worker.setParameters({tessedit_pageseg_mode:6});
       return (await worker.recognize(canvas)).data.text.trim();
     };
     return await Promise.race([deadline,run()]);
   }finally{
     stopped=true;clearTimeout(timeout);if(worker)await worker.terminate();
     for(const u of urls)URL.revokeObjectURL(u);if(job===handle)job=null;
   }
 }
 return {bundled,read,cancel};
})();
