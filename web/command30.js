'use strict';
// A constrained local command interpreter. It returns a plan for display,
// never code. Destructive and network actions are not valid commands.
const Command30=(()=>{
 const {list,row,info,chips,tag}=Space;
 const favorites=()=>state.commands30?.favorites||[],recent=()=>state.commands30?.recent||[];
 const blocked=/删除|清空|上传|覆盖|清除|重置|付费|发送|分享|支付|自动采纳|改答案|密钥|密码/;
 const examples=['今天只想学十分钟，安排一下','近两周错过两次以上的题，组卷二十分钟','把这周的错题导出成 PDF，答案单独放在最后','找出解析质量比较差的题，先处理前二十道','把收藏的题整理成易混对照表','我明天要考试，优先安排还没掌握的内容'];
 const local=[
   [/^(?:打开|查看|去)?(?:完整备份|备份与恢复|备份|换设备|迁移数据)$/,'完整备份与恢复',()=>Backup30.open()],
   [/回收站|最近移除/,'回收站',()=>Everyday30.trash()],
   [/最近访问|最近看过/,'最近访问',()=>Everyday30.recent()],
   [/最近阅读|继续读|上次的书|最近的课本/,'最近阅读',()=>Library30.recent()],
   [/考前(?:重点|速查|笔记)/,'考前重点',()=>Workshop30.open('重点')],
   [/医学笔记|名词库|缩写库|口诀库/,'医学笔记',()=>Workshop30.open()],
   [/错字|勘误/,'原题问题',()=>Everyday30.typos()],
   [/主题|底栏|导航栏/,'主题与首页',()=>Studio30.open()],
   [/年度回忆|年度总结/,'学习年报',()=>Report.year()],
   [/^(?:打开|查看)?(?:书架|资料|课本)$/,'书架',()=>render('资料')],
   [/^(?:打开|查看)?(?:学习日历|日历|我的统计)$/,'学习日历',()=>{render('我的');document.querySelector('.heat')?.scrollIntoView({block:'center'})}],
   [/^(?:新建|添加|做)(?:一张|一个|一份)?(?:药物对比表|疾病鉴别表|病理机制图|易混对照表|医学名词|英文缩写|口诀)$/,'医学笔记模板',()=>Workshop30.templates()],
   [/练习工坊|练习模式/,'练习工坊',()=>Practice30.open()],
   [/^打开(?:DeepSeek|AI服务|模型设置)$/i,'AI 服务',()=>Provider.open()],
   [/^(?:导入|添加)(?:资料|课本|教材|课件)$/,'导入资料',()=>{render('资料');Shelf.add()}]
 ];
 function normalize(s){
   return s.replace(/给我(?:组|出|来)(?:成)?一套|组(?:成)?一套|来一张/g,'组卷').replace(/卷子/g,'试卷').replace(/找出来|筛出来|只要|只看|条件是|限定为?|再加上|换成|改成|再加|还要|只含|给我找来|需要|以内|我要做|帮忙给我|只做/g,'').replace(/[！？!?。；;：:]/g,'');
 }
 function parse(raw,s,base,allow=true){
   if(blocked.test(s))return {raw,error:'这里可以预览筛选结果和导出文件，不能执行删除、外发或更改答案。'};
   const alias=favorites().find(x=>x.name===raw&&x.text!==raw);
   if(allow&&alias){
     const p=base(alias.text,false);
     return {...p,raw,alias:alias.text};
   }
   const clean=normalize(s).trim();
   const route=local.find(([re])=>re.test(clean));
   if(route)return {raw,route};
   const quoted=s.match(/[「“"《](.+?)[」”"》]/)?.[1];
   if(/(?:课本|资料|课件|教材|笔记)/.test(clean)&&/搜|找|查找|查一下/.test(clean)&&!/(错题|做题|题库)/.test(clean)){
     const term=quoted||clean.replace(/资料|笔记|课件|关于|教材|课本|里面|叫做|名字|中的|学习|相关|有关|搜索|查找|查一下|搜一搜|找出|找|搜|查|帮我|一下|在|的|里|有|[，,\s]/g,'');
     const note=/笔记/.test(clean);
     return {raw,route:[null,(note?'医学笔记':'资料名')+'搜索'+(term?' · '+term:''),()=>{if(note){Workshop30.open();$('wkQuery').value=term;Workshop30.search(term)}else{render('资料');$('sSearch').value=term;Shelf.search(term)}}]};
   }
   const minutes=Math.min(240,Number(clean.match(/(\d+)\s*分钟?/)?.[1]||(/半小时/.test(clean)?30:0)));
   const n=Math.min(1000,Number(clean.match(/(\d+)\s*(?:道|题)/)?.[1]||0));
   if(/导出|打印|PDF/i.test(clean)){
     if(!/PDF|打印/i.test(clean)||!/错|收藏|题|练习/.test(clean))return {raw,error:'可以指定题目和范围，例如「本周错题导出 PDF，答案放最后」。'};
     const kind=/不(?:带|要|含)答案|仅题目|隐藏答案|不显示答案/.test(clean)?'off':/每题|题后|紧跟/.test(clean)?'inline':'end';
     const thisWeek=/(本|这)周/.test(clean),days=(new Date().getDay()+6)%7+1,from=C.day(C.after(Date.now(),1-days));
     let term=clean.replace(/(?:这个|这|本)周/g,'近'+days+'天').replace(/答案.*$|每题.*$|不带.*$|不要.*$|仅题目.*$|隐藏.*$|不含.*$/g,'').replace(/导出(?:成|为)?|打印(?:成|为)?|生成|保存为?|PDF|文件|一份|排版/gi,'');
     if(quoted&&!term.includes(quoted))term+='「'+quoted+'」';
     const x=base(term||'全部题库');
     if(x.error||!x.rows)return {raw,error:'请写明要打印的题目，例如「本周错题导出 PDF」。'};
     const rows=x.rows.filter(valid);
     return {raw,rows,action:'pdf',kind,title:'预览 PDF 排版',labels:[...x.labels,kind==='end'?'答案单独放在最后':kind==='off'?'只打印题目':'题后显示答案'],hint:(thisWeek?from+' 至今天。':'')+'仅含可判分题，保存前可调整版式。'};
   }
   if(/解析/.test(clean)&&/比较差|薄弱|不好|质量差|质量低|套话|弱解析|需要优化|太短/.test(clean)){
     const limit=Math.min(100,n||20);
     const weak=Q.filter(q=>Quality.weak(q)),all=weak.filter(q=>Lab.eligible(q,'improve'));
     return {raw,rows:all.slice(0,limit),action:'improve',title:'核对范围与预算',labels:[b?.name||'当前题库','解析需改进 '+weak.length+' 题','可整理 '+all.length+' 题','先看前 '+limit+' 题'],hint:'只预选解析。冲突题、图片题及已有草稿先跳过。进入设置后仍需确认，才会使用 API。'};
   }
   if(/对照表|对比表|比较表/.test(clean)&&/收藏|题|错过|星标/.test(clean)){
     const term=clean.replace(/整理(?:一?下|成|出|为)?|汇总(?:为|成)?|做成|制成|制作|变成|成一份|易混(?:概念|知识点)?|(?:对照|对比|比较)表|我的|我|一道|一份|一个|这批|一张|知识点/g,'');
     const x=base(term||'收藏');
     if(!x.rows)return {raw,error:'请说明整理哪些题，例如「把收藏题整理成易混对照表」。'};
     return {raw,rows:x.rows.slice(0,100),action:'compare',title:'生成可编辑对照表',labels:x.labels,hint:'按本机已有原文排成表格，最多 100 题。无解析的条目保留空白。'};
   }
   if(/考前最后一轮|明天.*考|考前.*未掌握|没(?:有)?掌握|没学会/.test(clean)){
     const modes=Practice30.menuData(),rows=[...new Set([...modes[5][2],...modes[6][2]])];
     return {raw,rows:n?Flow.assemble(rows,false,n):rows,action:'practice',mode:'考前巩固',title:'开始考前巩固',labels:[b?.name||'当前题库','不稳定与到期优先','排除已掌握'],hint:'按作答轨迹安排，后续轮换其他未掌握章节。'};
   }
   if(minutes&&/(?:想|只|就|可以|能|今天|安排).*(?:学|练|刷|分钟)|安排一下/.test(clean)&&!/组卷|考试|限时|卷子|试卷|模考|测验/.test(clean)){
     const xs=state.log.filter(x=>x.elapsed>3000&&x.elapsed<300000).slice(-100).map(x=>x.elapsed).sort((x,y)=>x-y),pace=xs[Math.floor(xs.length/2)]||60000;
     const limit=Math.max(1,Math.min(n||200,Math.floor(minutes*60000/pace)));
     const modes=Practice30.menuData(),qs=[...new Set([...modes[5][2],...modes[6][2]])];
     let rows=qs;
     if(/错题|收藏|单选|多选|长病例|星标/.test(clean)){
       const flags=(clean.match(/错题|收藏|单选|多选|长病例|星标/g)||[]).join('');
       const subset=new Set(base(flags)?.rows||[]);rows=qs.filter(q=>subset.has(q));
     }
     return {raw,rows:Flow.assemble(rows,false,limit),action:'practice',mode:'短时练习',title:'开始短时练习',labels:[b?.name||'当前题库',minutes+' 分钟','预计每题 '+Math.round(pace/1000)+' 秒'],hint:(xs.length?'按最近作答速度的中位数估算。':'暂无计时记录，先按每题一分钟安排。')+'无需交卷，到时可继续。'};
   }
   const k=['二选一','逐项判断','防背答案','自信答错','薄弱章节轮换','解析阅读','只看新增'].find(t=>s.includes(t));
   if(k){
     const index={'二选一':1,'逐项判断':2,'防背答案':3,'自信答错':4,'薄弱章节轮换':6,'解析阅读':7,'只看新增':8}[k];
     const [mode,hint,xs]=Practice30.menuData()[index];
     return {raw,rows:n?Flow.assemble(xs,false,n):xs,action:'practice',mode,title:'开始'+k,labels:[b?.name||'当前题库',k],hint};
   }
   if(clean!==s&&clean)return {...base(clean),raw};
   return null;
 }
 function execute(x){
   if(x.action==='pdf')return Paper30.open(x.rows,'医定行 · 复习练习',x.kind);
   if(x.action==='compare')return Workshop30.compare(x.rows);
   if(x.action==='practice')return start(x.mode,0,x.rows,{practice:false});
   if(x.action==='improve'){
     Lab.selection(x.rows,'improve');
     if($('taskLimit')){$('taskLimit').value=x.rows.length;Lab.estimate()}
   }
 }

 function remember(s){
   if(!s||blocked.test(s)||/sk-[a-zA-Z0-9_-]{10,}|\b1[3-9]\d{9}\b|[^\s@]+@[^\s@]+/.test(s))return;
   const record=state.commands30??={};
   record.recent=[s,...recent().filter(x=>x!==s)].slice(0,12);save();
 }
 const launch=t=>`Find.open(${JSON.stringify(t)})`;
 function empty(){
   const saved=favorites(),last=recent();
   return info('用一句话找题、安排练习或制作复习资料。默认在本机处理。')+
    chips([tag('常用与最近','Command30.saved()'),tag('智能文件夹','Find.saved()'),tag('全文搜索','Flow.find()')])+
    (saved.length?'<h3>常用指令</h3>'+chips(saved.slice(0,8).map(x=>tag(esc(x.name),launch(x.text)))):'')+
    (last.length?'<h3>上次使用</h3>'+list(...last.slice(0,2).map(t=>row(t,'',launch(t),'clock'))):'')+
    '<h3>试试这样说</h3>'+list(...examples.slice(0,3).map((t,i)=>row(t,'',launch(t),['clock','practice','tab'][i])))+
    '<details class="desk-more"><summary>更多示例</summary>'+list(...examples.slice(3).map((t,i)=>row(t,'',launch(t),['sparkle','题库','mark'][i])))+'</details>';
 }
 function extras(x){
   return (x.alias?info('快捷指令　'+x.alias):'')+chips([tag('补充条件','Command30.refine()'),tag('收藏指令','Command30.pin()'),tag('常用与最近','Command30.saved()')])+'<div id="cmMore"></div>';
 }
 function preview(x){
   return info(x.labels.filter(Boolean).join(' · '))+`<h3>匹配 ${x.rows.length} 题</h3>`+info(x.hint)+
      (x.rows.length?big(x.title,'Find.execute()'):info('没有满足全部条件的题目，可以调整说法。'))+extras(x)+
      list(...x.rows.slice(0,4).map(q=>row(q.stem.slice(-56),q.section,`Workshop30.question('${q.id}')`,'题库')));
 }
 function refine(){
   const el=$('cmMore');if(!el)return;
   el.innerHTML=`<div class="wk30-top"><input id="cmRefine" aria-label="补充筛选条件" maxlength=90 placeholder="比如只要单选，改成 20 题" onkeydown="if(event.key==='Enter'&&!event.isComposing)Command30.apply()">${btn('更新预览','Command30.apply()')}</div>`;
   $('cmRefine').focus();
 }
 function apply(){
   const value=$('cmRefine')?.value.trim();if(!value)return;
   const old=$('command').value.trim();let base=favorites().find(x=>x.name===old)?.text||old;
   for(const r of [/[一二三四五六七八九十百零两\d]+\s*分钟?/g,/[一二三四五六七八九十百零两\d]+\s*(?:道|题)/g,/(?:最近|近|过去)?[一二三四五六七八九十百零两\d]+\s*(?:天|周|个?月)/g,/多选|单选|简答|填空|判断题/g]){
     if(r.test(value))base=base.replace(r,'');
   }
   const next=base+'，'+value;if(next.length>180)return toast('指令超过 180 字，请精简后预览');
   $('command').value=next;Find.preview();
 }
 function pin(){
   const s=$('command')?.value.trim();if(!s||blocked.test(s))return;
   const el=$('cmMore');if(!el)return;
   el.innerHTML=`<div class="wk30-top"><input id="cmName" aria-label="快捷指令名称" placeholder="起个名字，例如晚间复习" maxlength=26>${btn('保存','Command30.save()')}</div>`;
   $('cmName').focus();
 }
 function saveAlias(){
   const s=$('command')?.value.trim(),title=$('cmName')?.value.trim()||s?.slice(0,26);
   if(!s||!title||blocked.test(s)||blocked.test(title))return toast('请使用普通的学习指令');
   if(favorites().length>=50)return toast('已收藏 50 条，请先移除不再使用的指令');
   if(favorites().some(x=>x.name===title||x.text===s))return toast('名称或指令已存在');
   const record=state.commands30??={};record.favorites=[{name:title,text:favorites().find(x=>x.name===s)?.text||s},...favorites()];save();saved();
 }
 function saved(){
   modal('常用与最近',info('只保存在本机。输入收藏名称可以调用，执行前仍会先预览。')+wide('添加快捷指令','Find.open()')+
     '<h3>收藏</h3>'+(favorites().length?favorites().map((x,i)=>`<div class="ed30-bin"><div><span>${btn(esc(x.name),launch(x.text))}<small>${esc(x.text)}</small></span>${btn('移除',`Command30.drop(${i})`)}</div></div>`).join(''):info('在任意一条指令的预览中点「收藏指令」。'))+
     '<h3>最近使用</h3>'+(recent().length?list(...recent().map(x=>row(x,'',launch(x),'clock')))+wide('清除最近记录','Command30.drop(-1)'):info('执行过的指令会出现在这里。')));
 }
 function drop(i){
   if(i<0)state.commands30.recent=[];else state.commands30.favorites.splice(i,1);
   save();saved();
 }
 return {parse,execute,remember,empty,extras,preview,refine,apply,pin,save:saveAlias,saved,drop};
})();
