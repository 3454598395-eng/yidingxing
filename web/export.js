'use strict';
// Minimal OPC (OOXML) package, using uncompressed ZIP entries so no remote conversion is needed.
const Booklet=(()=>{
  let selected=[],header='',content=[],paper='exam',mode='all';
  const clean=s=>String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
  function zip(entries){
    const encoder=new TextEncoder(),parts=[],directory=[];let pos=0,len=0;
    const table=Uint32Array.from({length:256},(_,x)=>{for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0xedb88320:0);return x});
    function head(n){let buf=new Uint8Array(n),dv=new DataView(buf.buffer);return {buf,w:(i,v)=>dv.setUint16(i,v,true),d:(i,v)=>dv.setUint32(i,v,true)}}
    for(const [path,value] of entries){
      const name=encoder.encode(path),data=typeof value==='string'?encoder.encode(value):value;
      let crc=0xffffffff;for(const b of data)crc=(crc>>>8)^table[(b^crc)&255];crc^=0xffffffff;
      const h=head(30);h.d(0,0x04034b50);h.w(4,20);h.w(6,0x0800);h.w(12,0x5d9b);h.d(14,crc);h.d(18,data.length);h.d(22,data.length);h.w(26,name.length);
      parts.push(h.buf,name,data);
      const c=head(46);c.d(0,0x02014b50);c.w(4,20);c.buf.set(h.buf.subarray(4),6);c.d(42,pos);directory.push(c.buf,name);
      pos+=30+name.length+data.length;len+=46+name.length;
    }
    const end=head(22);end.d(0,0x06054b50);end.w(8,entries.length);end.w(10,entries.length);end.d(12,len);end.d(16,pos);
    return new Blob([...parts,...directory,end.buf],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  }
  function docx(lines=content){
    const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',base='http://schemas.openxmlformats.org/package/2006/relationships';
    let body='',assets=[],relations='',extensions=new Set();
    for(const [kind,t] of lines){
      if(kind==='img'){
        const ext=t.slice(11,t.indexOf(';')),n=assets.length+1,path='media/image'+n+'.'+ext;
        const bytes=Uint8Array.from(atob(t.split(',')[1]),x=>x.charCodeAt(0));
        assets.push(['word/'+path,bytes]);extensions.add(ext);
        relations+=`<Relationship Id="i${n}" Type="${rel}/image" Target="${path}"/>`;
        const im=document.querySelector('img[data-img="'+n+'"]'),ratio=im?.naturalHeight&&im?.naturalWidth?im.naturalWidth/im.naturalHeight:1;
        const w=Math.round(Math.min(4700000,5000000*ratio)),h=Math.round(w/ratio);
        body+=`<w:p><w:r><w:drawing><wp:inline><wp:extent cx="${w}" cy="${h}"/><wp:docPr id="${n}" name="图${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="题图"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="i${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${w}" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
      }else for(const s of clean(t).split('\n')){
        const size=kind==='title'?37:kind==='h'?26:22;
        body+=`<w:p><w:pPr><w:spacing w:before="${kind==='h'?210:55}" w:after="80" w:line="355"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:eastAsia="宋体"/>${size>22?'<w:b/>':''}<w:color w:val="${size===37?'1F5BA3':'1D2A41'}"/><w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${esc(s)}</w:t></w:r></w:p>`;
      }
    }
    const xml='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    return zip([
      ['[Content_Types].xml',xml+`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${[...extensions].map(e=>`<Default Extension="${e}" ContentType="image/${e}"/>`).join('')}<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`],
      ['_rels/.rels',xml+`<Relationships xmlns="${base}"><Relationship Id="doc" Type="${rel}/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/_rels/document.xml.rels',xml+`<Relationships xmlns="${base}">${relations}</Relationships>`],
      ['word/document.xml',xml+`<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${rel}" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1040" w:left="1100" w:bottom="1040" w:right="1100"/></w:sectPr></w:body></w:document>`],...assets]);
  }
  function open(){
    const chapters=[...new Set(Q.map(q=>q.section||'未分章'))];
    modal('复习资料与试卷',`<small>${esc(b.name)} · 只导出可计分题。两份试卷使用相同题序，题目卷不附答案。</small>
      <label>选择内容<select id="paperScope" onchange="Booklet.count()"><option value="all">全部题目</option><option value="wrong">历史错题和没把握的题</option><option value="star">收藏</option>${chapters.map((x,i)=>`<option value="${i}">章节 · ${esc(x)}</option>`).join('')}</select></label>
      <label>导出格式<select id="paperKind" onchange="Booklet.count()"><option value="exam">空白试卷</option><option value="key">独立答案与解析</option><option value="notes">个人复习资料</option></select></label>
      <p id="pCount"></p>${big('查看并导出','Booklet.show()')}${wide('PDF 排版与答案位置',"Paper30.open(Booklet.rows(),b.name+' · 复习')")}${btn('让 AI 生成复习提纲','Coach.request(Booklet.rows())','soft')}
      ${b.guide?btn('查看已保存的提纲',"Booklet.guide()"):''}<small>每份最多 500 题，过长请按章节导出。AI 提纲选前 40 道有效文字题。</small>`);
    count();
  }
  function rows(){
    const v=$('paperScope').value;
    const chapter=[...new Set(Q.map(q=>q.section||'未分章'))][+v];
    return Q.filter(q=>valid(q)&&(v==='all'||(v==='wrong'?(q.r?.wrong||q.belief>0):v==='star'?q.star:(q.section||'未分章')===chapter)));
  }
  function count(){$('pCount').textContent=rows().length+' 道可用题目'}
  // Display the same non-secret paper label on both forms. It deliberately excludes solutions.
  function paperNumber(list){
    let num=0;
    for(const q of list){
      const line=JSON.stringify([q.kind,q.stem,q.opts,q.images]);
      for(let j=0;j<line.length;j++)num=(Math.imul(num,31)+line.charCodeAt(j))>>>0;
    }
    return num.toString(16).toUpperCase().padStart(8,'0');
  }
  function compose(list,kind,name){
    const notes=kind==='notes';
    const lines=[['title',name],['p',`医定行　·　${C.day()}　·　${list.length} 题`]];
    if(!notes)lines.push(['p','医定行 '+(kind==='key'?'答案卷':'题目卷')+' · 卷号 '+paperNumber(list)]);
    if(kind==='exam')lines.push(['p','姓名 __________________　　 得分 ___________']);
    if(notes){
      const weak=Pace.topics(list).slice(0,8);
      lines.push(['h','优先复习'],['p',weak.map(x=>x.key+' · 错 '+x.wrong+' 次 / 没把握 '+x.unsure+' 题').join('\n')||'暂无记录']);
      if(b.guide)lines.push(['h','本库 AI 提纲 · 请核对教材'],['p',b.guide]);
    }
    list.forEach((q,i)=>{
      if(kind==='key'){
        lines.push(['h',(i+1)+'. 【答案】'+q.ans]);
        if(q.opts.length)lines.push(['p','【对应选项】'+C.showAnswer(q)]);
        lines.push(['p','【解析】'+(q.exp||'暂无解析')]);return;
      }
      lines.push(['h',(i+1)+'. '+(kind==='exam'?'【'+C.types[q.kind]+'】':'')+q.stem]);
      for(const pic of q.images)if(C.pic(pic))lines.push(['img',pic]);
      for(let j=0;j<q.opts.length;j++)lines.push(['p',C.ABC[j]+'. '+q.opts[j]]);
      if(notes){
        lines.push(['p','参考　'+C.showAnswer(q)],['p',q.exp||'暂无解析']);
        if(q.note)lines.push(['p','我的笔记　'+q.note]);
        if(q.audit)for(const v of q.audit.proposals)if(v.citation)lines.push(['p',v.citation.loc+'　'+v.citation.quote]);
      }else if(!q.opts.length)lines.push(['p','_________________________________________________']);
    });
    return lines;
  }
  function show(){
    selected=rows();if(!selected.length||selected.length>500)return toast('请选择 1–500 道有效题');
    paper=$('paperKind').value;
    header=b.name+' · '+({exam:'练习卷',key:'答案与解析',notes:'复习资料'})[paper];
    content=compose(selected,paper,header);preview();
  }
  function guide(){header=b.name+' · AI 提纲';content=[['title',header],['p','AI 整理，请对照教材。'],['p',b.guide]];preview()}
  function html(){
    let i=0;return content.map(([k,t])=>k==='img'?`<img data-img="${++i}" alt="题图" src="${esc(t)}">`:`<p class="paper-${k}">${esc(t)}</p>`).join('');
  }
  function preview(){
    modal('导出预览',`<div class="transfer-row">${btn('导出 Word','Booklet.download()','soft')+btn('打印 / PDF','Booklet.print()','soft')}</div>
      <small>打印时可选择保存 PDF。Word 保留公式源码，题图请在预览中检查。</small><div class="paperview">${html()}</div>`);
  }
  async function download(){
    try{
      const blob=docx(),name=header.replace(/[/\\:*?"<>|]/g,'_').slice(0,72)+'.docx';
      if(blob.size>32*1024*1024)return toast('文件超过 32 MB，请拆分后导出');
      const ios=window.webkit?.messageHandlers?.ydxDocument;
      if(ios||window.YdxAndroid?.documentFile){
        const encoded=Documents.base64(new Uint8Array(await blob.arrayBuffer()));
        if(ios)ios.postMessage({name,encoded});else YdxAndroid.documentFile(name,encoded);
      }else{
        const el=document.createElement('a');el.href=URL.createObjectURL(blob);el.download=name;
        document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(el.href),60000);
      }
    }catch(e){toast('导出失败，请减少单次题量')}
  }
  function print(){
    const h=html(),ios=window.webkit?.messageHandlers?.ydxDocument;
    if(ios)ios.postMessage({print:h});
    else if(window.YdxAndroid?.printPaper)YdxAndroid.printPaper(h);
    else{document.body.classList.add('printing');window.print();setTimeout(()=>document.body.classList.remove('printing'),1500)}
  }
  return {open,rows,count,show,compose,docx,guide,download,print,zip};
})();
