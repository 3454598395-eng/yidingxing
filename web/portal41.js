// Read-only projection of the currently open official page. The HAUST timetable
// adapter and table selectors derive from SundayCampus (MIT, see third_party).
// This file runs only in the separate, bridge-free website view on explicit tap.
function readCampus41(kind,source,detail){
  'use strict';
  const fail=code=>JSON.stringify({error:code});
  const clean=x=>String(x??'').replace(/\s+/g,' ').trim().slice(0,180);
  const text=(row,s)=>clean(row.querySelector(s)?.textContent);
  const capture=(doc)=>{
    let loc;
    try{loc=new URL(source ? location.href : doc.location.href)}catch{return fail('page')}
    const {hostname:host,pathname:path}=loc;
    if(loc.protocol!=='https:'||loc.port||loc.username||loc.password)return fail('page');
    if(!doc.body||[...doc.querySelectorAll('input[type=password]')].some(x=>!x.isConnected||x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden')||/重新登录|请先登录|尚未登录|登录已过期|访问过于频繁/.test(doc.body.innerText?.slice(0,600)))return fail('login');
    const cx=['mooc1-api.chaoxing.com','mooc1.chaoxing.com','mooc2-ans.chaoxing.com','i.chaoxing.com'].includes(host);
    const edu=['jwgl-haust-edu-cn-s.haust.edu.cn','jwgl.haust.edu.cn'].includes(host)&&path.startsWith('/eams/');
    const records=[];
    const put=(...a)=>{if(records.length<1001&&clean(a[0]))records.push(a.map(clean))};
    if(kind==='course'&&cx){
      if(path==='/mycourse/backclazzdata'){
        let json;try{json=JSON.parse(doc.querySelector('pre')?.textContent||doc.body.textContent)}catch{return fail('page')}
        if(!Array.isArray(json?.channelList)||json.success===false)return fail('login');
        for(const ch of json.channelList){
          if(String(ch?.cataid)!=='100000002'||!Array.isArray(ch.content?.course?.data))continue;
          for(const x of ch.content.course.data)put(x?.name||x?.courseName||x?.fullCourseName,x?.teacherfactor||x?.teacherName,ch.content?.clazz?.data?.[0]?.name);
        }
      }else{
        for(const item of doc.querySelectorAll('.course-list .course,.courseItem,.course-list li,.course-list .courseItem,.course-cover,.course-list-item')){
          put(text(item,'.course-name,.courseName,.course-title,h3,.title'),text(item,'.teacher,.teacherName'),text(item,'.class-name'));
        }
      }
    }else if((kind==='work'||kind==='cxexam')&&cx&&/^\/(work|exam-ans|mooc-ans|exam|mycourse|visit)\//.test(path)){
      const work=kind==='work';
      for(const item of doc.querySelectorAll(work?'ul.nav > li,.work-list > li,.work-list .work-item':'ul.ks_list > li,table.dataTable tr.dataTr')){
        if(item.matches('.loading,.loadmore,.placeholder,.empty,.no-data,.nodata,.zw_box,.empty-box'))continue;
        if(item.tagName==='TR'){
          const c=[...item.cells].map(x=>clean(x.textContent));
          put(c[1],'',c[5]||c[4],c[2]);continue;
        }
        const o=item.querySelector('[role=option]')||item;
        const title=text(o,work?'p,.tit,h3': 'dl > dt,.tit,h3');
        if(!title||/^(暂无|没有|无相关)/.test(title))continue;
        put(title,item.getAttribute('data-course-name')||text(o,'.course-name,.courseName')||(work?text(o,'span:nth-of-type(2)'):''),
          text(o,'span.status,span[class*=status],.ks_state,.status')||(work?text(o,'span'):''),
          text(o,work?'.fr,.time': 'dl > dd,.fr,.time'));
      }
    }else if((kind==='exam'||kind==='grade'||kind==='schedule')&&edu||kind==='room'&&host==='idle-classroom.haust.edu.cn'&&path.startsWith('/h5')){
      if(kind==='schedule'){
        const original=readTable(doc);
        if(original.login||original.busy)return fail('login');
        if(original.recognized){
          for(const c of original.courses){
            if(!c.slots.length)put(c.name,'待定','',c.teacher,'',original.term);
            for(const s of c.slots)put(c.name,'周'+'一二三四五六日'[s.weekday-1]+' 第'+s.periods.join('、')+'节',s.room,c.teacher,s.weeks,original.term);
          }
          for(const c of original.arrangements)put(c.title,c.timeText||'待定',c.timing.room,c.teacher,c.timing.weeks,original.term);
        }
      }
      if(!records.length)for(const table of doc.querySelectorAll('table')){
        let headers=[];
        for(const row of table.rows){
          const cells=[...row.cells].map(c=>clean(c.textContent));
          if(!headers.length){
            if(cells.some(v=>/^(课程名称|课程名|科目|课程|教室名称|教室号|教室)$/.test(v)))headers=cells;
            continue;
          }
          if(cells.length!==headers.length)continue;
          const val=pattern=>cells[headers.findIndex(v=>pattern.test(v))]||'';
          const name=val(/^(课程名称|课程名|科目|课程)$/);
          if(kind==='exam'&&headers.some(v=>/^考试(时间|日期|安排|批次)$/.test(v)))
            put(name,val(/考试日期|^日期$/),val(/考试安排|考试时间|^时间$/),val(/考试地点|教室|^考场$/),val(/座位/),val(/考试情况|状态/));
          if(kind==='grade'&&headers.some(v=>/^(总评成绩|最终成绩|成绩|总成绩|分数|百分制成绩|总评)$/.test(v)))
            put(name,val(/^(总评成绩|最终成绩|成绩|总成绩|分数|百分制成绩|总评)$/),val(/^学分$/),val(/^(绩点|学分绩点)$/),val(/学期/));
          if(kind==='schedule'&&headers.some(v=>/上课时间|星期|节次|^时间$/.test(v)))
            put(name,[val(/星期/),val(/上课时间|节次|^时间$/)].filter(Boolean).join(' '),val(/地点|教室/),val(/教师/),val(/周次|起止周/),val(/学期/));
          if(kind==='room')put(val(/^(教室名称|教室号|教室)$/),val(/空闲|节次|时间/),val(/教学楼|校区|地点/),val(/容量|座位/));
        }
      }
      if(kind==='room'&&!records.length)for(const row of doc.querySelectorAll('.room-item,.classroom-item,.room-list li')){
        put(text(row,'.name,.room-name,.title'),text(row,'.free,.time,.periods'),text(row,'.building'),text(row,'.capacity'));
      }
    }else return fail('page');
    if(!records.length)return fail('empty');
    if(records.length>1000)return fail('limit');
    const result=JSON.stringify({records});return result.length<=180000?result:fail('limit');
  };
  // Only same-origin, visible frames may hold the table displayed by EAMS.
  try{
    if(source)return detail?readTable(source):capture(source);
    const result=capture(document);
    if(!JSON.parse(result).error||JSON.parse(result).error==='login')return result;
    for(const frame of document.querySelectorAll('iframe,frame')){
      try{
        if(!frame.contentDocument||!frame.getClientRects().length)continue;
        const value=capture(frame.contentDocument);
        if(!JSON.parse(value).error)return value;
      }catch{}
    }
    return result;
  }catch{return fail('page')}
  function readTable(document){
    const normalize = value => (value || "").replace(/\s+/g, " ").trim();
    const body = document.body?.innerText || document.body?.textContent || "";
    const login = /请(?:先|重新)登录|登录已(?:失效|过期)/.test(body) ||
        [...document.querySelectorAll('input[type=password]')].some(x=>!x.isConnected||x.getClientRects().length&&getComputedStyle(x).visibility!=='hidden');
    const busy = /请不要过快点击|访问过于频繁/.test(body);
    const term = (body.match(/20\d\d\s*[-—至/]\s*20\d\d\s*学年度?\s*第?\s*[\d一二]\s*学期/)?.[0] || "").replace(/\s+/g, "");
    const table = [...document.querySelectorAll("table")].find(table => {
        const heads = [...(table.rows[0]?.cells || [])].map(cell => normalize(cell.textContent));
        return heads.includes("任课教师") && heads.includes("学分");
    });
    const courses = [];
    const arrangements = [];
    let active = null;
    let inherited = "";
    let invalid = false;
    const weekdayNumber = value => /^[1-7]$/.test(value) ? Number(value) :
        (value === "天" ? 7 : (value ? "一二三四五六日".indexOf(value) + 1 : 0));
    const periodNumbers = text => {
        const periods = [];
        for (const token of text.normalize("NFKC").replace(/[第节\[\]()【】]/g, " ").trim()
            .replace(/\s*([-~～—–至])\s*/g, "$1").split(/[,，、\s]+/)) {
            const range = /^(\d+)(?:[-~～—–至](\d+))?$/.exec(token);
            if (!range) continue;
            const start = Number(range[1]);
            const end = Number(range[2] || range[1]);
            if (start >= 1 && start <= end && end <= 20)
                for (let i = start; i <= end; i++) periods.push(i);
        }
        return [...new Set(periods)].sort((a, b) => a - b);
    };
    const weeksInText = text => {
        const weeks = [...text.normalize("NFKC").matchAll(/(?:第\s*)?(?:[单双]\s*)?\d+(?:\s*[-~～—–至,，、]\s*\d+)*\s*周(?:\s*[(\[（【]?[单双](?:周)?[)\]）】]?)?/g)];
        return weeks.at(-1)?.[0].trim() || "";
    };
    const weekCell = text => {
        const value = text.normalize("NFKC");
        if (/^(?:全周|每周)$/.test(value)) return true;
        const shape = /^(?:第\s*)?(?:[单双]\s*)?\d+(?:(?:\s*[-~～—–至,，、]\s*|\s+)\d+)*\s*周?\s*(?:[[(【（]?[单双]周?[\])】）]?)?$/;
        return shape.test(value) && [...value.matchAll(/\d+/g)].every(match => {
            const number = Number(match[0]);
            return number >= 1 && number <= 53;
        });
    };
    const when = cell => {
        const source = (cell || "").normalize("NFKC");
        const pattern = /(?:星期|周)([一二三四五六日天1-7])(?:\s*[[(【]([\d\s,、~～—–至-]+)\s*节?\s*[\])】]|[\s,、:]*第?\s*([\d\s,、~～—–至-]+)\s*节|[\s,、:]+(\d+(?:\s*[-~～—–至,、]\s*\d+)+)(?![\d\s]*周))/g;
        let cursor = 0;
        let weeks = "";
        const slots = [];
        for (const match of source.matchAll(pattern)) {
            const weekday = weekdayNumber(match[1]);
            const periods = periodNumbers(match[2] || match[3] || match[4]);
            weeks = weeksInText(source.slice(cursor, match.index)) || weeks;
            if (weekday && periods.length) slots.push({weekday, periods, weeks});
            cursor = match.index + match[0].length;
        }
        return slots;
    };
    const addSlots = cells => {
        for (let i = 0; i < cells.length; i++) {
            const cell = cells[i];
            const timings = when(cell);
            if (timings.length) {
                const next = cells[i + 1] || "";
                const nextIsWeek = weekCell(next) && (next.includes("周") || when(cells[i + 2]).length > 0);
                const room = next && !nextIsWeek && !when(next).length ? next : "";
                for (const timing of timings) {
                    if (timing.weeks) inherited = timing.weeks;
                    active.slots.push({...timing, room, weeks: inherited});
                }
                if (room) i += 1;
            } else if (weekCell(cell) && when(cells[i + 1]).length) {
                inherited = cell;
            }
        }
    };
    for (const row of [...(table?.rows || [])]) {
        const cells = [...row.cells].map(cell => normalize(cell.textContent));
        const heading = cells.join(" ");
        if (heading.includes("任课教师") || (heading.includes("周次") && heading.includes("节次"))) continue;
        if (cells.length >= 12 && /^\d+$/.test(cells[0])) {
            const code = /^\[([^\]]+)\]/.exec(cells[1]);
            const name = (code ? cells[1].slice(code[0].length) : cells[1]).trim();
            if (!name) { invalid = true; continue; }
            active = {index: cells[0], code: code?.[1] || "", name, teacher: cells[2], slots: []};
            inherited = cells[7] || "";
            courses.push(active);
            addSlots(cells.slice(11));
        } else if (cells.length >= 12 && cells.some(Boolean)) {
            invalid = true;
        } else if (active) {
            addSlots(cells);
        }
    }
    const recognized = Boolean(table && !invalid &&
        (courses.length || table.rows.length === 1 || /暂无(?:课表|课程|数据)|无课程安排/.test(table.textContent)));
    const tables = [...document.querySelectorAll("table")];
    const findExtra = (groups, excluded) => {
        for (const words of groups) {
            for (const candidate of tables) {
                if (candidate === table || candidate === excluded) continue;
                const header = [...candidate.rows].slice(0, 3).findIndex(row => {
                    const cells = [...row.cells].map(cell => normalize(cell.textContent));
                    return cells.length > 1 && words.every(word => cells.some(cell => cell.includes(word)));
                });
                if (header >= 0) return { candidate, header };
            }
        }
        return null;
    };
    const lab = findExtra([["实验项目", "实验地点"], ["实验项目", "实验室"], ["实验名称", "实验地点"],
        ["实验名称", "实验室"], ["实验项目", "时间"], ["实验项目", "周次"], ["实验课程", "实验项目"]]);
    const practice = findExtra([["课程代码", "起止周", "备注"], ["实践", "起止周"],
        ["课程名称", "起止周", "指导教师"]], lab?.candidate);
    const appendExtras = (found, kind) => {
        if (!found) return;
        const grid = [];
        [...found.candidate.rows].forEach((row, r) => {
            grid[r] ||= [];
            let c = 0;
            for (const cell of row.cells) {
                while (grid[r][c] !== undefined) c++;
                const value = normalize(cell.textContent);
                const rows = cell.rowSpan || found.candidate.rows.length - r;
                for (let rr = r; rr < Math.min(r + rows, found.candidate.rows.length); rr++) {
                    grid[rr] ||= [];
                    for (let cc = c; cc < c + cell.colSpan; cc++) grid[rr][cc] = value;
                }
                c += cell.colSpan;
            }
        });
        const headers = grid[found.header];
        const seen = new Set();
        for (const [index, values] of grid.slice(found.header + 1).entries()) {
            if (!values?.some(Boolean) || headers.filter((h, i) => h && h === values[i]).length >= 2 ||
                /^(?:暂无|没有|无)(?:相关|任何)?(?:数据|记录|安排|实验|实践)/.test(values.join(""))) continue;
            const fields = new Map();
            headers.forEach((header, i) => {
                const value = values[i];
                if (!header || !value) return;
                const previous = fields.get(header);
                if (!previous || previous !== value) fields.set(header, previous ? `${previous} ${value}` : value);
            });
            const field = (...patterns) => {
                for (const pattern of patterns) for (const [label, value] of fields) if (pattern.test(label)) return value;
                return "";
            };
            const name = field(/^课程名称$/, /^实验课程$/, /^所属课程$/, /课程名|实践名称/).replace(/^\[[^\]]+\]\s*/, "");
            const project = field(/^实验项目$/, /^实验名称$/, /^项目名称$/, /项目/);
            if (!name && !project) continue;
            const title = project && name && !project.includes(name) ? `${name} · ${project}` : project || name;
            const teacher = field(/^指导教师$/, /^实验教师$/, /^任课教师$/, /教师/);
            const room = field(/^实验地点$/, /^实验室$/, /^上课地点$/, /^地点$/, /^教室$/, /地点|实验室|教室/);
            const weeks = field(/^周次$/, /^实验周次$/, /^起止周$/, /周次|起止周/);
            const time = field(/^实验时间$/, /^上课时间$/, /^排课时间$/, /^时间$/, /时间|安排/);
            const day = field(/^星期$/, /星期/);
            const period = field(/^节次$/, /节次/);
            const batch = field(/^批号$/, /^实验批次$/, /^批次$/, /^组号$/);
            const note = field(/^备注$/, /^说明$/, /备注|说明/);
            const effectiveWeeks = weeks || weeksInText(time);
            const timeText = time || [weeks, day, period].filter(Boolean).join(" ");
            const slots = [];
            const append = (timing, weeks) => {
                if (!timing?.weekday || !timing.periods.length) return;
                const slot = {...timing, weeks, room};
                if (!slots.some(other => JSON.stringify(other) === JSON.stringify(slot))) slots.push(slot);
            };
            append({weekday: weekdayNumber(day.replace(/^(?:星期|周)/, "").trim()), periods: periodNumbers(period)}, effectiveWeeks);
            for (const value of time ? [time] : fields.values()) {
                for (const part of value.split(/[;；\n]+/)) {
                    for (const timing of when(part)) append(timing, timing.weeks || weeksInText(part) || effectiveWeeks);
                }
            }
            const id = `${kind}-${index + 1}`;
            const key = JSON.stringify([title, teacher, room, effectiveWeeks, timeText, batch, note, slots]);
            if (seen.has(key)) continue;
            seen.add(key);
            if (slots.length) {
                courses.push({index: id, code: field(/^课程序号$/, /^课程代码$/), name: title, teacher, kind, slots});
            } else {
                arrangements.push({id, kind, title, teacher, batch, note, timeText,
                    timing: {weeks: effectiveWeeks, weekday: 0, periods: [], room}});
            }
        }
    };
    appendExtras(lab, "lab");
    appendExtras(practice, "practice");
    return {login,busy,recognized,term,courses,arrangements};
  }
}
