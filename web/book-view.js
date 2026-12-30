
'use strict';
const BookView=(()=>{
  function status(bank){
    const rows=bank.rows;
    const full=rows.filter(q=>valid(q)&&q.opts.length).length,hold=rows.filter(q=>!valid(q)),short=rows.length-full-hold.length,chapters=new Set(rows.map(r=>r.section)).size,omitted=rows.filter(r=>r.booklet.issues.includes('原题有省略')).length;
    const weak=rows.filter(q=>q.booklet.template).length;
    const marker=(k,v)=>`<div><strong>${v}</strong><small>${k}</small></div>`;
    return `<section class="book-info"><div class="metrics">${marker('可机判',full)}${marker('要点自评',short)}${marker('暂不计分',hold.length)}</div>
      <p>${chapters} 章 · ${rows.length} 题，题号与答案逐章对应。</p>
      <small>缺选项的题可默答后自评。${omitted?omitted+' 题有省略，':''}${weak?weak+' 条模板解析保留在原文中。':''}</small>
      ${hold.length?`<details><summary>查看暂不计分的 ${hold.length} 题</summary>${hold.map(q=>`<p>第 ${q.booklet.page} 页 · ${esc(q.n)}　${esc(q.stem)}<br><small>${esc(q.problem)}</small></p>`).join('')}</details>`:''}
      <details><summary>可选 · 用 AI 核对答案字母</summary><small>仅核对题号与原书字母，不判断医学正误。向已配置的服务分 ${bank.pages.length} 页发送，每页一次请求，可能产生费用。复核不改原题。</small>
      <button id="pcRun" class="soft" type="button" onclick="PageCheck.run()">逐页复核</button><small id="pcStatus" role="status"></small></details></section>`;
  }
  function info(q){
    const b=q.booklet,link=Source40.button(q);if(!b)return link;
    return link+`<details class="original"><summary>查看第 ${b.page} 页原解析${b.template?' · 模板':''}</summary><p>${esc(b.originalExplanation)}</p>${b.originalNote?`<p>${esc(b.originalNote)}</p>`:''}</details>`;
  }
  function reveal(){
    const q=session.rows[idx];if(Modes34.paper(session)||session.res[idx].done||!q.booklet||q.kind!=='short')return;
    if(valid(q))return Study.selfGrade();
    modal('资料待核对',`<p>${esc(q.problem)}</p><small>原卷摘录 · 不计分</small><p>${esc(q.ans)}</p>${info(q)}${big(idx+1<session.rows.length?'下一题':'结束',idx+1<session.rows.length?'jump(idx+1)':'Cards32.exit()')}`);
  }
  return {status,info,reveal};
})();

