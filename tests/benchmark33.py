from pathlib import Path
from statistics import median
import subprocess,json,os,hashlib
os.chdir(Path(__file__).resolve().parent.parent)
if not os.environ.get('PREV'):
 raise SystemExit('请用 PREV 指向原版 3.2 离线 HTML 文件。')
qa=Path('build/benchmark33')
qa.mkdir(exist_ok=True,parents=True)
builds={'3.2':os.environ['PREV'],'3.3.1':'index.html'}
def run(version,n,i):
 f=builds[version]
 data=subprocess.check_output(['node','tests/load32.cjs',f],env=dict(os.environ,SIZE=str(n)),text=True)
 q=json.loads(data)
 q['sha256']=hashlib.sha256(Path(f).read_bytes()).hexdigest()
 assert q['n']==n and q['logs']==3*n and q['selected']=='A'
 assert q['mainWrites']['练习回首页']==0
 if version=='3.3.1':assert q['mainWrites']['开始顺序']==0
 print(n,i,version,q['median']['开始顺序'],q['median']['我的'],q['median']['练习回首页'],flush=True)
 p=qa/f'benchmark-{version}-{n}-{i}.json'
 p.write_text(json.dumps(q,ensure_ascii=False,indent=2))
 return q
matrix={}
for n,count in [(10000,3),(50000,3)]:
 runs={x:[] for x in builds}
 for i in range(count):
  for v in (['3.2','3.3.1'] if i%2==0 else ['3.3.1','3.2']):runs[v].append(run(v,n,i))
 matrix[n]={}
 for v,d in runs.items():
  m={k:median([q['median'][k] for q in d]) for k in d[0]['median']}
  first=median([q['timings']['首页'][0] for q in d])
  matrix[n][v]={'median':m,'first':first,'summary':median(q['summaryMs'] for q in d),'startFullWrites':median(q['mainWrites']['开始顺序'] for q in d),'version':d[0]['browser']}
(qa/'metrics33.json').write_text(json.dumps(matrix,ensure_ascii=False,indent=2))
print(matrix)
