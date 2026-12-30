"""Build a single offline page shared by desktop, Android, and iOS."""
import base64, re, tempfile, json
from pathlib import Path

root = Path(__file__).resolve().parent
page = (root / "web/page.html").read_text(encoding="utf-8")
reader = (root / "web/reader.css").read_text(encoding="utf-8")
# Keep third-party math assets self-contained. Only WOFF2 files are needed.
math = root / "third_party/katex"
css = (math / "katex.min.css").read_text()
def font(m):
    data=base64.b64encode((math / "fonts" / m.group(1)).read_bytes()).decode()
    return 'src:url(data:font/woff2;base64,'+data+') format("woff2")'
css=re.sub(r'src:url\(fonts/([a-zA-Z0-9_-]+\.woff2)\)[^;}]*',font,css)
assert "url(fonts/" not in css
extra=(root/"web/extra.css").read_text()+"\n"+(root/"web/air.css").read_text()+"\n"+(root/"web/v2.css").read_text()+"\n"+(root/"web/paper.css").read_text()+"\n"+(root/"web/movement.css").read_text()+"\n"+(root/"web/folio.css").read_text()
extra+="\n"+(root/"web/edition.css").read_text()+"\n"+(root/"web/palette.css").read_text()
extra+="\n"+(root/"web/keycaps.css").read_text()
# Place jacket assets outside the shadow navigation stylesheet. A transition
# can reuse the cached texture without putting megabytes of CSS on its hot path.
extra+="\n"+(root/"web/continuity.css").read_text()
for stem in ['scenes30', 'ai30', 'practice30', 'backup30', 'library30', 'workshop30', 'studio30','finish30','refine31','cards32','route33','modes34','grove35','spring40','shared41','campus42','term43','day43','ui44','forest44','continue46','daybook47','design48']:extra+="\n"+(root/f"web/{stem}.css").read_text()
assets="".join("html[data-tone] .landscape."+p.stem+"{background-image:url(data:image/jpeg;base64,"+base64.b64encode(p.read_bytes()).decode()+")}" for p in sorted((root/'web/prints').glob('*.jpg')))
page=page.replace('</head>','<style id="plates">'+assets+'</style></head>')
chunks = [page.replace("/* READER_CSS */", css+"\n"+reader+"\n"+extra)]
pages=json.loads((root/'web/pages41.json').read_text())
def script42(name):
    return (root/'web'/f'{name}.js').read_text().strip()
steps={k:v[2] for k,v in pages.items()}
steps.update(home=steps['grade'],login='https://passport2.chaoxing.com/login?fid=&newversion=true&refer=https%3A%2F%2Fi.chaoxing.com',
             roomAuth='https://idle-classroom.haust.edu.cn/cas/login?redirect_uri=https%3A%2F%2Fidle-classroom.haust.edu.cn%2Fh5%2F',
             cxtable='https://mooc1.chaoxing.com/exam-ans/exam/test/examcode/examlist?edition=1&nohead=0&fid=')
reader=(root/'web/portal41.js').read_text()
adapters='\n'.join([reader,script42('academic42'),script42('chaoxing42')])
collector=script42('collector42').replace('// @ADAPTERS@',adapters)
school=json.dumps(dict(routes=pages,reader=reader,steps=steps,collector=collector,renew=script42('renew42')),ensure_ascii=False)
(root/'web/Campus41.json').write_text(school)
chunks.append('<script id="pages41" type="application/json">'+json.dumps(pages,ensure_ascii=False)+'</script>')
# Preserve the project and upstream notices when a single HTML file is shared.
for path in ("LICENSE", "third_party/Apache-2.0.txt", "third_party/katex/FONT-NOTICES.txt",
             "third_party/katex/OFL-1.1.txt"):
    notice = (root / path).read_text(encoding="utf-8")
    if "-->" in notice or "--!>" in notice:
        raise ValueError(f"Unsafe HTML comment in {path}")
    chunks.append(f"<!-- {path}\n{notice}\n-->")
