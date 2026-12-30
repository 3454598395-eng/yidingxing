
'use strict';
const PageCheck=(()=>{

  function prompt(source){
    const text=source.split(/(?=^\d{2}[ \t])/m).filter(s=>/^\d{2}[ \t]/.test(s)).map(s=>s.split('【解析】')[0].replace(/\n/g,'').trim()).join('\n');
    return '这是抄录任务。以下每行是一道题，行首为题号。请逐行提取题号和【答案】后紧跟的单个大写字母 A、B、C、D 或 E。严格按顺序输出每行的题号=字母。保留开头的零。禁止输出其他内容。\n'+text;
  }

  const tidy=x=>x.trim().replace(/^```\w*\s*|\s*```$/g,'').trim().replace(/\r/g,'');
  function compare(reply,keys){
    const pairs=tidy(reply).split(/\s+(?=\d{2}(?:\s*=|\s+[A-E]))/).map(l=>l.trim().match(/^(\d{2})(?:\s*=\s*|\s+)([A-E])$/));
    if(pairs.length!==keys.length||pairs.some((v,i)=>!v||v[1]!==keys[i].n))return {state:'format',matched:0};
    const diff=keys.filter((k,i)=>k.letter!==pairs[i][2]).map(k=>k.n);
    return {state:diff.length?'different':'ok',matched:keys.length-diff.length,diff};
  }
  async function run(){
    let op;const status=$('pcStatus'),run=$('pcRun'),bank=pending;
    if(!bank?.pages||!status||!run||run.disabled)return;
    const jobs=bank.pages.filter(p=>p.keys.length&&p.report?.state!=='ok');
    if(!jobs.length)return;
    try{
      const cfg=Model.config();
      if(!Model.consent(cfg,'所选资料的题目页原文，含题干、选项与答案，不发送解析。每页一次，共 '+jobs.length+' 次请求，仅比对题号与答案字母'))return;
      op=Model.start();run.disabled=true;
      for(const page of jobs){
        if(!status.isConnected||pending!==bank||op.signal.aborted)break;
        status.innerHTML=`正在复核第 ${page.page} 页 · ${bank.pages.filter(p=>p.report).length} / ${bank.pages.length} 页 `+btn('停止','Model.stop()');
        const result=await Model.send(cfg,prompt(page.text),op);
        if(status.isConnected&&pending===bank&&!op.signal.aborted)page.report=compare(result,page.keys);
      }
    }catch(err){if(status.isConnected)toast(err.message)}
    finally{
      if(op)Model.complete(op);
      if(status.isConnected&&pending===bank){
        const tested=bank.pages.filter(p=>p.report),review=tested.filter(p=>p.report.state!=='ok');
        const good=tested.reduce((sum,p)=>sum+p.report.matched,0);
        status.textContent=tested.length?`已核 ${tested.length} / ${bank.pages.length} 页，${good} 题的题号和字母一致。`+(review.length?`请查看第 ${review.map(p=>p.page).join('、')} 页。`:'')+'原题与答案未改动。':'';
        run.disabled=bank.pages.every(p=>p.report?.state==='ok');
        if(tested.length)run.textContent=run.disabled?'已比对全部字母':'继续复核未通过的页面';
      }
    }
  }
  return {run,prompt,compare};
})();

