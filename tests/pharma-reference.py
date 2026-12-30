"""Extract the supplied two-column/short-answer pharmacology booklet with PDFium.
No app code or app data is used. stdout is for piping to the local verifier only.
"""
from contextlib import closing
import json
import re
import sys

import pypdfium2 as pdfium

def visual_text(text):
    # PDFium emits displaced subscripts and superscripts out of reading order.
    # Preserve its line boundaries, then use each glyph's actual x coordinate.
    count=text.count_chars()
    chars=text.get_text_range(0,count)
    assert len(chars)==count
    lines=[]
    # This booklet's line-end hyphen on page 88 is exposed as U+FFFE.
    # Retain the physical line break so the next line isn't sorted into it.
    for line in re.finditer(r'[^\r\n\ufffe]+',chars):
        positions=[i for i in range(line.start(),line.end()) if not chars[i].isspace()]
        ordered=iter(sorted(positions,key=lambda i:text.get_charbox(i)[0]))
        visible=''.join(c if c.isspace() else chars[next(ordered)] for c in line.group())
        if chars[line.end():line.end()+1]=='\ufffe':
            visible+='-'
        lines.append(visible)
    return '\n'.join(lines)

def extract(path,visual=True):
    rows=[]
    chapter=None
    with pdfium.PdfDocument(path) as doc:
        for page_index in range(3,len(doc)):
            with closing(doc[page_index]) as page:
                with closing(page.get_textpage()) as text:
                    raw=visual_text(text) if visual else text.get_text_bounded().replace('\r','')
            page_number=page_index+1
            if 'CHAPTER' in raw:
                header=re.search(r'CHAPTER\s+(\d+)\n(第.+?)\nA\s*型单选题\s*·\s*(\d+)\s*道',raw,re.S)
                assert header, page_number
                if chapter: assert seen==expected,(page_number,seen,expected)
                chapter=header.group(2).replace('\n','')
                seen,expected=0,int(header.group(3))
            # Question numbers begin a line. Options have their own A–E labels.
            pieces=re.split(r'(?m)^(\d{2})\s+',raw)
            assert chapter and len(pieces)==1+2*raw.count('【答案】'),page_number
            for n,body in zip(pieces[1::2],pieces[2::2]):
                seen+=1
                assert int(n)==seen,(page_number,n,seen)
                prompt,feedback=body.split('【答案】')
                key,explanation=feedback.strip().split('【解析】')
                exp,_,note=explanation.partition('【原稿备注】')
                letter=key.strip()[0]
                assert letter in 'ABCDE',(page_number,n)
                choices=re.split(r'(?:^|\s)([A-E])\.\s*',prompt)
                if len(choices)>1:
                    assert choices[1::2]==list('ABCDE'),(page_number,n)
                rows.append(dict(page=page_number,n=n,section=chapter,stem=choices[0].strip(),opts=choices[2::2],
                                 letter=letter,hint=key.strip()[1:].strip(),exp=exp.strip(),note=note.strip()))
    assert seen==expected and len(rows)==778
    assert sum(len(r['opts'])==5 for r in rows)==38
    return rows

if __name__=='__main__':
    json.dump(extract(sys.argv[1], '--text' not in sys.argv),sys.stdout,ensure_ascii=False)
