'use strict';
// Only projected fields are kept. These keys deliberately live outside
// "main", practice journals, study exports, snapshots, sync and AI prompts.
const Campus41=(()=>{
  const routes=JSON.parse($('pages41').textContent);
  const types=Object.keys(routes),names={exam:'考试安排',schedule:'课程日程',room:'空教室查询',grade:'成绩分析',course:'我的课程',work:'课程作业',cxexam:'学习通考试'};
  const fields={
    exam:['课程名称','考试日期','考试时间','考试地点','座位号','考试情况'],
    schedule:['课程名称','上课时间','教室','任课教师','周次','学期'],
    room:['教室名称','空闲时段','校区','容量','教学楼','日期','空闲节次'],
    grade:['课程名称','成绩','学分','绩点','学期'],
    course:['课程名称','教师','班级','学习进度','已完成数','任务点数'],work:['作业名称','课程名称','状态','截止时间'],cxexam:['考试名称','课程名称','状态','考试时间']
  };
  const mapping={
    课程名称:/^(科目|课程|课程名|名称|课程名称)$/,考试日期:/^(日期|考试日期)$/,考试时间:/^(时间|考试时间|考试安排)$/,
    考试地点:/^(地点|考试地点|教室|考场|考场名称)$/,座位号:/座位/,考试情况:/^(考试情况|状态)$/,
    上课时间:/^(上课时间|时间|星期|节次)$/,教室:/^(教室|上课地点|地点)$/,任课教师:/教师|老师/,周次:/周次|起止周/,学期:/学期/,
    成绩:/^(分数|成绩|总评|总成绩|最终成绩|总评成绩|百分制成绩)$/,学分:/^学分$/,绩点:/^绩点$/,教师:/教师|老师/,
    教室名称:/^(教室|教室名称|教室号)$/,空闲时段:/时间|空闲|节次|时段/,校区:/校区|教学楼|位置/,容量:/容量|座位/,
    作业名称:/^(作业|作业名称|标题)$/,状态:/状态|进度/,截止时间:/时间|截止|剩余/,考试名称:/^(考试|考试名称|标题)$/
  };
  const available=()=>!!(window.webkit?.messageHandlers?.ydxCampus41?.postMessage||window.YdxAndroid?.campus41);
  const group=k=>routes[k][0], key=k=>'campus41-'+k, members=s=>types.filter(k=>group(k)===s);
  const current={教务:'day',学习通:'todo'},cache=Object.create(null);
  const stamp=t=>Daybook47.stamp(t);
  let proposal=null,saving=false;
  const tasks=k=>k==='work'||k==='cxexam';
  const done=v=>/^(已提交|已交|已完成|完成|已批阅|已结束|已考|已批改|已评阅|已评价|已过期|已截止|已互评|待批阅|待批改|已交卷)/.test(v||'');
  const safe=v=>typeof v==='string'||typeof v==='number'?String(v).replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,180):'';
  const number=x=>/^\d{1,3}(\.\d+)?$/.test(x)&&+x<=100?+x:null;
  const score=x=>number(x.replace(/分$/,''));
  function clean(k,items){
    if(!Array.isArray(items)||items.length>1000)throw Error('一次最多读取 1000 行');
    const unique=new Map();
    for(const raw of items){
      if(!Array.isArray(raw))continue;
      const row=Array.from({length:fields[k].length},(_,i)=>safe(raw[i]));
      const ref=x=>/^c\d{1,18}\.\d{1,18}$/.test(x||'')?x:'';
      const term=x=>Term43.identifier(x)?safe(x).slice(0,44):'';
      if(k==='course'&&raw.length>6)row.push(/^\d{13}$/.test(raw[6])?raw[6]:'',ref(raw[7]),term(raw[8]));
      if(tasks(k)&&raw.length>4)row.push(ref(raw[4]),term(raw[5]),/^\d{1,18}$/.test(raw[6])?raw[6]:'');
      if(!row[0]||row.some(x=>/(?:https?:\/\/|[a-z0-9_-]{45,}|(?:cookie|password|token|session|学号|身份证|密码)\s*[:=：])/i.test(x)))continue;
      if(k==='grade'&&score(row[1])==null&&!/^(优秀|良好|中等|合格|不合格|及格|不及格|通过|未通过|缓考|缺考|免修|优|良|中|[A-F][+-]?)$/.test(row[1]))continue;
      if(k==='exam'&&!row[1]&&!row[2]&&!row[5]||k==='schedule'&&!row[1])continue;
      unique.set(JSON.stringify(row),row);
    }
    const rows=[...unique.values()];
    if(!rows.length)throw Error('未找到可保存的数据，请按提示核对列顺序。原记录没有变化。');
    if(JSON.stringify(rows).length>180000)throw Error('表格较大，请按学期分开读取');
    return rows;
  }
  function parse(k,raw){
    const lines=raw.trim().split(/\r?\n/).filter(x=>x.trim());
    if(!lines.length||lines.length>1001)throw Error('请粘贴 1 至 1000 行数据');
    const arr=lines.map(line=>line.includes('\t')?line.split('\t').map(x=>x.trim()):line.trim().split(/\s*[,，|]\s*|\s+/));
    const head=arr[0],indexes=fields[k].map(name=>head.findIndex(v=>mapping[name]?.test(v)||name===v));
    const hasHeader=indexes[0]>=0&&indexes.slice(1).some(x=>x>=0);
    if(hasHeader)arr.shift();
    if(k==='grade'&&hasHeader&&indexes[1]===-1)throw Error('未找到总评成绩列，请核对表头');
    const input=hasHeader?arr.map(x=>{
      const row=indexes.map(i=>x[i]||'');
      if(k==='schedule'&&head.includes('星期')&&head.includes('节次'))row[1]=x[head.indexOf('星期')]+' '+x[head.indexOf('节次')];
      return row;
    }):arr;
    return {rows:clean(k,input),count:input.length};
  }
  const services=['教务','学习通'],prefs={教务:{},学习通:{}},options={教务:{},学习通:{}},notice={},issues={},jobs=new Map(),snapshot='campus42-days',prefKey=s=>'campus42-settings-'+s;
  let days=[],op=null,booted=false;
  const timed=()=>page==='练习'&&session?.end;
  const fields42={day:'概览',todo:'待办',progress:'进度',...Object.fromEntries(types.map(k=>[k,routes[k][1]]))};
  function metadata(input){
    const o=input||{},m={};
    for(const k of ['term','account','campus','building','date'])if(o[k]&&typeof o[k]==='string'&&!/https?:|[a-z\d]{28,}/i.test(o[k]))m[k]=safe(o[k]).slice(0,80);
    if(o.week>=1&&o.week<=53&&Number.isInteger(+o.week))m.week=+o.week;
    for(const k of ['firstDay','lastDay'])if(Term43.validDay(o[k]))m[k]=o[k];
    if(Array.isArray(o.calendar))m.calendar=Term43.ranges(o.calendar);
    for(const k of ['campuses','buildings'])if(Array.isArray(o[k]))m[k]=o[k].slice(0,140).map(x=>safe(x).slice(0,60)).filter(Boolean);
    return m;
  }
  function load(store){
    for(const k of types){
      const r=store.get(key(k));r.onsuccess=()=>{try{const v=r.result;if(v?.at)cache[k]={at:+v.at,rows:v.rows?.length?clean(k,v.rows):[],source:safe(v.source),meta:metadata(v.meta)}}catch{}};
    }
    for(const s of services){const r=store.get(prefKey(s));r.onsuccess=()=>{prefs[s]=r.result||{}}}
    const r=store.get(snapshot);r.onsuccess=()=>{days=(r.result||[]).filter(d=>Date.now()-d.at<86400000).slice(0,20)};
  }
  async function write(changes){
    if(!db)throw Error('没有可用的本机存储');
    const tx=db.transaction('data','readwrite'),obj=tx.objectStore('data');
    const finish=new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=()=>fail(Error('保存失败，原数据仍保留'))});
    for(const [k,v] of Object.entries(changes))v==null?obj.delete(k):obj.put(v,k);
    await finish;
    for(const k of types)if(key(k) in changes)cache[k]=changes[key(k)];
    for(const s of services)if(prefKey(s) in changes)prefs[s]=changes[prefKey(s)]||{};
    if(snapshot in changes)days=changes[snapshot]||[];
  }
  const busy=s=>op?.s===s;
  function scheduleClock(p,h,meta,at){
    const t=[meta.term,h.term].find(Term43.identifier)||meta.term||h.term;
    const key=Term43.identifier(t),old=Term43.identifier(p.term);
    const changed=!!(key&&old&&key!==old)||!!(t&&p.term&&!key&&!old&&t!==p.term);
    if(changed)for(const k of ['firstDay','lastDay','week','anchor','calendar','correction'])delete p[k];
    if(t&&(key||!old))p.term=t;
    const weeks=meta.calendar?.length?meta.calendar:h.calendar;
    if(weeks?.length)p.calendar=weeks;
    const w=meta.week||h.week;
    if(w){p.week=w;p.anchor=at}
    for(const k of ['firstDay','lastDay'])if(meta[k]||h[k])p[k]=meta[k]||h[k];
    return !!changed;
  }
  function refreshMatches(s){
    const list=$('cpList41');
    if(!list)return;
    const next=document.createElement('div');
    next.innerHTML=Agenda42.view(current[s],model(s));
    list.replaceChildren(...(next.querySelector('#cpList41')?.childNodes||[]));
  }
  function repaint(s,force=false){
    if(!services.includes(s)||page!==s||!$('campus42'))return;
    const el=$('campus42'),focus=document.activeElement;
    if(!force&&el.contains(focus)&&focus.matches('input,textarea,select')){
      // A silent sync can reorder rows while the keyboard is open. Preserve
      // the input and selection, but never keep buttons with obsolete indices.
      if(focus.id==='cpSearch41'){
        if(focus.value!==(options[s].search||'')){el.innerHTML=body(s);return}
        refreshMatches(s);
      }
      focus.addEventListener('blur',()=>setTimeout(()=>repaint(s),120),{once:true});return
    }
    const open=!force&&!!el.querySelector('#agenda42 details[open]');
    el.innerHTML=body(s);
    const fold=el.querySelector('#agenda42 details');
    if(open&&fold)fold.open=true;
  }
  function notify(msg){
    if(window.webkit?.messageHandlers?.ydxCampus41?.postMessage)window.webkit.messageHandlers.ydxCampus41.postMessage(msg);
    else window.YdxAndroid.campus41(JSON.stringify(msg));
  }
  const failures={login:'登录已过期，请重新登录',network:'未能连接，请检查网络',busy:'服务繁忙，请稍后重试',storage:'本机存储操作失败，请重试',verify:'请本人完成安全验证',timeout:'连接超时，请重试',page:'官网列表暂未识别',cancel:'操作已取消',savedFailed:'未能保存，请核对账号和本机安全存储',paused:'自动续登已暂停'};
  function receive(id,raw){
    const job=jobs.get(id);if(!job)return;
    let obj;try{if(typeof raw==='string'&&raw.length<3500000)obj=JSON.parse(raw)}catch{}
    if(typeof obj?.phase==='string'&&op?.msg.id===id){
      const step=({home:'正在确认教务登录',login:'正在确认学习通登录',roomAuth:'正在确认空教室权限',cxtable:'正在核对考试',progress:'正在更新课程进度'})[obj.phase]|| (types.includes(obj.phase)?'正在读取'+fields42[obj.phase]:'');
      if(step){
        op.label=step;
        if(page===op.s&&$('phase42'))$('phase42').textContent=step;
        const status=$('overlay')?.querySelector('.manager42[data-service="'+op.s+'"] .renewBox44 small');
        if(status)status.textContent=step;
      }
      return;
    }
    jobs.delete(id);clearTimeout(job.timeout);
    job.resolve(obj&&typeof obj==='object'?obj:{error:'cancel'});
  }
  function send(msg){
    return new Promise(resolve=>{
      const timeout=setTimeout(()=>{
        jobs.delete(msg.id);
        try{notify({action:'cancel',kind:msg.kind,id:C.id(),targetId:msg.id})}catch{}
        resolve({error:'timeout'})
      },msg.silent?160000:360000);
      jobs.set(msg.id,{resolve,timeout});
      try{notify(msg)}catch{receive(msg.id,'{"error":"page"}')}
    })
  }
  function cancel(){
    if(!op||op.writing)return;
    const {msg}=op;
    try{notify({action:'cancel',kind:msg.kind,id:C.id(),targetId:msg.id})}catch{}
    receive(msg.id,'{"error":"cancel"}');
  }
  const roomID=m=>JSON.stringify([m.campus,m.building,m.date]);
  function roomCache(m){
    return days.find(x=>Date.now()-x.at<86400000&&roomID(x.meta)===roomID(m));
  }
  function roomOpts(){
    const m=prefs.教务.roomOptions||cache.room?.meta||{},o=options.教务;
    return {campus:o.campus??m.campus??'',building:o.building??m.building??'',date:o.date||Agenda42.today()};
  }
  function nearExam(){
    return (cache.cxexam?.rows||[]).some(r=>{
      if(done(r[2]))return false;
      const meeting=Term43.taskTime('cxexam',r[3],cache.cxexam?.at);
      const at=meeting.start;
      if(at&&at<=Date.now()&&Date.now()<meeting.end)return true;
      return /进行中|考试中|答题中/.test(r[2])||at&&at-Date.now()<=3600000&&at-Date.now()>=-3*3600000
    });
  }
  async function apply(s,res,action){
    const table=res.parts||{},config={...prefs[s],attempt:Date.now()},at=Date.now(),changes={},successful=[],failed=[];
    if(typeof res.saved==='boolean')config.saved=res.saved;
    if(typeof res.paused==='boolean')config.paused=res.paused;
    if(!config.saved)config.paused=false;
    // An official challenge must never trigger a second unattended attempt.
    if(action==='sync'){
      if(['verify','paused','savedFailed'].includes(res.error))config.needsPerson=true;
      else if(!res.error&&(table.home?.ready||table.course?.records||table.schedule?.records))delete config.needsPerson;
    }
    const header=metadata(table.home?.meta),user=header.account||metadata(table.course?.meta).account;
    // Never merge a new, unidentified login with the previous identity.
    const verified=table.home?.ready||Array.isArray(table.schedule?.records)||Array.isArray(table.course?.records);
    const newLogin=action==='sync'&&verified&&(res.interactive===true||res.renewed===true||config.checkAccount);
    const changed=!!((user&&config.account&&user!==config.account)||
      (newLogin&&(!user||!config.account)&&members(s).some(k=>cache[k]?.source==='官网同步')));
    if(verified)delete config.checkAccount;
    if(!config.saved)delete config.checkAccount;
    if(changed){
      for(const k of members(s))changes[key(k)]=null;
      if(s==='教务')changes[snapshot]=null;
      for(const k of ['marks','account','anchor','week','term','last','connected','stars','calendar','correction','pins','roomOptions','firstDay','lastDay','problems'])delete config[k];
      options[s]={};
    }
    if(user)config.account=user;
    const problems={...config.problems};
    if(s==='教务'){
      const schedule=table.schedule,meta=metadata(schedule?.meta);
      if(!meta.term&&Array.isArray(schedule?.records)&&Term43.identifier(schedule.records[0]?.[5]))meta.term=safe(schedule.records[0][5]);
      if(scheduleClock(config,header,meta,at)){
        for(const k of ['schedule','exam','room'])changes[key(k)]=null;
        options.教务={};options.学习通={};changes[snapshot]=null;delete config.roomOptions;
      }
      const lookup=metadata(table.room?.meta);
      if(lookup.calendar?.length){
        const today=Agenda42.today();
        const includesToday=list=>list?.some(x=>x[1]<=today&&today<=x[2]);
        if(!includesToday(config.calendar)||(!includesToday(meta.calendar)&&!includesToday(header.calendar)&&includesToday(lookup.calendar)))config.calendar=lookup.calendar;
      }
      const currentDay=Agenda42.today();
      const match=config.calendar?.find(x=>x[1]<=currentDay&&currentDay<=x[2]);
      if(match){config.week=match[0];config.anchor=at}
      if(lookup.buildings?.length)config.roomOptions=lookup;
    }
    const reasons=['busy','network','login','verify','timeout','page','calendar','limit','paused','empty','storage'];
    function miss(k,why){failed.push(k);problems[k]=reasons.includes(why)?why:'page'}
    for(const k of action==='rooms'?['room']:members(s)){
      const part=table[k];
      if(!part||part.error||!Array.isArray(part.records)){miss(k,part?.error||res.error);continue}
      try{
        const rows=!part.records.length&&part.verifiedEmpty===true?[]:clean(k,part.records);
        const meta=metadata(part.meta);
        const data={rows,meta,at,source:'官网同步'};
        if(k==='schedule'&&!meta.term&&header.term)meta.term=header.term;
        if(k==='course'&&!changed){
          const prior=cache.course;
          for(const row of rows)if(!row[3]&&!row[5]){
            const old=prior?.rows?.find(r=>Term43.courseKey(r)===Term43.courseKey(row));
            if(old?.[3]&&old[5])row.splice(3,4,...old.slice(3,6),old[6]||String(prior.at));
          }
        }
        if(k==='room'&&meta.date&&meta.building){
          changes[snapshot]=[data,...(changed||changes[snapshot]===null?[]:days).filter(v=>roomID(v.meta)!==roomID(meta)&&at-v.at<86400000)].slice(0,20);
        }
        changes[key(k)]=data;successful.push(k);delete problems[k];
      }catch{miss(k,'page')}
    }
    config.problems=problems;
    if(successful.length || table.home?.ready){
      config.connected=true;
      if(action==='sync'&&successful.length)config.last=at;
    }
    if(action==='sync'){
      config.failed=failed;
      config.loginRequired=['login','verify','paused'].includes(res.error)||!verified&&(!!config.loginRequired||failed.some(k=>k!=='room'&&table[k]?.error==='login'));
      if(s==='学习通')config.marks=(config.marks||[]).filter(id=>['work','cxexam'].some(k=>(changes[key(k)]||(!changed&&cache[k]))?.rows?.some(r=>Agenda42.taskID(k,r)===id)));
    }
    if(action==='rooms')config.failed=[...(config.failed||[]).filter(k=>k!=='room'),...failed];
    changes[prefKey(s)]=config;
    await write(changes);
    if(s==='教务'&&page==='学习通')repaint('学习通');
    if(successful.includes('room')){
      const o=options.教务;
      for(const f of ['campus','building'])if(o[f]===op.msg.options[f])delete o[f];
      if(o.date===Agenda42.today())delete o.date;
    }
    if(table.room?.error==='calendar')notice[s]='所选日期不在官网提供的教学周内，空教室未更新';
    else if(changed)notice[s]='账号已更换，已隔离上个账号的记录';
    else if(res.error)notice[s]=failures[res.error]||'本次同步未完成';
    else if(failed.length)notice[s]=failed.map(k=>fields42[k]).join('、')+'未更新'+(failed.some(k=>cache[k])?'，保留了本机已有记录':'')+(failed.includes('grade')?'。若学校未开放，可从「更多」粘贴成绩表。':'');
    else {notice[s]='';if(!op.msg.silent)toast(action==='rooms'?'空教室已更新':'已更新 '+successful.length+' 个栏目')}
    issues[s]=!!res.error||!!failed.length;
  }
  async function run(s,action='sync',silent=false,progress){
    if(!services.includes(s))return;
    if(!available())return offline(s);
    if(op||saving){if(!silent)toast('正在处理'+(op?.s||'校园数据')+'，完成后再试');return}
    if(!db)return toast('未能连接本机存储');
    const sync=action==='sync'||action==='rooms';
    const verify=!silent&&action==='sync'&&!!(prefs[s].paused||prefs[s].needsPerson||prefs[s].loginRequired);
    const msg={action,kind:s==='教务'?'exam':'course',id:C.id(),silent,verify,noRenew:verify||s==='学习通'&&(nearExam()||!!prefs[s].examMode),options:s==='教务'?roomOpts():Number.isInteger(progress)?{progress:cache.course?.rows?.[progress]?.[7]||cache.course?.rows?.[progress]?.[0]||''}:{}};
    if(sync&&s==='学习通'&&prefs[s].examMode)return toast('请先在校园账号中关闭考试保护');
    // An in-place progress row remains available while the native window
    // opens, even when verification was requested from the settings page.
    if(!silent&&!(sync&&$('overlay')?.querySelector('.manager42[data-service="'+s+'"]')))dismiss();
    let configured=false;
    op={s,msg};notice[s]='';issues[s]=false;
    repaint(s);updateManager(s);
    try{
      const res=await send(msg);
      op.writing=true;
      if(res.error==='cancel'){
        notice[s]='已取消，原记录保留';
        if(sync&&res.paused&&prefs[s].saved)await write({[prefKey(s)]:{...prefs[s],paused:true,needsPerson:true}});
        return;
      }
      if(sync){
        await apply(s,res,action);
        if(!silent&&res.error)toast(notice[s]);
        if(!silent&&!res.error&&page!==s)toast(issues[s]?notice[s]:s+'已同步');
      }
      else {
        const changes={},cfg={...prefs[s]};
        if(res.error){issues[s]=true;notice[s]=failures[res.error]||'操作未完成';toast(notice[s]);return}
        if(action==='clear'){
          for(const k of members(s))changes[key(k)]=null;
          if(s==='教务')changes[snapshot]=null;
          changes[prefKey(s)]=null;
          current[s]=s==='教务'?'day':'todo';options[s]={};
        }else{
          cfg.saved=!!res.saved;cfg.paused=!!res.paused;
          if(action==='settings'&&cfg.saved){
            // Enabling renewal does not log out the existing official session.
            // Only a new sign-in or an actual change of identity isolates rows.
            cfg.attempt=0;cfg.loginRequired=false;
            if(cfg.connected)delete cfg.checkAccount;else cfg.checkAccount=true;
            delete cfg.needsPerson;
          }
          if(action==='forget'){delete cfg.needsPerson;delete cfg.checkAccount}
          changes[prefKey(s)]=cfg;
        }
        await write(changes);
        configured=action==='settings'&&!!cfg.saved;
        if(action!=='status')toast(action==='clear'?'已退出并清除'+s+'数据':cfg.saved?'已启用'+s+'自动续登':'已删除'+s+'保存的凭据');
      }
    }catch(e){issues[s]=true;notice[s]='保存失败，请检查本机空间';toast(notice[s])}
    finally{
      op=null;repaint(s);updateManager(s);
      // A user-initiated setup may need a challenge. Keep it in the same
      // foreground flow, without a second tap or another form submission.
      // Android may deliver the save callback before the form releases
      // focus. A brief foreground handoff keeps this a single setup flow.
      const shouldCheck=configured&&prefs[s].auto!==false&&!prefs[s].examMode&&!prefs[s].paused;
      if(shouldCheck&&document.hidden){
        for(let i=0;i<12&&document.hidden;i++)await new Promise(r=>setTimeout(r,80));
      }
      const kick=shouldCheck&&foreground()&&!op&&prefs[s].saved&&prefs[s].auto!==false&&!prefs[s].examMode;
      if(!silent&&['settings','forget'].includes(action)&&!kick)manage(s);
      if(kick){
        waiting.delete(s);
        await run(s,'sync',false);
      }else if(waiting.size)requestDue();
    }
  }
  // One native job at a time. An arrival during the other service's sync is
  // coalesced, never lost. Each job rechecks consent, freshness and visibility.
  const waiting=new Set();
  let wakeTimer;
  const foreground=()=>available()&&!!db&&!document.hidden&&!timed()&&navigator.onLine!==false;
  function canAuto(s){
    const c=prefs[s];
    if(c.auto===false||c.examMode||c.paused||c.needsPerson||c.loginRequired)return false;
    if(!c.connected&&!c.saved&&!members(s).some(k=>cache[k]?.source==='单页读取'))return false;
    const at=Math.max(c.last||0,c.attempt||0);
    return Date.now()-at>=900000;
  }
  function requestDue(s){
    if(!booted||!available())return;
    if(services.includes(s))waiting.add(s);
    clearTimeout(wakeTimer);
    wakeTimer=setTimeout(()=>refreshDue('pending'),430);
  }
  async function refreshDue(which){
    // Remember foreground work deferred by a timed paper. finish() nudges
    // this queue, never bypassing visibility, consent or the freshness check.
    if(which!=='pending'){
      for(const s of services)if(!which||s===which)waiting.add(s);
    }
    if(!foreground())return;
    while(waiting.size&&foreground()&&!op){
      const s=waiting.values().next().value;
      if(saving){requestDue();return}
      waiting.delete(s);
      if(canAuto(s))await run(s,'sync',true);
    }
  }
  function status44(c){
    if(c.examMode)return '考试保护中';
    if(c.paused||c.needsPerson||c.loginRequired)return '待本人确认';
    if(!c.saved)return '未开启';
    if(c.auto===false)return '仅手动刷新时';
    return c.checkAccount&&!c.connected?'已开启 · 待核对登录':'已开启';
  }
  function renewal(s){
    const c=prefs[s];
    if(!available())return '';
    return control(s,'自动续登 <b>'+status44(c)+'</b>'+icon('next',13),`manage('${s}')`,'renew44'+(c.paused||c.needsPerson?' warn':''));
  }
  function boot(){
    if(booted)return;booted=true;
    let lastDate=Agenda42.today();
    const rollover=()=>{
      const day=Agenda42.today();if(day===lastDate)return false;
      if(Term43.monday(Term43.date(day))!==Term43.monday(Term43.date(lastDate))){
        delete options.教务.week;delete options.教务.day;
      }else if(!options.教务.week&&options.教务.day===(new Date(lastDate+'T00:00:00Z').getUTCDay()||7))delete options.教务.day;
      lastDate=day;return true;
    };
    setTimeout(refreshDue,4200);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();repaint(page);setTimeout(refreshDue,1500)}});
    window.addEventListener('online',()=>setTimeout(refreshDue,1500));
    // Refresh visible clocks without disturbing the user's active input or scroll.
    function tick(){
      setTimeout(tick,60032-Date.now()%60000);
      if(document.hidden)return;
      if(rollover()){repaint(page);if(!timed())setTimeout(refreshDue,1500);return}
      const el=$('agenda42'),k=current[page];
      if(!el||!['day','todo','schedule','room','work','cxexam'].includes(k))return;
      const focus=el.contains(document.activeElement)?document.activeElement:null;
      if(focus?.id==='cpSearch41'){refreshMatches(page);return}
      if(focus?.matches('input,textarea,select')||el.querySelector(':active'))return;
      const key=focus?.getAttribute('onclick'),fold=el.querySelector('details[open]');
      const next=Agenda42.view(k,model(page));
      const tmp=document.createElement('div');tmp.innerHTML=next;
      if(fold&&tmp.querySelector('details'))tmp.querySelector('details').open=true;
      if(tmp.innerHTML===el.innerHTML)return;
      el.replaceChildren(...tmp.childNodes);
      if(key)Array.from(el.querySelectorAll('button')).find(b=>b.getAttribute('onclick')===key)?.focus({preventScroll:true});
      else if(focus?.matches('summary'))el.querySelector('summary')?.focus({preventScroll:true});
    }
    setTimeout(tick,60032-Date.now()%60000);
  }
  function savePref(s,value){
    if(saving||op?.writing)return Promise.resolve(false);
    saving=true;return write({[prefKey(s)]:{...prefs[s],...value}}).then(()=>{repaint(s);return true}).catch(()=>{toast('本机存储失败');return false}).finally(()=>saving=false);
  }
  function settings(){
    modal('校园账号与自动续登',services.map(s=>wide(s+'　·　'+('自动续登 · '+status44(prefs[s])),"Campus41.manage('"+s+"')")).join('')+'<small>两个账号分别管理。不会向 AI 发送校园信息。</small>');
  }
  function updateManager(s){
    const manager=$('overlay')?.querySelector('.manager42[data-service="'+s+'"]');
    if(!manager||$('overlay').hidden)return;
    const sheet=manager.closest('section'),top=sheet.scrollTop;
    const focused=manager.contains(document.activeElement)&&document.activeElement.getAttribute('onclick');
    manage(s);
    const next=$('overlay').querySelector('section');
    next.scrollTop=top;
    if(focused)Array.from(next.querySelectorAll('button')).find(b=>b.getAttribute('onclick')===focused)?.focus({preventScroll:true});
  }
  function manage(s=page){
    if(!services.includes(s))return;
    const c=prefs[s],cmd=(a)=>"Campus41.run('"+s+"','"+a+"')";
    const toggle=(key,label,checked)=>`<label class="toggle42"><span>${label}</span><input type="checkbox" role="switch" ${checked?'checked':''} onchange="Campus41.setting('${s}','${key}',this.checked)"></label>`;
    const confirm=c.paused||c.loginRequired||c.needsPerson;
    const progress=busy(s)&&['sync','rooms'].includes(op.msg.action);
    const detail=progress?'离线记录仍可查看，完成后会自动更新。':c.examMode?'关闭考试保护后即可恢复同步。':confirm?'请在官网完成登录或安全验证。同步成功后自动恢复，无需重新填写续登设置。':c.saved?'优先沿用当前登录。登录失效时尝试一次，遇到安全验证会暂停。':'仅在本机保存凭据。遇到验证码或二次认证，需要你在官网完成。';
    const action=progress?wide('取消同步','Campus41.cancel()'):c.examMode?'':confirm||c.saved||c.connected?wide(confirm?'前往官网验证并同步':'立即同步',cmd('sync')):'';
    modal(s+'账号与数据',`<div class="manager42" data-service="${s}">${available()?`<div class="renewBox44"><strong>${s}自动续登</strong><small role="status">${progress?esc(op.label||'正在检查登录…'):status44(c)}</small>
      <p>${detail}</p>
      ${!progress&&issues[s]&&notice[s]?`<small role="alert">${esc(notice[s])}</small>`:''}
      ${action}
      ${progress?'':wide(c.saved?'重新设置自动续登':'设置自动续登',cmd('settings'))}</div>
      ${!progress&&(c.saved||c.paused)?wide('关闭续登并移除凭据',cmd('forget')):''}
      ${toggle('auto','打开应用或本栏时按需刷新',c.auto!==false)}
      <small>登录后自动读取。距上次同步满 15 分钟，打开应用或进入本栏时按需更新。关闭按需刷新后仍可手动刷新。更换账号前请先退出并清除。</small>
      ${s==='学习通'?toggle('examMode','考试保护 · 暂停学习通同步',c.examMode):''}`:'<p>本机文件可导入表格。自动登录和读取请使用安装版。</p>'}
      <div class="cpManage">${members(s).map(k=>`<div><b>${names[k]}</b><small>${cache[k]?cache[k].rows.length+' 条 · '+stamp(cache[k].at):'未保存'}</small>${cache[k]?btn('清除',`Campus41.remove('${s}','${k}')`):''}</div>`).join('')}</div>
      ${wide('退出并清除'+s+'数据',`Campus41.remove('${s}')`)}
      <small>清除本应用内的登录状态、保存的凭据和离线记录。保留另一项服务和全部题库。</small></div>`);
  }
  async function setting(s,k,v){
    if(busy(s)){toast('请先取消正在进行的同步');return manage(s)}
    const ok=await savePref(s,{[k]:v});
    if(!ok){manage(s);return}
    updateManager(s);
    if(k==='auto'&&v||k==='examMode'&&!v)requestDue(s);
  }
  async function remove(s,k){
    if(!services.includes(s)||saving||k&&!members(s).includes(k))return;
    if(op){toast('请先取消正在进行的同步');return}
    if(!confirm(k?'清除本机的'+names[k]+'记录？':'要退出'+s+'并清除该账号的续登凭据、登录状态和所有离线记录吗？'))return;
    if(!k&&available())return run(s,'clear');
    saving=true;
    try{
      const delta=Object.fromEntries((k?[k]:members(s)).map(t=>[key(t),null]));
      if(!k)delta[prefKey(s)]=null;
      if('campus41-room' in delta){delta[snapshot]=null;if(k)delta[prefKey(s)]={...prefs[s],stars:[],calendar:[],roomOptions:null}}
      if(k==='course')delta[prefKey(s)]={...prefs[s],pins:null};
      if(k==='schedule')delta[prefKey(s)]={...prefs[s],anchor:0,week:0,term:'',correction:null,firstDay:'',lastDay:''};
      if(k&&tasks(k)){
        const {pins,marks=[]}=prefs[s],prefix='["'+k+'",';
        const items=Object.fromEntries(Object.entries(pins?.items||{}).filter(([key])=>!key.startsWith(prefix)));
        delta[prefKey(s)]={...prefs[s],marks:marks.filter(id=>!id.startsWith(prefix)),pins:pins?{...pins,items}:null};
      }
      await write(delta);
      // Clear the removed source's query and saved viewport, keeping unrelated
      // campus tabs and the chosen term filter intact for a partial erase.
      if(!k)options[s]={};
      else{
        const o=options[s],linked=[k,s==='学习通'?'todo':'day'];
        for(const tab of linked)if(o.views47)delete o.views47[tab];
        if(linked.includes(current[s])){delete o.search;delete o.taskView;delete o.limit}
        if(k==='schedule'){delete o.week;delete o.day}
        if(k==='room')for(const name of ['campus','building','date','slots'])delete o[name];
        if(k==='grade')delete o.term;
      }
      dismiss();repaint(s,true);toast('本机记录已清除');
    }catch{toast('清除失败，请重试')}finally{saving=false}
  }
  function offline(s){
    modal('粘贴'+s+'表格','<p>从官网或表格文件中复制列表，按内容选择。自动登录与读取请使用安装版。</p>'+members(s).map(k=>wide(names[k],`Campus41.paste('${k}')`)).join(''));
  }
  function more(s){
    const k=types.includes(current[s])?current[s]:s==='教务'?'schedule':'work';
    modal(s+'工具',wide('账号与自动续登',`Campus41.manage('${s}')`)+wide('粘贴表格',`Campus41.offline('${s}')`)+
      (available()?members(s).map(t=>wide('官网 · '+names[t],`Campus41.launch('${t}')`)).join(''):
        `<a target="_blank" rel="noopener noreferrer" href="${esc(routes[k][2])}">官网 · ${names[k]}</a>`)+
      '<small>单页读取和粘贴只用于补充。保存预览时将替换对应栏目。</small>');
  }
  async function launch(k){
    const s=group(k);if(op||!available()||prefs[s].examMode)return toast('暂时不能打开官网');
    dismiss();const msg={kind:k,id:C.id()};
    op={s,msg};
    try{
      const v=await send(msg);
      if(page===s&&Array.isArray(v.records))preview(k,clean(k,v.records),v.records.length,'单页读取');
    }catch{toast('读取失败，原记录未改动')}finally{op=null}
  }
  function paste(k){
    modal('粘贴'+names[k],`<p>建议保留表头，一行一条，列间用制表符分隔。</p><small>${fields[k].join('　')}</small>
      <textarea id="cpRaw41" rows="7" maxlength="180000" placeholder="仅粘贴列表，请勿粘贴登录资料" aria-label="粘贴列表"></textarea>
      <small id="cpError41" role="status"></small>${big('预览结果',`Campus41.check('${k}')`)}`);
  }
  function check(k){
    try{const {rows,count}=parse(k,$('cpRaw41').value);preview(k,rows,count,'手动导入')}
    catch(e){$('cpError41').textContent=e.message}
  }
  function preview(k,rows,count,source){
    proposal={k,rows,source};
    modal('核对'+names[k],`<div class="campus41"><p>识别到 ${rows.length} 条${count!==rows.length?'，忽略无效或重复行 '+(count-rows.length)+' 条':''}。${cache[k]?'保存将替换当前栏目。':''}下次官网同步会更新本栏。</p>
      <div class="cpList cpPreview">${rows.map(r=>'<article><div><strong>'+esc(r[0])+'</strong><small>'+esc(r.slice(1).filter(Boolean).join(' · '))+'</small></div></article>').join('')}</div>
      ${big('确认保存到本机','Campus41.confirmRows()')}${wide('取消，保留原记录','dismiss()')}</div>`);
  }
  async function confirmRows(){
    if(!proposal||saving)return;
    const {k,rows,source}=proposal;
    if(op)return toast('请先等待同步完成');
    try{
      saving=true;
      const s=group(k),p={...prefs[s]},at=Date.now(),meta={},changes={};
      if(k==='schedule'){
        meta.term=rows.find(r=>r[5])?.[5]||'';
        if(scheduleClock(p,{},meta,at)){changes[key('exam')]=null;changes[key('room')]=null;changes[snapshot]=null;delete p.roomOptions;options.教务={}}
      }
      if(k==='room'){changes[snapshot]=null;delete p.roomOptions;options.教务={}}
      if(p.problems){p.problems={...p.problems};delete p.problems[k]}
      p.failed=(p.failed||[]).filter(t=>t!==k);
      await write({...changes,[key(k)]:{rows,at,source,meta},[prefKey(s)]:p});dismiss();enter(k);
      toast('已保存 '+rows.length+' 条'+names[k]);
      if(source==='单页读取'&&p.auto!==false&&['course','schedule'].includes(k))setTimeout(refreshDue,750);
    }catch{toast('本机存储失败')}finally{saving=false}
  }
  let detailSelection=null;
  function leave(){proposal=null;detailSelection=null}
  // Navigation only. Never serialize searches, viewport positions or focus.
  function park47(s){
    if(!services.includes(s)||page!==s||!$('campus42'))return;
    const o=options[s],views=o.views47??={};
    views[current[s]]={search:o.search||'',limit:o.limit||40,taskView:o.taskView||0,
      scroll:Math.max(0,window.scrollY),open:!!$('agenda42')?.querySelector('details[open]')};
  }
  function restore47(s){
    if(!services.includes(s)||page!==s||!$('campus42'))return;
    const saved=options[s].views47?.[current[s]];
    const fold=$('agenda42')?.querySelector('details');
    if(fold&&saved?.open)fold.open=true;
    window.scrollTo({left:0,top:saved?.scroll||0,behavior:'instant'});
  }
  function summary47(k){
    if(page!=='学习通'||!['work','cxexam','course'].includes(k))return;
    const views=options.学习通.views47??={};
    views[k]={taskView:k==='course'?0:1};
    enter(k);
  }
  function enter(k){
    const s=k==='day'?'教务':k==='todo'?'学习通':types.includes(k)?group(k):null;
    if(!s)return;
    if(page===s)park47(s);
    const o=options[s],saved=o.views47?.[k];
    current[s]=k;
    o.search=saved?.search||'';o.limit=saved?.limit||40;o.taskView=saved?.taskView||0;
    if(page===s&&$('campus42')){repaint(s,true);restore47(s)}
    else render(s);
  }
  const control=(s,label,fun,cls='')=>btn(label,`Campus41.${fun}`,'c42btn '+cls);
  function view(s){
    return `<header class="home-head">${s==='教务'?Dream43.home():s}<div class="tools42">${control(s,icon('sliders',19)+' 账号',`manage('${s}')`)}${control(s,'更多',`more('${s}')`)}</div></header><div id="campus42" class="campus42 ${s==='教务'?'school':'study'}">${body(s)}</div>`;
  }
  function body(s){
    const edu=s==='教务',v=members(s),live=v.some(k=>cache[k]),c=prefs[s],k=current[s];
    const tabs=[edu?'day':'todo',...(edu?['schedule','exam','room','grade']:['course','work','cxexam'])];
    const sub=`<div class="seg41" aria-label="${s}栏目">${tabs.map(t=>`<button type="button" data-section="${t}" aria-pressed="${k===t}" onclick="Campus41.enter('${t}')">${fields42[t]}</button>`).join('')}</div>`;
    const has=live||c.connected,now=busy(s),site=edu?'河南科技大学':'超星学习通',display=types.includes(k)?cache[k]?.at:c.last;
    const warning=c.examMode?'考试保护中，已暂停同步':notice[s]||(c.paused||c.needsPerson?'自动续登已暂停，请在账号中确认。':'')||(c.loginRequired?'登录已过期，请重新登录':c.failed?.length?c.failed.map(x=>fields42[x]).join('、')+'未更新':'');
    const stateLabel=now?(op.label||'正在同步，离线记录仍可查看'):display?stamp(display)+' · '+(cache[k]?.source||'上次同步'):site;
    const cmd=now?'cancel()':!available()?`offline('${s}')`:c.examMode?`manage('${s}')`:`run('${s}')`;
    const label=now?'取消同步':!available()?'粘贴表格':c.examMode?'管理':c.paused||c.needsPerson||c.loginRequired?'前往验证':c.connected?'全部刷新':'登录'+s;
    const tag=warning?`<p class="feedback ${issues[s]||c.loginRequired?'caution':''}" role=status>${esc(warning)}</p>`:'';
    const bar=`<div class="syncrow"><small>${now?'<i class="sync42"></i>':''}<span id="phase42">${esc(stateLabel)}</span></small>${control(s,label,cmd,'syncBtn')}</div>`;
    if(!has){
      const title=edu?'课表与考试安排':'待交作业与考试';
      const desc=edu?'同步本学期的课表、考试和成绩，按校区、楼栋和节次找空教室。':'按截止时间查看待办，随时核对每门课的任务点进度。';
      return `<div class="first42"><div class="lead42"><div><span>${site}</span><h2>${title}</h2></div>${Agenda42.art(edu)}</div><p>${desc}</p>${control(s,label,cmd,'login42')}<small>${now?'<span id="phase42">'+esc(op.label||'正在读取，可离开本页继续学习')+'</span>':available()?'登录后自动读取 · 仅保存在本机':'安装版支持登录后自动读取'}</small></div>${tag}${sub}${Agenda42.empty(k,edu)}<div class="syncrow">${renewal(s)}${available()?control(s,'粘贴表格',`offline('${s}')`):''}</div>`;
    }
    const msgs={...failures,calendar:'查询日不在教室服务返回的校历内',limit:'官网返回的数据量超出本次上限',empty:'未找到可核对的列表'};
    const opts=k==='day'?['schedule','exam','room','grade']:k==='todo'?['course','work','cxexam']:[k];
    const missing=opts.filter(t=>c.problems?.[t]||!cache[t]);
    const why=t=>c.problems?.[t]==='login'&&t==='room'?'空教室需单独授权':msgs[c.problems?.[t]]||(c.connected?'尚未同步':'尚未连接本项服务');
    const missingBox=available()&&!now&&missing.length&&!c.examMode?
      `<div class="reason43">${missing.map(t=>`<small><strong>${fields42[t]}</strong>　${esc(why(t))}${cache[t]?' · 保留上次结果':''}</small>`).join('')}
      ${k==='room'?'':control(s,c.connected?'重试同步':'登录并同步全部栏目',`run('${s}')`,'link43')}
      ${types.includes(k)?control(s,'查看官网',`launch('${k}')`,'link43'):''}</div>`:'';
    return `${bar}${tag}${sub}${k==='day'?'':missingBox}<div id="agenda42">${Agenda42.view(k,model(s))}</div>${k==='day'?missingBox:''}${k==='day'||k==='todo'?'<div class="syncrow">'+renewal(s)+'</div>':''}`;
  }
  // Update the visible exam at its actual start/end. No polling, no
  // requests and no modification to the official records.
  let examTimer;
  function onExamChange(at){
    clearTimeout(examTimer);
    if(!at)return;
    examTimer=setTimeout(()=>{
      const tab=current.教务,el=$('agenda42');
      if(document.hidden||page!=='教务'||!el||!['exam','day'].includes(tab))return;
      const focus=el.contains(document.activeElement)?document.activeElement:null;
      const keep=focus?.getAttribute('onclick');
      if(tab==='day'){
        const region=el.querySelector('.nextExam431');
        if(region)region.innerHTML=Agenda42.recent(model('教务'));
      }else el.innerHTML=Agenda42.view(tab,model('教务'));
      if(keep&&!focus.isConnected){
        const button=Array.from(el.querySelectorAll('button.exam42')).find(b=>b.getAttribute('onclick')===keep);
        button?.focus({preventScroll:true});
      }
    },Math.max(20,at-Date.now()+10));
  }
  function model(s){return {cache,onExamChange,edu:prefs.教务,days:days.filter(x=>Date.now()-x.at<86400000),p:prefs[s],o:options[s],roomCache,roomOpts,done,available:available(),current:current[s],busy:busy(s)}}
  function change(k,v){
    const s=page;if(!options[s])return;
    const o=options[s];
    if(k==='week'&&(v===-1||v===Term43.clock(prefs.教务,cache.schedule).week)){delete o.week;delete o.day}
    else if(k==='scope'){o.scope=v;delete o.search;delete o.taskView;delete o.views47}
    else if(k==='slot'){
      const slots=new Set(o.slots||[]);
      if(!v)slots.clear();else if(slots.has(v))slots.delete(v);else slots.add(v);
      o.slots=[...slots];
    }else o[k]=v;if(k!=='limit')o.limit=40;
    if(k==='campus')o.building='';if(k==='day')o.grid=0;if(k==='grid'&&v===1)delete o.day;
    if(k==='search')return refreshMatches(s);
    if(k==='scope'||k==='date'||k==='building'||k==='campus')return repaint(s,true);
    if($('agenda42'))$('agenda42').innerHTML=Agenda42.view(current[s],model(s));
    if(k==='five'&&v===false){
      const end=$('agenda42')?.querySelector('.end43'),nav=document.querySelector('nav.dock-bar');
      if(end){
        const edge=Math.min(innerHeight-8,nav?.getBoundingClientRect().top||innerHeight-110);
        const gap=end.getBoundingClientRect().bottom-edge+12;
        if(gap>0)window.scrollBy({top:gap,behavior:Space.motion()?'smooth':'instant'});
      }
    }
  }
  async function mark(k,i,button){
    const above=button&&button.getBoundingClientRect().bottom>innerHeight*.56;
    const r=cache[k]?.rows[i];if(!r||!tasks(k))return;
    if(saving||op?.writing){toast('正在保存，请稍后重试');return}
    const id=Agenda42.taskID(k,r),marks=new Set(prefs.学习通.marks||[]);
    if(marks.has(id))marks.delete(id);else marks.add(id);
    if(!await savePref('学习通',{marks:[...marks]})||page!=='学习通')return;
    if(!marks.has(id)){toast('已恢复到待办');return}
    if(!$('overlay').hidden)return;
    const slot=$('phase42')?.closest('.syncrow>small'),box=slot?.getBoundingClientRect();
    let banner;
    if(box&&box.top>=0&&box.bottom<innerHeight-88&&box.width>=138){
      toast('');
      slot.querySelector('.undoNotice47')?.remove();
      banner=document.createElement('span');
      banner.className='undoNotice47';banner.setAttribute('role','status');banner.textContent='本机已勾选';
    }else toast('仅在本机标为完成');
    const u=document.createElement('button');
    u.type='button';u.className=above?'undo47 above47':'undo47';u.textContent='撤销';
    const owner=options.学习通;
    u.onclick=()=>{
      if(page!=='学习通'||owner!==options.学习通||!prefs.学习通.marks?.includes(id))return toast('记录有变化，请核对');
      const index=cache[k]?.rows.findIndex(row=>Agenda42.taskID(k,row)===id)??-1;
      if(index<0)return toast('记录有变化，请核对');
      if(saving||op?.writing)return;
      u.disabled=true;mark(k,index);
    };
    if(banner){
      banner.appendChild(u);slot.appendChild(banner);
      setTimeout(()=>banner.remove(),6000);
    }else{
      $('msg').appendChild(u);clearTimeout(timer);
      timer=setTimeout(()=>{if(u.isConnected)toast('')},6000);
    }
  }
  function adjust(){
    const c=Term43.clock(prefs.教务,cache.schedule);
    const value=c.origin?Term43.iso(c.origin):'';
    modal('校准教学周',`<div class="manager42"><b>${esc(c.term.title)}</b><p>仅本机生效。请核对学校校历，选择第一教学周的周一。收到学校明确的周历后，以周历为准。</p>
      <label>第一周周一 <input type="date" id="monday43" value="${value}"></label><p id="advice43" role="alert"></p>
      ${big('保存校准','Campus41.correct()')}${wide('恢复自动推算','Campus41.correct(true)')}</div>`);
  }
  async function correct(clear=false){
    const c=Term43.clock(prefs.教务,cache.schedule),value=$('monday43')?.value,t=Term43.date(value);
    if(!clear&&(!t||t!==Term43.monday(t)||t<c.term.start-40*86400000||t>c.term.end||t>Date.now()||Date.now()-t>=26*604800000)){
      $('advice43').textContent='请选择本学期已到来的周一。';return
    }
    delete options.教务.week;delete options.教务.day;
    if(await savePref('教务',{correction:clear?null:{term:c.term.key,start:value}}))dismiss();
  }
  async function pin(k,i,choice,term,fromDetail=false){
    if(!['course','work','cxexam'].includes(k)||!['','current','removed','unknown','other'].includes(choice))return;
    if(saving||busy('学习通')||op?.writing){toast('正在更新，请稍后再试');return}
    const r=cache[k]?.rows[i],ctx=Term43.context(model('学习通'));
    if(!r||term!==ctx.term.key||fromDetail&&(!detailSelection||detailSelection[k]!==r)){
      if(fromDetail)dismiss();
      toast('课程或学期已更新，请重新选择');return;
    }
    if(tasks(k)&&(choice==='removed'||ctx.info(k,r).group==='removed'))return;
    const old=prefs.学习通.pins,items=old?.term===term?{...old.items}:{};
    const id=k==='course'?Term43.courseKey(r):Term43.taskKey(k,r);
    if(choice)items[id]=choice;else delete items[id];
    const was=ctx.info(k,r).group;
    if(await savePref('学习通',{pins:{term,items}})){
      if(fromDetail&&detailSelection?.[k]===r)dismiss();
      if(options.学习通.scope==='removed'&&!Object.values(items).includes('removed'))options.学习通.scope='current';
      const message=k!=='course'?'':choice==='removed'?(was==='unknown'?'暂不加入，可在「已移出」中找回':'已移出本学期，可在「已移出」中加回'):
        choice==='current'?(was==='removed'?'已加回本学期':'已加入本学期'):'';
      toast(message||(choice?'已调整本学期归类':'已恢复自动归类'));
    }
  }
  function details(k,i){
    const r=cache[k]?.rows[i];if(!r)return;
    let extra='',selection=null;
    if(group(k)==='学习通'){
      const ctx=Term43.context(model('学习通')),info=ctx.info(k,r);
      const route=x=>`Campus41.pin('${k}',${i},'${x}','${ctx.term.key}',true)`;
      const linked=tasks(k)?ctx.linkedCourse(r):r;
      selection={[k]:r,course:linked};
      const courseIndex=linked?cache.course.rows.indexOf(linked):-1;
      const setCourse=x=>`Campus41.pin('course',${courseIndex},'${x}','${ctx.term.key}',true)`;
      const cg=linked?ctx.info('course',linked).group:'';
      const manage=cg==='unknown'?big('加入本学期',setCourse('current'))+wide('暂不加入',setCourse('removed')):
        cg==='current'?wide('移出本学期',setCourse('removed')):
        cg==='removed'?big('加回本学期',setCourse('current')):'';
      const link=linked&&tasks(k)?`<p>所属课程　${esc([linked[0],linked[1],linked[2]].filter(Boolean).join(' · '))}</p>`:'';
      const explain=linked?'只调整本机本学期的归类，关联的作业和考试随课程移动，官网记录不变。':'未能唯一匹配课程，可单独调整这一条任务。';
      const picks=[['current','本学期'],['unknown','未确定学期'],['other','其他学期']];
      const choices=picks.filter(([x])=>k!=='course'||!manage||x!=='current').map(([x,n])=>wide((info.group===x?'✓ ':'')+n,route(x))).join('');
      extra=`<div class="pick43"><small>${esc(ctx.term.title)} · ${esc(info.why)}</small>${link}
        <p>${explain}</p>${manage}
        ${k==='course'?choices:info.group==='removed'?'':`<p>仅调整本条任务</p>${choices}`}
        ${ctx.pick(k,r)&&(k==='course'||info.group!=='removed')?wide('恢复自动归类',route('')):''}</div>`;
    }
    modal(names[k],`<div class="details42"><h2>${esc(r[0])}</h2>${fields[k].slice(1).map((f,j)=>r[j+1]?`<p><small>${f}</small> ${esc(r[j+1])}</p>`:'').join('')}</div>`+
      (tasks(k)?Daybook47.describeDetail(k,r,cache[k]?.at):k==='schedule'?Agenda42.lessonInfo(model('教务'),r):'')+
      extra+(k==='course'&&available()?wide('更新本课进度',`Campus41.run('学习通','sync',false,${i})`):'')+
      (available()?wide('打开官网列表',`Campus41.launch('${k}')`):'')+wide('关闭','dismiss()'));
    detailSelection=selection;
  }
  async function star(i){
    const req=roomOpts(),entry=roomCache(req),r=entry?.rows?.[i];
    if(!r)return;
    const id=Agenda42.roomKey(r),stars=new Set(prefs.教务.stars||[]);
    if(stars.has(id))stars.delete(id);else stars.add(id);
    await savePref('教务',{stars:[...stars]});
  }
  function history(i){
    const m=days.filter(x=>Date.now()-x.at<86400000)[i]?.meta;if(!m)return;
    Object.assign(options.教务,{campus:m.campus,building:m.building,date:m.date,slots:[],search:''});repaint('教务');
  }
  return {park47,restore47,summary47,requestDue,adjust,correct,pin,load,view,enter,receive,launch,paste,check,confirmRows,more,manage,remove,leave,run,cancel,boot,settings,setting,offline,change,details,history,mark,star};
})();
