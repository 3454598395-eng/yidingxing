'use strict';
const Core=(()=>{
  const ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ', types={single:'单选题',multi:'多选题',tf:'判断题',blank:'填空题',short:'简答题'};
  const clean=x=>String(x==null?'':x).trim(), id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,11);
  const lines=s=>clean(s).replace(/\r\n?/g,'\n').replace(/[\u200b\ufeff]/g,'');
  const pic=x=>/^data:image\/(?:png|gif|webp|jpe?g);base64,[a-zA-Z0-9+/=\s]+$/i.test(x||'');
  function kind(t,opts,a,stem){
    t=clean(t).toLowerCase();
    if(/判断|boolean|true.false|judge|^tf$/.test(t))return 'tf';
    if(/填空|fill|blank/.test(t))return 'blank';
    if(/简答|问答|主观|short|essay/.test(t))return 'short';
    if(/多选|多项|不定项|multi/.test(t))return 'multi';
    if(/单选|单项|single/.test(t))return 'single';
    if(!opts.length&&/^(正确|错误|对|错|√|×|true|false)$/i.test(a))return 'tf';
    if(!opts.length)return /_{2,}|（\s*）/.test(stem)?'blank':'short';
    if(opts.includes(a))return 'single';
    const letters=a.normalize('NFKC').toUpperCase().replace(/[,，、;；.。\s|\/]/g,'');
    return new Set(letters).size>1&&[...letters].every(c=>opts[ABC.indexOf(c)])?'multi':'single';
  }
  function canonical(q,v){
    let s=clean(v);
    if(!s)return '';
    if(!q.opts.length)return s;
    if(q.kind==='tf'){
      if(/^(是|对|正确|√|✓|true|T|1)$/i.test(s))return 'A';
      if(/^(否|错|错误|×|✗|false|F|0)$/i.test(s))return 'B';
    }
    const parts=s.normalize('NFKC').toUpperCase().replace(/[,，、;；.。\s|\/]/g,'');
    if(/^[A-Z]+$/.test(parts)&&[...parts].every(c=>q.opts[ABC.indexOf(c)])){
      const result=[...new Set(parts)].sort().join('');
      if(q.kind==='multi'||result.length===1)return result;
    }
    const i=q.opts.findIndex(o=>o&&o===s);
    return i<0?'':ABC[i];
  }
  const showAnswer=(q,a=q.ans)=>q.opts.length?[...a].map(c=>c+'  '+q.opts[ABC.indexOf(c)]).join('、'):a;
  function make(r,i=0){
    let stem=clean(r.stem??r.question??r.title??r.content??r.题干??r.题目);
    if(r.material&&typeof r.material==='string'&&!stem.startsWith(r.material))stem=r.material+'\n'+stem;
    let opts=r.options??r.opts??r.选项??[];
    if(!Array.isArray(opts))opts=typeof opts==='string'?opts.split('|'):Object.keys(opts).sort().map(k=>opts[k]);
    opts=Array.from(opts).map(x=>clean(x?.text??x?.content??x?.value??x)).slice(0,26);
    while(opts.length&&!opts.at(-1))opts.pop();
    let a=r.ans??r.answer??r.正确答案??r.答案??r.correctAnswer??(r.answerKeys?.length?r.answerKeys:r.answerText)??'';
    if(Array.isArray(a))a=a.join(opts.length?'':'；');
    a=clean(a).replace(/^(未知|暂无|待补充|未提供|[?？-]+)$/,'');
    const type=r.kind??r.typeLabel??r.type??r.题型,k=kind(type,opts,a,stem);
    if(k==='tf')opts=['正确','错误'];
    if(k==='short'||k==='blank')opts=[];
    const q={id:id(),n:clean(r.n??r.number??r.题号)||String(i+1),stem,opts,kind:k,
      exp:clean(r.exp??r.explanation??r.analysis??r.解析),section:clean(r.section??r.chapter??r.category??r.章节),
      score:Math.max(0.1,Math.min(1000,Number(r.score??r.分值)||1)),
      images:[].concat(r.images||r.image||[]).map(x=>x?.dataUrl??x?.src??x).filter(pic)};
    if(r.material&&stem.startsWith(r.material))q.material=r.material;
    if(typeof r.caseTag==='string'&&r.caseTag)q.caseTag=r.caseTag.slice(0,180);
    if(k==='blank'&&Array.isArray(r.blankAnswers)&&r.blankAnswers.length&&r.blankAnswers.every(g=>Array.isArray(g)&&g.length&&g.every(x=>typeof x==='string'&&x.trim()))){
      q.blankAnswers=r.blankAnswers.map(g=>g.map(clean));a=q.blankAnswers.map(g=>g[0]).join('；');
    }
    q.ans=canonical(q,a);
    if(k==='single'&&!q.ans&&(!clean(type)||r.inferredChoice))q.inferredChoice=true;
    if(a&&!q.ans)q.problem='答案与选项不符：'+a;
    if(r.problem)q.problem=clean(r.problem);
    return q;
  }
  function invalid(q){
    if(!q.stem)return '缺少题干';
    if(['single','multi'].includes(q.kind)&&(q.opts.length<2||q.opts.some(x=>!x)))return '选项不完整';
    return '';
  }
  const fingerprint=q=>JSON.stringify([q.stem.normalize('NFKC').replace(/\s+/g,''),q.kind,q.opts.map(x=>x.normalize('NFKC').trim()),q.images]);
  function dedupe(rows){
    const seen=new Map(),out=[];let duplicates=0,conflicts=0;
    for(const q of rows){
      const key=fingerprint(q),first=seen.get(key);
      if(!first){seen.set(key,q);out.push(q);continue}
      if(q.problem&&!first.problem){
        first.problem='重复题待核对：'+q.problem;first.ans='';first.exp='';conflicts++;
      }else if(q.ans&&first.ans&&q.ans!==first.ans){
        first.problem='重复题答案冲突：'+first.ans+' 与 '+q.ans;first.ans='';first.exp='';conflicts++;
      }else if(!first.problem){
        first.ans ||= q.ans;first.exp ||= q.exp;
      }
      duplicates++;
    }
    return {rows:out,duplicates,conflicts};
  }
  function csv(s,sep=','){
    const a=[];let row=[],buf='',quoted=false;
    s=lines(s)+'\n';
    for(let i=0;i<s.length;i++){
      const c=s[i];
      if(c==='"'){
        if(quoted&&s[i+1]==='"'){buf+='"';i++}else quoted=!quoted;
      }else if(!quoted&&(c===sep||c==='\n')){
        row.push(buf.trim());buf='';
        if(c==='\n'){if(row.some(Boolean))a.push(row);row=[]}
      }else buf+=c;
    }
    if(quoted)throw Error('表格引号未闭合，请检查原文件');
    return a;
  }
  function table(a){
    const start=a.findIndex(row=>row.some(v=>/^(题干|题目|问题|question|stem)$/i.test(clean(v))));
    if(start<0)throw Error('找不到「题干」列，请检查表头');
    const head=a[start].map(x=>clean(x).replace(/\s+/g,'').toLowerCase());
    const result=[];
    for(const row of a.slice(start+1)){
      const get=(...names)=>{let i=head.findIndex(v=>names.includes(v));return clean(i>=0?row[i]:'')};
      let stem=get('题干','题目','问题','question','stem');if(!stem)continue;
      const material=get('共用病例','共用题干','材料','material','context');
      if(material&&!stem.startsWith(material))stem=material+'\n'+stem;
      const options=[...ABC.toLowerCase()].map(c=>get(c,'选项'+c,'option'+c));
      result.push(make({stem,material,options,n:get('题号','序号','number'),type:get('题型','类型','type'),ans:get('正确答案','答案','参考答案','answer'),exp:get('解析','答案解析','分析','explanation','analysis'),section:get('章节','chapter','section'),score:get('分值','score')},result.length));
    }
    return result;
  }
  const answerRE=/^[【\[]?(?:正确答案|参考答案|答案|答)(?:[】\]]\s*[:：]?|\s*[:：]|\s+|(?=[A-Z]{1,8}$))\s*(.*)$/;
  const expRE=/^[【\[]?(?:答案解析|解析|分析|详解)(?:[】\]]\s*[:：]?|\s*[:：]|\s+)\s*(.*)$/;
  // Keep table cells intact. Numbers inside explanations must never become answer keys.
  function answerTable(rows){
    let columns;
    const out=[];
    for(const row of rows){
      if(!columns){
        const h=row.map(v=>clean(v).normalize('NFKC').replace(/\s+/g,'').toLowerCase());
        const n=h.findIndex(v=>/^(题号|序号|编号|number|no\.?|id)$/.test(v));
        const a=h.findIndex(v=>/^(正确答案|答案|参考答案|标准答案|answer|ans)$/.test(v));
        const e=h.findIndex(v=>/^(解析|答案解析|分析|详解|explanation|analysis|exp)$/.test(v));
        if(n>=0&&a>=0)columns=[n,a,e];
        continue;
      }
      const [n,ans,exp]=columns.map(i=>clean(row[i]));
      if(n&&(ans||exp))out.push({n,ans,exp});
    }
    return out;
  }
  function mergeKey(rows,key){
    if(!key)return 0;
    const byNum=new Map(),added=new Set();
    const number=n=>clean(n).normalize('NFKC').replace(/^0+(?=\d+$)/,'');
    for(const q of rows){const n=number(q.n);byNum.set(n,byNum.has(n)?null:q)}
    let items=[];
    const raw=lines(key);
    if(raw.startsWith('[{')){
      try{items=JSON.parse(raw)}catch{/* Parse as ordinary text below. */}
    }else if(/^(?:题号|序号|编号|答案|正确答案|参考答案|number|answer)[,\t]/im.test(raw)){
      items=answerTable(csv(raw,raw.includes('\t')?'\t':','));
    }
    if(!items.length){
      for(let line of raw.split('\n')){
        line=line.trim();
        if(expRE.test(line)&&items.length){items.at(-1).exp ||= line.match(expRE)[1];continue}
        const split=line.search(/[【\[]?(?:答案解析|解析|详解)[】\]:：]/);
        const prompt=split<0?line:line.slice(0,split);
        const exp=split<0?'':line.slice(split).replace(expRE,'$1');
        const parts=prompt.split(/\s+(?=\d+\s*[.、:：)）]?\s*[A-Za-z正确错误对错√×]+(?:\s|$))/);
        for(const [i,part] of parts.entries()){
          const m=part.match(/^(\d+)\s*(?:[.、:：)）]\s*|\s+|(?=[A-Za-z正确错误对错√×]))(.*)$/);
          if(m)items.push({n:m[1],ans:m[2].replace(answerRE,'$1'),exp:i===parts.length-1?exp:''});
        }
      }
    }
    for(const item of items){
      const q=byNum.get(number(item?.n));if(!q||q.problem)continue;
      const v=clean(item.ans),e=clean(item.exp);
      if(!v){if(q.ans)q.exp ||= e;continue}
      if(q.inferredChoice&&!q.ans&&kind('',q.opts,v,q.stem)==='multi')q.kind='multi';
      const val=canonical(q,v);
      if(!val||(q.ans&&q.ans!==val)){
        q.problem=!val?'答案表与选项不符：'+v:'与答案表冲突：'+q.ans+' 与 '+val;
        q.ans='';q.exp='';added.delete(q);continue;
      }
      if(!q.ans)added.add(q);
      q.ans=val;q.exp ||= e;
    }
    return added.size;
  }
  // An explicit number range takes precedence over punctuation variations.
  function commonHeader(line){
    const t=line.replace(/^[（(【\[]\s*/,'').replace(/[）)】\]](?=\s*[:：]?\s*$)/,'').trim();
    const ranged=t.match(/^(?:(?:根据|阅读|结合|参照|请阅读)?(?:下列|下述|以下|下方|如下)?(?:材料|资料|病例|病历|案例|题干|信息|情境|题目)(?:，|,|\s)*(?:回答|完成|请回答|请完成)?|(?:[Aa][34](?:[\/、][Aa]?4)?(?:型题?)?)?\s*[:：]?\s*|共用(?:题干|病例|材料|备选答案|选项)(?:题)?[（(：:\s]*)第?\s*(\d{1,6})\s*[-–—~～至到]\s*(\d{1,6})\s*(?:小?题)?\s*[）)]?\s*(?:共用(?:以下|下列)?(?:题干|材料|病例|案例|资料|备选答案|备选项|选项)|共用一个题干)?[）】\]]?\s*[:：]?\s*(.*)$/i);
    if(ranged&&/共用|材料|病例|病历|案例|题干|资料|情境|信息|回答|完成|^A[34]/i.test(t)&&+ranged[2]>=+ranged[1]){
      return {from:+ranged[1],to:+ranged[2],body:ranged[3],options:/共用(?:以下|下列)?(?:备选答案|备选项|选项)/.test(t)};
    }
    const simple=t.match(/^(共用(?:题干|材料|资料|病例|案例|备选答案|备选项|选项)题?|材料题|病例组|案例题|(?:[Aa][34](?:[\/、][Aa]?4)?)(?:型题?)?)(?:[】）\]]|[:：]|\s|$)\s*[:：]?\s*(.*)$/);
    if(simple)return {from:1,to:Infinity,body:simple[2],options:/选项|备选/.test(simple[1])};
    return null;
  }
  function appendContext(r,ctx,images){
    if(!ctx||+r.n<ctx.from||+r.n>ctx.to)return;
    const common=ctx.body.replace(/\{\{img:(\d+)\}\}/g,(_,i)=>{if(images[i])r.images.push(images[i]);return ''}).trim();
    r.caseTag=ctx.tag;
    if(ctx.options){
      const opts=common.split(/(?:^|\s+)(?=[A-H][.、．:：)）])/).filter(Boolean);
      for(const v of opts){const m=/^([A-H])[.、．:：)）]\s*([\s\S]+)/.exec(v);if(m)r.options[ABC.indexOf(m[1])]=m[2].trim()}
      if(r.options.length)r.type='单选题';
      else r.problem='共用选项未识别，请核对材料';
    }else if(common){
      r.stem=common+'\n';
      r.material=common;
    }
  }

  function parseText(src,images=[]){
    let data=lines(src).replace(/[Ａ-Ｚ０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));
    const rows=[];let row=null,group='',section='',part='',key='',context=null;
    const tail=data.match(/\n\s*(?:(?:第[一二三四五六七八九十]+部分|[一二三四五六七八九十]+)[、. ]\s*)?【?(?:参考答案|答案及解析|答案汇总|标准答案|答案)】?\s*[:：]?\s*\n(?=\s*\d+)/);
    if(tail){key=data.slice(tail.index+tail[0].length);data=data.slice(0,tail.index)}
    function push(){
      if(!row)return;
      if(row.stem||row.images.length){
        if(!row.stem)row.stem='请根据题图作答';
        const inner=row.stem.match(/[（(]\s*([A-H]{1,8}|正确|错误|√|×)\s*[)）]\s*[。?？]?$/);
        if(inner&&(row.options.length||/判断/.test(row.type))&&!row.ans){row.ans=inner[1];row.stem=row.stem.replace(inner[0],'（　）')}
        rows.push(make(row,rows.length));
      }
      row=null;
    }
    const startRow=(n='')=>{row={n,stem:'',ans:'',exp:'',type:group,section,options:[],images:[]};part='stem'};
    const source=data.split('\n').map(l=>l.trim()).filter(Boolean);
    const indexRE=/^(?:第\s*)?(\d{1,6})\s*(?:题[.、：:]?|[、．)）]|[.](?!\d)|[:：])\s*(.*)$/;
    const groupRE=/^(?:[一二三四五六七八九十\d]+[、.．]\s*)?[【(（\[]?(单项选择题|单选题|多项选择题|多选题|不定项选择题|判断题|填空题|简答题|问答题)[】）)\]]?(?:\s*[（(].*)?$/;
    for(let j=0;j<source.length;j++){
      let l=source[j],next=source[j+1]||'';
      const sect=l.match(/^(?:#{1,4}\s+|章节\s*[:：]\s*|(?=第[一二三四五六七八九十百\d]+章))(.+)$/);
      if(sect){push();section=sect[1];group='';context=null;continue}
      const g=l.match(groupRE);
      if(g){push();group=g[1];context=null;continue}
      const ctx=commonHeader(l);
      if(ctx){push();context=ctx;context.tag=id();continue}
      if(/^(?:【?(?:共用材料结束|材料结束|独立题|以下为独立题|共用题干结束)】?|[Aa][12]型题?)[:：]?$/.test(l)){push();context=null;group='';continue}
      const m=l.match(indexRE);
      if(context&&row&&context.to===Infinity&&m&&+m[1]<=+row.n){context=null}
      if(context&&row&&/^(?:补充资料|新增资料|进一步检查|补充病史|新资料|病情变化)[:：]/.test(l)&&indexRE.test(next)){
        push();context.body+='\n'+l;continue;
      }
      if(!m&&!context&&l.length<=60&&!/[？?。；：:]|\{\{img:/.test(l)&&
        (indexRE.test(next)||groupRE.test(next)||/^第[一二三四五六七八九十百\d]+章/.test(next))&&
        ((!row&&!rows.length)||/(?:题库|试卷|练习题|练习册|试题集|模拟卷|复习题|章节练习)$/.test(l))){
        push();section=l;group='';continue;
      }
      if(!m&&!row&&context){context.body+=(context.body?'\n':'')+l;continue}
      if(m){
        push();startRow(m[1]);l=m[2];
        if(context&&+m[1]>context.to)context=null;
        appendContext(row,context,images);
      }
      if(!row&&!m&&/^(试卷|考试|答题说明|注意事项|姓名|学号)|^.{0,32}(试卷|考试题|试题集)$/.test(l))continue;
      if(!row)startRow();
      const tt=l.match(/^[【[(（]?(单选题?|单项选择题|多选题?|多项选择题|不定项选择题|判断题?|填空题?|简答题?|问答题?)[】\])）：:]\s*[:：]?\s*(.*)/);
      if(tt){row.type=tt[1];l=tt[2]}
      l=l.replace(/\{\{img:(\d+)\}\}/g,(_,i)=>{if(images[i])row.images.push(images[i]);return ''});
      l=l.replace(/答案解析\s*[:：]/g,'解析：').replace(/([【[]?(?:正确答案|参考答案|答案|解析|详解)(?:[】\]]\s*[:：]?|[:：]))/g,'\n$1');
      for(let seg of l.split('\n')){
        seg=seg.trim();if(!seg)continue;
        let mm;
        if((mm=seg.match(expRE))){row.exp=mm[1];part='exp';continue}
        if((mm=seg.match(answerRE))){row.ans=mm[1];part='ans';continue}
        if(part!=='exp'&&part!=='ans'){
          // A single letter in "A student" or "维生素 A 的…" is not an option.
          let bits=[...seg.matchAll(/(?:^|(?<=[\s。？?）)；;：:]))([A-Ha-h])[.、．:：)）]\s*/g)];
          if(!bits.length&&row.stem&&/^[A-H]\s+\S/.test(seg)){
            const loose=[...seg.matchAll(/(?:^|(?<=\s))([A-H])\s+(?=\S)/g)];
            if(row.options.length||/^B\s+\S/.test(next)||loose[1]?.[1]==='B')bits=loose;
          }
          if(!row.options.length&&bits.length&&bits[0][1].toUpperCase()!=='A'&&bits[0].index===0&&!row.stem)
            bits=bits.slice(1);
          if(bits.length){
            const lead=seg.slice(0,bits[0].index).trim();if(lead)row.stem+=lead;
            for(let k=0;k<bits.length;k++){
              const opt=bits[k];const j=ABC.indexOf(opt[1].toUpperCase());
              row.options[j]=seg.slice(opt.index+opt[0].length,bits[k+1]?.index).trim();part=j;
            }
            continue;
          }
        }
        if(typeof part==='number')row.options[part]+='\n'+seg;
        else row[part]+=(row[part]&&!row[part].endsWith('\n')?'\n':'')+seg;
      }
    }
    push();if(key)mergeKey(rows,key);return rows;
  }
  const day=(time=Date.now())=>{const d=new Date(time);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const after=(time,n)=>{const d=new Date(time);d.setDate(d.getDate()+n);return d.getTime()};
  function review(prev,ok,now=Date.now(),manual=false){
    const s={...(prev||{}),last:now,tries:(prev?.tries||0)+1,ok};
    const prior=Math.max(1.3,Math.min(2.8,Number(s.ease)||2.4));
    if(!ok){
      s.wrong=(s.wrong||0)+1;s.needs=true;s.stage=0;s.due=now;
      s.interval=0;s.ease=Math.max(1.3,prior-.25);s.strength=0;return s;
    }
    if(s.needs&&(manual||!s.due||day(s.due)<=day(now))){
      const stage=s.stage=Math.min(5,(s.stage||0)+1);
      s.ease=Math.min(2.8,prior+.06);
      s.interval=stage===1?1:stage===2?6:Math.round((s.interval||[1,1,6,7,14][stage-1]||6)*s.ease);
      s.strength=Math.min(1,(s.strength??(stage-1)*.22)+.17+s.ease*.026);
      s.needs=s.interval<30&&(s.stage<4||s.strength<.85);
      s.due=s.needs?after(now,s.interval):0;
    }
    return s;
  }
  function graded(q,answer){
    const normal=a=>clean(a).normalize('NFKC').replace(/[，,、;；\r\n]+/g,';').replace(/\s+/g,'');
    if(!q.ans||q.problem||invalid(q))return null;
    if(q.kind==='blank'&&q.blankAnswers){
      const pieces=clean(answer).split(/[;；\r\n]+/);
      return pieces.length===q.blankAnswers.length&&q.blankAnswers.every((g,i)=>g.some(x=>normal(x)===normal(pieces[i])));
    }
    return q.opts.length?canonical(q,answer)===q.ans:normal(q.ans)===normal(answer);
  }
  function suggestion(q,item){
    if(!item||typeof item!=='object'||q.problem||q.images.length||invalid(q))return null;
    const proposed=canonical(q,item.answer??item.ans),ex=clean(item.explanation??item.exp);
    if(item.uncertain===true||item.confidence==='low'||item.conflict===true||!proposed||q.ans&&q.ans!==proposed||(!q.exp&&!ex))return null;
    return {ans:q.ans||proposed,exp:q.exp||ex};
  }
  return {ABC,types,clean,id,pic,make,invalid,canonical,showAnswer,fingerprint,dedupe,csv,table,answerTable,mergeKey,parseText,day,after,review,graded,suggestion};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Core;
