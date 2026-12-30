'use strict';
// The migration format admits learning records only. Device settings, secrets,
// API endpoints, automatic jobs and native credentials never enter the stream.
const Migrate30=(()=>{
 const check=(ok,msg='学习数据有缺失或格式异常，未恢复')=>{if(!ok)throw Error(msg)};
 const txt=(s,n=1048576)=>{check(typeof s==='string'&&s.length<=n);return s};
 const id=s=>{check(typeof s==='string'&&/^[\w-]{1,128}$/.test(s)&&!(s in Object.prototype),'文件中的标识无效');return s};
 const number=(x,max=253402300799999)=>{check(Number.isSafeInteger(x)&&x>=0&&x<=max);return x};
 const array=(a,n=200000)=>{check(Array.isArray(a)&&a.length<=n);return a};
 function response(q,r){
   const v={v:txt(r.v??'')};
   if(r.order!=null&&Study.validOrder(q,r.order))v.order=r.order.slice();
   for(const k of ['ok','done','revealed','two','firstOK','split','labsOpen30','caseEnd30','review40'])if(r[k]!==undefined){check(r[k]===null||typeof r[k]==='boolean');v[k]=r[k]}
   for(const k of ['pin','prev','first','points','excluded'])if(r[k]!=null)v[k]=txt(r[k]);
   for(const k of ['caseTop','readerTop','elapsed','changes'])if(r[k]!=null){check(Number.isFinite(r[k])&&Math.abs(r[k])<=1e12);v[k]=Math.max(0,r[k])}
   if(r.casePos46!=null){
     const {offset,gap,w,h,len}=r.casePos46;
     check(Number.isSafeInteger(gap)&&gap>=-2&&gap<=100000&&offset<len);
     v.casePos46={offset:number(offset),gap,w:number(w),h:number(h),len:number(len)};
   }
   if(r.depth33!=null)v.depth33=number(r.depth33,2);
   if(r.open33!=null)v.open33=number(r.open33,0xffffff);
   if(r.belief!=null)v.belief=number(r.belief,2);
   if(r.trail)v.trail=array(r.trail,15).map(s=>txt(s,26));
   if(r.judged){
     v.judged={};
     for(const k of Object.keys(r.judged)){check(/^[A-Z]$/.test(k)&&typeof r.judged[k]==='boolean');v.judged[k]=r.judged[k]}
   }
   return v;
 }
 function draft(x,map){
   if(!x?.ids?.length)return;
   const n=array(x.ids).length;check(array(x.keys).length===n&&array(x.res).length===n);
   const d={token:id(x.token),mode:txt(x.mode||'',240),idx:0,at:number(x.at||0),ids:[],keys:[],res:[],options:{practice:x.options?.practice===true}};
   if(d.mode==='边做边学')Object.assign(d.options,{hint40:!!x.options?.hint40,adapt40:!!x.options?.adapt40});
   if(d.mode==='整卷自测')d.options.random34=x.options?.random34===true;
   const cursor=number(x.idx,n-1);
   x.ids.forEach((k,i)=>{
     const q=map.get(id(k));if(!q)return;
     if(i<=cursor)d.idx=d.ids.length;
     d.ids.push(k);check(Number.isInteger(x.keys[i]));d.keys.push(x.keys[i]);
     const r=response(q,x.res[i]);
     if(d.mode==='整卷自测'){check(!r.done&&r.ok==null,'自测草稿中已有判分记录，请检查备份');delete r.two}
     d.res.push(r);
   });
   return d.ids.length?d:undefined;
 }
 function study(raw){
   array(raw.banks,4096);
   const out=raw.banks.length?YdxBackup.projection(raw):{banks:[],log:[],i:0};
   if(Object.hasOwn(raw,'grove35'))out.grove35=GroveModel.validate(raw.grove35);
   if(raw.recall40){out.recall40={};for(const [k,v] of Object.entries(raw.recall40))out.recall40[id(k)]={ans:txt(v.ans),done:array(v.done,80).map(x=>number(x,79))}}
   if(raw.builders40)out.builders40=array(raw.builders40,40).map(Compose40.clean);
   if(Object.hasOwn(raw,'papers40'))out.papers40=Papers40.validate(raw.papers40);
   const map=new Map();out.pendingAI={};
   out.banks.forEach(z=>{
     z.docs?.forEach(d=>id(d.id));z.flash?.forEach(c=>id(c.id));
     z.rows.forEach(q=>{
       map.set(id(q.id),q);
       const d=raw.pendingAI?.[q.id];
       if(d)out.pendingAI[q.id]={...(d.model?{model:txt(d.model,256)}:{}),ans:txt(d.ans),exp:txt(d.exp),source:txt(d.source,200),...(d.prior!=null?{prior:txt(d.prior)}:{})};
     });
   });
   out.banks.forEach((z,i)=>{
     const b=raw.banks[i];if(typeof b.source40==='string')z.source40=txt(b.source40,120);
     if(b.references){
       let size=0;
       z.references=array(b.references,10000).map(r=>{
         const pages=array(r.pages).map(t=>txt(t,3500000));
         const len=pages.reduce((n,p)=>n+p.length,0);
         size+=len;check(size<=3500000);
         return {title:txt(r.title,4096),unit:txt(r.unit||'页',20),offset:number(r.offset||0,1000000),pages,size:len};
       });
     }
     if(b.round){
       z.round={};
       for(const q of z.rows){
         const r=b.round[q.id];if(!r)continue;
         z.round[q.id]={...response(q,r),key:txt(r.key??''),valid:r.valid===true};
       }
     }
     const d=draft(b.draft30,map);if(d)z.draft30=d;
     if(b.paused31){
       const older=array(b.paused31).map(x=>draft(x,map)).filter(Boolean);
       if(!d&&older.length)z.draft30=older.shift();
       if(older.length)z.paused31=older;
     }
   });
   const tokens=new Set();
   for(const z of out.banks)for(const d of [z.draft30,...(z.paused31||[])]){
     if(!d)continue;
     check(!tokens.has(d.token),'练习标识重复，未覆盖原有进度');tokens.add(d.token);
   }
   out.portfolio30=array(raw.portfolio30||[],50000).map(x=>({
     id:id(x.id),type:txt(x.type,64),title:txt(x.title,256),body:txt(x.body),source:txt(x.source||'',4096),day:txt(x.day||'',32),at:number(x.at||0),star:x.star===true,
     ...(x.qid&&map.has(x.qid)?{qid:id(x.qid)}:{}),...(x.doc?{doc:id(x.doc),n:number(x.n||0,1000000)}:{})
   }));
   return out;
 }
 function catalog(raw){
   const keys=new Set(['textbook']),files=new Set();
   const sections=array(raw.sections,10000).map(x=>{
     check(!keys.has(x.id),'书架分区重复');keys.add(id(x.id));
     return {id:x.id,name:txt(x.name,160),...(x.parent?{parent:id(x.parent)}:{})};
   });
   const parents=new Map(sections.map(x=>[x.id,x.parent]));
   for(const s of sections){
     let n=0,p=s.parent;
     while(p){check(keys.has(p)&&n++<40,'分区不存在、层级过深或相互嵌套');p=parents.get(p)}
   }
   const docs=array(raw.docs,24999).map(x=>{
     check(keys.has(x.section)&&!files.has(x.id),'书架文件重复或缺少分区');files.add(id(x.id));
     check(['pdf','epub','md','txt','pptx','docx'].includes(x.ext));
     const d={id:x.id,section:x.section,ext:x.ext,name:txt(x.name,255),file:txt(x.file,2048),at:number(x.at),last:number(x.last||0),unit:txt(x.unit,12),count:number(x.count,1000000),size:number(x.size,(x.ext==='pdf'?256:32)*1048576),star:x.star===true};
     check(d.size&&d.count);
     if(x.pos!=null)d.pos=number(x.pos,d.count-1);
     if(x.offset30!=null){check(Number.isFinite(x.offset30)&&x.offset30>=0&&x.offset30<=1);d.offset30=x.offset30}
     if(x.lead48!=null){check(Number.isFinite(x.lead48)&&x.lead48>=0&&x.lead48<=1);d.lead48=x.lead48}
     for(const k of ['cover','jacket'])if(x[k]){check(C.pic(x[k])&&!/\s/.test(x[k]),'封面不是本地图片');d[k]=txt(x[k],3000000)}
     if(x.marks)d.marks=array(x.marks,1000000).map(n=>number(n,d.count-1));
     if(x.ink40)d.ink40=Shelf40.validate(x.ink40,d.count);
     if(x.zoom40>=.8&&x.zoom40<=3)d.zoom40=Number(x.zoom40);
     if(x.notes30)d.notes30=array(x.notes30,100000).map(a=>({n:number(a.n,d.count-1),at:number(a.at||0),color:number(a.color||0,4),text:txt(a.text,30000),note:txt(a.note||'',30000)}));
     if(x.ocr30)d.ocr30=array(x.ocr30,10000).map(a=>({n:number(a.n,d.count-1),text:txt(a.text,100000)}));
     return d;
   });
   return {sections,docs};
 }
 function original(x,item){
   check(item?.original instanceof Blob&&item.original.size===x.size,'资料原件不完整 · '+x.name);
   const r={original:item.original};
   if(x.ext!=='pdf'){
     const pages=array(item.pages,1000000);check(pages.length===x.count,'资料页数与目录不符');
     check(pages.reduce((n,t)=>n+txt(t,8000000).length,0)<=8000000);
     r.pages=pages;
   }
   return r;
 }
 const blob=x=>new Blob([JSON.stringify(x)],{type:'application/json'});
 async function collect(full){
   Practice30.capture();
   const pack={study:study(state)};
   // A 3.5 empty grove replaces previous history. Legacy files with no field preserve it.
   pack.study.grove35??=[];pack.study.papers40??=[];pack.study.builders40??=[];pack.study.recall40??={};
   if(full){
     const s=catalog(await Shelf.get('materials-v1')||{docs:[],sections:[]});pack.catalog=s;
     const docs=new Map();pack.docs=docs;
     for(const d of s.docs)docs.set(d.id,original(d,await Shelf.get('material:'+d.id)));
   }
   return pack;
 }
 function encode(data){
   const inputs=[{name:'study',blob:blob(data.study)}];
   if(data.catalog){
     inputs.push({name:'catalog',blob:blob(data.catalog)});
     for(const [id,v] of data.docs){
       inputs.push({name:'doc.'+id,blob:v.original});
       if(v.pages)inputs.push({name:'pages.'+id,blob:blob(v.pages)});
     }
   }
   return inputs;
 }
 async function decode({files,manifest,encrypted,size}){
   const used=new Set();
   const read=async(k,max=256)=>{
     const f=files.get(k);check(f&&f.size<=max*1048576,'备份缺失部分记录或单项数据过大');used.add(k);
     try{return JSON.parse(await f.text())}catch{throw Error('无法读取备份中的学习数据')}
   };
   const pack={study:study(await read('study',512)),at:manifest.at,kind:manifest.kind,encrypted,size};
   if(manifest.kind!=='light'){
     pack.catalog=catalog(await read('catalog',512));pack.docs=new Map();
     for(const x of pack.catalog.docs){
       const k='doc.'+x.id;used.add(k);
       const item={original:files.get(k)};
       if(x.ext!=='pdf')item.pages=await read('pages.'+x.id,64);
       pack.docs.set(x.id,original(x,item));
     }
   }
   check(used.size===files.size,'备份中含有未登记的条目，已停止恢复');
   return pack;
 }
 return {collect,encode,decode,study,catalog,original};
})();
