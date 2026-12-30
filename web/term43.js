'use strict';
// Dates in campus records are China civil dates, independent of the device zone.
const Term43=(()=>{
  const DAY=86400000,W=7*DAY,SHIFT=8*3600000;
  const local=t=>new Date(t+SHIFT),iso=t=>local(t).toISOString().slice(0,10);
  const midnight=t=>Math.floor((t+SHIFT)/DAY)*DAY-SHIFT;
  const monday=t=>midnight(t)-((local(t).getUTCDay()+6)%7)*DAY;
  const norm=v=>String(v??'').normalize('NFKC').replace(/\s+/g,'').replace(/[—–－~～/至]/g,'-');
  function stamp(y,m,d,h=0,n=0) {
    if(y<2000||y>2100||m<1||m>12||d<1||d>31||h<0||h>23||n<0||n>59)return 0;
    const t=Date.UTC(y,m-1,d,h-8,n);
    return local(t).getUTCDate()===d?t:0;
  }
  function date(v,reference=Date.now()){
    const raw=String(v??'').normalize('NFKC').trim();
    if(/剩余|还剩|距截止/.test(raw)&&!/\d[-./月]\d/.test(raw)){
      const min=(Number(raw.match(/(\d+)\s*天/)?.[1]||0)*24+Number(raw.match(/(\d+)\s*(?:小时|时)/)?.[1]||0))*60+Number(raw.match(/(\d+)\s*分/)?.[1]||0);
      if(min>0&&min<5256000)return reference+min*60000;
    }
    if(/^20\d\d-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(raw))return Date.parse(raw)||0;
    const m=raw.match(/(?:^|[^\d])(?:(20\d\d)\s*[-./年]\s*)?(\d{1,2})\s*[-./月]\s*(\d{1,2})(?!\d)日?(?:[^\d]{0,10}(\d{1,2}):(\d{2}))?/);
    if(!m)return 0;
    const y=+m[1]||local(reference).getUTCFullYear();
    const at=a=>stamp(a,+m[2],+m[3],+(m[4]||0),+(m[5]||0));
    if(m[1])return at(y);
    return [y-1,y,y+1].map(at).filter(Boolean).sort((a,b)=>Math.abs(a-reference)-Math.abs(b-reference))[0]||0;
  }
  // Read the school's civil time rather than the phone's timezone. Do not
  // infer an exam duration from its start time or from a teaching period.
  function examStatus(r,reference,now=Date.now()){
    const raw=[r[1],r[2]].filter(Boolean).join(' ').normalize('NFKC');
    const status=String(r[5]||'').trim();
    const dayText=raw.replace(/\d{1,2}\s*:\s*\d{2}(?::\d{2})?/g,' ');
    const base=date(dayText,reference||now),day=base?midnight(base):0;
    const clocks=[...raw.matchAll(/(?:^|[^\d:])([01]?\d|2[0-4])\s*:\s*([0-5]\d)(?::([0-5]\d))?(?![\d:])/g)]
      .map(m=>(+m[1]*3600+ +m[2]*60+Number(m[3]||0))*1000)
      .filter((v,i)=>v<DAY||i>0&&v===DAY);
    const start=day?day+(clocks[0]||0):0;
    const n=day?Math.round((day-midnight(now))/DAY):null;
    let end=0;
    if(day&&clocks.length>1){
      const last=clocks.at(-1);
      end=day+last+(last<clocks[0]?DAY:0);
      if(end===start)end=0;
    }
    const item=(kind,label,change=0)=>({kind,label,start,end,change,archived:kind==='past'||kind==='cancelled'});
    if(/^(已?取消|考试已取消|停考)/.test(status))return item('cancelled','已取消');
    if(/已结束|已完成|已考完|已交卷/.test(status))return item('past','已结束');
    if(/延期|推迟|待通知/.test(status)||!day)return item('verify',/延期|推迟/.test(status)?'已延期':'待核对');
    if(now>=(end||day+DAY))return item('past','已结束');
    if(end&&now>=start)return item('live','进行中',end);
    if(clocks.length&&!end&&now>=start)return item('verify','结束时间待定',day+DAY);
    return item('next',n===0?'今天':n===1?'明天':n+' 天后',n===0&&clocks.length?start:midnight(now)+DAY);
  }
  function identifier(label){
    const s=norm(label), m=s.match(/(20\d\d)-(20\d\d)(?:学年度?)?[-·]?第?([12一二])(?:学期)?(?!\d)/);
    if(m&&+m[2]===+m[1]+1)return m[1]+'-'+(/[一1]/.test(m[3])?1:2);
    const half=s.match(/(20\d\d)年?(春|秋)(?:季)?(?:学期)?/);
    return half?(+half[1]-(half[2]==='春'?1:0))+'-'+(half[2]==='春'?2:1):'';
  }
  function season(key){
    const [y,h]=key.split('-').map(Number);
    return {key,y,h,title:y+'–'+(y+1)+' 学年 · 第'+(h===1?'一':'二')+'学期',
      start:h===1?stamp(y,9,1):stamp(y+1,2,1),end:h===1?stamp(y+1,2,1):stamp(y+1,9,1)};
  }
  function inferred(now){
    const month=local(now).getUTCMonth()+1;
    return season((local(now).getUTCFullYear()-(month<9?1:0))+'-'+(month<2||month>=9?1:2));
  }
  function validDay(s){return /^\d{4}-\d\d-\d\d$/.test(s||'')&&date(s)>0}
  function ranges(raw){
    if(!Array.isArray(raw))return [];
    const out=raw.slice(0,60).map(x=>Array.isArray(x)?[+x[0],String(x[1]),String(x[2])]:[]).filter(([n,s,e])=>
      Number.isInteger(n)&&n>0&&n<=53&&validDay(s)&&validDay(e)&&date(e)>=date(s)&&date(e)-date(s)<W);
    out.sort((a,b)=>a[1].localeCompare(b[1]));
    return out.filter((r,i)=>!i||out[i-1][2]<r[1]);
  }
  function clock(p={},schedule,now=Date.now()){
    const meta=schedule?.meta||{};
    const labels=[meta.term,schedule?.rows?.find(r=>identifier(r[5]))?.[5],p.term].filter(Boolean);
    const label=labels.find(identifier)||labels[0]||'',key=identifier(label),m=monday(now);
    const list=ranges(p.calendar?.length?p.calendar:meta.calendar);
    const hit=list.find(r=>r[1]<=iso(now)&&r[2]>=iso(now));
    const begin=date(p.firstDay||meta.firstDay),finish=date(p.lastDay||meta.lastDay);
    const tagged=key&&season(key);
    const valid=tagged&&now>=tagged.start-32*DAY&&now<tagged.end+14*DAY;
    let term=valid?tagged:inferred(now);
    const off=!!(tagged&&!valid);
    let w=0,origin=0,via='',last=0,exact=false;
    const pin=(first,how)=>{origin=monday(first);w=1+(m-origin)/W;via=how};
    const anchor=Number(p.anchor),week=Number(p.week);
    const anchored=Number.isInteger(week)&&week>0&&week<=53&&Number.isFinite(anchor)&&anchor<=now+DAY&&now-anchor<26*W;
    if(off){via='其他学期';exact=true}
    else if(hit){
      w=hit[0];origin=m-(w-1)*W;via='学校周历';exact=true;
      last=Math.max(...list.map(a=>a[0]));
    }else if(finish&&now>=finish+DAY||begin&&now<monday(begin)){
      via='学期外';exact=true;
    }else if(list.length>1&&list[0][1]<=iso(now)&&iso(now)<=list.at(-1)[2]){
      via='校历未排课';exact=true;
    }else if(begin&&now>=monday(begin)&&now-begin<26*W){
      // A semester start carries its own date. A bare number may be a
      // selector's default or a stale "current week" label.
      pin(begin,'学期起始日');
    }else if(anchored&&monday(anchor)===m){
      pin(monday(anchor)-(week-1)*W,'教务周次');
    }else if(list.length&&iso(now)>list.at(-1)[2]&&now-date(list.at(-1)[2])<26*W){
      const [n,day]=list.at(-1);
      pin(monday(date(day))-(n-1)*W,'学校周历推算');
    }else if(anchored&&(identifier(label)||inferred(anchor).key===term.key)){
      pin(monday(anchor)-(week-1)*W,'教务周次推算');
    }
    if(w<1||w>26&&!hit&&(!anchored||week<=26)){w=0;origin=0}
    if(!exact&&p.correction?.term===term.key&&validDay(p.correction.start)){
      const corrected=date(p.correction.start);
      if(now>=corrected&&now<corrected+26*W)pin(corrected,'本机校准');
    }
    // No fixture date or week is used as a default. A holiday or an
    // unrecognized calendar must never expose the entire term as this week.
    if(!key&&origin&&local(origin).getUTCMonth()===7&&now<stamp(local(origin).getUTCFullYear()+1,2,1)){
      term=season(local(origin).getUTCFullYear()+'-1');
    }
    if(origin&&origin>=term.start-32*DAY&&origin<term.start+64*DAY)term={...term,start:origin};
    if(!off&&finish&&finish>=term.start&&finish<term.end+30*DAY)term={...term,end:finish+DAY};
    const first=n=>{const slot=list.find(a=>a[0]===n);return slot?monday(date(slot[1])):origin&&n?origin+(n-1)*W:0};
    return {term,week:w,via,origin,off,first,last,exact,label,begin,finish};
  }
  function occurs(value,n){
    if(!Number.isInteger(n)||n<1||n>53)return false;
    const s=norm(String(value??'').replace(/(\d)\s+(?=\d)/g,'$1,')).replace(/周次|第|周/g,'');
    if(!s||/^(全学期|每|全|全部)$/.test(s))return true;
    return s.split(/[,，、;；]/).some(part=>{
      if(/单|奇/.test(part)&&!(n%2)||/双|偶/.test(part)&&n%2)return false;
      if(!/\d/.test(part))return /单|双|奇|偶/.test(part);
      const r=/^(\d{1,2})(?:-(\d{1,2}))?$/.exec(part.replace(/[()\[\]【】单双奇偶]/g,''));
      return !!r&&n>=+r[1]&&n<=+(r[2]||r[1]);
    });
  }
  const base=v=>norm(v).toLowerCase().replace(/[《》「」〈〉]/g,'').replace(/(?:\(?20\d\d-20\d\d(?:学年)?[-·]?第?[一二12](?:学期)?\)?|\(?(?:20\d\d)年?[春秋]季?(学期)?\)?)/g,'');
  const courseKey=r=>r[7]?'id:'+r[7]:JSON.stringify([base(r[0]),r[1],r[2]]);
  const taskKey=(k,r)=>JSON.stringify([k,r[4]||'',r[0],r[1],r[6]||r[3]]);
  // Times belong to the Shanghai campus. Resolve relative words against
  // the sync instant once, never against the day a cached page is reopened.
  function taskTime(k,value,reference=Date.now()){
    const raw=String(value??'').normalize('NFKC').trim();
    const invalid={start:0,end:0,at:0,until:0,precision:'unknown',approx:false};
    if(!raw||!Number.isFinite(reference)||reference<=0)return invalid;
    const approx=/约|预计|剩余|还剩|距截止/.test(raw);
    const work=k==='work',due=work||/截止|结束时间|最晚|剩余|还剩/.test(raw);
    const pack=(start,end,precision)=>{
      const plain=precision==='day',range=precision==='range';
      const deadline=due||range;
      const at=work&&range?end:start;
      const until=plain||!deadline?midnight(end||at)+DAY:end||at;
      return {start,end,at,until,precision,approx,deadline};
    };
    const zoned=raw.match(/(?:^|[^\d])(20\d\d-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d))$/);
    if(zoned){
      const t=Date.parse(zoned[1]);
      return t&&validDay(zoned[1].slice(0,10))&&!/\d/.test(raw.slice(0,zoned.index))?pack(t,0,'minute'):invalid;
    }
    if(/\d+:\d+(?::\d+)?\s*(?:UTC|GMT|Z|[+]\d\d:\d\d)/i.test(raw))return invalid;
    if(/剩余|还剩|距截止/.test(raw)&&!/\d\s*[-./月]\s*\d/.test(raw)){
      const t=date(raw,reference);return t>reference?pack(t,0,'minute'):invalid;
    }
    // A calendar date outranks a parenthesized weekday. Strip the dates
    // before matching times, e.g. the dash between 09:30 and 10:30 is not a date.
    const dates=[],times=[];
    let bad=false,period='';
    let s=raw.replace(/(^|[^\d:])((?:20\d\d\s*[-./年]\s*)?\d{1,2}\s*[-./月]\s*\d{1,2}(?![\d:])\s*日?)/g,
      (_,pre,text)=>{
        const t=date(text,dates.at(-1)||reference);
        if(!t)bad=true;
        dates.push(t);return pre+'◎';
      });
    if(!dates.length){
      s=s.replace(/今天|今日|明天|明日|后天|昨天|昨日|(?:本|这|上|下)?(?:星期|周|礼拜)[一二三四五六日天]/g,v=>{
        const day={'今天':0,'今日':0,'明天':1,'明日':1,'后天':2,'昨天':-1,'昨日':-1}[v];
        if(day!=null)dates.push(midnight(reference)+day*DAY);
        else {
          const off='一二三四五六日'.indexOf(v.slice(-1).replace('天','日'));
          const shift=v[0]==='下'?7:v[0]==='上'?-7:0;
          if(off<0)bad=true;
          dates.push(monday(reference)+(off+shift)*DAY);
        }
        return '◎';
      });
    }
    if(bad||!dates.length||dates.length>2)return invalid;
    s=s.replace(/(?:上午|下午|晚上|中午|凌晨)?\s*\d{1,2}\s*:\s*\d{1,2}(?:\s*:\s*\d{1,2})?/g,v=>{
      const m=v.replace(/\s/g,'').match(/^(上午|下午|晚上|中午|凌晨)?(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
      if(!m){bad=true;return '×'}
      let h=+m[2];const n=+m[3],sec=+(m[4]||0);
      if(h>24||n>59||sec>59||h===24&&(n||sec))bad=true;
      period=m[1]||(dates.length===1&&h<12?period:'');
      if((period==='下午'||period==='晚上'||period==='中午'&&h<6)&&h<12)h+=12;
      if(period==='凌晨'&&h===12)h=0;
      times.push((h*3600+n*60+sec)*1000);
      return '◷';
    });
    if(bad||times.length>2||/[\d:]:|:\s*\d|\d\s*(点|时)/.test(s))return invalid;
    if(!times.length){
      if(work&&/(开始|发布|开放)/.test(raw)&&!/截止|结束/.test(raw))return invalid;
      if(dates.length===2&&dates[1]<dates[0])return invalid;
      const day=work?dates.at(-1):dates[0];
      return pack(day,!work&&dates.length===2?dates[1]:0,'day');
    }
    if(dates.length===2&&times.length!==2)return invalid;
    const a=dates[0]+times[0];
    if(times.length===1){
      if(work&&/(开始|发布|开放)/.test(raw)&&!/截止|结束/.test(raw))return {...invalid,start:a,at:a,precision:'opens'};
      return pack(a,0,'minute');
    }
    let b=dates.at(-1)+times[1];
    if(dates.length===1&&b<a&&times[0]>=18*3600000&&times[1]<=6*3600000)b+=DAY;
    if(b<=a)return invalid;
    return pack(a,b,'range');
  }

  function context(m){
    const sc=m.cache.schedule,terms=clock(m.edu,sc),t=terms.term;
    const roster=(terms.off?[]:sc?.rows||[]).filter(r=>!identifier(r[5])||identifier(r[5])===t.key).map(r=>[base(r[0]),r[3]]);
    const courses=m.cache.course?.rows||[],byName=new Map(),byID=new Map();
    const choices=m.p.pins?.term===t.key?m.p.pins.items||{}:{};
    const result=(group,why)=>({group,why});
    const pick=(k,r)=>choices[k==='course'?courseKey(r):taskKey(k,r)];
    function courseInfo(r){
      const manual=pick('course',r);
      if(manual)return result(manual,manual==='removed'?'本机已移出本学期':'本机指定');
      const k=identifier(r[8])||identifier(r[0])||identifier(r[2]);
      if(k&&k!==t.key)return result('other','课程标有其他学期');
      
      const name=base(r[0]),matches=roster.filter(a=>a[0]===name);
      if(!matches.length)return k===t.key?result('current','课程学期匹配'):result('unknown','没有匹配的课表课程');
      const split=x=>String(x||'').normalize('NFKC').split(/[、,，;/；\s]+/).map(n=>n.replace(/\(.*?\)/g,'')).filter(n=>n.length>=2);
      const teacher=x=>split(x[1]).some(s=>matches.some(a=>split(a[1]).includes(s)));
      const others=byName.get(name)||[];
      if(others.length>1&&(!teacher(r)||others.filter(teacher).length!==1))return result('unknown','有同名课程，教师或班级待确认');
      if(teacher(r))return result('current','课程和教师与课表一致');
      if(r[1]&&matches.some(a=>a[1]))return result('unknown','任课教师与课表不一致');
      return result('current','课表中有唯一同名课程');
    }
    for(const r of courses){
      const n=base(r[0]);if(!byName.has(n))byName.set(n,[]);
      byName.get(n).push(r);if(r[7])byID.set(r[7],r);
    }
    // An explicit class ID is authoritative. A missing ID may only use
    // an unambiguous name. Never merge two classes by their shared title.
    function linkedCourse(r){
      if(r[4])return byID.get(r[4])||null;
      const name=base(r[1]),matches=name&&byName.get(name);
      return matches?.length===1?matches[0]:null;
    }
    const info=(k,r)=>{
      if(k==='course')return courseInfo(r);
      const linked=linkedCourse(r),assignment=linked&&pick('course',linked);
      // Temporarily suppress individual overrides while the course is
      // outside this term, but retain them for when it is added back.
      if(assignment==='removed')return result('removed','所属课程已移出本学期');
      const manual=pick(k,r);
      if(manual)return result(manual,'本机指定');
      const when=taskTime(k,r[3],m.cache[k]?.at).at,tag=identifier(r[5])||identifier(r[1])||identifier(r[0]);
      const names=byName.get(base(r[1]))||[];
      const rel=linked&&courseInfo(linked);
      if(tag&&tag!==t.key)return result('other','任务标有其他学期');
      if(rel?.group==='other')return rel;
      if(assignment==='current'&&/^(约|剩余|还剩|距截止)/.test(r[3]))return rel;
      if(when&&(when<t.start||when>=t.end))return result(/^(约|剩余|还剩|距截止)/.test(r[3])?'unknown':'other','日期不在本学期');
      if(!linked&&names.length>1||r[4]&&!linked&&names.length)return result('unknown','同名课程，班级待确认');
      if(rel?.group==='unknown'&&(/教师|同名/.test(rel.why)||pick('course',linked)))return rel;
      if(tag===t.key)return result('current','任务学期匹配');
      if(rel?.group==='current')return rel;
      if(!linked&&!r[4]&&r[1]&&roster.some(a=>a[0]===base(r[1])))return result('current','课程与课表匹配');
      if(when&&!linked&&!r[4]&&!/[.…]/.test(r[1]||'')&&(!r[1]||!roster.length))return result('current','日期在本学期');
      return result('unknown','缺少可靠的学期或课程信息');
    };
    const affiliation=r=>{
      const course=linkedCourse(r);
      return course?[course[2],course[1]].filter(Boolean).join(' · '):'';
    };
    return {term:t,info,pick,affiliation,linkedCourse};
  }
  return {clock,examStatus,taskTime,identifier,date,validDay,ranges,occurs,context,courseKey,taskKey,monday,midnight,iso};
})();

