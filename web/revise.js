'use strict';
// Edit a single imported question, with optional local replacement of a missing illustration.
const Revise=(()=>{
  let target,pictures;
  const fields=['kind','stem','opts','images','exp','ans','section','problem','material','blankAnswers','verified','source','answerSource','explanationSource','flagReview','inferredChoice'];
  function open(){
    if(Lab.running())return toast("请先暂停批量整理");
    target=page==='练习'&&!Modes34.paper(session)?session.rows[idx]:page==='AI 核对'?queue()[aiIndex]:null;
    if(!target)return;
    const q=target;pictures=q.images.slice();
    modal('修正原题',`<small>按原选项顺序修改。保存不重算历史成绩，当前草稿会清除，保留笔记和收藏。</small>
      <div class="fields"><label>题型<select id="revKind" onchange="Revise.toggle()">${Object.entries(C.types).map(([k,v])=>`<option value="${k}" ${k===q.kind?'selected':''}>${v}</option>`).join('')}</select></label><label>章节<input id="revSection" maxlength="300" value="${esc(q.section)}"></label></div>
      <label>题干<textarea id="revStem" rows="4">${esc(q.stem)}</textarea></label>
      <label id="revGroup">选项 · 每行一项，省略字母<textarea id="revOpts" rows="4">${esc(q.opts.join('\n'))}</textarea></label>
      <div id="revImages"></div><label>补充题图<input type="file" accept="image/png,image/webp,image/jpeg,image/gif" id="revFile" onchange="Revise.picture(this)"></label>
      <label>答案 · 可留空，待 AI 补全<input id="revAns" value="${esc(q.ans)}"></label>
      <label>解析<textarea id="revExp" rows="3">${esc(q.exp)}</textarea></label>
      ${q.problem?'<p class="form-alert">'+esc(q.problem)+'</p>':''}
      ${big('确认修正并保存','Revise.commit()')}${q.lastEdit?btn('撤销上一次修正','Revise.restore()','soft'):''}`);
    toggle();gallery();
  }
  function toggle(){$('revGroup').hidden=!['single','multi'].includes($('revKind').value)}
  function gallery(){$('revImages').innerHTML=pictures.map((x,i)=>`<img alt="原题图片" src="${esc(x)}">${btn('移除第 '+(i+1)+' 张','Revise.remove('+i+')')}`).join('')}
  async function picture(input){
    const f=input.files[0];if(!f)return;
    if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)||f.size>5*1024*1024){input.value='';return toast('请用 5 MB 内的 PNG、JPEG、GIF 或 WebP 图片')}
    const save=$('overlay').querySelector('.primary');save.disabled=true;
    try{
      const url='data:'+f.type+';base64,'+Documents.base64(new Uint8Array(await f.arrayBuffer()));
      const img=new Image();img.src=url;await img.decode();
      if(input!==$('revFile'))return;
      pictures.push(url);gallery();
    }catch{toast('未能读取图片，请重新选择')}
    finally{save.disabled=false;input.value=''}
  }
  function finish(data,undo){
    const q=target;if(!q||!Q.includes(q)||!$('revKind'))return;
    delete q.audit;delete q.versions;delete q.original;
    if(!undo)q.lastEdit=Object.fromEntries(fields.filter(k=>q[k]!=null).map(k=>[k,q[k]]));
    else delete q.lastEdit;
    for(const k of fields)if(data[k]!=null)q[k]=data[k];else delete q[k];
    if(b.round)delete b.round[q.id];
    AIReview.forget(q.id);AIReview.persist();
    if(page==='练习'){session.res[idx]={v:'',order:null};quiz()}else render();
    toast(undo?'已撤销修正':'已保存，历史成绩保留');
  }
  function restore(){
    if(target?.lastEdit&&confirm('恢复上一次手动修改前的题目与答案？之后生成的本题草稿会清除。'))finish(target.lastEdit,true);
  }
  function commit(){
    if(!$('revKind'))return;
    const kind=$('revKind').value,stem=$('revStem').value.trim(),ans=$('revAns').value.trim();
    const opts=['single','multi'].includes(kind)?$('revOpts').value.trim().split('\n').map(x=>x.trim()):[];
    if(opts.some(x=>!x))return toast('选项中有空行，请补上或删掉空行');
    if(opts.length>26)return toast('选项最多 26 项');
    const q=C.make({kind,stem,opts,ans,section:$('revSection').value,exp:$('revExp').value,images:pictures});
    if(C.invalid(q)||q.problem)return toast(C.invalid(q)||q.problem);
    if(/【待核对】|【原图缺失】/.test([q.stem,...q.opts,q.exp,q.ans].join('')))return toast('请先核实缺失内容并移除待核对标记');
    if(!confirm('已对照原文，确认保存此题并清除其旧草稿？'))return;
    if(target.material&&stem.startsWith(target.material))q.material=target.material;
    if(kind==='blank'&&target.blankAnswers&&ans===target.ans)q.blankAnswers=target.blankAnswers;
    const previous=Ai30.sources(target);q.answerSource=target.ans===q.ans?previous.answerSource:'手动修正';q.explanationSource=target.exp===q.exp?previous.explanationSource:'手动修正';
    q.verified=true;q.source='手动修正';finish(q,false);
  }
  return {open,toggle,picture,remove(i){pictures.splice(i,1);gallery()},commit,restore};
})();
