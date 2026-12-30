'use strict';
const Find=(()=>{
  const {list,info,row,tag,chips}=Space;
  let result,debounce;
  const routes=[
    [/做题森林|刷题森林|答题森林/,'做题森林',()=>Forest44.open()],
    [/专注|番茄|种[一棵]*树|杏林/,'专注森林',n=>Report.timer(n)],[/年度|年报/,'年度报告',()=>Report.year()],[/学习报告|学情|错因分析|掌握.*图|改答分析/,'学情回顾',()=>Report.open()],
    [/知识库|学习资料/,'个人知识库',()=>Vault.open()],[/记忆卡|闪卡|卡片/,'记忆卡',()=>Deck.open()],[/体检|去重|解析质量/,'题库体检',()=>Clinic.open()],
    [/组队|挑战/,'组队刷题',()=>Together.open()],[/计划|冲刺安排/,'复习计划',()=>Report.plan()],[/字体|外观|配色/,'外观与快捷操作',()=>Space.style()],
    [/智能文件夹/,'智能文件夹',()=>Find.saved()],[/提取考点|标注重点/,'考点提取',()=>Clinic.topics()],[/导入题/,'导入题库',()=>render('导入')],[/(打开|去|看)题库$/,'题库',()=>render('题库')],
    [/(设置|备份)$/,'设置与备份',()=>render('设置')],[/(整理中心|补全解析)$/,'AI 整理中心',()=>render('整理中心')],[/^继续(上次)?(刷题|练习|做题)?$/,'继续练习',()=>Space.shortcut('resume')]
  ];
  function digits(v){
    return v.replace(/[一二三四五六七八九十百零两]+(?=\s*(?:分钟?|道|题|个?月|个?星期|天|周|次|遍|秒))/g,s=>{
      let n=0,d=0;for(const c of s.replaceAll('两','二')){if(c==='百'||c==='十'){n+=(d||1)*(c==='十'?10:100);d=0}else d='零一二三四五六七八九'.indexOf(c)}return n+d;
    });
  }
  function parse(raw,plain=false,allowAlias=true){
    const s=digits(raw.normalize('NFKC').trim().replace(/近半个月/g,'近15天').replace(/(?:最近|过去|近)(?:一个)?月/g,'近30天').replace(/(?:最近|过去|近)(?:一)?周/g,'近7天').replace(/单项选择/g,'单选').replace(/多项选择/g,'多选')),has=re=>re.test(s),num=re=>Number(s.match(re)?.[1]||0);
    if(!plain&&typeof Command30!=='undefined'){
      const plan=Query40.plan(raw,s);if(plan)return plan;
      const special=Command30.parse(raw,s,(next,local=true)=>parse(next,local,false),allowAlias);if(special)return special;
    }
    const minutes=Math.min(240,num(/(\d+)\s*分钟?/ )||(/半小时/.test(s)?30:0));
    if(!s||has(/删除|清空|上传|覆盖|清除|重置|付费|发送|分享|导出/))return {error:'这里只能查找、练习或打开工具，不执行数据修改。'};
    const route=routes.find(([re])=>has(re));if(route)return {route,minutes,raw};
    const count=Math.min(2000,num(/(\d+)\s*(?:道|题)/)),days=Math.min(3650,num(/(\d+)\s*天/)||num(/(\d+)\s*(?:个?星期|周)/)*7||num(/(\d+)\s*个?月/)*30||(/今天/.test(s)?1:/昨天/.test(s)?2:/这周|最近一周/.test(s)?7:0));
    const wrong=has(/错|不对|失误/),times=num(/(\d+)\s*(?:次|遍)/)+(has(/超过\s*\d+\s*(次|遍)/)?1:0)||1;
    const exam=has(/试卷|考试|组卷|模考|限时|测验|模拟考/)||!!minutes;
    const recall=has(/回忆|遮住|隐藏选项|盲答/),shaky=has(/蒙|模糊|不确定|犹豫|猜|不稳/),star=has(/收藏|星标/),fresh=has(/未做|没做|新题|没练|未练/),expired=has(/到期|待复习/),slow=has(/耗时|用时|慢题/),changed=has(/改答|改过答案|改错/),long=has(/长题|长病例/),right=has(/答对|做对|蒙对|猜对/);
    const kind=Object.keys(C.types).find(k=>s.includes(C.types[k].replace(/题$/,'')));
    const alias=x=>x.name.split(/期末|复习|考试|章节|题库|真题|练习|试题/)[0].trim();
    const names=state.banks.filter(x=>s.includes(x.name)||alias(x).length>1&&s.includes(alias(x)));
    const banks=names.length?names:has(/全部|所有|全科|跨科/)?state.banks:b?[b]:[];
    let remaining=s;
    for(const v of [...names.map(x=>x.name),...names.map(alias)])if(v)remaining=remaining.replaceAll(v,'');
    const quoted=s.match(/[「“"《](.+?)[」”"》]/)?.[1];
    const known=[...new Set(banks.flatMap(x=>x.rows.flatMap(q=>[q.section,q.topic,...q.keywords||[]])))].filter(x=>x&&x.length>=2&&s.includes(x)).sort((a,b)=>b.length-a.length);
    const word=quoted||known[0]||remaining.replace(/\d+\s*(个?星期|个?月|周|天|次|遍|秒|分钟?|道|题)/g,'').replace(/(请|帮我|给我|我想|我要|帮忙|错了|错过了|答错过|做错过|给|再来|再刷|搞一套|出一套|分析一下|选择题|找出|查找|搜索|找|筛出|筛选|看一下|复习|最近|过去|今天|昨天|这周|近|内|全科|跨科|当前|所有|全部|题库|至少|以上|超过|做错了?|答错了?|改错|错误|不对|失误|错过|错|做过|做对|答对|练过|收藏|星标|未做|没做|新题|没练|未练|到期|待复习|蒙对|猜对|模糊|蒙|猜|不确定|犹豫|不稳|改答|改过答案|慢题|耗时|用时|长病例|长题|单选|多选|判断|填空|简答|主观|试卷|考试|组卷|模考|限时|测验|模拟考|半小时|先回忆|回忆|遮住|隐藏选项|盲答|组成|一套|生成|来点|随机|抽取|抽|专项|关于|有关|相关|包含|练习|开始|刷|练|做|这些|一下|过|了|的|题|来|个|一|套|并|把|中|[，,。、\s])/g,'');
    const labels=[names.length?names.map(x=>x.name).join('、'):banks.length===1?banks[0].name:'跨题库',word&&'含「'+word+'」',days&&'近 '+days+' 天',wrong&&`错 ≥ ${times} 次`,shaky&&'信心不足',star&&'收藏',fresh&&'未做',expired&&'到期',long&&'长病例',kind&&C.types[kind],changed&&'改过答案',slow&&'超过 '+(num(/(\d+)秒/)||90)+' 秒',right&&'曾答对',recall&&'先回忆',exam&&`限时 ${minutes||30} 分钟`,count&&'最多 '+count+' 题'].filter(Boolean);
    const map=new Map(),from=C.day(C.after(Date.now(),1-days));
    for(const x of state.log){
      if(days&&x.day<from||has(/昨天/)&&x.day===C.day())continue;
      if(!map.has(x.id))map.set(x.id,[]);map.get(x.id).push(x);
    }
    let rows=banks.flatMap(x=>x.rows).filter(q=>{
      const xs=map.get(q.id)||[];
      if(word&&![q.stem,q.section,q.topic,q.note,...q.keywords||[],...q.opts,q.exp].join(' ').toLowerCase().includes(word.toLowerCase()))return false;
      if(days&&!xs.length&&!fresh||star&&!q.star||fresh&&(days?xs.length:q.r)||expired&&!due(q)||kind&&q.kind!==kind||long&&q.stem.length<215)return false;
      if(wrong&&(days?xs.filter(x=>!x.ok).length:Math.max(xs.filter(x=>!x.ok).length,q.r?.wrong||0))<times)return false;
      return (!right||xs.some(x=>x.ok))&&(!shaky||xs.some(x=>x.belief>0&&(!right||x.ok)))&&(!changed||xs.some(x=>x.changes&&(!has(/改错/)||x.firstOK&&!x.ok)))&&(!slow||xs.some(x=>x.elapsed>(num(/(\d+)秒/)||90)*1000));
    });
    rows=Flow.assemble(rows,has(/随机|抽/),count,exam);
    return {rows,labels,exam,minutes:minutes||30,recall,raw};
  }

  function open(text=''){
    modal('想做什么？',`<input id="command" type="search" maxlength="180" autocomplete="off" placeholder="找题、查资料或安排练习" value="${esc(text)}" oninput="Find.wait()" onkeydown="if(event.key==='Enter'&&!event.isComposing)Find.preview()"><div id="intent"></div>`);
    $('command').focus();preview();
  }
  function wait(){clearTimeout(debounce);debounce=setTimeout(preview,155)}
  function preview(){
    if(!$('command'))return;
    const raw=$('command').value.trim();
    const show=s=>$('intent').innerHTML=s;
    if(!raw){result=null;return show(Command30.empty())}
    const x=result=parse(raw);
    if(x.bundle)return show(Query40.preview(x));
    if(x.error)return show(info(x.error));
    if(x.route)return show(info('即将打开'+x.route[1])+big(esc(x.route[1]),'Find.execute()')+Command30.extras(x));
    if(x.action)return show(Command30.preview(x));
    show(info(x.labels.join(' · '))+`<h3>匹配 ${x.rows.length} 题</h3>`+(x.rows.length?big(x.exam?'开始考试':'开始练习','Find.execute()'):info('没有符合全部条件的题目。可以缩短关键词，或试试「全部题库」。'))+Command30.extras(x)+chips([tag('保存为智能文件夹','Find.keep()'),tag('AI 理解','Find.interpret()'),tag('全文搜索','Flow.find()')])+info(x.exam?'考试只收录答案已核对的客观题。':'未指定题库时从当前题库查找。')+list(...x.rows.slice(0,6).map((q,i)=>row(q.stem.slice(-50),q.section,`Find.one(${i})`,'题库'))));
  }
  function execute(){
    if(!$('command'))return;
    if(!result||result.error||result.raw!==$('command').value.trim())return preview();
    if(result.bundle){Command30.remember(result.raw);return Query40.perform(result)}
    if(result.route||result.rows?.length)Command30.remember(result.raw);
    if(result.action)return result.rows.length?Command30.execute(result):undefined;
    if(result.route)return result.route[2](result.minutes);
    if(result.rows?.length)start(result.exam?'考试':result.recall?'先回忆':'智能练习',0,result.rows,{minutes:result.minutes,limit:0,questions:false,...(result.mix?{mix:true,practice:true}:{})});
  }
  function keep(){if(!Space.bank()||!result?.raw)return;const l=b.smart??=[];if(!l.includes(result.raw))l.unshift(result.raw);l.length=Math.min(l.length,60);save();saved()}
  function saved(){
    if(!Space.bank())return;
    modal('智能文件夹',info('每次打开重新筛选。规则保存在当前题库。')+big('添加筛选条件','Find.open()')+(b.smart||[]).map((t,i)=>`<div class="v-line">${btn(esc(t),`Find.open(b.smart[${i}])`)}${btn('移除',`Find.remove(${i})`)}</div>`).join(''));
  }
  return {interpret:suggestFilter,parse,open,wait,preview,execute,saved,keep,one:i=>start('查找',i,result.rows),remove(i){b.smart.splice(i,1);save();saved()}};
})();
