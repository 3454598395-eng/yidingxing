"""Use isolated builds and inert official-page fixtures. Never contact a portal."""
from pathlib import Path
import json,sys,subprocess,shutil
t=Path(sys.argv[1]).resolve()
assert Path('build').resolve() in t.parents
data=json.loads(subprocess.check_output(['node','tests/fixtures42.cjs']))
data['pages']['exam']='<p>查当前学期考试</p>' # exercise the native form handoff
# Exercise a missing week on the school homepage and a valid week from rooms.
from datetime import datetime,timezone,timedelta
today=datetime.now(timezone(timedelta(hours=8))).date()
mon=today-timedelta(days=today.weekday())
data['pages']['home']=data['pages']['home'].replace('第 12 教学周','')
data['payload']['/api/idleclassroom/week/开元校区']=[dict(weekOfSemester=19,startDay=mon.isoformat(),endDay=(mon+timedelta(days=6)).isoformat())]
# The course table remains usable even with an empty exam page form.
table='/eams/courseTableForStd!courseTable.action'
data['payload'][table]=data['payload'][table].replace('2026-2027学年 1 学期','本学期').replace('1-16周','1-19周')
config=json.loads(Path('web/Campus41.json').read_text())
pages={k:'<!doctype html><meta charset="utf-8"><body>'+v+'</body>' for k,v in data['pages'].items()}
fixture=json.dumps(data['payload'],ensure_ascii=False)
# Both WebKit's isolated world and WebView run the production collector, with
# only the transport stubbed in this disposable test copy.
config['collector']=config['collector'].replace("  'use strict';", """  'use strict';
  const fetch=async u=>{
    const map="""+fixture+""";
    const key=decodeURI(new URL(u,location.href).pathname);
    if(!(key in map))throw Error('Unexpected request');
    const o=map[key];
    return {ok:true,status:200,text:async()=>typeof o==='string'?o:JSON.stringify(o)};
  };""",1)
shutil.copy('index.html',t)
if sys.argv[2]=='android':
    for d in ['android','tools','third_party/ocr41']:
        shutil.copytree(d,t/d)
    (t/'web').mkdir()
    (t/'web/Campus41.json').write_text(json.dumps(config,ensure_ascii=False))
    manifest=t/'android/AndroidManifest.xml'
    for f in [manifest,*list((t/'android/src').glob('*.java'))]:
        s=f.read_text().replace('app.weber.ydx.preview','app.weber.ydx.campusfixture')
        if f==manifest:
            s=s.replace('<application ','<application android:testOnly="true" ').replace('android.permission.INTERNET','app.weber.ydx.campusfixture.NO_NETWORK')
        if f.name=='CampusSession42.java':
            assert s.count('web.loadUrl(url)')==2
            s=s.replace('web.loadUrl(url)','fixture(url)')
            transport='''        boolean fixtureLanding;
        void fixture(String url){
            if(!fixtureLanding&&(step.equals("home")||step.equals("course"))){
                fixtureLanding=true;
                String entry=school?"https://cas.haust.edu.cn/cas/login":"https://passport2.chaoxing.com/login";
                web.loadDataWithBaseURL(entry,"<p>模拟认证返回中</p><input type=password disabled>","text/html","UTF-8",entry);
                timer.postDelayed(()->{if(current==this)fixture(url);},3500);
                return;
            }
            String html;
            switch(step){
'''+''.join('                case "' + k + '":html='+json.dumps(v,ensure_ascii=False)+';break;\n' for k,v in pages.items())+'''
                default: finish("page");return;
            }
            web.loadDataWithBaseURL(url,html,"text/html","UTF-8",url);
        }
'''
            s=s.replace('        void load(String target)',transport+'        void load(String target)')
        f.write_text(s)
    build=t/'tools/android.sh'
    build.write_text(build.read_text().replace('app/weber/ydx/preview','app/weber/ydx/campusfixture'))
    sys.exit()
assert sys.argv[2]=='mac'
(t/'Campus41.json').write_text(json.dumps(config,ensure_ascii=False))
(t/'pages.json').write_text(json.dumps(pages,ensure_ascii=False))
s=Path('ios/Portal.swift').read_text()
original='view.load(URLRequest(url:url,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:35))'
assert s.count(original)==1
s=s.replace(original,'''let data=try! Data(contentsOf:Bundle.main.url(forResource:"pages",withExtension:"json")!)
        let pages=try! JSONDecoder().decode([String:String].self,from:data)
        guard let page=pages[step] else{return complete("page")}
        view.loadHTMLString(page,baseURL:url)''')
a=s.index('        if Self.stores[account]==nil')
b=s.index('        cfg.preferences',a)
s=s[:a]+'        cfg.websiteDataStore = .nonPersistent()\n'+s[b:]
s=s.replace('var value=input','var value=input;print("read",step,(input["records"] as? [[String]])?.count ?? 0,input["error"] ?? "ok")')
(t/'Portal.swift').write_text(s)
s=Path('mac/Main.swift').read_text()
before=s.index('        const restorePick=Scenes30.pick;')
end=s.index('        """',before)
s=s[:before]+'''        const read=k=>new Promise(r=>{let v=db.transaction('data').objectStore('data').get('campus41-'+k);v.onsuccess=()=>r(v.result)});
        const check=(v,k)=>{if(!v)throw Error(k)};
        render('教务');
        await Campus41.run('教务','sync',true);
        for (const [kind,want] of [['exam','合成考试'],['schedule','病理学'],['grade','药理学'],['room','公教 103']]){
          const v=await read(kind);
          check(v?.rows[0][0]===want,kind+' '+document.querySelector('#campus42').innerText);
        }
        check(document.querySelector('.pickWeek43 select')?.value==='19'&&document.querySelectorAll('.weekday43').length===5,'calendar via rooms');
        render('学习通');
        await Campus41.run('学习通','sync',true);
        const a=await read('work'),b=await read('course'),c=await read('cxexam');
        check(a?.rows[0][0]==='合成作业'&&c?.rows[0][0]==='随堂测验','task or exam');
        check(b?.rows[0][3]==='60%'&&b.rows[1][3]==='0%','progress');
        check(!JSON.stringify([a,b,c]).includes('fixture-'),'projection');
        check(b.rows[0][7]==='c10.38','progress preserved course identity');
        await Campus41.run('学习通','sync',true,0);
        const again=await read('course');
        check(again.rows[0][3]==='60%'&&!again.rows[0][6],'fresh targeted progress by class');
        check(document.querySelectorAll('#cpList41 .task42').length===1,'current task only');
        Campus41.change('scope','all');
        check(document.querySelectorAll('#cpList41 .task42').length===2,'merged tasks');
        Campus41.enter('room');check(document.querySelector('.room42')?.innerText.includes('公教 103'),'room');
        return 'PASS native Mac WKWebView, both sequences, all seven local records, exam fallback, progress, combined tasks and room cache, week 19 via room calendar and per-class refresh (synthetic pages)';
'''+s[end:]
(t/'Main.swift').write_text(s)

