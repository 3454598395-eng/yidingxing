'use strict';
// Only local documents. Limit expansion before decoding Office data and never follow external relationships.
const Documents=(()=>{
  const utf=new TextDecoder(),MAX=32*1024*1024;
  function base64(bytes){
    let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);
  }
  // Some embedded WebKit builds expose canvas pixels but return an empty data URL.
  // Encode only the rendered RGB pixels on that path. Never fall back to the source file or EXIF.
  function scanImage(canvas){
    const url=canvas.toDataURL('image/jpeg',.91);
    if(/^data:image\/(?:jpeg|png);base64,/.test(url)&&url.length>40)return url;
    const w=canvas.width,h=canvas.height;
    if(!w||!h||w*h>3400000)throw Error('页面无法转成图片，请检查文件后再试');
    const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
    const size=h*(w*3+1),zlen=2+size+Math.ceil(size/65535)*5+4;
    const out=new Uint8Array(57+zlen),view=new DataView(out.buffer);
    const lut=Uint32Array.from({length:256},(_,x)=>{for(let j=0;j<8;j++)x=(x>>>1)^((x&1)?0xedb88320:0);return x});
    let p=0,mark;
    const write=v=>{view.setUint32(p,v);p+=4};
    const begin=(name,n)=>{write(n);mark=p;for(const c of name)out[p++]=c.charCodeAt(0)};
    function end(){
      let crc=0xffffffff;
      for(let i=mark;i<p;i++)crc=(crc>>>8)^lut[(crc^out[i])&255];
      write(crc^0xffffffff);
    }
    write(0x89504e47);write(0x0d0a1a0a);
    begin('IHDR',13);write(w);write(h);out[p++]=8;out[p++]=2;p+=3;end();
    begin('IDAT',zlen);out[p++]=120;out[p++]=1;
    let left=0,remain=size,a=1,b=0,offset=0;
    function push(value){
      if(!left){
        left=Math.min(65535,remain);remain-=left;out[p++]=remain?0:1;
        view.setUint16(p,left,true);view.setUint16(p+2,65535-left,true);p+=4;
      }
      left--;out[p++]=value;a=(a+value)%65521;b=(b+a)%65521;
    }
    for(let y=0;y<h;y++){
      push(0);
      for(let x=0;x<w;x++){push(pixels[offset++]);push(pixels[offset++]);push(pixels[offset++]);offset++}
    }
    write((b<<16)|a);end();begin('IEND',0);end();
    if(p!==out.length)throw Error('页面编码不完整，已取消发送');
    return 'data:image/png;base64,'+base64(out);
  }


  function decode(bytes){
    try{if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);
      return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
    catch{return new TextDecoder('gb18030').decode(bytes)}
  }
  // Portable raw DEFLATE decoder for embedded web views without deflate-raw support.
  function inflate(bytes,size){
    if(size>MAX)throw Error('文档内容超过上限');
    const result=new Uint8Array(size);
    let pos=0,end=0,done=0;
    function bad(){throw Error('压缩数据损坏或格式不支持')}
    function get(n){
      if(pos+n>bytes.length*8)bad();
      let v=0;for(let i=0;i<n;i++,pos++)v|=((bytes[pos>>3]>>(pos&7))&1)<<i;
      return v;
    }
    function tree(lengths){
      const cnt=Array(16).fill(0),start=[0],maps=Array.from({length:16},()=>new Map());
      for(let n of lengths)if(n)cnt[n]++;
      for(let i=1;i<=15;i++)start[i]=(start[i-1]+cnt[i-1])<<1;
      lengths.forEach((n,v)=>{if(n){if(start[n]>=1<<n)bad();maps[n].set(start[n]++,v)}});
      return ()=>{let c=0;for(let i=1;i<=15;i++){c=(c<<1)|get(1);if(maps[i].has(c))return maps[i].get(c)}bad()};
    }
    function emit(v){if(end>=size)bad();result[end++]=v}
    while(!done){
      done=get(1);const t=get(2);let lit,dist;
      if(!t){pos=(pos+7)&~7;const n=get(16);if(get(16)!==(65535-n))bad();for(let i=0;i<n;i++)emit(get(8));continue}
      if(t===1){
        lit=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dist=tree(Array(32).fill(5));
      }else if(t===2){
        const n=get(5)+257,d=get(5)+1,h=get(4)+4,order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
        const lengths=Array(19).fill(0),all=[];
        for(let i=0;i<h;i++)lengths[order[i]]=get(3);
        const read=tree(lengths);
        while(all.length<n+d){
          const c=read();
          if(c<16)all.push(c);
          else{if(c===16&&!all.length)bad();const count=c===16?3+get(2):c===17?3+get(3):11+get(7);
            all.push(...Array(count).fill(c===16?all[all.length-1]:0))}
        }
        if(all.length!==n+d)bad();lit=tree(all.slice(0,n));dist=tree(all.slice(n));
      }else bad();
      while(true){
        const c=lit();if(c===256)break;if(c<256){emit(c);continue}if(c>285)bad();
        const ix=c-257,n=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258][ix]+get(ix===28?0:Math.max(0,(ix>>2)-1));
        const j=dist();if(j>29)bad();
        const bits=(j>>1)-1,back=j<4?j+1:((2+(j&1))<<bits)+1+get(bits);
        if(back>end)bad();for(let i=0;i<n;i++)emit(result[end-back]);
      }
    }
    if(end!==size)bad();return result;
  }
  function officeArchive(bytes){
    const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=p=>data.getUint16(p,true),u32=p=>data.getUint32(p,true);
    let e=bytes.length-22,total=0;
    while(e>=Math.max(0,bytes.length-65557)&&u32(e)!==0x06054b50)e--;
    if(e<0||u32(e)!==0x06054b50)throw Error('请选择完整、未加密的 ZIP 或 Office 文件');
    const files=new Map();let p=u32(e+16);
    for(let i=0;i<u16(e+10);i++){
      if(u32(p)!==0x02014b50||u16(p+8)&1)throw Error('不支持损坏或加密的文件');
      const count=u32(p+20),size=u32(p+24),off=u32(p+42),mode=u16(p+10),len=u16(p+28);
      let name=utf.decode(bytes.subarray(p+46,p+46+len));
      if((total+=size)>MAX*2||size>MAX||i>5000)throw Error('文件解压后过大，请拆分后导入');
      const begin=off+30+u16(off+26)+u16(off+28);
      if((mode===0&&count!==size)||begin+count>bytes.length)throw Error('文档不完整');
      files.set(name,()=>{const b=bytes.subarray(begin,begin+count);if(mode===0)return b;if(mode===8)return inflate(b,size);throw Error('不支持该压缩方式')});
      p+=46+len+u16(p+30)+u16(p+32);
    }
    return files;
  }
  const tags=(doc,k)=>Array.from(doc.getElementsByTagNameNS('*',k));
  function xml(files,name){
    if(!files.has(name))throw Error('文档缺少 '+name);
    const raw=utf.decode(files.get(name)());
    if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('不支持带外部声明的文档');
    const doc=new DOMParser().parseFromString(raw,'application/xml');
    if(tags(doc,'parsererror').length)throw Error('文档结构不完整');return doc;
  }
  function excel(bytes,key=false){
    const files=officeArchive(bytes);
    const texts=el=>tags(el,'t').map(x=>x.textContent).join('');
    const strings=files.has('xl/sharedStrings.xml')?tags(xml(files,'xl/sharedStrings.xml'),'si').map(texts):[];
    const result=[];
    for(const name of [...files.keys()].filter(p=>/^xl\/worksheets\/sheet\d+\.xml$/.test(p)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))){
      const rows=tags(xml(files,name),'row').map(r=>{
        let row=[];
        for(const c of tags(r,'c')){
          const idx=(c.getAttribute('r')||'').replace(/\d/g,''),t=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent||'';
          let j=0;for(const x of idx)j=j*26+x.charCodeAt(0)-64;
          if(j>100||j<1)continue;
          row[j-1]=t==='inlineStr'?texts(c):t==='s'?strings[+v]||'':v;
        }
        return Array.from(row,v=>v||'');
      });
      if(key)result.push(...Core.answerTable(rows));
      else if(rows.some(r=>r.some(x=>/^(题干|题目|问题|question|stem)$/i.test(x.trim()))))result.push(...Core.table(rows));
    }
    if(key&&!result.length)throw Error('答案表需有「题号」「答案」两列及有效内容，可另加「解析」列');
    if(!result.length)throw Error('未找到含题干的有效行，请先填写表格');return result;
  }
  function word(bytes){
    const files=officeArchive(bytes),doc=xml(files,'word/document.xml'),refs=new Map(),images=[],cache=new Map();
    if(files.has('word/_rels/document.xml.rels'))for(const ref of tags(xml(files,'word/_rels/document.xml.rels'),'Relationship')){
      if((ref.getAttribute('TargetMode')||'').toLowerCase()==='external')continue;
      // Both absolute package paths and paths relative to word/document.xml are valid.
      const url=(ref.getAttribute('Target')||'').replace(/^(?:\/word\/|\.\/)/,'');
      if(/^media\/[^/\\]+\.(?:jpe?g|png|gif|webp)$/i.test(url))refs.set(ref.getAttribute('Id'),'word/'+url);
    }
    const wordNS=doc.documentElement.namespaceURI;
    let paragraphs=tags(doc,'p').filter(p=>p.namespaceURI===wordNS).map(p=>{
      let s='';
      for(const el of tags(p,'*')){
        if(el.namespaceURI===wordNS){
          if(el.localName==='t')s+=el.textContent;
          if(el.localName==='tab')s+=' ';
          if(el.localName==='br'||el.localName==='cr')s+='\n';
        }
        if(el.localName==='blip'||el.localName==='imagedata'){
          const attr=el.localName==='blip'?'embed':'id';
          const target=refs.get(el.getAttribute('r:'+attr)||el.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships',attr));
          if(!files.has(target))throw Error('含无法识别的插图，请将插图转为内嵌 PNG 或 JPEG');
          if(!cache.has(target)){
            const ext=target.split('.').pop().toLowerCase().replace('jpg','jpeg');
            cache.set(target,images.length);images.push('data:image/'+ext+';base64,'+base64(files.get(target)()));
          }
          s+='{{img:'+cache.get(target)+'}}';
        }
      }
      return s;
    });
    return {text:paragraphs.join('\n'),images};
  }
  async function pdf(bytes,scan,book=false,progress){
    const [api,worker]=['pdfmain','pdfworker'].map(id=>URL.createObjectURL(new Blob([Uint8Array.from(atob(document.getElementById(id).textContent),s=>s.charCodeAt(0))],{type:'text/javascript'})));
    let doc;
    try{
      const lib=await import(api);lib.GlobalWorkerOptions.workerSrc=worker;
      if(typeof Worker!=='function')await import(worker);
      doc=await lib.getDocument({data:bytes,isEvalSupported:false,useWorkerFetch:false,disableFontFace:true,stopAtErrors:false}).promise;
      if(doc.numPages>250)throw Error('超过 250 页，请先拆分文件');
      if(scan){
        if(scan.from<1||scan.to>doc.numPages||scan.to<scan.from)throw Error('文件共 '+doc.numPages+' 页，请重新选择范围');
        for(let i=scan.from;i<=scan.to;i++){
          const page=await doc.getPage(i),dim=page.getViewport({scale:1});
          const viewport=page.getViewport({scale:Math.min(3,1800/Math.max(dim.width,dim.height))});
          const canvas=document.createElement('canvas');
          canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
          try{
            await page.render({canvasContext:canvas.getContext('2d'),viewport,background:'white'}).promise;
            await scan.read(scanImage(canvas),i);
          }finally{canvas.width=0;page.cleanup()}
        }
        return '';
      }
      let result='';
      for(let i=1;i<=doc.numPages;i++){
        const page=await doc.getPage(i),content=await page.getTextContent();let prev;
        for(const part of content.items){
          if(!part.str)continue;
          const y=part.transform[5];
          if(prev!=null&&Math.abs(prev-y)>4)result+='\n';
          result+=part.str+(part.hasEOL?'\n':'');prev=y;
        }
        result+=book&&i<doc.numPages?'\f':'\n';page.cleanup();progress?.('提取文字',i,doc.numPages);
      }
      if(result.trim().length<6)throw Error('未读到文字层，请用「扫描识别」或先转为文字或 Word');
      return result;
    }catch(e){throw Error('PDF 读取失败。'+e.message+'。也可复制文字导入。')}
    finally{if(doc)await doc.destroy();URL.revokeObjectURL(api);URL.revokeObjectURL(worker)}
  }
  function parseJSON(data){
    const rows=Array.isArray(data)?data:data.questions||data.items||data.rows||data.list;
    if(!Array.isArray(rows)||!rows.length||rows.some(q=>!q||!(q.stem||q.question||q.title||q.content||q.题干||q.题目)))throw Error('JSON 应包含 questions 数组和每题的题干');
    return rows.map((x,i)=>{const q=Core.make(x,i);if(x.booklet&&typeof Quality!=='undefined'){const a=Quality.format(x.booklet);if(a)q.booklet=a}return q});
  }
  // Read our editable Word handouts from visible paragraphs only. No answer metadata in the exam.
  function handout(doc,key){
    const text=doc.text.replace(/\r\n?/g,'\n'),ls=text.split('\n');
    const marker=ls[2]?.trim().match(/^医定行\s+(题目卷|答案卷)\s*·\s*卷号\s+([0-9A-F]{8})$/);
    if(!marker)return doc;
    if((marker[1]==='答案卷')!==key)throw Error(key?'请在另附答案表处选择答案卷':'请先选择题目卷，答案卷放在另附答案表中');
    const count=Number(ls[1].match(/·\s*(\d+)\s*题\s*$/)?.[1]);
    const paper=marker[2],groups=[],types=Object.entries(Core.types);
    for(let line of ls.slice(3)){
      line=line.trim();
      const head=line.match(/^(\d+)\.\s*【(单选题|多选题|判断题|填空题|简答题|答案)】(.*)$/);
      if(head){
        if(Number(head[1])!==groups.length+1||key!==(head[2]==='答案'))throw Error('试卷题号不连续，请检查 Word 文件');
        groups.push({n:head[1],label:head[2],body:[head[3]]});
      }else if(groups.length)groups.at(-1).body.push(line);
    }
    if(!groups.length||groups.length!==count||count>500)throw Error('卷面题数与实际题数不同，请检查后再导入');
    if(key){
      const items=groups.map(({n,body})=>{
        const at=body.findIndex(t=>t.startsWith('【解析】'));
        if(at<0)throw Error('第 '+n+' 题缺少解析标记，请检查答案卷');
        const ans=body.slice(0,at).filter(t=>!t.startsWith('【对应选项】')).join('\n').trim();
        const exp=body.slice(at).join('\n').slice(4).trim();
        return {n,ans,exp:exp==='暂无解析'?'':exp};
      });
      return {text:JSON.stringify(items),paper};
    }
    const rows=groups.map(({n,label,body})=>{
      const kind=types.find(x=>x[1]===label)?.[0],opts=[],images=[],stem=[];
      const objective=!['blank','short'].includes(kind);
      for(const line of body){
        const img=line.match(/^\{\{img:(\d+)\}\}$/);
        if(img&&doc.images[+img[1]]){images.push(doc.images[+img[1]]);continue}
        if(!objective&&/^_{40,}$/.test(line))continue;
        const opt=objective&&line.match(/^([A-Z])\.\s+(.*)$/);
        if(opt&&Core.ABC[opts.length]===opt[1])opts.push(opt[2]);
        else if(opts.length)opts[opts.length-1]+='\n'+line;
        else stem.push(line);
      }
      return Core.make({n,kind,stem:stem.join('\n').trim(),opts,images});
    });
    return {rows,paper,images:doc.images};
  }
  async function read(file,key=false,book=false,progress){
    if(file.size>MAX)throw Error('单个文件请控制在 32 MB 以内');
    const bytes=new Uint8Array(await file.arrayBuffer()),ext=file.name.toLowerCase().split('.').pop();
    if(ext==='xlsx'){const rows=excel(bytes,key);return key?{text:JSON.stringify(rows)}:{rows}}
    if(ext==='docx'){const doc=word(bytes);return book?doc:handout(doc,key)}
    if(ext==='pdf')return {text:await pdf(bytes,null,book,progress)};
    const text=decode(bytes);
    if(/^(csv|tsv)$/.test(ext)){
      const cells=Core.csv(text,ext==='tsv'||text.split('\n')[0].includes('\t')?'\t':',');
      if(!key)return {rows:Core.table(cells)};
      const rows=Core.answerTable(cells);
      if(!rows.length)throw Error('答案表需有「题号」「答案」两列及有效内容，可另加「解析」列');
      return {text:JSON.stringify(rows)};
    }
    if(key)return {text};
    if(ext==='json'){const json=JSON.parse(text);return {rows:parseJSON(json),title:json.meta?.title||json.name}}
    if(!/^(txt|md)$/.test(ext))throw Error('请使用 TXT、DOCX、XLSX、CSV、PDF 或 JSON');
    return {text};
  }
  return {pdf,scanImage,inflate,officeArchive,xml,read,excel,word,handout,parseJSON,base64};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Documents;
