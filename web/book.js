
'use strict';
// Opt-in only for a tagged, numbered PDF with a per-chapter count and a key after each question.
const TaggedBook=(()=>{
  const key=s=>s.normalize('NFKC').replace(/\s+/gu,'');
  const templates=[
    '结合题干关键信息，#最符合题意。','结合题干条件，#是适宜的药物或处理选择。',
    '题干要求选出不符合教材表述或不符合题意的一项；#与相应知识点不符。','#符合题干所问概念或特点。',
    '#，这是本题对应的作用机制或关键环节。','#是导致题干所述现象或结果的主要原因。','#符合题干所述用药目的。','#是题干所问结构的主要分布部位。'
  ].map(key);
  // Restore displaced glyphs in the observed PDF text layer. Never infer new numbers.
  const glyphs=x=>x.trim().replace(/\s*\n\s*/g,'')
    .replace(/([tT])\s*\/\s*(=[\d.~A-Za-z≈/ ]{1,25})?₁\s*₂/g,'$1₁/₂$2')
    .replace(/C\s*\/K\s*₀/g,'C₀/K').replace(/LD\s*\/ED₅₀\s*₅₀/g,'LD₅₀/ED₅₀')
    .replace(/Na\s*-K⁺\s*⁺/g,'Na⁺-K⁺').replace(/Na\s*-Ca⁺\s*²⁺/g,'Na⁺-Ca²⁺')
    .replace(/h\s*⁻\s*¹/g,'h⁻¹').replace(/([αβ])\s+([₁₂₃])/g,'$1$2');
  function parse(text){
    if(!text||!/^CHAPTER \d+\s*\n第\s*\d+\s*章/m.test(text)||!/^A\s*型单选题\s*·\s*\d+\s*道\s*·\s*原卷/m.test(text)||!text.includes('【答案】'))return null;
    const lines=text.replace(/\r/g,'').split('\n'),pages=[],questions=[],chapters=[];
    let chapter;
    const starts=lines.flatMap((s,i)=>/^—\s*\d+\s*—$/.test(s.trim())?[i]:[]);
    if(!starts.length)return null;
    const check=(yes,detail)=>{if(!yes)throw Error('分章核对未通过，'+detail+'。请核对原页后重试')};
    const finish=()=>{if(chapter)check(chapter.target===chapter.size,chapter.title+' 标注 '+chapter.target+' 题，读到 '+chapter.size+' 题')};
    const total=text.slice(0,text.indexOf('CHAPTER ')).match(/(\d+)\s*章\s*·\s*(\d+)\s*道/);
    for(let i=0;i<starts.length;i++){
      const id=starts[i],page=Number(lines[id].match(/\d+/)[0]),end=starts[i+1]??lines.length;
      const raw=lines.slice(Math.max(0,id-1),i+1<starts.length?end-1:end).join('\n').trim();
      let body=raw.slice(raw.indexOf(lines[id])+lines[id].length).trim();
      if(!chapter&&!body.startsWith('CHAPTER')){check(!body.includes('【答案】'),'第 '+page+' 页有未识别的答案');continue}
      if(body.startsWith('CHAPTER')){
        finish();
        const h=body.match(/^CHAPTER\s+(\d+)\n第\s*(\d+)\s*章\s*([\s\S]+?)\nA\s*型单选题\s*·\s*(\d+)\s*道\s*·\s*原卷(选项完整|仅答案要点（未列选项）)\n/);
        check(h,'第 '+page+' 页章节标识不全');
        chapter={title:'第'+h[2]+'章 '+glyphs(h[3]),chapter:Number(h[2]),target:Number(h[4]),full:h[5]==='选项完整',size:0};
        check(!chapters.some(c=>c.chapter===chapter.chapter),'章节重复');
        chapters.push(chapter);body=body.slice(h[0].length);
      }
      if(!body){pages.push({page,keys:[],text:raw});continue}
      const blocks=body.split(/(?=^\d{2}[ \t]+)/m),keys=[];
      check(!pages.length||page===pages.at(-1).page+1,'第 '+page+' 页前页码不连续');
      for(const block of blocks){
        const m=block.match(/^(\d\d)[ \t]+([\s\S]+?)【答案】\s*([A-E])\s*([\s\S]*?)【解析】\s*([\s\S]+)$/);
        check(m&&m[1]===String(++chapter.size).padStart(2,'0')&&(block.match(/【答案】/g)||[]).length===1&&(block.match(/【解析】/g)||[]).length===1,'第 '+page+' 页题号、答案或解析缺失');
        const [,n,head,letter,hint,tail]=m;
        const [detail,remark='']=tail.split('【原稿备注】');
        const parts=head.split(/(?:^|\s)([A-E])\.\s*/);
        const opts=parts.filter((_,j)=>j>0&&j%2===0).map(glyphs),labels=parts.filter((_,j)=>j%2===1).join('');
        const q={n,stem:glyphs(parts[0]),opts,letter,hint:glyphs(hint),exp:glyphs(detail),note:glyphs(remark),page,chapter:chapter.chapter,section:chapter.title};
        check(q.stem&&q.exp&&(chapter.full?labels==='ABCDE'&&opts.every(Boolean)&&!q.hint:!opts.length&&q.hint),'第 '+page+' 页第 '+n+' 题选项或要点不完整');
        keys.push({n,letter});questions.push(q);
      }
      pages.push({page,keys,text:raw});
    }
    finish();
    check(questions.length>0&&questions.length===(text.match(/【答案】/g)||[]).length&&questions.length===(text.match(/【解析】/g)||[]).length,'全书题数和答案数不符');
    if(total)check(+total[1]===chapters.length&&+total[2]===questions.length,'封面与正文题量不一致');
    const groups=new Map();
    for(const q of questions){
      const id=JSON.stringify([key(q.stem),q.opts.map(key)]);
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(q);
    }
    for(const group of groups.values())if(group.length>1){
      const differs=new Set(group.map(q=>key(q.hint||q.letter))).size>1;
      for(const q of group)q.dup=differs?'同题干，答案不同':'同题干，答案相同';
    }
    const rows=questions.map((q,i)=>{
      const short=!!q.hint;
      const issue=q.alerts=[];
      q.template=short?templates.findIndex(t=>t.replace('#',key(q.hint))===key(q.exp))+1:0;
      if(/[⋯…]|\.{3,}/.test(q.stem))issue.push('原题有省略');
      if(q.dup)issue.push(q.dup);
      if(q.note)issue.push('有原稿备注');
      const mismatch=/0\.001[（(]99\.9%解离/.test(key(q.exp));
      if(mismatch)issue.push('解析数值矛盾');
      if(q.template===3&&/无效$/.test(q.stem))issue.push('解析疑似误读否定词');
      let hold='';
      if(/如下表|见下图/.test(q.stem))hold='题干引用图表，请核对原图';
      else if(short&&/^以上(都|均)/.test(q.hint))hold='答案依赖未列出的选项';
      else if(q.dup==='同题干，答案不同')hold='同题干对应不同要点，须结合原选项';
      else if(short&&/^(口干现象属于|因为此案例|导致患者.{0,6}上述症状|患者.{0,6}上述症状|应考虑首选.{0,8}纠正该患者|合用.{1,10}可增加该药)|上述药物治疗|该药物常交替/.test(q.stem))hold='可能缺少关联前文';
      if(hold)issue.push(hold);
      q.hold=hold;
      const info='第 '+q.page+' 页 · 原题 '+q.n+(short?' · 原卷 '+q.letter:'');
      const message=[];
      if(mismatch)message.push('原解析把 0.001 写成了 99.9% 解离。0.001 对应约 0.1%，请核对原书。');
      if(q.dup)message.push(q.dup+'。已保留各题来源。');
      if(issue.includes('原题有省略'))message.push('原题有省略，未补写病例。');
      if(hold)message.push('暂不计分。原卷要点为「'+q.hint+'」，需核对资料。');
      if(short&&!hold)message.push('原卷未列选项，按要点自评。'+(q.template?'原解析套用答案，未提供独立依据。':''));
      if(issue.includes('解析疑似误读否定词'))message.push('注意区分题目问「无效」和要求选择错误项。');
      if(!q.template&&!mismatch)message.push(q.exp);
      if(q.note)message.push('原稿备注　'+q.note);
      message.push(info);
      const row=Core.make({n:q.n,section:q.section,stem:(q.dup?'〔第'+q.chapter+'章 · '+q.n+'〕':'')+q.stem,kind:short?'short':'single',opts:q.opts,ans:short?q.hint:q.letter,exp:message.join('\n')},i);
      if(hold)row.problem=hold;
      row.booklet={page:q.page,n:q.n,letter:q.letter,originalExplanation:q.exp,originalNote:q.note,issues:issue,template:q.template};
      return row;
    });
    return {pages,questions,chapters,rows};
  }
  return {parse,templates};
})();

