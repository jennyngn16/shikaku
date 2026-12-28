"""Pair the Japanese and Vietnamese texts of a law, paragraph by paragraph. Fails if any article does not line up."""
import re,json,sys,os
H=os.path.dirname(os.path.abspath(__file__))
def ja(name):
    ch=sec='';cap='';A=[]
    for l in open(H+'/'+name+'.ja.txt',encoding='utf8'):
        l=l.rstrip('\n')
        if not l:continue
        if not A and not re.match('第[一二三四五六]章|（|第一条',l):continue
        if re.match('第[一二三四五六]章',l):ch=l;sec='';continue
        if re.match('第[一二]節',l):sec=l;continue
        if l.startswith('附　則'):A.append(dict(no='附則',cap='',ch='附則',sec='',p=[]));ch='附則';continue
        m=re.match('^（([^）]+)）$',l)
        if m:cap=m[1];continue
        m=re.match('^(第[一二三四五六七八九十]+条(?:の[二三])?)　(.*)',l)
        if m:A.append(dict(no=m[1],cap=cap,ch=ch,sec=sec,p=[['',m[2]]]));cap='';continue
        m=re.match('^(（?[０-９一二三四五六七八九十イロ]+）?)　(.*)',l);A[-1]['p'].append([m[1],m[2]])
    return A
def vi(name):
    A=[];cap='';on=False
    for l in open(H+'/'+name+'.vi.txt',encoding='utf-8-sig'):
        l=l.strip()
        if l=='CHƯƠNG 1: QUY ĐỊNH CHUNG' or (name=='sekorei' and re.match(r'^\(Thủ tục',l)) or (name=='kisoku' and re.match(r'^\(Tài liệu đính kèm',l)):on=True
        if not on or not l or re.match('(CHƯƠNG|Mục) \\d',l):continue
        if l.startswith('ĐIỀU KHOẢN BỔ SUNG'):A.append(dict(no='Điều khoản bổ sung',cap='',p=[]));continue
        m=re.match(r'^\(([^()0-9]{6,})\)$',l)
        if m:cap=m[1];continue
        m=re.match(r'^(Điều \d+(?:-\d)?)\.\s*(.*)',l)
        if m:A.append(dict(no=m[1],cap=cap,p=[m[2]] if m[2] else []));cap='';continue
        A[-1]['p'].append(l)
    return A
for name in ('tsukangyoho','sekorei','kisoku'):
    J,V=ja(name),vi(name);bad=0
    if len(J)!=len(V):print('articles',len(J),len(V));bad=1
    for a,b in zip(J,V):
        if len(a['p'])!=len(b['p']) or bool(a['cap'])!=bool(b['cap']):print(a['no'],b['no'],len(a['p']),len(b['p']),a['cap'],b['cap']);bad=1
    if bad:sys.exit(1)
    out=[]
    for a,b in zip(J,V):
        vv=[re.sub(r'^(\d+\.|[ab] \([イロ]\)\.|\(\d\)|\([iv]+\))\s*','',x) for x in b['p']]
        out.append(dict(no=a['no'],vno=b['no'],cap=a['cap'],vcap=b['cap'],ch=a['ch'],sec=a['sec'],p=[[n,j,v] for (n,j),v in zip(a['p'],vv)]))
    json.dump(out,open(H+'/'+name+'.pairs.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
    print(len(out),'articles',sum(len(x['p']) for x in out),'paragraphs paired')
