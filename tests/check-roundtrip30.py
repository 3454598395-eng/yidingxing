"""Compare the two original demo files with a plain Android export after the device round trip."""
import hashlib,json,pathlib,sys
sha=lambda x:hashlib.sha256(x).hexdigest()
s=pathlib.Path(sys.argv[1]).read_bytes()
assert s[:8]==b'YDX300\r\n'
i=12+int.from_bytes(s[8:12],'big');h=json.loads(s[12:i])
assert h['sealed']==False
raw=s[i:i+h['meta']];i+=len(raw);assert h['sum']==sha(raw)
m=json.loads(raw);assert m['kind']=='full' and m['schema']==3
files={};parts={}
for e in m['files']:
    for j,key in enumerate(e['blocks']):
        if key in parts:continue
        part=s[i:i+min(1048576,e['size']-j*1048576)];i+=len(part);assert sha(part)==key
        parts[key]=part
    files[e['name']]=b''.join(parts[key] for key in e['blocks'])
    assert len(files[e['name']])==e['size']
assert i==len(s)
catalog=json.loads(files['catalog']);study=json.loads(files['study'])
assert len(catalog['docs'])==2
for d in catalog['docs']:
    source=pathlib.Path(sys.argv[2] if d['ext']=='pdf' else 'tests/sample21.epub').read_bytes()
    app=files['doc.'+d['id']]
    assert app==source,(d['ext'],len(app),len(source),sha(app),sha(source))
    assert d['marks']==[1]
    print('PASS',d['ext'],len(app),'original bytes identical, bookmark on second page or chapter',sha(app))
assert len(study['banks'])==1 and len(study['log'])==1
print('PASS Android archive',len(s),'all blocks and manifest, one bank and one grade')

