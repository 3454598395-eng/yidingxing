// HAUST service adapters based on SundayCampus AcademicController and
// ClassroomView (MIT). Executed only within the official browsing context.
async function academic42(kind,options){
  const {hostname,pathname,origin}=location;
  const clean=x=>String(x??'').replace(/\s+/g,' ').trim();
  const content=d=>d.body?.innerText||d.body?.textContent||'';
  const err=error=>({error}),empty=()=>({records:[],verifiedEmpty:true});
  function calendar(ds){
    const text=ds.map(content).join(' ').normalize('NFKC'),out={};
    const find=q=>ds.map(d=>d.querySelector(q)).find(Boolean);
    const current=find('[data-current-week]')?.getAttribute('data-current-week')||find('input[name=currentWeek]')?.value||find('.currentWeek')?.textContent;
    // Exclude menus from the banner. A default or selected item in a
    // week picker describes a view, and cannot establish today's week.
    const banner=ds.map(d=>{
      const el=d.body?.cloneNode(true);
      if(!el)return '';
      for(const item of el.querySelectorAll('select,option,script,style,noscript,template,[role="listbox"]'))item.remove();
      return el.textContent||'';
    }).join(' ').normalize('NFKC');
    const explicit=/(?:当前(?:为|是)?|本周|现在是|本学期当前)\s*(?:教学周(?:次)?)?\s*[：:]?\s*第?\s*(\d{1,2})(?!\d)(?:\s*(?:个)?(?:教学)?周|(?=\s|$))/.exec(banner);
    const hints=new Set([...banner.matchAll(/(?:第\s*(\d{1,2})\s*(?:个)?教学周|教学周(?:次)?\s*[:：]?\s*第?\s*(\d{1,2})(?:\s*周|(?=\s|$))|(?:学期|校历)\s*第\s*(\d{1,2})\s*周)/g)].map(x=>+x.slice(1).find(Boolean)));
    const week=Number(/^\s*第?\s*(\d{1,2})(?:\s*(?:教学)?周)?\s*$/.exec(current||'')?.[1]||explicit?.[1]||(hints.size===1?[...hints][0]:0));
    if(week>=1&&week<=53)out.week=week;
    const active=find('select[name="semester.id"] option:checked, [data-current-semester]');
    const title=(active?.textContent||'')+' '+text;
    const term=/(20\d\d)\s*[-—–/至]\s*(20\d\d)\s*(?:学年(?:度)?\s*第?\s*([一二12])\s*学期|[-/]\s*([12])(?!\d))/.exec(title);
    if(term&&+term[2]===+term[1]+1)out.term=term[1]+'-'+term[2]+'学年第'+(term[3]||term[4])+'学期';
    const raw=ds.map(d=>d.querySelector('input[name="semester.id"],#semesterCalendar_target')?.value||d.querySelector('[name="semester.id"]')?.value).find(x=>/^\d{1,10}$/.test(x));
    if(raw)out.semester=raw;
    const civil=x=>{
      const v=/(20\d\d)[年/.-](\d{1,2})[月/.-](\d{1,2})/.exec(x||'');
      return v?v[1]+'-'+v[2].padStart(2,'0')+'-'+v[3].padStart(2,'0'):'';
    };
    const el=find('[data-semester-start],[data-first-monday],select[name="semester.id"] option:checked');
    out.firstDay=civil(el?.getAttribute('data-first-monday')||el?.getAttribute('data-semester-start')||el?.getAttribute('data-start-date')||find('input[name="semester.startDate"],input[name="semester.beginOn"]')?.value||
      /(?:学期开始(?:时间|日期)?|开课日期|第一周周一|第1周星期一|开学日期|学期起始(?:日|时间)?)\s*[:：]?\s*(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})/.exec(text)?.[1]);
    out.lastDay=civil(el?.getAttribute('data-semester-end')||el?.getAttribute('data-end-date')||find('input[name="semester.endDate"],input[name="semester.endOn"]')?.value||
      /学期结束(?:时间|日期)?\s*[:：]?\s*(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})/.exec(text)?.[1]);
    const weekRows=[];
    for(const d of ds){
      for(const a of d.querySelectorAll('[data-week][data-start-date][data-end-date]')){
        weekRows.push([+a.getAttribute('data-week'),civil(a.getAttribute('data-start-date')),civil(a.getAttribute('data-end-date'))]);
      }
      for(const cell of d.querySelectorAll('option,th,caption,[data-week-label],.week,.currentWeek')){
        const m=clean(cell.textContent).normalize('NFKC').match(/第\s*(\d{1,2})\s*(?:教学)?周[^\d]{0,10}(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})日?\s*(?:至|到|[-—–~])\s*(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})/);
        if(m)weekRows.push([+m[1],civil(m[2]),civil(m[3])]);
      }
    }
    if(weekRows.length)out.calendar=weekRows.filter(([n,a,b])=>n>=1&&n<=53&&a&&b).slice(0,55);
    return Object.fromEntries(Object.entries(out).filter(([,v])=>!!v));
  }
  const docs=[document];
  for(const f of document.querySelectorAll('iframe,frame')){
    try{if(f.contentDocument?.body&&f.contentDocument.location.origin===origin)docs.push(f.contentDocument)}catch{}
  }
  const check=d=>{
    const s=content(d);
    if([...d.querySelectorAll('input[type=password]')].some(x=>!x.isConnected||x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden')||/请(?:先|重新)登录|登录已(?:失效|过期)|用户未登录/.test(s))throw 'login';
    if(/请不要过快点击|访问过于频繁|稍后再试/.test(s))throw 'busy';
  };
  const read=async (path,headers={})=>{
    const url=new URL(path,location.href);
    if(url.origin!==origin||url.username||url.password)throw 'page';
    const abort=new AbortController(),stop=setTimeout(()=>abort.abort(),8000);
    try{
      const r=await fetch(url.href,{mode:'same-origin',credentials:'same-origin',redirect:'manual',cache:'no-store',headers,signal:abort.signal});
      if(r.type==='opaqueredirect'||[401,403].includes(r.status))throw 'login';
      if(r.status===429)throw 'busy';
      if(!r.ok)throw 'network';
      const value=await r.text();
      if(value.length>3500000)throw 'limit';
      return value;
    }finally{clearTimeout(stop)}
  };
  const html=async link=>{
    // A template keeps returned scripts, images and subframes inert.
    const s=await read(link),tmpl=document.createElement('template');
    tmpl.innerHTML=s;
    const root=tmpl.content;
    for(const el of root.querySelectorAll('script,style,noscript'))el.remove();
    const doc={body:root,querySelector:s=>root.querySelector(s),querySelectorAll:s=>root.querySelectorAll(s)};
    check(doc);return doc;
  };
  async function rooms(){
    if(hostname!=='idle-classroom.haust.edu.cn'||!/^\/h5(?:\/|$)/.test(pathname))return err('login');
    // The official H5 session stays here. No web storage or header leaves this origin.
    function sessionHeader(){
      const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.split('?')[1]||'');
      const fromSite=q.get('idToken')||q.get('token')||h.get('idToken')||h.get('token');
      const unpack=v=>{
        for(let n=0;n<5&&v;n++){
          if(typeof v!=='string'){v=v.data??v.token;continue}
          if(!/^[{"[]/.test(v))return /^[!-~]{1,12288}$/.test(v)?v:'';
          try{v=JSON.parse(v)}catch{return ''}
        }
        return '';
      };
      if(unpack(fromSite))return unpack(fromSite);
      for(const name of ['X-Id-Token','userToken','vuex','uni-vuex']){
        try{const id=unpack(localStorage.getItem(name));if(id)return id}catch{}
      }
      return '';
    }
    let id=sessionHeader();
    // Give the campus H5 landing page a short time to restore its local session.
    if(!id&&document.querySelector('#app,uni-app'))for(let i=0;i<4&&!id;i++){
      await new Promise(r=>setTimeout(r,180));id=sessionHeader();
    }
    const get=async path=>{
      const text=await read('/api/idleclassroom/'+path,{'Accept':'application/json',...(id?{'X-Id-Token':id}:{})});
      if(/^\s*</.test(text))throw /登录|认证|<form/.test(text)?'login':'page';
      let json;try{json=JSON.parse(text)}catch{throw 'page'}
      if(json&&typeof json==='object'&&'code' in json){
        const code=Number(json.code);
        if([401,403].includes(code))throw 'login';
        if(code===429)throw 'busy';
        if(code!==0&&code!==200)throw /token|登录|认证|失效|unauthorized/i.test(json.msg||json.message)?'login':'page';
        return json.data;
      }
      return json;
    };
    const labels=(a,field)=>{
      if(!Array.isArray(a))throw 'page';
      return [...new Set(a.map(x=>typeof x==='string'?x:x?.[field]||x?.name||'').map(clean).filter(x=>x&&x.length<=60))];
    };
    const iso=t=>new Date(t+28800000).toISOString().slice(0,10);
    const ymd=v=>{
      if(/^\d{10}(?:\d{3})?$/.test(v))return iso(+v*(String(v).length===10?1000:1));
      if(/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v)))return iso(Date.parse(v));
      const m=/^(20\d\d)[年/.-](\d{1,2})[月/.-](\d{1,2})/.exec(v);
      return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):'';
    };
    const date=options.date||iso(Date.now()),time=Date.parse(date+'T00:00:00Z');
    if(!Number.isFinite(time)||iso(time)!==date)return err('page');
    const campuses=labels(await get('campus'),'campus');
    const campus=options.campus?campuses.find(c=>c.replace(/校区$/,'')===options.campus.replace(/校区$/,'')):campuses.find(c=>c.includes('开元'))||campuses[0];
    if(!campus)return err('page');
    const suffix=encodeURIComponent(campus);
    const [build,weekList]=await Promise.allSettled([get('building/'+suffix),get('week/'+suffix)]);
    const bs=build.value,weeks=weekList.value;
    const problem=x=>typeof x.reason==='string'?x.reason:'page';
    const buildings=labels(Array.isArray(bs)?bs:[],'building').sort((a,b)=>Number(/公教/.test(b))-Number(/公教/.test(a))||a.localeCompare(b,'zh-CN',{numeric:true}));
    const building=options.building||buildings[0];
    const calendar=(Array.isArray(weeks)?weeks:[]).map(v=>[Number(v?.weekOfSemester),ymd(v?.startDay),ymd(v?.endDay)])
      .filter(a=>a[0]>=1&&a[0]<=53&&a[1]&&a[2]).slice(0,55);
    const meta={date,campus,campuses,buildings,building,calendar};
    if(!buildings.length)return {error:problem(build),meta};
    if(!buildings.includes(building))return {error:'page',meta:{...meta,building:buildings[0]}};
    if(!Array.isArray(weeks))return {error:problem(weekList),meta};
    const week=weeks.find(v=>ymd(v?.startDay)&&ymd(v?.startDay)<=date&&date<=ymd(v?.endDay));
    if(!week||!week.weekOfSemester)return {error:'calendar',meta};
    const common={campus,building,weekOfSemester:String(week.weekOfSemester),weekday:String(new Date(time).getUTCDay()||7),
      startDateOfWeek:ymd(week.startDay),endDateOfWeek:ymd(week.endDay),size:'200',roomType:'-2',classroom:'-2',seatCode:'-2'};
    // Five two-period blocks describe a day. Commit only after every page is recognized.
    const result=new Map();
    async function block(start){
      let pages=1;
      for(let n=1;n<=pages;n++){
        const args=new URLSearchParams({...common,startUnit:String(start),endUnit:String(start+1),current:String(n)});
        const page=await get('detail?'+args);
        if(!Array.isArray(page?.records))throw 'page';
        pages=Math.max(1,Number(page.pages??1));
        if(!Number.isInteger(pages)||pages>30)throw 'page';
        for(const row of page.records){
          const name=clean(row?.classroom);
          if(!name)throw 'page';
          if(row.building&&clean(row.building)!==building)continue;
          const seat=+row.seat>0?String(row.seat):'';
          const hit=result.get(name)||{name,seat,slots:new Set()};
          hit.slots.add(start);hit.slots.add(start+1);result.set(name,hit);
        }
      }
    }
    try{await Promise.all([1,3,5,7,9].map(block))}catch(error){return {error:typeof error==='string'?error:'network',meta}}
    const records=Array.from(result.values()).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true})).map(r=>{
      const n=[...r.slots].sort((a,b)=>a-b);
      return [r.name,'第 '+n.filter(x=>x%2).map(x=>x+'–'+(x+1)).join('、')+' 节空闲',campus,r.seat,building,date,n.join(',')];
    });
    return {records,verifiedEmpty:records.length===0,meta};
  }
  try{
    if(kind==='room')return await rooms();
    if(!['jwgl-haust-edu-cn-s.haust.edu.cn','jwgl.haust.edu.cn'].includes(hostname)||!pathname.startsWith('/eams/'))return err('page');
    docs.forEach(check);
    const text=docs.map(content).join('\n');
    const info43=calendar(docs);
    const baseTerm=info43.semester||(/^[0-9]{1,10}$/.test(options?.semester)?options.semester:'');
    if(kind==='home'){
      const info=calendar(docs),week=info.week;
      const ok=week||/学生个人信息|学籍信息|学生选课|我的课表|个人课表|选课管理|培养方案|安全退出|学生主页|课表查询|我的成绩|成绩查询/.test(text)||
        docs.some(d=>d.querySelector('a[href*="courseTableForStd"],a[href*="stdExamTable"],a[href*="stdDetail"],a[href*="logout"],form[action*="logout"]'));
      if(!ok)return err(/统一身份认证|用户登录/.test(text)?'login':'page');
      const name=/(?:您好|学生姓名|姓名)[，,：: \t]*([\u3400-\u9fff·]{2,12})(?=[，,！!。\s]|$)/.exec(text)?.[1]||/([\u3400-\u9fff·]{2,12})\s*[（(]\s*\d{8,}\s*[)）]/.exec(text)?.[1];
      return {ready:true,meta:{...info,account:name||''}};
    }
    if(!['exam','schedule','grade'].includes(kind))return err('page');
    function project(d){
      if(kind==='grade'){
        // Ignore component scores and prefer final marks, even if the column order varies.
        const records=[];
        for(const t of d.querySelectorAll('table')){
          let ix;
          for(const row of t.rows){
            const v=Array.from(row.cells,c=>clean(c.textContent));
            const headers=v.map(c=>c.replace(/\s/g,''));
            const subject=headers.findIndex(x=>/^(课程名称|课程名|科目|课程)$/.test(x));
            if(subject>=0){
              const score=['最终成绩','总评成绩','总成绩','总评','百分制成绩','成绩','分数'].map(x=>headers.indexOf(x)).find(i=>i>=0);
              ix=score==null?null:[subject,score,headers.findIndex(x=>/^(课程)?学分$/.test(x)),headers.findIndex(x=>/^(绩点|课程绩点|学分绩点)$/.test(x)),headers.findIndex(x=>/学期/.test(x))];
              continue;
            }
            if(ix&&v[ix[0]]&&v[ix[1]]&&!/^(合计|平均|小计|总计)/.test(v[ix[0]]))records.push(ix.map(i=>v[i]||''));
          }
        }
        if(records.length)return {records};
        if(/暂无(?:相关)?成绩(?:记录|数据)?/.test(content(d)))return empty();
        return null;
      }
      if(kind==='exam'){
        for(const table of d.querySelectorAll('table')){
          let cols,invalid=false,records=[];
          for(const row of table.rows){
            const cells=Array.from(row.cells,c=>clean(c.textContent));
            const head=cells.map(c=>c.replace(/\s/g,''));
            const index=re=>head.findIndex(t=>re.test(t));
            const course=index(/^(课程名称|课程名|科目|课程|考试科目)$/);
            if(course!==-1&&index(/考试日期|考试时间|考试安排|考试批次|考场座位号/)!==-1){
              cols=[course,index(/^考试日期$|^日期$/),index(/考试安排|考试时间|考试时段|^时间$/),index(/考试地点|教室|考场名称|^考场$/),index(/座位/),index(/考试情况|状态/)];
              continue;
            }
            if(!cols||!cells.join('')||/^(?:暂无|无|没有)(?:考试)?(?:安排|记录|数据)/.test(cells.join('')))continue;
            const record=cols.map(i=>cells[i]||'');
            if(!record[0]||!record[1]&&!record[2]&&!record[5]){invalid=true;continue}
            records.push(record);
          }
          if(cols&&invalid)return err('page');
          if(cols&&records.length)return {records,meta:info43};
          if(cols&&/暂无数据|没有数据|无考试安排/.test(table.textContent))return empty();
        }
      }
      const res=JSON.parse(readCampus41(kind,d));
      if(res.records?.length){
        if(kind==='schedule')res.meta={term:res.records.find(r=>r[5])?.[5]||'',...info43,...calendar([d]),...(baseTerm?{semester:baseTerm}:{})};
        return res;
      }
      if(kind==='exam'&&/(?:暂无|没有)(?:相关|任何)?考试(?:安排|数据)?|无考试安排/.test(content(d)))return empty();
      if(kind==='schedule'&&/暂无(?:课表|课程安排)|无课程安排/.test(content(d)))return empty();
      return null;
    }
    for(const d of docs){const v=project(d);if(v)return v}
    if(kind==='grade'){
      // Keep siblings when the first link is a score summary without a table.
      const visited=new Set([location.href]),pending=[];
      const enqueue=(raw,from,priority)=>{
        let url;try{url=new URL(raw,from)}catch{return}
        if(url.origin!==origin||url.username||url.password||!/^\/eams\/[\w./!-]+\.action$/.test(url.pathname)||visited.has(url.href)||
           !/grade|score/i.test(url.pathname)||/register|edit|delete|update|submit|print|download|apply|save|import|export|modify|remove|cancel|write/i.test(url.pathname+url.search))return;
        visited.add(url.href);pending.push({url,priority});
      };
      function advertised(d){
        for(const a of d.querySelectorAll('a[href],iframe[src],frame[src],[data-url],[data-href],a[onclick],button[onclick]')){
          const published=[a.getAttribute('onclick'),a.getAttribute('href')].join(' ').match(/['"]((?:\/eams\/|\.?\/?)[\w./!-]+\.action(?:\?[^'" ]*)?)['"]/);
          const raw=a.getAttribute('data-url')||a.getAttribute('data-href')||published?.[1]||a.getAttribute('href')||a.getAttribute('src');
          if(!raw||!/成绩|历史|学业|总评/.test(a.textContent+' '+a.title)&&!/histor|person|student|std/i.test(raw))continue;
          enqueue(raw,d.baseURI||location.href,/history|历史|历年/i.test(raw+' '+a.textContent)?0:1);
        }
      }
      for(const d of docs)advertised(d);
      // EAMS often renders this menu only once the student opens the sidebar.
      if(!pending.length&&pathname==='/eams/homeExt.action'&&/学生主页|我的成绩|学生个人信息|安全退出/.test(text)){
        enqueue('/eams/teach/grade/course/person.action',origin,2);
      }
      for(let n=0;n<4&&pending.length;n++){
        pending.sort((a,b)=>a.priority-b.priority);
        const {url}=pending.shift();
        const d=await html(url);d.baseURI=url.href;
        const result=project(d);if(result)return result;
        advertised(d);
      }
      return err('page');
    }
    const course=kind==='schedule';
    const value=selector=>docs.map(d=>d.querySelector(selector)?.value).find(Boolean);
    const ids=value('input[name="ids"]')||/addInput\(form,\s*["']ids["'],\s*["'](\d+)["']\)/.exec(document.documentElement.outerHTML)?.[1];
    const term=baseTerm||value('#semesterCalendar_target')||value('[name="semester.id"]')||/(?:^|;\s*)semester\.id=(\d+)/.exec(document.cookie)?.[1];
    if(!/^\d+$/.test(term)||course&&!/^\d+$/.test(ids))return err('page');
    const path=course?'courseTableForStd!courseTable.action':'stdExamTable!examTable.action';
    const query=new URLSearchParams({ignoreHead:'1','semester.id':term,...(course?{'setting.kind':'std',startWeek:'',ids}:{})});
    const d=await html('/eams/'+path+'?'+query);
    const result=project(d)||err('page');
    if(course)result.meta={...info43,...result.meta,semester:term};
    return result;
  }catch(e){return err(typeof e==='string'?e:'network')}
}
