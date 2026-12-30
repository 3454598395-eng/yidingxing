'use strict';
// A timed exam owns state.exam. A self-test is a regular resumable draft
// with an immutable question order and a single, delayed grading boundary.
const Modes34=(()=>{
 const paper=s=>!!s&&(!!s.end||s.mode==='整卷自测');
 const prefs=()=>state.practice34||{};
 const shortName=(text,n)=>String(text).slice(0,n).replace(/[\ud800-\udbff]$/,'').trim();
 function unused(text){
   const base=shortName(text||'',120)||'我的题库',names=new Set(state.banks.map(x=>x.name));
   if(!names.has(base))return base;
   for(let n=2;;n++){
     const suffix='（'+n+'）',candidate=shortName(base,120-suffix.length)+suffix;
     if(!names.has(candidate))return candidate;
   }
 }
 function imported(title,destination='首页'){
   if(!pending?.rows?.length)return;
   // Give the new bank a safe, distinct name before presenting a dismissible
   // sheet. Interrupting the rename never discards or overwrites a bank.
   const initial=unused(title);
   const created=add(initial);
   let initialSaved=false;
   created?.addEventListener('complete',()=>{initialSaved=true},{once:true});
   if(destination!=='首页')render(destination);
   const bank=b;
   // On Android the IME resizes the entire WebView. Finish the underlying
   // page change first, so an old preview cannot cover the naming sheet.
   const resize=!!window.YdxAndroid;
   if(resize)Motion.interrupt();
   modal('命名题库',`<form id="name34" class="m34-form">
     <div class="m34-done">${icon('tick',16)}已导入 ${bank.rows.length} 道题</div>
     <label for="bankName34">题库名称</label>
     <input type="text" id="bankName34" maxlength="120" autocomplete="off" enterkeyhint="done" value="${esc(initial)}" aria-describedby="nameHelp34">
     <small id="nameHelp34" aria-live="polite"></small>
     <button type="submit" class="primary">保存名称</button>
     ${btn('保留默认名称','dismiss()','m34-plain')}</form>`);
   const field=$('bankName34'),help=$('nameHelp34');
   function validate(){
     const value=field.value.trim();
     const msg=!value?'请输入题库名称':state.banks.some(x=>x!==bank&&x.name===value)?'已有同名题库，换个名字以便区分':'';
     field.setAttribute('aria-invalid',String(!!msg));
     help.textContent=msg||'以后也可以在「题库」里修改名称。';
     return !msg;
   }
   field.oninput=validate;
   const controls=[...$('name34').querySelectorAll('input,button')];
   let inFlight=false;
   const ready=()=>{
     if(!field.isConnected||b!==bank||page!==destination)return;
     render(destination);Flow.buzz('ok');
   };
   const fail=()=>{
     inFlight=false;
     for(const el of controls)el.disabled=false;
     if(field.isConnected){
       help.textContent='未能保存，请检查可用空间后重试。';
       field.focus({preventScroll:true});
     }else toast('未能保存新名称，可在题库页重试');
   };
   $('name34').onsubmit=e=>{
     e.preventDefault();
     if(inFlight||!field.isConnected||bank!==b)return;
     if(!validate()){field.focus();return}
     const name=field.value.trim();
     if(!db){
       bank.name=name;ready();toast('本次为临时模式，退出前请导出完整备份');return;
     }
     if(bank.name===name&&initialSaved)return dismiss();
     const prev=bank.name;
     bank.name=name;
     const tx=save();
     if(!tx){bank.name=prev;fail();return}
     inFlight=true;
     for(const el of controls)el.disabled=true;
     // Wait for the name to be durable before the next page can be used.
     // A failed transaction keeps the entered value available for retry.
     tx.addEventListener('abort',()=>{if(bank.name===name)bank.name=prev;fail()},{once:true});
     tx.addEventListener('complete',()=>{
       if(field.isConnected)ready();
       else if(page===destination&&bank===b&&$('overlay').hidden)render(destination);
     },{once:true});
   };

   validate();
   const focusName=()=>{field.focus({preventScroll:true});field.select()};
   if(resize){
     // Expose the controls in the initial frame before asking Android for
     // the keyboard. Never steal focus back if the user has already acted.
     const panel=field.closest('[role="dialog"]'),owner=document.activeElement;
     panel.classList.add('m34-android-name');
     for(const a of panel.getAnimations?.()||[])a.finish();
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
       if(field.isConnected&&bank===b&&!field.disabled&&document.activeElement===owner)focusName();
     }));
   }else focusName();
 }
 function quick(){
   const actions=[
     ['sliders','练习方式','Modes34.setup()'],
     ['复习','错题复习',`resetReview();render('复习')`],
     ['practice','整卷自测','Modes34.setup(true)'],
     ['timer','限时考试','Study.config()']
   ];
   return `<div class="study-shortcuts m34-quick" role="group" aria-label="练习与考试">${actions.map(([k,l,f])=>btn('<i>'+icon(k,21)+'</i>'+l,f,'quick-action')).join('')}</div>`;
 }
 function pair(label,key,labels,second,locked=false){
   return `<fieldset class="m34-section"><legend>${label}</legend><div class="m34-pair">${labels.map((text,i)=>`<label><input type="radio" name="${key}" value="${i}" ${i===Number(!!second)?'checked':''} ${locked?'disabled':''}><span>${text}</span></label>`).join('')}</div></fieldset>`;
 }
 const value=k=>!!document.querySelector('#overlay input[name="'+k+'"][value="1"]:checked');
 const order=(random,locked=false)=>pair('题目顺序','order34',['按导入顺序','乱序练习'],random,locked);
 const mixRow=(id,on)=>`<label class="switch m34-switch"><span>打乱选项<small>仅改变选项排列，判断题除外</small></span><input type="checkbox" id="${id}" ${on?'checked':''}></label>`;
 let timed=()=>Study.config();
 function setup(whole=false,subset=null,scope=''){
   if(!Space.bank()||state.exam)return;
   const bank=b,rows=subset||Q;
   if(!rows.length)return toast('当前范围没有可练习的题目');
   const p=prefs(),groups=Flow.packets(rows),locked=groups.length<2;
   const byCase=groups.some(g=>g.length>1);
   const all=rows.length;
   const desc=scope||bank.name;
   timed=()=>Study.config(true,subset,desc);
   modal(whole?'整卷自测':'练习方式',`<form id="play34" class="m34-form">
     <p class="m34-source"><b>${esc(desc)}</b><span>共 ${all} 题</span></p>
     ${order(!locked&&p.random,locked)}
     ${byCase||locked?`<small>${locked?(byCase?'仅一组病例，按原顺序作答。':'仅一道题，按原顺序作答。'):'共用病例按组排列，组内顺序不变。'}</small>`:''}
     ${pair('什么时候看答案和解析','feedback34',['逐题提交后','整卷交卷后'],whole||p.whole)}
     <div class="m34-sub" id="detail34" aria-live="polite"></div>
     <label class="m34-limit" id="limitRow34">自测题数<input type="number" id="limit34" min="1" max="${all}" step="1" inputmode="numeric" placeholder="全部 ${all} 题"></label>
     ${mixRow('practiceShuffle',Study.settings().practice)}
     <button type="submit" class="primary" id="begin34"></button>
     ${!subset&&!whole?btn('边做边学 · 每组 10 题','Learn40.setup()','soft'):''}<div class="m34-more">${subset?btn('重新选范围','Modes34.scopes()'):btn('背题模式',`start('背题',b.studyPos||0)`)+btn('练习工坊','Practice30.open()')}${btn('限时考试','Modes34.timed()')}</div></form>`);
   const form=$('play34'),limit=$('limit34'),begin=$('begin34');
   const read=()=>({whole:value('feedback34'),random:value('order34'),practice:$('practiceShuffle').checked});
   const needsReview=rows.some(q=>!valid(q)),hasShort=rows.some(q=>valid(q)&&q.kind==='short');
   function refresh(){
     const mode=read();
     $('limitRow34').hidden=limit.disabled=!mode.whole;
     const n=mode.whole&&limit.value?+limit.value:all;
     const invalid=mode.whole&&(!limit.validity.valid||!groups.some(g=>g.length<=n));
     const text=invalid?'请填写 1 至 '+all+' 之间的整数，并至少容纳一组完整题目。':
      mode.whole?'不限时，可跳题、改答和保存进度。交卷后统一核对。'+
        (hasShort?'简答题交卷后自评。':'')+(needsReview?'待核对题不计分。':'')+(byCase&&n<all?'题数为上限，保留完整病例。':''):
        '每题提交后立即查看答案和解析。';
     const detail=$('detail34');detail.textContent=text;detail.classList.toggle('invalid',!!invalid);
     begin.textContent=mode.whole?'开始自测':mode.random?'开始乱序练习':'开始顺序练习';
     begin.disabled=!!invalid;
   }
   form.oninput=refresh;refresh();
   form.onsubmit=e=>{
     e.preventDefault();
     if(!form.isConnected||b!==bank||state.exam||begin.disabled)return;
     const mode=read();
     if(!whole&&!subset)state.practice34={random:mode.random,whole:mode.whole};
     state.examOptions={...Study.settings(),practice:mode.practice};
     run(mode,rows,mode.whole?+limit.value:0,!!subset);
   };
 }
 function run(mode,rows,limit=0,subset=false){
   const {whole,random,practice}=mode;
   if(whole){
     const chosen=Flow.assemble(rows,random,limit);
     if(!chosen.length)return toast('请增大题数以保留完整病例');
     return start('整卷自测',0,chosen,{practice,random34:random});
   }
   // Starting a deliberately new ordered practice must not silently revive
   // old answers with a different option order. The previous draft is parked.
   const existing=b.draft30||b.paused31?.length||b.pos!=null||b.round;
   start(random?'随机':subset?'筛选':existing?'顺序练习':'',0,rows,{practice});
 }
 function primary(){
   if(Practice30.current())return Practice30.resume();
   if(b.pos!=null||b.round)return start();
   run({...prefs(),practice:Study.settings().practice},Q);
 }
 function progress(done){
   const d=Practice30.current(),p=prefs();
   if(d?.mode==='整卷自测'){
     const answered=d.res.filter(Cards32.started).length;
     return {value:answered,total:d.ids.length,label:'本卷作答进度',
       text:'自测已答 '+answered+' / '+d.ids.length+' 题 · 未交卷'};
   }
   if(d){
     const m=Continue46.measure(d),total=d.ids.length;
     if(d.mode==='背题')return {value:d.idx+1,total,label:'上次阅读位置',text:'解析阅读 · 第 '+(d.idx+1)+' / '+total+' 题'};
     const mode=d.mode==='随机'?'乱序':d.mode||'顺序';
     const tail=m.pending?' · '+m.pending+' 待提交':m.flags?' · '+m.flags+' 待复查':'';
     return {value:m.done,total,label:'本组提交进度',text:esc(mode)+'已交 '+m.done+' / '+total+' 题'+tail};
   }
   const mode=b.pos!=null||b.round?'':'　·　'+(p.random?'乱序':'顺序')+' · '+(p.whole?'交卷后看解析':'逐题看解析');
   return {value:done,total:Q.length,label:'题库完成进度',text:'已练 '+done+' / '+Q.length+' 题'+mode};
 }
 function scopes(){
   if(!b||page!=='复习')return;
   const choices=[
     ['错题','复习',q=>q.r?.needs&&q.r.wrong&&!q.mastered],
     ['到期复习','clock',q=>due(q)&&valid(q)],
     ['收藏','mark',q=>q.star],['没把握','focus',q=>q.belief>0],['全部题目','题库',()=>true]
   ];
   const pools=choices.map(([, ,fn])=>Q.filter(fn));
   modal('复习组卷',`<p class="m34-sub">${esc(b.name)} · 选择范围后，可设置题序、题数和交卷方式。</p>
    <div class="v-list" id="scope34">${choices.map(([name,key],i)=>`<button type="button" class="v-item" data-pool="${i}" ${pools[i].length?'':'disabled'}>${icon(key,20)}<span>${name}</span><small>${pools[i].length} 题</small>${icon('next',16)}</button>`).join('')}</div>`);
   $('scope34').onclick=e=>{
     const node=e.target.closest('button');
     if(!node||node.disabled)return;
     const i=+node.dataset.pool;
     setup(true,pools[i],choices[i][0]+' · '+b.name);
   };
 }
 function review(){
   const rows=selection($('search').value).map(i=>Q[i]);
   if(!rows.length)return toast('请先选择有题目的范围');
   setup(true,rows,filter+' · '+b.name);
 }
 function check(){
   if(page!=='练习'||!paper(session))return;
   const s=session,blank=s.res.reduce((n,r)=>n+!Cards32.started(r),0),total=s.res.length;
   if(['已标记，交卷前可复查','已取消复查标记'].includes($('msg').textContent))toast('');
   const flags=s.res.filter(r=>r.review40).length;
   const flaggedBlanks=s.res.filter(r=>r.review40&&!Cards32.started(r)).length;
   const count=s.rows.filter((q,i)=>!Cards32.started(s.res[i])&&valid(q)&&q.kind!=='short').length;
   modal('确认交卷',`<div class="m34-submit"><div><b>${total-blank}</b> / ${total} 题已作答</div>
     <progress aria-label="已作答" max="${total}" value="${total-blank}"></progress>
     <p>${blank?'还有 '+blank+' 题未答。'+(count?'其中 '+count+' 道计分题将计零分，不计入错题。':''):'全部已作答。'}交卷后可看解析，不能改答。</p>
     ${flags?`<button type="button" class="flagged46" onclick="Cards32.show(0,'check40')">${icon('flag46',18,true)}<span>待复查 ${flags} 题${flaggedBlanks?'，其中 '+flaggedBlanks+' 题未答':''}</span>${icon('next',16)}</button>`:''}
     ${blank?big('检查未答题',"Cards32.show(0,'blank')"):''}
     ${btn('确认交卷','Modes34.deliver()',blank?'soft':'primary')}
     ${btn('继续作答','dismiss()','m34-plain')}
     ${!s.end?btn('保存进度，回到首页',`render('首页')`,'m34-plain'):''}</div>`);
 }
 function deliver(){
   if(page!=='练习'||!paper(session)||!document.querySelector('#overlay .m34-submit'))return;
   finish();
 }
 function moves(i,n){
   const previous=i?btn(icon('back',16)+' 上一题','jump(idx-1)','m34-prev'):btn(icon('grid',17)+' 答题卡','cards()','m34-prev');
   return `<div class="m34-move">${previous}${i+1<n?big('下一题 '+icon('arrow',18),'jump(idx+1)'):big('检查并交卷','handIn()')}</div>`;
 }
 function summary(graded,correct){
   const {rows,res,end,options}=session,blank=res.filter(r=>!Cards32.started(r)&&(r.ok==null||r.omitted40)).length;
   const missed=graded.filter(x=>x.ok===false&&!x.omitted40).length,skipped=rows.length-graded.length;
   const notes=[end?options.minutes+' 分钟':'不限时',end?options.questions?'乱序':'顺序':options.random34?'乱序':'顺序',
     (end?options.mix:options.practice)?'打乱选项':'原选项顺序'];
   const manual=rows.filter((q,i)=>q.kind==='short'&&valid(q)&&res[i].ok==null).length;
   const subtitle=(manual?manual+' 道简答可展开自评。':'')+(skipped> manual?(skipped-manual)+' 道待核对题不计分。':'')+
    (res.some(r=>r.ok===false&&!Cards32.started(r))?'未答客观题计零分，不计入错题和今日练习量。':'');
   return `    <section class="m34-score"><small>${notes.join(' · ')}</small>
    <h2>${end?Study.score().join(' / ')+' 分':graded.length?'答对 '+correct+' / '+graded.length+' 题':manual?'对照要点自评':'本次仅供对照'}</h2>
    <div class="metrics">${metric(end?Math.round(Study.score()[0]/Study.score()[1]*100)+'%':rate(graded),'整卷得分率')}${metric(missed,'答错')}${metric(blank,'未作答')}</div></section>
    <p class="m34-sub">${subtitle}${notes[2]==='打乱选项'?'答案和解析按本次顺序显示。':'点开题目查看解析。'}</p>
    ${blank&&!session.team?btn('补做本卷漏题 · '+blank,'Papers40.fill()','m34-retry gap40'):''}
    ${missed&&!session.team?btn(icon('复习',17)+' 重练本卷错题 · '+missed,'Modes34.again()','m34-retry'):''}
    `;
 }
 function results(graded,correct){
   const {end,res}=session;
   draw(`<header>${end?'本次考试':'自测结果'}${go('完成','首页')}</header>
    <div id="score34">${summary(graded,correct)}</div>
    ${session.team?Together.result():''}
    ${Forest44.link()}<div id="paper34"></div>${Papers40.link()}
    ${Report.sessionSummary(res)}
    ${go('回到首页','首页','soft')}`);
   reviewPage();
 }
 function again(){
   if(page!=='结果'||!paper(session))return;
   const wrong=session.rows.filter((_,i)=>session.res[i].ok===false&&!session.res[i].omitted40);
   if(wrong.length)start('本卷错题',0,wrong,{practice:false});
 }
 function markShort(i,correct,button){
   const q=session?.rows[i],r=session?.res[i];
   if(page!=='结果'||session?.mode!=='整卷自测'||!button.isConnected||
     !r?.done||r.ok!==null||q?.kind!=='short'||!valid(q))return;
   const item=button.closest('.m34-question'),before=item.getBoundingClientRect().top;
   // No existing grade or log entry can be replaced by a second tap.
   r.done=false;grade(q,r,correct);Papers40.capture();
   const forest=document.querySelector('main .f44-result');if(forest)forest.outerHTML=Forest44.link();
   item.querySelector('.m34-state').className='m34-state '+(r.ok?'right':'wrong');
   item.querySelector('.m34-state').textContent=r.ok?'答对':'答错';
   button.parentElement.replaceWith(Object.assign(document.createElement('p'),{textContent:'已自评 · '+(r.ok?'答对':'答错')}));
   const graded=session.res.filter(x=>x.ok!=null),right=graded.filter(x=>x.ok).length;
   $('score34').innerHTML=summary(graded,right);
   const missed=graded.filter(r=>!r.ok&&!r.omitted40).length;
   const filter=document.querySelector('#paper34 .m34-filters [data-filter=missed]');
   filter.hidden=!missed;filter.textContent='答错 '+missed;
   const diff=item.getBoundingClientRect().top-before;
   if(diff)scrollBy(0,diff);
   Flow.buzz('select');
 }

 function reviewPage(at=0,filter='all',expanded=false){
   const target=$('paper34');if(!target||page!=='结果')return;
   const {rows,res}=session;
   const list=[];
   let missed=0,blank=0;
   res.forEach((r,i)=>{
     if(r.ok===false&&!r.omitted40)missed++;
     if(!Cards32.started(r)&&r.ok==null||r.omitted40)blank++;
     if(filter==='all'||filter==='missed'&&r.ok===false&&!r.omitted40||filter==='blank'&&!Cards32.started(r)&&(r.ok==null||r.omitted40))list.push(i);
   });
   const max=30,nav=pageControls(at,list.length,max,'Modes34.page');
   const tags=[['all','全部',rows.length],['missed','答错',missed],['blank','未答',blank]];
   target.innerHTML=`<div class="m34-head"><h2>答案与解析</h2>${btn(expanded?'收起本页':'展开本页','Modes34.expand(this)')}</div>
     <div class="m34-filters">${tags.map(([k,t,n])=>`<button type="button" data-filter="${k}" ${n?'':'hidden'} aria-pressed="${filter===k}" onclick="Modes34.reviewPage(0,'${k}')">${t} ${n}</button>`).join('')}</div>${nav}`+
     list.slice(at,at+max).map(i=>{
       const q=rows[i],r=res[i],answered=Cards32.started(r),key=valid(q);
       const state=r.ok==null?'neutral':r.ok?'right':'wrong';
       const verdict=!key?'待核对':q.kind==='short'&&r.ok==null?'待自评':q.kind!=='short'&&!answered?'未答':r.ok?'答对':'答错';
       const yours=answered?Study.letters(r,r.v):'未答';
       const answer=key?Study.letters(r,q.ans):'待核对';
       const details=q.opts.map((_,j)=>`<li><b>${C.ABC[j]}</b>${esc(q.opts[Study.src(r,j)])}</li>`).join('');
       return `<details class="m34-question" ${expanded?'open':''}>
         <summary><span class="m34-state ${state}">${verdict}</span><span><b>${i+1}. ${esc(q.stem.slice(-180))}</b>
          <small>你的答案　${esc(yours)}<br>参考答案　${esc(answer)}</small></span>${icon('down',16)}</summary>
         <div class="m34-explain"><p>${esc(q.stem)}</p>${pics(q)}
          ${Papers40.multi(q,r)}${details?'<ul>'+details+'</ul>':''}
          <h3>${key?'解析':'核对提示'}</h3>
          ${key?`<div>${q.exp?Flow.explain(q,r):'原题未附解析。'}</div>`:`<p>${esc(q.problem||C.invalid(q)||'答案缺失或尚未确认，本题暂不计分。')}</p>${q.exp?'<details><summary>查看待核对的原解析</summary>'+Flow.explain(q,r)+'</details>':''}`}
          ${q.kind==='short'&&key?(r.ok==null?`<div class="m34-self">${btn('还需复习','Modes34.markShort('+i+',false,this)')}${btn('自评答对','Modes34.markShort('+i+',true,this)')}</div>`:'<p>已自评 · '+(r.ok?'答对':'答错')+'</p>'):''}
          ${missing(q)?btn('前往核对','Flow.review(session.rows['+i+'].id)'):''}
          ${btn('问 DeepSeek','Chat41.open(true,'+i+')')}
         </div></details>`;
     }).join('')+nav;
   target.dataset.filter=filter;target.dataset.at=at;
   if(!target.dataset.bound){
     target.dataset.bound='1';
     target.addEventListener('toggle',e=>{
       if(!e.target.classList.contains('m34-question'))return;
       const anyClosed=target.querySelector('.m34-question:not([open])');
       target.querySelector('.m34-head button').textContent=anyClosed?'展开本页':'收起本页';
     },true);
   }
   if(typeof displayMath==='function')displayMath(target);
   if(at||target.getBoundingClientRect().top<0)target.scrollIntoView({block:'start'});
 }
 function expand(button){
   const entries=[...$('paper34').querySelectorAll('.m34-question')],open=entries.some(x=>!x.open);
   for(const x of entries)x.open=open;
   button.textContent=open?'收起本页':'展开本页';
 }
 const pageResults=at=>reviewPage(at,$('paper34').dataset.filter);

 return {markShort,again,scopes,timed:()=>timed(),moves,results,reviewPage,page:pageResults,expand,paper,imported,quick,setup,order,mixRow,value,primary,progress,review,check,deliver};
})();