chunks.append('<!--\n'+(root/'third_party/SundayCampus-LICENSE.txt').read_text()+'-->')
chunks.append('<!--\n'+(math/"LICENSE").read_text()+'\n-->')
chunks.append('<script>'+(math/"katex.min.js").read_text().replace('</script',r'<\/script')+'</script>')
for key, stem in [("pdfmain", "pdf"), ("pdfworker", "pdf.worker")]:
    data = base64.b64encode((root / f"third_party/{stem}.min.mjs").read_bytes()).decode()
    chunks.append(f'<script type="application/octet-stream" id="{key}">{data}</script>')
fsrs=root/'third_party/fsrs'
chunks.append('<!--'+(fsrs/'LICENSE').read_text()+'-->\n<script>'+(fsrs/'index.umd.js').read_text().split('//# sourceMappingURL')[0]+'</script>')
chunks.append('<script type="application/json" id="sampleV2">'+(root/'tests/长病例练习.json').read_text().replace('</script',r'<\/script')+'</script>')
for p in sorted((root/'web/arboretum').glob('*.webp')):
    data=base64.b64encode(p.read_bytes()).decode()
    chunks.append(f'<script type="application/octet-stream" id="ydx-tree-{p.stem}">{data}</script>')
for stem in ["core", "network", "files", "study", "brain", "scan", "app", "ai", "backup", "migrate", "transfer", "revise", "flow", "xing", "day43", "opening", "lab", "pace", "export", "native","space","practice2","intent","find","vault","clinic","deck","report","together","book","verify","book-view","provider","quality","shelf","dock","motion","folio","surface","edition","glide","door35","scenes30","ai-meter","privacy30","ai30","practice30","archive30","migrate30","backup30","office30","reading30","library30","everyday30","paper30","year30","film40","parse30","command30","workshop30","studio30","sessions31","cards32","modes34","grove-model","grove-checkpoint","grove-art","grove35","papers40","query40","source40","compose40","insights40","vault40","lake40","learn40","shelf40","spring40","studycopy47","legacy40","display41","ocr41","chat41","term43","daybook47","agenda42","campus41","forest-model44","island48","forest44","continue46","case-place46"]:
    chunks.append((f'<script id="ydx-{stem}">\n' if stem in ('core','quality','book') else "<script>\n") + (root / f"web/{stem}.js").read_text(encoding="utf-8") + "\n</script>")
chunks.append("<script>openStore()</script></body></html>")
# Do not expose a half-written bundle to a parallel test or platform build.
with tempfile.NamedTemporaryFile(dir=root, suffix=".part", delete=False) as f:
    bundle = Path(f.name)
    try:
        f.write("\n".join(chunks).encode("utf-8"))
        f.close()
        bundle.chmod(0o644)
        bundle.replace(root / "index.html")
    finally:
        bundle.unlink(missing_ok=True)
# The portable file contains offline OCR resources. Native Apple builds use
# Vision, and Android loads these files from its APK on demand.
portable=root/'build'/'standalone.html'
portable.parent.mkdir(exist_ok=True)
names=['tesseract.min.js','worker.min.js','tesseract-core-lstm.wasm.js','chi_sim.traineddata.gz','eng.traineddata.gz']
ocr=''.join(f'<script type="application/octet-stream" id="local41-{i}">'+base64.b64encode((root/'third_party/ocr41'/n).read_bytes()).decode()+'</script>' for i,n in enumerate(names))
licenses='\n'.join(p.read_text() for p in sorted((root/'third_party/ocr41').glob('*LICENSE*')))
extra='<!-- begin-local41 -->'+ocr+'<!--'+licenses.replace('--','- -')+'--><!-- end-local41 -->'
portable.write_text((root/'index.html').read_text().replace('<script>openStore()</script>',extra+'<script>openStore()</script>'))
