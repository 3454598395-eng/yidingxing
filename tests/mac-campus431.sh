#!/bin/bash
# Drive the Mac app's nonpersistent --smoke WKWebView using only inline samples.
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
tmp=$(mktemp -d "$PWD/build/mac431.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
cp index.html "$tmp/"
python3 - "$tmp" <<'PY'
from pathlib import Path
import sys
s=Path('mac/Main.swift').read_text()
assert 'if test { config.websiteDataStore = .nonPersistent() }' in s
start=s.index('        const restorePick=Scenes30.pick;')
end=s.index('        """',start)
s=s[:start]+r"""        const get=q=>document.querySelector(q);
        const all=q=>[...document.querySelectorAll(q)];
        const assert=(v,msg)=>{if(!v)throw Error(msg)};
        const pause=n=>new Promise(r=>setTimeout(r,n));
        const until=async fn=>{for(let n=0;n<100&&!fn();n++)await pause(30);assert(fn(),'timeout '+fn)};
        const add=async(k,t)=>{
          Campus41.paste(k);get('#cpRaw41').value=t;
          get('#overlay .primary').click();assert(get('.cpPreview'),'preview '+k);
          await Campus41.confirmRows();await until(()=>!get('.cpPreview'));
        };
        const scope=s=>all('.scopes43 button').find(b=>b.innerText.includes(s)).click();
        const change=async(label,text)=>{
          const card=all('.courseCard431').find(el=>el.innerText.includes(label));
          const b=[...card.querySelectorAll('.termAction431')].find(el=>el.innerText===text);
          assert(b,'button '+text);b.click();await until(()=>!b.isConnected);
        };
        const contents=()=>get('#cpList41').innerText;
        Date.now=()=>Date.parse('2026-12-30T12:00:00+08:00');
        render('教务');
        await add('exam','期末一,2026-12-30,08:00-10:00,B301,22\\n期末二,2026-12-30,12:00-13:00,B301,23\\n期末三,2026-12-31,15:00-16:00,D302,12');
        assert(get('.state-live').innerText.includes('期末二'),'live');
        assert(get('.state-next').innerText.includes('期末三'),'future');
        const ended=get('.archived431');assert(ended.innerText.includes('期末一'),'archive');
        assert(getComputedStyle(ended).backgroundColor!==getComputedStyle(get('.state-next')).backgroundColor,'background');
        ended.click();assert(get('.details42').innerText.includes('B301'),'retained exam');dismiss();
        render('学习通');
        await add('course','流行病学,甲老师,医学班,60%,6,10\\n流行病学,乙老师,选修班,30%,3,10');
        scope('未确定学期');
        await change('医学班','加入本学期');await change('选修班','暂不加入');
        scope('本学期');assert(contents().includes('医学班')&&!contents().includes('选修班'),'wrong class');
        await change('医学班','移出本学期');scope('已移出');
        assert(all('.courseCard431').length===2,'removed');
        await change('医学班','加回本学期');scope('本学期');
        assert(contents().includes('60%')&&!contents().includes('选修班'),'restored');
        return 'PASS native Mac WKWebView upcoming, ongoing, dimmed and accessible history, course opt-in, defer, remove and restore, duplicate-name separation and retained progress';
"""+s[end:]
(Path(sys.argv[1])/'Main.swift').write_text(s)
PY
xcrun swiftc -parse-as-library -swift-version 5 -target arm64-apple-macos13.0 "$tmp/Main.swift" ios/Portal.swift ios/Archive.swift -o "$tmp/app"
"$tmp/app" --smoke
