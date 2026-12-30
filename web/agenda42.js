'use strict';
// Local presentation. The bell schedule follows CampusTeachingClock in SundayCampus (MIT).
const Agenda42=(()=>{
  const DAY=86400000,local=ms=>new Date(ms+28800000),ymd=ms=>local(ms).toISOString().slice(0,10);
  const today=()=>ymd(Date.now()),dow=ms=>local(ms).getUTCDay()||7,mid=ms=>Date.parse(ymd(ms)+'T00:00:00+08:00');
  const names='一二三四五六日';
  const B=(label,act,cls='')=>btn(label,'Campus41.'+act,'c42btn '+cls);
  const set=(label,k,v,c)=>B(label,`change('${k}',${JSON.stringify(v)})`,c||'');
  const card=(h,cls='')=>`<div class="paper42 ${cls}">${h}</div>`;
  const emptyMsg=x=>`<p class="blank42">${esc(x)}</p>`;
  const sub=x=>`<small>${esc(x.filter(Boolean).join(' · '))}</small>`;
  const text=(title,hint)=>`<div class="head42"><b>${esc(title)}</b><small>${esc(hint)}</small></div>`;
  const details=(k,i)=>`details('${k}',${i})`;
  const art=edu=>`<svg viewBox="0 0 120 102" width="114" aria-hidden="true">
  <circle cx="61" cy="53" r="43" fill="currentColor" opacity=".09"/><g transform="rotate(-12 58 54)">
  <rect x="22" y="21" rx="10" width="64" height="71" fill="currentColor" opacity=".44"/>
  <rect x="29" y="15" rx="10" width="65" height="72" fill="#fff"/>
  <path d="M29 36V25q0-10 10-10h45q10 0 10 10v11" fill="currentColor"/>
  <path d="M45 12v10m33-10v10" stroke="#fba277" stroke-width="5" stroke-linecap="round"/>
  <path d="M42 49h37M42 61h13m-13 11h11" stroke="currentColor" opacity=".3" stroke-width="5" stroke-linecap="round"/>
  ${edu?'<path d="M59 68l22-13 23 13-23 13zm8 8v6l14 8 15-8v-6" fill="#387e77"/><path d="M104 68v14" stroke="#e89156" stroke-width="3"/>':'<circle cx="85" cy="73" r="19" fill="#fe9959"/><path d="M76 73l6 6 12-13" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'}</g></svg>`;
  function empty(k){
    const data={day:['一周安排','登录后直接查看周一到周五的课表、教学周与最近考试。'],schedule:['日课表与周课表','切换教学周，按节次查看教室和任课教师。'],exam:['考试日程','按日期排列时间、考场与座位号。'],grade:['学期成绩','查看均分、学分加权和各分数段分布。'],room:['离线查空教室','按教学楼和节次筛选，保留最近查询。'],todo:['按截止时间排序','作业与考试合并查看，支持本机勾选。'],course:['课程进度','逐门查看已完成任务点和剩余进度。'],work:['作业清单','区分待交、已交和已截止的作业。'],cxexam:['考试安排','查看考试状态与开考时间。']};
    return card('<b>'+data[k][0]+'</b><p>'+data[k][1]+'</p>','firstNote');
  }
  const date=Term43.date;
  function numberList(s,max){
    const result=new Set();
    for(const part of String(s).matchAll(/(\d+)(?:\s*[-–—~至－]\s*(\d+))?/g)){
      const a=+part[1],b=+(part[2]||a);
      if(a>0&&b<=max)for(let n=a;n<=b;n++)result.add(n);
    }return [...result];
  }
  function slots(row){
    const value=row[1].normalize('NFKC');
    const m=value.match(/(?:星期|周|礼拜|^)([一二三四五六日天1-7])/);
    if(!m)return {};
    const day=+m[1]||names.indexOf(m[1].replace('天','日'))+1;
    const part=value.slice(m.index+m[0].length).replace(/节(?:次)?/g,'').split(/[（(]/)[0];
    if(/[:：]/.test(part))return {day};
    return {day,n:numberList(part,12).sort((a,b)=>a-b)};
  }
  function bells(t){
    const mo=local(t).getUTCMonth()+1;
    const times=['08:00','08:55','10:00','10:55',...(mo>=5&&mo<=9?['14:30','15:20','16:25','17:20','18:10','19:30','20:20','21:10']:['14:00','14:50','15:55','16:50','17:40','19:00','19:50','20:40'])];
    return times.map(s=>{const minutes=+s.slice(0,2)*60+ +s.slice(-2);return {s,e:new Date((minutes+45)*60000).toISOString().slice(11,16),time:mid(t)+minutes*60000}})
  }
  function runs(x){
    const pieces=[];
    for(const j of x.n||[]){
      if(pieces.at(-1)?.n.at(-1)===j-1)pieces.at(-1).n.push(j);
      else pieces.push({...x,n:[j]});
    }
    return pieces;
  }
  const color=x=>[...x].reduce((t,c)=>Math.imul(t^c.charCodeAt(0),16777619)>>>0,2166136261)%6;
  function weekAgenda(m,compact=false){
    const {o,p,cache}=m,rows=cache.schedule?.rows||[],clock=Term43.clock(p,cache.schedule);
    const now=Date.now(),w=clock.week,sel=o.week??w,day=compact?dow(now):o.day||dow(now);
    const isWeek=compact||o.grid!==0,first=clock.first(sel),anchor=!!first;
    const dayTime=first?first+(day-1)*DAY:mid(now);
    const times=bells(dayTime),items=rows.map((r,i)=>({r,i,...slots(r)}))
      .filter(x=>Term43.occurs(x.r[4],sel)&&(!Term43.identifier(x.r[5])||Term43.identifier(x.r[5])===(clock.off?Term43.identifier(clock.label):clock.term.key))).sort((a,b)=>(a.n?.[0]||13)-(b.n?.[0]||13));
    const days=o.five===false?7:5;
    const md=t=>(local(t).getUTCMonth()+1)+'/'+local(t).getUTCDate();
    const top=`<div class="top43"><span>${esc(clock.off?clock.label:clock.term.title)}</span><span>${anchor?md(first)+' – '+md(first+6*DAY):''}</span></div>`;
    const head=`<div class="row42 pickWeek43">${sel>1?set('‹','week',sel-1,'arrow42'):''}<select aria-label="教学周" onchange="Campus41.change('week',+this.value)">
      ${!sel?'<option selected disabled>教学周待确认</option>':''}
      ${Array.from({length:Math.max(25,clock.last,w,sel)},(_,i)=>`<option value="${i+1}" ${i+1===sel?'selected':''}>第 ${i+1} 教学周${i+1===w&&sel!==w?' · 本周':''}</option>`).join('')}</select>
      ${sel&&sel<Math.max(25,clock.last,w)?set('›','week',sel+1,'arrow42'):''}<span class="grow"></span>
      ${sel!==w&&w?set('本周','week',-1,'soft42'):''}
      ${compact?'':set('日','grid',0,!isWeek?'chosen':'')+set('周','grid',1,isWeek?'chosen':'')}</div>`;
    const foot=`<div class="top43 foot43"><span>${esc(clock.via||'未取得校历')}${w&&sel!==w?' · 当前第 '+w+' 周':''}</span>${clock.exact?'':B('校准周次',"adjust()",'link43')}</div>`;
    const missing=items.filter(x=>!x.day||!x.n?.length);
    const dated=!!(w&&first);
    const sessions=items.filter(x=>x.day===day).flatMap(runs).sort((x,y)=>x.n[0]-y.n[0]);
    const isToday=!!(dated&&sel===w&&mid(now)===dayTime);
    const after=x=>times[x.n.at(-1)-1].time+2700000;
    const at=x=>times[x.n[0]-1].time;
    const current=isToday?sessions.filter(x=>now>=at(x)&&now<after(x)):[];
    const next=isToday?sessions.find(x=>at(x)>now):null;
    const period=n=>'第 '+n[0]+(n.length>1?'–'+n.at(-1):'')+' 节';
    const lesson=x=>{
      const {r,i,n}=x;
      const start=times[n?.[0]-1],end=times[n?.at(-1)-1];
      const tag=current.includes(x)?' · 上课中':next===x?' · 下一节':'';
      const ticks=n?.length?'周'+names[x.day-1]+' '+period(n):r[1];
      return B(`<span class="bell42">${start?.s||'待定'}<small>${end?.e||''}</small></span><span class="book42 tone${color(r[0])}"><small>${esc(ticks)}${tag}</small><b>${esc(r[0])}</b>${sub([r[2],r[3],r[4]])}</span>`,details('schedule',i),'lesson42'+(tag?' highlighted47':''));
    };
    const interest=current[0]||next;
    let glance='';
    if(interest&&compact){
      const {r,i,n}=interest;
      const live=current.length>0,until=live?after(interest):at(interest);
      const mins=Math.ceil((until-now)/60000);
      const note=current.length>1?'同时有 '+current.length+' 项安排':(live?'上课中':'下一节');
      const when=mins<=60?mins+' 分钟后'+(live?'下课':'上课'):period(n);
      glance=B(`<span class="pinTime47"><b>${times[n[0]-1].s}</b><small>${times[n.at(-1)-1].e}</small></span><span class="here47"><small>${note} · ${when}</small><b>${esc(r[0])}${r[2]?' · '+esc(r[2]):''}</b></span>${icon('next',15)}`,details('schedule',i),'glance47');
    }
    if(!sel)return card(top+head+foot+'<p class="note42">'+(clock.off?'当前保存的是其他学期的课表，请刷新教务。':clock.exact?'校历中这段时间没有教学周。':'还没有可靠的教学周。可刷新教务、选择周次或校准第一周周一。')+'</p>','week42');
    let result='';
    if(isWeek){
      const cols=days;
      const byDay=Array.from({length:cols},(_,d)=>bells(first?first+d*DAY:dayTime));
      const mixed=first&&byDay.some(x=>x[4].s!==byDay[0][4].s);
      const pairs=compact?2:1;
      const weekend=items.filter(x=>x.day>5).length;
      const shown=items.filter(x=>x.day<=cols&&x.n?.length);
      const max=compact?Math.max(8,...shown.flatMap(x=>x.n)):12;
      // Small screens keep a single five-day grid. Reserve the two weekend
      // columns below it so their buttons never overlap the weekday cells.
      const tail=d=>d>5?' weekend47 d'+d:'';
      let weekendRow=1;
      let line=`<div class="table43 grid43 ${cols===7?'full47 ':''}${compact?'mini43':''}" style="--days:${cols};--rows47:${1+(shown.length?Math.ceil(max/pairs):0)}"><small>节次</small>`;
      line+=Array.from(names.slice(0,cols),(x,i)=>`<div class="weekday43${tail(i+1)} ${anchor&&mid(now)===first+i*DAY?'today43':''}"><span>周${x}</span>${anchor?'<b>'+local(first+i*DAY).getUTCDate()+'</b>':''}${i>=5&&!shown.some(x=>x.day===i+1)?'<small class="weekTime47">无排课</small>':''}</div>`).join('');
      if(shown.length){
        const ends=new Map();
        for(let t=1;t<=max;t+=pairs){
          if(shown.some(x=>x.day>5&&x.n.some(j=>j>=t&&j<t+pairs)))weekendRow++;
          const label=mixed&&t>=5?'':byDay[0][t-1].s;
          line+=`<div class="bell43"><b>${t}${compact?'–'+(t+1):''}</b><small>${label}</small></div>`;
          for(let d=1;d<=cols;d++){
            if(ends.get(d)>=t)continue;
            const hits=unit=>shown.filter(x=>x.day===d&&x.n.some(j=>j>=unit&&j<unit+pairs));
            const group=hits(t),key=group.map(x=>x.i).join();
            let span=1;
            while(key&&t+span*pairs<=max&&hits(t+span*pairs).map(x=>x.i).join()===key)span++;
            ends.set(d,t+span*pairs-1);
            line+=`<div class="cell43${tail(d)}" style="grid-row:span ${span};--row47:${weekendRow}">${group.map(({r,i,n})=>{
              const visible=n.filter(j=>j>=t&&j<t+span*pairs);
              const marks=compact&&(group.length>1||visible[0]!==t||visible.at(-1)!==t+span*pairs-1||visible.length!==span*pairs)?'<small>第'+visible.join('、')+'节</small>':'';
              const starts=mixed&&visible[0]>=5?'<small class="start47">'+byDay[d-1][visible[0]-1].s+'</small>':'';
              const live=current.some(x=>x.i===i&&x.n.some(j=>visible.includes(j)));
              const interval=d>5?'<small class="weekTime47">'+byDay[d-1][visible[0]-1].s+' – '+byDay[d-1][visible.at(-1)-1].e+'</small>':'';
              const spoken=`<span class="voice47">周${names[d-1]}，${period(visible)}${live?'，上课中':''}，</span>`;
              return B(spoken+interval+starts+marks+'<b>'+esc(r[0])+'</b>'+sub([r[2]?.replace(/多媒体$/,'')]),details('schedule',i),'tile43 tone'+color(r[0])+(live?' now47':''));
            }).join('')}</div>`;
          }
        }
      }
      line+='</div>';
      if(!shown.length)line+=emptyMsg(!cache.schedule?'课表尚未同步':items.length?'所选日期没有已排定节次的课':'本周未读到排课');
      const bottom=`<div class="top43 end43">${set(cols===5?'看周末'+(weekend?' · '+weekend:''):'仅看工作日','five',cols===7,'link43')}
        ${compact?B('完整课表 ›',"change('grid',1);Campus41.enter('schedule')",'link43'):'<small>点课程看详情</small>'}</div>`;
      result=card(top+head+glance+line+bottom+(mixed?'<small class="mixed47">本周下午作息有变，开课时间标在课程内。</small>':'')+foot,'week42 paper43');
      const dlist=sessions;
      if(compact&&w===sel&&w&&dlist.length)result+=text('今天的课',dlist.length+' 段安排')+dlist.map(lesson).join('');
    }else{
      const strip=`<div class="days42">${Array.from(names,(t,j)=>set(`<span>${t}</span>${anchor?'<b>'+local(first+j*DAY).getUTCDate()+'</b>':''}`,'day',j+1,(day===j+1?'chosen ':'')+(items.some(x=>x.day===j+1)?'has42':''))).join('')}</div>`;
      result=card(top+head+strip+foot,'week42');
      const list=sessions;
      result+=text((anchor&&mid(now)===dayTime?'今天':'周'+names[day-1])+'的课',cache.schedule?list.length+' 段安排':'尚未更新')+
        (list.length?list.map(lesson).join(''):emptyMsg(cache.schedule?'当天没有已识别的课程':'课表尚未同步'));
    }
    if(missing.length)result+='<details><summary>时间待核对 · '+missing.length+'</summary>'+missing.map(lesson).join('')+'</details>';
    return result;
  }

  function examCards(m,compact){
    const exam=m.cache.exam,now=Date.now();
    const list=(exam?.rows||[]).map((r,i)=>({r,i,...Term43.examStatus(r,exam.at,now)}));
    const byStart=(a,b)=>(a.start||Infinity)-(b.start||Infinity)||a.i-b.i;
    const next=list.filter(x=>x.kind==='next'||x.kind==='live').sort(byStart);
    const verify=list.filter(x=>x.kind==='verify').sort(byStart);
    const past=list.filter(x=>x.archived).sort((a,b)=>(b.end||b.start)-(a.end||a.start));
    const one=({r,i,kind,label,archived})=>{
      const mark=`<em>${label}</em>`;
      const title=`<span class="head42"><b>${esc(r[0])}</b>${mark}</span>`;
      const where=[r[3],r[4]?'座位 '+r[4]:''].filter(Boolean);
      const meta=archived?sub([r[1],r[2]])+(where.length?sub(where):''):
        `<small>${esc(r[1]||'日期待定')}</small><span class="bigTime">${esc(r[2]||'时间待定')}</span><span class="examRoom"><span><small>考场</small>${esc(r[3]||'待定')}</span><span><small>座位</small>${esc(r[4]||'—')}</span></span>`;
      return B(title+meta,details('exam',i),'paper42 exam42 state-'+kind+(archived?' archived431':''));
    };
    const due=list.map(x=>x.change).filter(t=>t>now);
    m.onExamChange?.(due.length?Math.min(...due):0);
    if(compact)return text('最近考试','')+(next.length||verify.length?one(next[0]||verify[0]):emptyMsg(exam?'没有新的考试安排':'考试尚未同步'));
    if(!list.length)return emptyMsg(exam?'未查到本学期考试安排':'考试安排尚未读取');
    const count=next.filter(x=>x.kind==='next').length;
    const summary=[count?'未考 '+count+' 门':'',next.length-count?'进行中 '+(next.length-count)+' 门':'',verify.length?'待核对 '+verify.length+' 门':''].filter(Boolean).join('　');
    return `<div class="examCaption431">${esc(summary||'暂无待考科目')}</div>`+
      next.map(one).join('')+verify.map(one).join('')+
      (past.length?`<div class="archiveTitle431">历史安排 · ${past.length}</div>`+past.map(one).join(''):'');
  }

  const entries=(m,k)=>(m.cache[k]?.rows||[]).map((r,i)=>({r,i,k}));
  const keywords=(list,o)=>list.filter(({r})=>!o.search||r.join(' ').toLowerCase().includes(o.search.trim().toLowerCase()));
  function rows(m,list,draw,tip='没有符合条件的记录'){
    const n=m.o.limit||40;
    return `<input type="search" id="cpSearch41" aria-label="搜索本栏" placeholder="搜索本栏" autocomplete="off" value="${esc(m.o.search||'')}" oninput="Campus41.change('search',this.value)"><div id="cpList41">${list.length?list.slice(0,n).map(draw).join('')+(list.length>n?set('展开更多 · '+(list.length-n),'limit',n+40,'more42'):''):emptyMsg(tip)}</div>`;
  }
  function select(k,values,val,label){
    return `<select aria-label="${esc(label)}" onchange="Campus41.change('${k}',this.value)">${[...new Set(values)].map(t=>`<option value="${esc(t)}" ${t===val?'selected':''}>${esc(t||label)}</option>`).join('')}</select>`;
  }
  function grades(m){
    const list=entries(m,'grade'),terms=list.map(({r})=>r[4]).filter(Boolean),term=terms.includes(m.o.term)?m.o.term:'';
    const current=list.filter(({r})=>!term||r[4]===term);
    let n=0,sum=0,weighted=0,credit=0;
    const bins=[0,0,0,0,0];
    for(const {r} of current){
      const a=+r[1].replace(/分$/,''),b=+r[2];
      if(!r[1]||!Number.isFinite(a)||a<0||a>100)continue;
      n++;sum+=a;bins[Math.min(4,Math.max(0,Math.floor(a/10)-5))]++;
      if(b>0&&b<=100){weighted+=a*b;credit+=b}
    }
    const f=(a,b)=>b?(a/b).toFixed(2):'—';
    return (terms.length?select('term',['',...terms],term,'全部学期'):'')+card(`<div class="metrics42 cpStats">${[[f(sum,n),'均分'],[f(weighted,credit),'学分加权'],[n,'百分制课程']].map(([v,t])=>`<div><b>${v}</b><small>${t}</small></div>`).join('')}</div>
      <div class="bars42">${bins.map((v,i)=>`<div><small>${v}</small><i style="height:${2+Math.round(v*52/Math.max(1,...bins))}px"></i><small>${['＜60','60–69','70–79','80–89','90+'][i]}</small></div>`).join('')}</div><small>等级制不计入均分。加权只计有效学分，重修以校方为准。</small>`,'grades42')+rows(m,keywords(current,m.o),({r,i})=>B(`<span><b>${esc(r[0])}</b>${sub([r[2]?r[2]+' 学分':'',r[3]?'绩点 '+r[3]:'',r[4]])}</span><em>${esc(r[1])}</em>`,details('grade',i),'line42'));
  }
  const roomKey=r=>JSON.stringify([r[2],r[4],r[0]]);
  function rooms(m){
    const {o,cache}=m,stored=cache.room,meta=stored?.meta||{},req=m.roomOpts();
    const exact=m.roomCache(req),entry=exact||(!meta.date&&!o.date&&!o.campus&&!o.building?stored:null);
    const config=m.days.find(v=>v.meta.campus===req.campus)?.meta||(m.p.roomOptions?.campus===req.campus?m.p.roomOptions:meta);
    const chosen=o.slots||[],stars=new Set(m.p.stars||[]);
    const options=card(`<div class="controls42">${select('campus',[req.campus,...(config.campuses||[])],req.campus,'默认校区')}${select('building',[req.building,...(config.campus===req.campus?config.buildings||[]:[])],req.building,'默认教学楼')}</div>
      <div class="controls42"><input aria-label="查询日期" type="date" value="${esc(req.date)}" onchange="Campus41.change('date',this.value)">${m.available?B('刷新空教室',"run('教务','rooms')",'soft42'):B('粘贴表格',"paste('room')",'soft42')}</div>
      <div class="chips42">${['全部','1–2','3–4','5–6','7–8','9–10'].map((x,i)=>set(x,'slot',i,(i?chosen.includes(i):!chosen.length)?'chosen':'')).join('')}</div>`,'filters42');

    const history=m.days.length>1||(!entry&&m.days.length)?`<div class="history42">${m.days.map(({meta:v},i)=>B(esc(v.date.slice(5)+' · '+v.building),`history(${i})`,v===entry?.meta?'chosen':'')).join('')}</div>`:'';
    const data=(entry?.rows||[]).map((r,i)=>({r,i})).filter(({r})=>{
      const free=numberList(r[6]||r[1],20);
      return chosen.every(slot=>free.includes(slot*2)&&free.includes(slot*2-1));
    }).sort((a,b)=>Number(stars.has(roomKey(b.r)))-Number(stars.has(roomKey(a.r))));
    return options+history+(!entry?emptyMsg('该日期和楼栋暂无缓存，联网后点「刷新空教室」。'):
      text('可用教室 · '+data.length+' 间',chosen.length>1?'所选时段均空闲':entry.meta?.date||'未标日期')+`<small class="note42">${esc(Daybook47.stamp(entry.at))} 的查询结果，使用前请刷新确认。</small>`+
      rows(m,keywords(data,o),({r,i})=>{
        const star=stars.has(roomKey(r));
        const toggle=exact?`<button type="button" class="c42btn fav42" aria-label="${star?'取消收藏':'收藏'} ${esc(r[0])}" aria-pressed="${star}" onclick="Campus41.star(${i})">${star?'★':'☆'}</button>`:'';
        const free=numberList(r[6],10);
        const bands=free.length?'<div class="bands42">'+[1,3,5,7,9].map(v=>'<span class="'+(free.includes(v)&&free.includes(v+1)?'free42':'')+'">'+v+'–'+(v+1)+'</span>').join('')+'</div>':'';
        return card(`<div class="head42"><b>${esc(r[0])}</b><small>${esc(r[3]?r[3]+' 座':r[2])}</small>${toggle}</div>${sub([r[2],r[4]])}${bands}<span class="roomFree">${esc(r[1]||'请核实节次')}</span>`,'room42');
      }));
  }
  const taskID=(k,r)=>r[4]||r[6]?Term43.taskKey(k,r):JSON.stringify([k,r[0],r[1],r[3]]);
  const task=entry=>Daybook47.task(entry);
  function tasks(m,k,all,classes){
    const active=all.filter(x=>!x.over),o=m.o;
    if(k!=='todo'){
      const list=all.filter(t=>t.k===k);
      return `<div class="chips42">${['全部','待处理','已处理或结束'].map((x,i)=>set(x+' '+list.filter(t=>!i||t.over===(i===2)).length,'taskView',i,(o.taskView||0)===i?'chosen':'')).join('')}</div>`+
        rows(m,keywords(list.filter(t=>!o.taskView||t.over===(o.taskView===2)),o),task);
    }
    const hero=active.length?'':card('<b>'+(m.cache.work&&m.cache.cxexam?'此分组暂无待办':'待办尚未全部同步')+'</b><p>作业、考试状态以官网为准。</p>');
    const stats=[['work','待交作业'],['cxexam','待考科目'],['course','课程']].map(([k,t])=>{
      const num=!m.cache[k]?'—':k==='course'?classes.length:active.filter(x=>x.k===k).length;
      return B(`<b>${num}</b><small>${t}</small>`,`summary47('${k}')`,'paper42')
    }).join('');
    const done=all.filter(x=>x.over);
    return '<div class="metrics42 totals47">'+stats+'</div>'+hero+(active.length?text('待办清单','勾选仅本机可见'):'')+
      `<div id="cpList41">${Daybook47.timeline(active.slice(0,o.limit||40),m.now)}${active.length>(o.limit||40)?set('查看更多','limit',(o.limit||40)+40):''}</div>`+
      (done.length?`<details><summary>已处理或结束 · ${done.length}</summary>${done.slice(0,40).map(task).join('')}${done.length>40?'<small>请在作业或考试栏查看完整记录。</small>':''}</details>`:'')+
      (classes.length?text('课程进度','')+classes.slice(0,2).map(course).join('')+B('查看课程 ›',"enter('course')",'soft42'):'');
  }
  function course({r,i,group,term}){
    const act=(name,choice,kind)=>B(name,`pin('course',${i},'${choice}','${term}')`,'termAction431 '+kind);
    const actions=group==='unknown'?act('暂不加入','removed','defer431')+act('加入本学期','current','add431'):
      group==='current'?act('移出本学期','removed','defer431'):
      group==='removed'?act('加回本学期','current','add431'):'';

    const pct=r[3]?.match(/(\d+(?:\.\d+)?)\s*%/),rate=pct?+pct[1]:+r[5]>0&&r[4]!==''?Math.round(+r[4]*100/+r[5]):null;
    const ok=Number.isFinite(rate)&&rate>=0&&rate<=100;
    const face=B(`<span class="head42"><b>${esc(r[0])}</b><em>${ok?rate+'%':''}</em></span>${sub([r[1],r[2]])}${ok?'<span class="meter42"><i style="width:'+rate+'%"></i></span>':''}${sub([r[5]&&r[4]!==''?'已完成 '+r[4]+' / '+r[5]+' 个任务点':!ok?'进度暂未读取':'',/^\d{13}$/.test(r[6])?'上次进度 · '+ymd(+r[6]):''])}`,details('course',i),'paper42 progress42 tone'+color(r[0]));
    return actions?`<div class="courseCard431">${face}<div class="courseActions431" role="group" aria-label="${esc([r[0],r[1],r[2]].filter(Boolean).join(' · '))}">${actions}</div></div>`:face;
  }
  function study(k,m){
    const data=Term43.context(m);m.now=Date.now();

    const classify=entry=>({...entry,term:data.term.key,...data.info(entry.k,entry.r),affiliation:entry.k==='course'?'':data.affiliation(entry.r)});
    const courses=entries(m,'course').map(classify),list=k==='course'?[]:Daybook47.list(m,taskID,m.now).map(classify);
    const source=k==='course'?courses:k==='todo'?list.filter(x=>!x.over):list.filter(x=>x.k===k);
    const sections=[['current','本学期'],['unknown','未确定学期'],['other','其他学期']];
    const moved=courses.some(c=>c.group==='removed');
    if(moved)sections.push(['removed','已移出']);
    sections.push(['all','全部']);
    const scope=sections.some(([v])=>v===m.o.scope)?m.o.scope:'current';
    const tip=scope==='removed'?'移出仅影响本机，可在课程中加回。':k==='course'?
      (scope==='unknown'?'暂不加入的课程会放进「已移出」。':'课程调整仅在本机生效，关联待办会随课程移动。'):'点条目可调整归类';
    const control=`<div class="term43"><small>${esc(data.term.title)} · ${esc(tip)}</small>
      <div class="scopes43${moved?' withRemoved431':''}" aria-label="学期筛选">${sections.map(([v,name])=>{
        const total=source.filter(x=>v==='all'||x.group===v).length;
        return set(name+'<small>'+total+'</small>','scope',v,scope===v?'chosen':'')
      }).join('')}</div></div>`;
    const show=x=>scope==='all'||scope===x.group,classes=courses.filter(show);
    const pending=source.filter(x=>x.group==='unknown').length;
    const prompt=scope==='current'&&pending?B('有 '+pending+' 项未确定学期，去核对 ›',"change('scope','unknown')",'review43'):'';
    if(k==='course')return control+prompt+rows(m,keywords(classes,m.o),course,'这一组没有匹配的课程');
    const manage=['unknown','removed'].includes(scope)&&classes.length?
      B('管理'+(scope==='unknown'?'未确定学期':'已移出')+'的课程 · '+classes.length+' 门 ›',"enter('course')",'review43'):'';
    return control+prompt+manage+tasks(m,k,list.filter(show),classes);
  }
  function view(k,m){
    if(k==='day')return weekAgenda(m,true)+'<div class="nextExam431">'+examCards(m,true)+'</div>';
    if(k==='schedule')return weekAgenda(m);
    if(k==='room')return rooms(m);
    if(k==='exam')return examCards(m);
    if(k==='grade')return grades(m);
    return study(k,m);
  }
  function lessonInfo(m,r){
    const clock=Term43.clock(m.p,m.cache.schedule),sel=m.o.week??clock.week;
    const first=sel&&clock.first(sel),x=slots(r);
    if(!first||!x.day||!x.n?.length)return '';
    const t=first+(x.day-1)*DAY,table=bells(t);
    const parts=runs(x).map(({n})=>table[n[0]-1].s+' – '+table[n.at(-1)-1].e);
    return `<div class="dateInfo47"><small>${ymd(t)} · 第 ${sel} 教学周 · 周${names[x.day-1]}</small><b>${parts.join('　')}</b><small>按本地作息表推算，调课以教务为准。</small></div>`;
  }
  return {view,date,art,empty,today,taskID,lessonInfo,roomKey,recent:m=>examCards(m,true)};
})();
