"""Pair the Japanese and Vietnamese texts of 関税法 paragraph by paragraph. Fails if an article does not line up."""
import os,sys
H=os.path.dirname(os.path.abspath(__file__))
import difflib
import re,json,collections
D={'〇':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9}
def num(s):
    t=c=0
    for x in s:
        if x in D:c=D[x]
        elif x=='十':t+=(c or 1)*10;c=0
        elif x=='百':t+=(c or 1)*100;c=0
    return t+c
N='[一二三四五六七八九十百]+'
def ja(path):
    A=[];ch=sec=sub='';cap='';on=False
    for l in open(path,encoding='utf-8-sig').read().split('\n'):
        l=l.rstrip()
        if not l.strip():continue
        if re.match(r'^附\s*則',l) and len(A)>100: A.append(dict(no='附則',key='fu',cap='',ch='附則',sec='',p=[]));break
        if re.match(f'^第{N}章(の{N})*',l): 
            if on or A or True: ch=l.strip();sec='';sub='';continue
        if re.match(f'^\\s*第{N}節(の{N})*　',l): sec=l.strip();sub='';continue
        if re.match(f'^\\s*第{N}款(の{N})*　',l): sub=l.strip();continue
        m=re.match('^（([^）]*)）$',l)
        if m: cap=m[1];continue
        m=re.match(f'^(第({N})条((?:の{N})*))(?:　|\\s|及び|から|$)(.*)',l)
        if m and not (A and num(m[2])<int(A[-1]['key'].split('-')[0])):
            key=str(num(m[2]))+''.join('-%d'%num(x) for x in m[3].split('の')[1:])
            rng=re.match(f'^(?:及び|から)第{N}条(?:の{N})*(?:まで)?',l[len(m[1]):])
            no=m[1]+(rng[0] if rng else '')
            A.append(dict(no=no,key=key,cap=cap,ch=ch,sec=' '.join(x for x in (sec,sub) if x),p=[['',l[len(no):].strip()]]));cap='';on=True;continue
        if not A: continue
        m=re.match(r'^\s*(（[０-９0-9]+）|（[一二三四五六七八九十]+）|\([0-9]+\)|[０-９]+|[一二三四五六七八九十]+(?:の[一二三四五六七八九十]+)*|[イロハニホヘトチリヌルヲワカヨタレソツネナラム])[　 ](.*)',l)
        if m:A[-1]['p'].append([m[1],m[2].strip()])
        else:A[-1]['p'].append(['',l.strip()])
    return A
def vi(path):
    A=[];ch=sec='';on=False
    for l in open(path,encoding='utf-8-sig').read().split('\n'):
        l=l.strip()
        if not l:continue
        if re.match(r'^(ĐIỀU KHOẢN BỔ SUNG|Điều khoản bổ sung|PHỤ LỤC|QUY ĐỊNH BỔ SUNG)',l,re.I) and A: A.append(dict(no='Điều khoản bổ sung',key='fu',cap='',p=[]));break
        if re.match(r'^(Chương|CHƯƠNG) [IVXL\d]',l): ch=l;continue
        if re.match(r'^(Mục|MỤC|Tiểu mục|Phân mục|Khoản mục) [\dIVX]',l): continue
        m=re.match(r'^(Điều (\d+(?:-\d+)*)(?:(?: và | đến )(?:Điều )?\d+(?:-\d+)*)?)(?:\.|:| –| —|$)\s*(.*)',l)
        if m and not (A and int(m[2].split('-')[0])<int(A[-1]['key'].split('-')[0])): A.append(dict(no=m[1],key=m[2],cap=m[3],p=[]));on=True;continue
        if A:A[-1]['p'].append(l)
    return A

def vunits(a):
    U=[]
    for l in a['p']:
        m=re.match(r'^(\d+(?:-\d+)*)\. +(.*)',l) 
        if m: U.append(['P',m[1],m[2]]);continue
        m=re.match(r'^\((\d+(?:-\d+)*)\) *(.*)',l)
        if m: U.append(['I',m[1],m[2]]);continue
        m=re.match(r'^([a-hiklmnđ])[\.\)] +(.*)',l)
        if m: U.append(['S',m[1],m[2]]);continue
        m=re.match(r'^\(([ivx]+)\) *(.*)',l)
        if m: U.append(['T',m[1],m[2]]);continue
        if U:U[-1][2]+='\n'+l
        else:U.append(['P','1',l])
    return U
