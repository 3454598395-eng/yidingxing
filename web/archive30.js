'use strict';
// YDX 3.0. One small manifest plus content-addressed one-MiB blocks.
// A differential file names its exact complete base. Blocks may be reused
// between records. No archive paths are ever interpreted as filesystem paths.
const Archive30=(()=>{
 const block=1048576,limit=16*1024*1024,cap=16*1024*block;
 const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
 const magic=enc.encode('YDX300\r\n'),digest=/^[0-9a-f]{64}$/;
 const assert=(x,why='备份损坏或不完整')=>{if(!x)throw Error(why)};
 const json=x=>enc.encode(JSON.stringify(x));
 const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');
 const unhex=(s,n)=>{assert(typeof s==='string'&&s.length===2*n&&/^[a-f0-9]+$/.test(s));return Uint8Array.from(s.match(/../g),x=>parseInt(x,16))};
 const sha=async v=>hex(await crypto.subtle.digest('SHA-256',v));
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const valid=()=>assert(globalThis.crypto?.subtle,'当前容器无法校验文件，请使用安装版或支持本机加密的浏览器');
 function getIV(nonce,index){
   const iv=new Uint8Array(12);iv.set(nonce);
   new DataView(iv.buffer).setUint32(8,index);return iv;
 }
 async function cipher(header,pw,aad){
   if(!header.sealed)return null;
   assert(pw,'此备份已加密，请输入密码');
   const material=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);
   const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:unhex(header.salt,16),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   const nonce=unhex(header.nonce,8);
   return async(dir,x,i)=>{
     try{return await crypto.subtle[dir]({name:'AES-GCM',iv:getIV(nonce,i),additionalData:aad,tagLength:128},key,x)}
     catch{throw Error(dir==='decrypt'?'密码不正确或加密文件受损，未恢复任何内容':'加密未完成，请重试')}
   };
 }
 function plan(manifest,base){
   const isDiff=manifest.kind==='delta';
   assert(['light','full','delta'].includes(manifest.kind)&&manifest.schema===3,'无法识别备份版本');
   assert(Number.isSafeInteger(manifest.at)&&manifest.at>0&&manifest.at<253402300800000);
   assert(!isDiff||base&&base.manifest.kind==='full'&&manifest.base===base.id,'请选择与增量文件配套的完整备份');
   assert(Array.isArray(manifest.files)&&manifest.files.length>=1&&manifest.files.length<=50000);
   const keys=new Set(),unique=new Map(),send=new Map();let size=0;
   for(const entry of manifest.files){
     assert(typeof entry?.name==='string'&&/^(?:study|catalog|pref|doc\.[a-zA-Z0-9_-]{1,128}|pages\.[a-zA-Z0-9_-]{1,128})$/.test(entry.name)&&!keys.has(entry.name),'文件名或结构不正确');
     keys.add(entry.name);const bytes=entry.size;
     assert(Number.isSafeInteger(bytes)&&bytes>0&&bytes<=512*block&&Array.isArray(entry.blocks)&&entry.blocks.length===Math.ceil(bytes/block));
     size+=bytes;assert(size<=cap,'备份中的数据超出本机处理范围，请分批导出');
     entry.blocks.forEach((hash,i)=>{
       const n=Math.min(block,bytes-i*block);
       assert(typeof hash==='string'&&digest.test(hash)&&(!unique.has(hash)||unique.get(hash)===n));
       unique.set(hash,n);
       if(isDiff&&base.parts.has(hash))assert(base.parts.get(hash).size===n);
       else send.set(hash,n);
     });
   }
   assert(keys.has('study')&&(manifest.kind==='light'?!keys.has('catalog'):keys.has('catalog')),'备份缺少学习数据或书架目录');
   return {send,unique,size};
 }
 async function write(inputs,kind,pw='',base=null,progress=()=>{}){
   valid();assert(!pw||pw.length>=8&&pw.length<=256,'请设置 8 至 256 位的备份密码');
   assert(kind!=='delta'||base?.manifest.kind==='full','请先选择完整备份作为增量基准');
   const files=[],parts=new Map(),total=inputs.reduce((a,x)=>a+x.blob.size,0);
   assert(total<=cap,'请分批备份');let done=0;
   for(const {name,blob} of inputs){
     const blocks=[];
     for(let i=0;i<blob.size;i+=block){
       const bytes=blob.slice(i,i+block),hash=await sha(await bytes.arrayBuffer());
       if(!parts.has(hash))parts.set(hash,bytes);
       blocks.push(hash);done+=bytes.size;progress('核对原件',done,total);
     }
     files.push({name,size:blob.size,blocks});
   }
   const manifest={schema:3,kind,at:Date.now(),files,...(kind==='delta'?{base:base.id}:{})};
   const {send}=plan(manifest,base);
   const data=json(manifest);assert(data.length<=limit,'备份索引过大，请分批导出');
   const header={sealed:!!pw,meta:data.length,...(pw?{salt:hex(random(16)),nonce:hex(random(8))}:{sum:await sha(data)})};
   const metadata=json(header),start=new Uint8Array(12+metadata.length);
   start.set(magic);new DataView(start.buffer).setUint32(8,metadata.length);start.set(metadata,12);
   const protect=await cipher(header,pw,start);
   const output=[start,protect?await protect('encrypt',data,0):data];
   let i=0;
   for(const [hash] of send){
     const blob=parts.get(hash);i++;
     output.push(protect?new Blob([await protect('encrypt',await blob.arrayBuffer(),i)]):blob);
     progress(protect?'加密文件':'整理文件',i,send.size);
   }
   const archive=new Blob(output,{type:'application/octet-stream'});
   return {archive,manifest,id:await sha(data),blocks:send.size,total};
 }
 async function read(file,pw='',base=null,progress=()=>{}){
   valid();assert(file instanceof Blob&&file.size>25&&file.size<=cap+limit+2*block,'文件为空或过大');
   const first=new Uint8Array(await file.slice(0,12).arrayBuffer());
   assert(magic.every((n,i)=>first[i]===n),'请选择医定行 .ydx 备份。旧版 JSON 请在设置页恢复');
   const length=new DataView(first.buffer).getUint32(8);
   assert(length>0&&length<1024&&12+length<=file.size);
   const start=new Uint8Array(await file.slice(0,length+12).arrayBuffer());
   const parse=v=>{try{return JSON.parse(dec.decode(v))}catch{throw Error('无法读取备份索引，文件可能不完整')}};
   const h=parse(start.slice(12));assert(typeof h?.sealed==='boolean'&&Number.isSafeInteger(h.meta)&&h.meta>0&&h.meta<=limit);
   const protect=await cipher(h,pw,start);
   let offset=start.length,index=0;
   async function fetchPart(n,expected){
     const end=offset+n+(protect?16:0);assert(end<=file.size);
     const part=file.slice(offset,end);offset=end;
     const bytes=await part.arrayBuffer(),plain=protect?await protect('decrypt',bytes,index):bytes;index++;
     const id=await sha(plain);
     assert(id===expected||!expected&&protect&&index===1,'备份校验失败，文件可能损坏或被修改');
     progress(protect?'解密与核验':'校验备份',offset,file.size);
     // A slice of a picker File still depends on the external content URI.
     // Persist the exact verified bytes, also for unencrypted backups.
     return {blob:new Blob([plain]),bytes:plain,id};
   }
   if(!h.sealed)assert(typeof h.sum==='string'&&digest.test(h.sum));
   const initial=await fetchPart(h.meta,h.sum);
   const manifest=parse(initial.bytes),{send,size}=plan(manifest,base);
   const parts=new Map();
   for(const [id,n] of send)parts.set(id,(await fetchPart(n,id)).blob);
   assert(offset===file.size,'备份长度不符，已停止恢复');
   const files=new Map();
   for(const entry of manifest.files){
     const blobs=entry.blocks.map(id=>parts.get(id)||base?.parts.get(id));
     assert(blobs.every(x=>x instanceof Blob));
     files.set(entry.name,new Blob(blobs));
   }
   return {id:initial.id,manifest,parts,files,size,encrypted:h.sealed};
 }
 return {read,write,block};
})();
