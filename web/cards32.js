'use strict';
// Status lives on the response, never on the question. A previous mistake or a
// bookmarked answer in a different round must not pre-fill this card.
const Cards32=(()=>{
  const names={all:'全部',draft:'待提交',blank:'未作答',wrong:'答错',marked:'已作答',unsure:'没把握',check40:'复查',revised40:'改过',slow40:'超时'};
  const started=r=>!!(r.v?.trim()||r.judged&&Object.keys(r.judged).length);
  const unfinished=r=>!r.done&&started(r);
  let kind='all';
  function scan(){
    const {res}=session,end=Modes34.paper(session);
    const groups={blank:[],draft:[],wrong:[],marked:[],unsure:[],check40:[],revised40:[],slow40:[]};
    for(let i=0;i<res.length;i++){
      const r=res[i];
      if(r.review40)groups.check40.push(i);
      if(r.changes>0)groups.revised40.push(i);
      if(r.elapsed>=90000)groups.slow40.push(i);
      if(end){groups[started(r)?'marked':'blank'].push(i);continue}
      if(!r.done)groups[started(r)?'draft':'blank'].push(i);
      else if(r.ok===false)groups.wrong.push(i);
      if(r.belief>0)groups.unsure.push(i);
    }
    return groups;
  }
  function show(at=Math.floor(idx/100)*100,selected='all'){
    if(page!=='练习'||!session)return;
    if(session.mode==='背题')return cards(at,true);
    const {res}=session,end=Modes34.paper(session),g=scan(),total=res.length;
    const filters=['all',...(end?['blank','marked','check40','revised40','slow40']:['draft','blank','wrong','unsure','check40','revised40','slow40']).filter(k=>g[k].length)];
    kind=filters.includes(selected)?selected:'all';
    const n=kind==='all'?total:g[kind].length;
    const done=end?g.marked.length:total-g.blank.length-g.draft.length;
    if(at<0||at>=n)at=0;
    const size=Math.min(100,n-at);
    const title=`<div class="c32-count"><b>${done} <span>/ ${total}</span></b>${end?'已作答':'已提交'}<span>第 ${idx+1} 题</span></div>
      <div class="c32-track" aria-hidden="true"><i style="width:${100*done/total}%"></i>${!end&&g.draft.length?`<em style="width:${100*g.draft.length/total}%"></em>`:''}</div>`;
    const chips=filters.length>1?`<div class="c32-tabs" role="group" aria-label="按本组进度筛选">${filters.map(k=>`<button type="button" aria-pressed="${k===kind}" data-kind="${k}" onclick="Cards32.filter('${k}')">${names[k]}${k==='all'?'':` <b>${g[k].length}</b>`}</button>`).join('')}</div>`:'';
    const cells=Array.from({length:size},(_,j)=>{
      const i=kind==='all'?at+j:g[kind][at+j],r=res[i];
      const state=end?(started(r)?'marked':'blank'):r.done?r.ok==null?'review':r.ok?'right':'wrong':started(r)?'draft':'blank';
      const label=names[state]||({review:'未计分',right:'答对'})[state];
      const style={blank:'c32-blank',draft:'c32-draft',marked:'on',right:'ok',wrong:'bad',review:'attention'}[state]||'';
      return `<button type="button" aria-label="第 ${i+1} 题，${label}${r.review40?'，待复查':''}${session.rows[i].star?'，已收藏':''}" ${session.rows[i].star?'data-star':''} ${i===idx?'aria-current="step"':''} class="${style}${idx===i?' here':''}" onclick="Edition.seek(${i+1})">${i+1}${r.review40?'·':''}</button>`;
    }).join('');
    const html=`${title}${btn(res[idx].review40?'取消复查标记':'标记本题待复查','Spring40.flag()','wide')}${Edition.navigator()}${Learn40.nav()}${chips}<div class="c32-panel">${pageControls(at,n,100,'Cards32.page')}
       <div class="cards" aria-label="${names[kind]}">${cells}</div></div>
       ${end?big('交卷','handIn()'):big('查看本次结果','Cards32.exit()')}`;
    const node=$('review32');
    if(!node)modal('答题卡',`<div id="review32">${html}</div>`);
    else{
      // Keep the keyboard, form and sheet where the user left them.
      const temp=document.createElement('template');temp.innerHTML=html;
      const panel=node.querySelector('.c32-panel');
      panel.replaceChildren(...temp.content.querySelector('.c32-panel').childNodes);
      for(const chip of node.querySelectorAll('[data-kind]'))chip.setAttribute('aria-pressed',String(chip.dataset.kind===kind));
      if(Space.motion())panel.animate?.([{opacity:.48,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:158,easing:'ease-out'});
    }
  }
  function exit(){
    if(!session||page!=='练习')return;
    if(Modes34.paper(session))return handIn();
    if(session.mode==='背题')return finish();
    const drafts=[],{res}=session;
    for(let i=0;i<res.length;i++)if(unfinished(res[i]))drafts.push(i);
    const flags=res.filter(r=>r.review40&&!r.done).length;
    if(!drafts.length&&!flags)return finish();
    const next=drafts.find(i=>i>=idx)??drafts[0];
    modal(drafts.length?'还有 '+drafts.length+' 题待提交':'还有 '+flags+' 题待复查',`<div class="c32-confirm"><p>${drafts.length?'这些题已经作答，但还没有提交。现在结束会丢弃这些草稿，已提交的成绩会保留。':'有标记的题还未提交，现在结束将清除本组的复查标记。'}</p>
      ${drafts.length?big('继续第 '+(next+1)+' 题','Edition.seek('+(next+1)+')')+btn('查看待提交的题目',"Cards32.show(0,'draft')",'soft'):''}
      ${flags?btn('查看待复查的题目',"Cards32.show(0,'check40')",drafts.length?'soft':'primary'):''}
      ${Forest44.returning()?btn('保存进度，回到做题森林','Forest44.restore()','soft'):btn('保存进度，回到首页',"render('首页')",'soft')}
      ${btn(drafts.length?'放弃草稿并结束本组':'清除标记并结束本组','finish()','c32-end')}</div>`);
  }
  return {show,exit,started,filter:k=>show(k==='all'?Math.floor(idx/100)*100:0,k),page:at=>show(at,kind)};
})();
