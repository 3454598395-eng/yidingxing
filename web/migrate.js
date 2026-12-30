'use strict';
// A read-only adapter. Convert the documented shapes into the current, validated backup format.
const Migration=(()=>{
  const arr=x=>Array.isArray(x)?x:[];
  const tags=(b,id)=>JSON.stringify([String(b),String(id)]);
  function unpack(bytes){
    const files=Documents.officeArchive(bytes);
    const names=[...files.keys()].filter(n=>/(^|\/)backup\.json$/i.test(n));
    if(names.length!==1)throw Error('ZIP 中需要唯一的 backup.json，请选择原版导出的备份。');
    const path=names[0],prefix=path.slice(0,path.lastIndexOf('/')+1);
    return read(new TextDecoder().decode(files.get(path)()),files,prefix);
  }
  function read(raw,files=new Map(),prefix=''){
    YdxBackup.size(raw.length);
    let outer;
    try{outer=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{return YdxBackup.parse(raw)}
    const x=outer?.native?.banks?.length?outer.native:outer;
    if(!arr(x?.banks).some(b=>Array.isArray(b?.questions)))return YdxBackup.parse(raw);
    const byId=new Map(),index=new Map(),log=[],cache=new Map(),banks=[];
    let unsupported=0,lost=0,matched=0,skipped=0,total=0,imageBytes=0;
    function picture(value){
      let path=value?.dataUrl||value?.src||value?.path||value?.file||value?.assetPath||value?.uri||value;
      if(typeof path!=='string')return '';
      if(C.pic(path))return path;
      path=path.replace(/^(\.\/|\/)/,'');
      if(!path||path.includes('..')||path.includes(':'))return '';
      const name=[prefix+path,path,prefix+'assets/'+path].find(k=>files.has(k));
      if(!name)return '';
      if(cache.has(name))return cache.get(name);
      const data=files.get(name)();
      const h=Array.from(data.subarray(0,12)).map(x=>x.toString(16).padStart(2,'0')).join('');
      const mime=h.startsWith('89504e470d0a1a0a')?'png':h.startsWith('ffd8ff')?'jpeg':h.startsWith('47494638')?'gif':/^52494646.{8}57454250/.test(h)?'webp':'';
      if(!mime)return '';
      const url='data:image/'+mime+';base64,'+Documents.base64(data);cache.set(name,url);return url;
    }
    for(const bank of x.banks){
      const name=String(bank.name||bank.title||'迁移题库'),rows=[];
      for(const [i,old] of arr(bank.questions).entries()){
        if(++total>200000)throw Error('请按题库拆分后恢复');
        if(!old||typeof old!=='object'){skipped++;continue}
        const mid=String(old.id??old.questionId??i),oid=bank.id??bank.bankId??name;
        let opts=old.options??old.choices,unknown=false;
        if(Array.isArray(opts)){
          const norm=[];
          opts.forEach((o,j)=>{
            const k=o?.key?C.ABC.indexOf(String(o.key).toUpperCase()):j;
            if(k<0||k>=26||norm[k]!=null){unknown=true;return}
            norm[k]=o;
          });
          opts=norm;
        }
        const q=C.make({...old,options:opts,images:[]},i);
        if(!q.stem){skipped++;continue}
        if(unknown)q.problem='原选项编号异常，请核对原文';
        for(const item of [].concat(old.images||old.image||[])){
          const url=picture(item);
          if(url){
            imageBytes+=url.length;YdxBackup.size(imageBytes);q.images.push(url);
          }else{lost++;q.problem='原题图片缺失，请补图或核对原文'}
        }
        if(old.favorite===true||old.star===true)q.star=true;
        if(typeof old.note==='string')q.note=old.note;
        const id=tags(oid,mid);
        byId.set(id,byId.has(id)?null:q);
        index.set(mid,index.has(mid)?null:q);
        rows.push(q);
      }
      if(rows.length)banks.push({name,rows});
    }
    if(!banks.length)throw Error('未识别出原版题库，原备份不会被改动。');
    function lookup(e,bid){
      const id=String(e?.question?.id??e?.questionId??e?.id??e);
      const b=e?.bankId??e?.sourceBankId??bid;
      const q=b==null?index.get(id):byId.get(tags(b,id));
      if(!q)unsupported++;
      return q;
    }
    function entries(group,callback){
      if(Array.isArray(group))for(const e of group){const q=lookup(e);if(q)callback(q,e)}
      else if(group&&typeof group==='object')for(const [bid,items] of Object.entries(group)){
        if(Array.isArray(items))for(const e of items){const q=lookup(e,bid);if(q)callback(q,e)}
        else if(items&&typeof items==='object'&&items.questionId){const q=lookup(items);if(q)callback(q,items)}
        else unsupported++;
      }
    }
    entries(x.favoriteQuestions??x.favorites,q=>q.star=true);
    entries(x.questionNotes??x.notes,(q,e)=>{
      const note=e.text??e.note??e.content;
      if(typeof note==='string')q.note=note;else unsupported++;
    });
    const epoch=v=>{let t=Number(v)||Date.parse(v);return t>0&&t<253402300800000?Math.floor(t):0};
    for(const rec of arr(x.studyRecords??x.records)){
      const at=epoch(rec.timestamp||rec.date||rec.startedAt);
      if(!at||!arr(rec.questionResults??rec.details).length){unsupported++;continue}
      for(const d of arr(rec.questionResults??rec.details)){
        const q=lookup(d,rec.bankId);if(!q)continue;
        if(typeof d.correct!=='boolean'){unsupported++;continue}
        const r=q.r??={tries:0,wrong:0,last:0};r.tries++;if(!d.correct)r.wrong++;
        if(at>=r.last){r.last=at;r.ok=d.correct}
        log.push({id:q.id,at,day:C.day(at),ok:d.correct});
        if(log.length>1000000)throw Error('练习记录过多，请按题库拆分');
      }
    }
    entries(x.wrongBook,(q,e)=>{
      const r=q.r??={tries:0,wrong:0,last:0};
      r.wrong=Math.max(r.wrong,Math.trunc(Number(e.wrongCount)||1));
      r.tries=Math.max(r.tries,r.wrong+Math.max(0,Math.trunc(Number(e.rightCount)||0)));
      r.last=Math.max(r.last,epoch(e.lastWrongAt||e.timestamp),epoch(e.lastCorrectAt));r.stage=0;
      q.mastered=/^(?:已掌握|mastered)$/i.test(e.status||'');
      r.needs=!q.mastered;r.due=epoch(e.nextReviewAt)||Date.now();matched++;
    });
    const data=YdxBackup.parse(JSON.stringify({format:'YiDingXing',version:'0.4',banks,log}));
    data.notice=`原版迁移 · 匹配错题 ${matched} 条，缺图 ${lost} 张，跳过空题 ${skipped} 道，未匹配记录 ${unsupported} 条。仅迁移能识别的明细、收藏和文字笔记。原版手写、考试现场、进度及设置不迁移，请保留原备份。`;
    return data;
  }
  return {read,unpack};
})();