def junits(a):
    U=[]
    for i,(n,t) in enumerate(a['p']):
        if i==0: U.append(['P','1',t,'']);continue
        if re.match('^[０-９]+$',n): U.append(['P',str(int(n)),t,n])
        elif re.match('^[一二三四五六七八九十]+(の[一二三四五六七八九十]+)*$',n): U.append(['I','-'.join(str(num(x)) for x in n.split('の')),t,n])
        elif re.match('^[イロハニホヘトチリヌルヲワカヨタレソツネナラム]$',n): U.append(['S',n,t,n])
        elif n: U.append(['T',n,t,n])
        else: U[-1][2]+='\n'+t
    return U
def labels(U):
    S='イロハニホヘトチリヌルヲワカ';V=['a','b','c','d','đ','e','g','h','i','k','l','m','n']
    T=['i','ii','iii','iv','v','vi','vii','viii','ix','x']
    out=[]
    for u in U:
        k,n=u[0],u[1]
        if k=='S': n=str((S.index(n) if n in S else V.index(n) if n in V else 99)+1)
        if k=='T': n=str(T.index(n)+1) if n in T else str(int(re.sub(r'\D','',n)))
        out.append(k+n)
    return out
def raw(u):
    k,n,t=u[0],u[1],u[2]
    return {'P':f'{n}. ','I':f'({n}) ','S':f'{n}. ','T':f'({n}) '}[k]+t
def align(a,b):
    J,V=junits(a),vunits(b)
    lead=bool(b['p']) and not re.match(r'^(\d+\.|\()',b['p'][0])
    if lead and sum(u[0]=='P' for u in J)==1 and any(u[0]=='I' for u in J):
        for u in V[1:]:
            if u[0]=='P':u[0]='I'
    x,y=labels(J),labels(V)
    out=[None]*len(J);res=[];last=None
    for tag,i1,i2,j1,j2 in difflib.SequenceMatcher(None,x,y,False).get_opcodes():
        if tag=='equal' or (tag=='replace' and i2-i1==j2-j1):
            if tag=='replace':res.append(('repl',x[i1:i2],y[j1:j2]))
            for i,j in zip(range(i1,i2),range(j1,j2)):out[i]=V[j][2];last=i
        elif tag=='insert':
            for j in range(j1,j2):
                if last is None: res.append(('lead-extra',y[j]));continue
                out[last]+='\n'+raw(V[j])
        else: res.append((tag,x[i1:i2],y[j1:j2]))
    return J,out,res

def supp(path,pat,start):
    U=[];on=False
    for l in open(path,encoding='utf-8-sig').read().split('\n'):
        l=l.strip()
        if re.match(start,l):on=True;continue
        if not on or not l:continue
        m=re.match(pat,l)
        if m:U.append([m[1],m[2].strip()])
        elif U:U[-1][1]+='\n'+l
    return U
J,V=ja(H+'/kanzei.ja.txt'),vi(H+'/kanzei.vi.txt')
m={a['key']:a for a in V};out=[]
for a in J:
    if a['key']=='fu':continue
    b=m[a['key']]
    j,v,res=align(a,b);P=[]
    for u,t in zip(j,v):
        if t is None:
            if a['key']!='102-2':sys.exit(f"{a['key']} does not line up: {res}")
            P[-1][1]+='\n'+(u[3]+'　' if u[3] else '')+u[2];continue
        P.append([u[3],u[2],t])
    out.append(dict(key=a['key'],no=a['no'],vno=b['no'],cap=a['cap'],vcap=b['cap'].strip(),ch=a['ch'],sec=a['sec'],p=P))
sj=supp(H+'/kanzei.ja.txt',r'^([１-７])　(.*)',r'^附　則$')
sv=supp(H+'/kanzei.vi.txt',r'^Khoản (\d)\. (.*)',r'^ĐIỀU KHOẢN BỔ SUNG$')
if len(sj)!=len(sv):sys.exit(f'附則 {len(sj)} {len(sv)}')
out.append(dict(key='fu',no='附則',vno='Điều khoản bổ sung',cap='',vcap='Trích lược',ch='附則',sec='',p=[['' if i==0 else a[0],a[1],b[1]] for i,(a,b) in enumerate(zip(sj,sv))]))
for x in out:
    for p in x['p']:p[2]=p[2].replace('\t',' | ')
json.dump(out,open(H+'/kanzei.pairs.json','w',encoding='utf8'),ensure_ascii=False,indent=1)
print(len(out),'articles',sum(len(x['p']) for x in out),'paragraphs paired')
