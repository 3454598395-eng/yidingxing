#!/usr/bin/env bash
# One local iPhone test. Do not launch against any installed user application.
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
shots="${CAMPUS_431_SHOTS:-$root/build/campus431-shots}"
mkdir -p "$root/build" "$shots"
tmp=$(mktemp -d "$root/build/ios431.XXXXXX")
mkdir "$tmp/Smoke"
cp -R ios index.html web/Campus41.json tests/ios/project.yml "$tmp/"
cp tests/ios/Campus431.swift "$tmp/Smoke/"
cd "$tmp"
# Inject only local text fixtures into the disposable copy. The actual
# paste menu, preview, save, grouping, reload and rendering code run unmodified.
# No clipboard, account, real school or network endpoint is used.
python3 - <<'PY'
from pathlib import Path
import hashlib
page=Path('index.html')
data=page.read_text()
assert 'archived431' in data and '加回本学期' in data
print('iOS source page SHA-256',hashlib.sha256(page.read_bytes()).hexdigest())
fixture=r'''<script>
(()=>{
 const today=Date.now()+8*3600000;
 const cn=delta=>new Date(today+delta*86400000).toISOString().slice(0,10);
 const exams=[['课程名称','考试日期','考试时间','考试地点','座位号','考试情况'],
   ['病理学',cn(-1),'09:00–10:30','教室 206','15','正常'],
   ['药理学',cn(2),'13:00–15:30','教室 407','23','正常']];
 const work=[['作业名称','课程名称','状态','截止时间'],['整理课堂笔记','内科学','未提交','明天 18:30'],['复习目录','内科学','未提交','待定']];
 const courses=[['课程名称','教师','班级','学习进度','已完成数','任务点数'],
   ['流行病学','钱老师','兴趣组','50%','2','4'],
   ['流行病学','王老师','医学一班','75%','6','8']];
 const overlay=document.getElementById('overlay');
 new MutationObserver(()=>{
   const field=overlay.querySelector('#cpRaw41');
   if(!field||field.value)return;
   const title=overlay.querySelector('header')?.textContent||'';
   let source=title.includes('考试安排')?exams:title.includes('我的课程')?courses:title.includes('课程作业')?work:null;
   if(source)field.value=source.map(row=>row.join('\t')).join('\n');
 }).observe(overlay,{subtree:true,childList:true});
})();
</script>'''
assert data.count('<script>openStore()</script>')==1
page.write_text(data.replace('<script>openStore()</script>',fixture+'<script>openStore()</script>'))
PY
xcodegen generate
dev="$(xcrun simctl create Ydx-Campus48 com.apple.CoreSimulator.SimDeviceType.iPhone-14-Pro-Max "${1:?请指定已安装的 iOS Simulator runtime 标识}")"
cleanup(){
    xcrun simctl shutdown "$dev" || true
    xcrun simctl delete "$dev"
}
trap cleanup EXIT
xcrun simctl boot "$dev"
xcrun simctl bootstatus "$dev"
status=0
xcodebuild -only-testing:Smoke/Campus431 -scheme Check -destination "platform=iOS Simulator,id=$dev" -parallel-testing-enabled NO -collect-test-diagnostics never -derivedDataPath "$tmp/derived" -resultBundlePath "$tmp/Smoke.xcresult" test || status=$?
if [[ -d "$tmp/Smoke.xcresult" ]]; then
    xcrun xcresulttool export attachments --path "$tmp/Smoke.xcresult" --output-path "$tmp/attachments"
    python3 - "$shots" <<'PY'
import json,shutil,sys
from pathlib import Path
src=Path('attachments')
shots=Path(sys.argv[1])
for entry in json.loads((src/'manifest.json').read_text()):
    for a in entry['attachments']:
        key=a['suggestedHumanReadableName'].split('_')[0]
        if key in ('welcome44','meadow44','exams','undecided','removed','current','restored','feedback45','return45','resume45','check46','drafts46','flag46','task47','undo47'):
            shutil.copy2(src/a['exportedFileName'],shots/(key+'.png'))
PY
fi
printf 'iOS screenshots %s\n' "$shots"
exit "$status"
