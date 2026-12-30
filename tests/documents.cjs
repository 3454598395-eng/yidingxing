// node tests/documents.cjs [--built] · needs Python 3, playwright-core and Chrome. All fixtures stay in RAM.
const {chromium} = require('playwright-core')
const {execFileSync} = require('node:child_process')
const {pathToFileURL} = require('node:url')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const project = name => path.resolve(__dirname,'..',name)

function docx(png,target='media/sample.png',mode='inline') {
  return execFileSync('python3',['-c',`
import zipfile,io,sys
img=sys.stdin.buffer.read()
target,mode=sys.argv[1:]
relmode="External" if mode=="linked" else "Internal"
z=io.BytesIO()
ns="http://schemas.openxmlformats.org"
rel=ns+"/officeDocument/2006/relationships"
w=ns+"/wordprocessingml/2006/main"
a=ns+"/drawingml/2006/main"
pic=ns+"/drawingml/2006/picture"
wp=ns+"/drawingml/2006/wordprocessingDrawing"
def para(text):
  return '<w:p><w:r><w:t>'+text+'</w:t></w:r></w:p>'
with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED) as f:
  f.writestr('[Content_Types].xml',f'<Types xmlns="{ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
  f.writestr('_rels/.rels',f'<Relationships xmlns="{ns}/package/2006/relationships"><Relationship Id="rId1" Type="{rel}/officeDocument" Target="word/document.xml"/></Relationships>')
  f.writestr('word/_rels/document.xml.rels',f'<Relationships xmlns="{ns}/package/2006/relationships"><Relationship Id="rId1" Type="{rel}/image" Target="{target}" TargetMode="{relmode}"/></Relationships>')
  f.writestr('word/media/sample.png',img)
  drawing=f'<w:p><w:r><w:drawing><wp:inline><wp:extent cx="2300000" cy="560000"/><wp:docPr id="1" name="sample"/><a:graphic><a:graphicData uri="{pic}"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="sample.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2300000" cy="560000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
  if mode=="vml":drawing='<w:p><w:r><w:pict><v:shape xmlns:v="urn:schemas-microsoft-com:vml"><v:imagedata r:id="rId1"/></v:shape></w:pict></w:r></w:p>' 
  body=para('1. 根据题图选择。')+drawing+para('A. 4 B. 5')+para('答案：B')+para('2. 后一题不应包含图片。')+para('A. 甲 B. 乙')
  f.writestr('word/document.xml',f'<w:document xmlns:w="{w}" xmlns:r="{rel}" xmlns:a="{a}" xmlns:wp="{wp}" xmlns:pic="{pic}"><w:body>{body}</w:body></w:document>')
sys.stdout.buffer.write(z.getvalue())
`,target,mode],{input:png})
}

async function run(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const page=await browser.newPage()
    await page.setContent('<div>1. What is 2 + 3?</div><div>A. 4 B. 5</div><div>2. 8 乘以 2 等于多少？</div><div>A. 12 B. 16</div><div>答案：B</div>')
    const textPdf=await page.pdf({format:'A4'})
    const data=await page.evaluate(()=>{
      const canvas=document.createElement('canvas')
      canvas.width=240;canvas.height=60
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='white';ctx.fillRect(0,0,240,60)
      ctx.fillStyle='black';ctx.font='28px sans-serif';ctx.fillText('1. 2 + 3 = ?',12,39)
      return canvas.toDataURL()
    })
    const png=Buffer.from(data.split(',')[1],'base64')
    await page.setContent('<img src="'+data+'">')
    const scanPdf=await page.pdf({format:'A4'})
    if(process.argv.includes('--built')){
      await page.goto(pathToFileURL(project('index.html')).href)
    }else{
      await page.setContent(['pdf','pdf.worker'].map((name,i)=>'<script id="'+(i?'pdfworker':'pdfmain')+'" type="application/octet-stream">'+fs.readFileSync(project('third_party/'+name+'.min.mjs'),'base64')+'</script>').join(''))
      for(const name of ['core','files'])await page.addScriptTag({path:project('web/'+name+'.js')})
    }
    await page.evaluate(()=>{const f=document.createElement('input');f.type='file';f.id='testfile';document.body.appendChild(f)})
    const read=async (name,buffer)=>{
      await page.setInputFiles('#testfile',{name,buffer,mimeType:name.endsWith('pdf')?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
      return page.evaluate(async()=>{
        try{
          const r=await Documents.read(document.getElementById('testfile').files[0])
          const rows=Core.parseText(r.text,r.images)
          const sizes=[]
          for(const q of rows)for(const src of q.images){const img=new Image();img.src=src;await img.decode();sizes.push([img.naturalWidth,img.naturalHeight])}
          return {text:r.text,rows,sizes}
        }catch(e){return {error:e.message}}
      })
    }
    const imageDoc=await read('image.docx',docx(png))
    assert.ifError(imageDoc.error)
    assert.equal(imageDoc.rows.length,2)
    assert.equal(imageDoc.rows[0].images[0],data)
    assert.equal(imageDoc.rows[1].images.length,0)
    assert.equal(imageDoc.rows[0].ans,'B')
    assert.deepEqual(imageDoc.sizes,[[240,60]])
    console.log('PASS DOCX 内嵌 PNG 解码及题图归属')
    const parsed=await read('text.pdf',textPdf)
    assert.ifError(parsed.error)
    assert.equal(parsed.rows.length,2,parsed.text)
    assert.deepEqual(parsed.rows[0].opts,['4','5'])
    assert.match(parsed.rows[1].stem,/乘以/)
    assert.deepEqual(parsed.rows[1].opts,['12','16'])
    assert.equal(parsed.rows[1].ans,'B')
    const scanned=await read('scan.pdf',scanPdf)
    assert.match(scanned.error,/未读到文字层/)
    assert.match(scanned.error,/扫描识别/)
    const repeat=await read('again.pdf',textPdf)
    assert.equal(repeat.text,parsed.text)
    console.log('PASS 中英文字 PDF、纯图片 PDF 识别提示、连续读入')
    const absolute=await read('absolute.docx',docx(png,'/word/media/sample.png'))
    assert.ifError(absolute.error)
    assert.deepEqual(absolute.sizes,[[240,60]])
    const external=await read('external.docx',docx(png,'https://example.invalid/external.png'))
    assert.match(external.error,/插图/)
    const linked=await read('linked.docx',docx(png,'media/sample.png','linked'))
    assert.match(linked.error,/插图/)
    const vml=await read('legacy.docx',docx(png,'media/sample.png','vml'))
    assert.deepEqual(vml.sizes,[[240,60]])
    console.log('PASS DOCX 内部绝对路径、旧版嵌图、拒绝外部图片')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
