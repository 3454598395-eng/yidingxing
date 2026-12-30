// Read-only Chaoxing projections. Based on SundayCampus StudyController (MIT).
// progressTargets live only in the native request and are removed before delivery.
async function chaoxing42(kind,options){
  const {hostname:host,pathname:path}=location;
  const clean=v=>String(v??'').replace(/\s+/g,' ').trim().slice(0,180);
  const body=document.body?.innerText||document.body?.textContent||'';
  const login=/登录学习通|学习通登录|超星通行证|请先登录|请重新登录|未登录|登录已?过期|尚未登录/;
  const wrong={error:'page'},expired={error:'login'},empty={records:[],verifiedEmpty:true};
  if(!host.endsWith('.chaoxing.com'))return wrong;
  if(login.test(body.slice(0,600)))return expired;
  if(/操作频繁|访问受限|访问过于频繁/.test(body.slice(0,300)))return {error:'busy'};
  if(kind==='home'&&host==='i.chaoxing.com'&&!/\/login/.test(path))return {ready:true};
  // Only local course identifiers, academic labels and event identifiers survive.
  const ref=(id,group)=>[id,group].every(v=>/^\d{1,18}$/.test(v||''))?'c'+id+'.'+group:'';
  const term=v=>clean(v).match(/20\d\d\s*[-/—]\s*20\d\d(?:学年)?\s*[-/]?\s*第?[12一二](?:学期)?|20\d\d年?[春秋](?:季)?(?:学期)?/)?.[0]||'';
  function counts(done,total){
    if(![done,total].every(x=>/^\d{1,7}$/.test(String(x??'')))||+done>+total)return null;
    return [+total?Math.round(100*done/total)+'%':'',String(+done),String(+total)];
  }
  if(kind==='progress'){
    if(host!=='stat2-ans.chaoxing.com'||path!=='/study-data/index')return wrong;
    const m=/(?:已完成|任务点完成数)\s*[：:]?\s*(\d+)\s*(?:个)?\s*[/／]\s*(\d+)/.exec(body);
    if(m&&counts(m[1],m[2]))return {records:[counts(m[1],m[2])]};
    const q=new URLSearchParams(location.search);
    const pEnc=document.querySelector('#pEnc,input[name="pEnc"]')?.value||
        /\bpEnc\s*[:=]\s*['"]([^'"]+)['"]/.exec(document.documentElement.innerHTML)?.[1]||options?.pEnc;
    if(!pEnc||pEnc.length>4096||!q.get('courseid')||!q.get('clazzid'))return wrong;
    const params=new URLSearchParams({courseid:q.get('courseid'),clazzid:q.get('clazzid'),cpi:q.get('cpi')||'',ut:'s',pEnc});
    const response=await fetch('/stat2/study-data/job?'+params,{headers:{Accept:'application/json'},credentials:'same-origin',mode:'same-origin',redirect:'manual',cache:'no-store'});
    if(response.type==='opaqueredirect'||response.status===401)return expired;
    if([403,429].includes(response.status))return {error:'busy'};
    if(!response.ok)return {error:'network'};
    const text=await response.text();
    if(login.test(text.slice(0,500)))return expired;
    let data;try{data=JSON.parse(text)}catch{return wrong}
    if(/频繁|访问受限/.test(data?.msg||data?.message))return {error:'busy'};
    const value=data?.status&&counts(data.data?.job,data.data?.publishJobNum);
    return value?{records:[value]}:wrong;
  }
  if(kind==='course'&&host==='mooc1-api.chaoxing.com'&&path==='/mycourse/backclazzdata'){
    let raw;try{raw=JSON.parse(document.querySelector('pre')?.textContent||document.body.textContent)}catch{return wrong}
    if(raw?.success===false||raw?.result===false)return expired;
    if(!Array.isArray(raw?.channelList))return wrong;
    const seen=new Set(),records=[],progressTargets=[];
    let expected=0;
    for(const channel of raw.channelList){
      if(String(channel?.cataid)!=='100000002')continue;
      expected++;
      const data=channel.content,room=data?.clazz?.data?.[0],clazzid=String(room?.id??data?.clazzId??data?.id??channel.key??'');
      if(!Array.isArray(data?.course?.data))continue;
      for(const item of data.course.data){
        const courseid=String(item?.id??item?.courseId??''),name=clean(item?.name||item?.courseName||item?.fullCourseName);
        if(!name)continue;
        const teacher=clean(item.teacherfactor||item.teacherName),group=clean(room?.name||data.clazzName||data.name);
        const key=JSON.stringify([courseid,clazzid,name,teacher,group]);
        if(seen.has(key))continue;
        seen.add(key);
        const direct=counts(item.job??data.job,item.publishJobNum??data.publishJobNum);
        const index=records.length;
        const identity=ref(courseid,clazzid);
        const semester=term([room?.semesterName,data.semesterName,item.semesterName,item.termName,group,name].join(' '));
        records.push([name,teacher,group,...(direct||['','','']),'',identity,semester]);
        if(!/^\d+$/.test(courseid)||!/^\d+$/.test(clazzid)||direct)continue;
        const q=new URLSearchParams({courseid,clazzid,cpi:clean(data.cpi??room?.cpi??item.cpi),ut:'s'});
        const signed=data.enc??room?.enc??item.enc;
        if(signed)q.set('stuenc',String(signed));
        const url='https://stat2-ans.chaoxing.com/study-data/index?'+q;
        if(url.length<2048&&(!options?.progress||options.progress===(identity||name))&&progressTargets.length<8){
          const proof=String(data.pEnc??room?.pEnc??item.pEnc??'');
          progressTargets.push({index,url,pEnc:proof.length<=4096?proof:''});
        }
      }
    }
    if(!records.length)return expected?wrong:empty;
    const owner=clean(raw.uid||raw.userId||raw.userid);
    return {records,progressTargets,meta:/^\d{1,20}$/.test(owner)?{account:owner}:{}};
  }
  const table=kind==='cxtable',work=kind==='work';
  if(!['work','cxexam','cxtable'].includes(kind)||!['mooc1-api.chaoxing.com','mooc1.chaoxing.com'].includes(host)||
    !(work?/^\/work\//:/^\/(?:exam-ans|exam)\//).test(path))return wrong;
  const page=document.querySelector(table?'table.dataTable':work?'ul.nav,.work-list':'ul.ks_list');
  const rows=page?[...page.querySelectorAll(table?'tr.dataTr':':scope > li,:scope > .work-item')]:[];
  const records=[],none=/(?:暂无|没有|无)(?:相关|待交|未完成|进行中|任何|待提交)?(?:作业|考试|记录|数据)|当前无考试|空空如也/;
  const get=(row,s)=>clean(row.querySelector(s)?.textContent);
  for(const row of rows){
    if(row.matches('.loading,.loadmore,.placeholder,.empty,.no-data,.nodata,.zw_box,.empty-box')||!clean(row.textContent))continue;
    const node=row.querySelector('[role=option]')||row;
    const c=table?Array.from(row.cells,x=>clean(x.textContent)):[];
    const title=table?c[1]:get(node,work?'p,.tit,h3':'dl > dt,.tit,h3');
    if(!title||none.test(title))continue;
    const attr=(...names)=>{
      for(const el of [row,node,row.querySelector('a[href]')].filter(Boolean)){
        for(const key of names){const v=el.getAttribute(key);if(v)return clean(v)}
      }return '';
    };
    const params=new URLSearchParams((row.querySelector('a[href]')?.getAttribute('href')||'').split('?')[1]||'');
    const id=ref(attr('data-course-id','data-courseid','courseid')||params.get('courseid')||params.get('courseId'),attr('data-clazz-id','data-clazzid','data-class-id','clazzid')||params.get('clazzid')||params.get('clazzId')||params.get('classId')||params.get('classid'));
    const event=attr('data-work-id','data-exam-id','data-workid','data-examid')||params.get('workId')||params.get('examId');
    const course=attr('data-course-name','data-coursename')||clean(node.querySelector('.course-name,.courseName,span:nth-of-type(2)')?.getAttribute('title'))||get(node,'.course-name,.courseName')||(work?get(node,'span:nth-of-type(2)'):'');
    let state=table?c[5]||c[4]||'':get(node,'span.status,span[class*=status],.ks_state,.status')||(work?get(node,'span'):'');
    let when=table?c[2]||'':get(node,work?'.fr,.time':'dl > dd,.fr,.time');
    if(!/已提交|已完成|待批阅|已批阅|已互评/.test(state)&&(/已过期|已截止|已结束|超时|逾期|无法提交|不能提交/.test(state+' '+when+' '+c[4])||
      /expired|overdue|timeout/.test(row.className)||(!work&&row.querySelector('.ks_pic img')?.getAttribute('src')?.includes('ks_02'))))state='已截止';
    const dated=attr('data-deadline','data-end-time','data-endtime')||clean(node.querySelector('time[datetime]')?.getAttribute('datetime'));
    if(/^\d{10}(?:\d{3})?$/.test(dated)){
      const instant=+dated*(dated.length===10?1000:1);
      if(instant>=Date.UTC(2000,0)&&instant<Date.UTC(2100,0))when=new Date(instant+28800000).toISOString().slice(0,16).replace('T',' ');
    }else if(/^20\d\d[-/.年]/.test(dated))when=dated;
    if(/剩余|还剩|距截止/.test(when)&&!/\d[-./月]\d/.test(when)){
      const mins=(Number(when.match(/(\d+)\s*天/)?.[1]||0)*24+Number(when.match(/(\d+)\s*(?:小时|时)/)?.[1]||0))*60+Number(when.match(/(\d+)\s*分/)?.[1]||0);
      if(mins>0&&mins<5256000)when='约 '+new Date(Date.now()+28800000+mins*60000).toISOString().slice(0,16).replace('T',' ');
    }
    if(!work&&attr('data-deadline','data-end-time','data-endtime')&&/^20\d\d[-/.年]/.test(when))when='截止 '+when;
    records.push([title,course,state,when,id,term(attr('data-semester','data-term')),/^\d{1,18}$/.test(event)?event:'']);
  }
  if(records.length)return {records};
  if(none.test(body)||table&&page?.querySelector('th')&&!rows.length&&!page.querySelector('.loading'))return empty;
  return wrong;
}
