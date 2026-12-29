"""Pair the 通関業法基本通達 with its Vietnamese translation. The two files are aligned line by line."""
import re,json,sys,os
H=os.path.dirname(os.path.abspath(__file__))
def read(f):return open(H+'/'+f,encoding='utf-8-sig').read().split('\n')
J,V=read('tsutatsu.ja.txt'),read('tsutatsu.vi.txt')
assert len(J)==len(V),(len(J),len(V))
Z=str.maketrans('０１２３４５６７８９－','0123456789-')
NUM=r'((?:\d+|[０-９]+)(?:の\d+)?\s*[-－]\s*(?:\d+|[０-９]+)(?:-\d+)?)'
def paren(s):return s.strip()[1:-1]
def split(j,v):
    a=[x for x in re.split(r'(?:(?<=。)|(?<=。）)|(?<=：))\s*(?=\(\d\) |（\d） |[イロハニホヘ] |\([イロハ]\) )|\s+(?=\(\d\) |[イロハニホヘ] |\([イロハ]\) )',j) if x and x.strip()]
    b=[x for x in re.split(r'(?<=[.;:!?…”)])\s+(?=\(\d\) |[イロハニホヘ][ :]|\([イロハ]\) )',v) if x and x.strip()]
    return list(zip(a,b)) if len(a)==len(b) else [(j,v)]
def label(j,v):
    m=re.match(r'^(\(\d\)|\([イロハニホ]\)|[イロハニホヘトチリヌル](?=[ 　]))[ 　]*(.*)',j,re.S)
    if not m:return ['',j,v]
    n=m[1];v=re.sub(r'^'+re.escape(n)+r'[ :.]*','',v)
    return [n,m[2],v]
ch=sec='';cap=vcap='';A=[]
def article(no,j,v):
    global cap,vcap
    A.append(dict(no=no,vno='Mục '+no,cap=cap,vcap=vcap,ch=ch,sec=sec,p=[]));cap=vcap=''
    add(j,v)
def add(j,v):
    for a,b in split(j,v):
        if a.strip():A[-1]['p'].append(label(a.strip(),b.strip()))
for i,(j,v) in enumerate(zip(J,V)):
    j,v=j.strip(),v.strip()
    if i==0 or not j:
        assert not v or i==0,(i,v);continue
    if re.match(r'第\d+章',j):ch=j;sec='';continue
    if re.match(r'第\d+節',j):sec=j;continue
    # caption and number on one line
    m=re.match(r'^[（(]([^（()）]+)[)）]\s*'+NUM+r'\s*(.*)',j)
    if m:
        k=re.match(r'^\((.*?)\)\s*(\d+(?:-\d+)+)\s+(.*)',v);assert k,(i,v[:80])
        cap,vcap=m[1],k[1];article(m[2].translate(Z).replace(' ',''),m[3],k[3]);continue
    if re.match(r'^[（(].*[)）]$',j) and paren(j)!='省略' and not re.match(r'^\(\d\)',j):
        assert v.startswith('('),(i,j,v[:60]);cap,vcap=paren(j),paren(v);continue
    m=re.match('^'+NUM+r'[ 　]*(.*)',j)
    if m:
        k=re.match(r'^(\d+(?:-\d+)+)\s+(.*)',v);assert k,(i,v[:80])
        article(re.sub(r'\s','',m[1].translate(Z)),m[2],k[2]);continue
    add(j,v)
for a in A:
    if not a['cap'] and a['p'] and a['p'][0][1]=='削除':a['vcap']='Đã bãi bỏ'
    if not a['vcap']:print('no caption',a['no'])
json.dump(A,open(H+'/tsutatsu.pairs.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(A),'sections',sum(len(x['p']) for x in A),'paragraphs paired')
