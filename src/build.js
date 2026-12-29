const fs=require('fs'),path=require('path'),K=require('kuromoji');
const R=f=>{try{return fs.readFileSync(path.join(__dirname,f),'utf8')}catch{return ''}};
const hira=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const hasK=s=>/[一-龠々〆ヶ]/.test(s);
// glossary: surface/lemma \t reading \t meaning
const G={};for(const l of R('glossary.tsv').split('\n')){if(!l.trim()||l[0]=='#')continue;const[w,r,m,t]=l.split('\t');G[w]={r,m,t:t||''}}
const terms=Object.keys(G).filter(k=>G[k].t=='T').sort((a,b)=>b.length-a.length);
const miss={};
K.builder({dicPath:path.join(__dirname,'../node_modules/kuromoji/dict')}).build((e,tk)=>{if(e)throw e;
 const seen={};
 // readings kuromoji lacks or gets wrong
 const FIX={'扱':'あつかい','該':'がい','引':'ひき','行っ':'おこなっ','等':'とう','他':'ほか','指':'し','申':'もうし','令':'れい','年':'ねん','界':'かい','業':'ぎょう','節':'せつ','章':'しょう','語':'ご','漏洩':'ろうえい','間':'あいだ'};
 const rd=s=>tk.tokenize(s).map(t=>FIX[t.surface_form]||(t.reading&&t.reading!='*'?hira(t.reading):hasK(t.surface_form)?'':t.surface_form)).join('');
 function plain(s){let prev='';return s?tk.tokenize(s).map(t=>{const w=t.surface_form;let b=t.basic_form=='*'?w:t.basic_form;
   let r=t.reading&&t.reading!='*'?hira(t.reading):'';if(FIX[w])r=FIX[w];if(w=='間'&&prev=='税関')r='かん';prev=w;if(G[w]&&G[w].r&&hasK(w))r=G[w].r;
   const g=G[w]?w:G[b]?b:'';const skip=/^(記号)/.test(t.pos)||/^[\s\d,.()（）・「」、。]+$/.test(w);
   if(skip)return w;
   if(!g&&!/助詞|助動詞|非自立|接尾|数/.test(t.pos+t.pos_detail_1)&&!/^[ぁ-ん]$/.test(w))miss[b]=(miss[b]||0)+1;
   if(g)seen[g]=1;
   return [w,hasK(w)?r:'',g||(/助詞|助動詞/.test(t.pos)?'':b)]}):[]}
 const LW={};for(const l of R('tsukangyoho.map.txt').split('\n')){const[w,r,m]=l.split('|');if(m&&w.length>1&&l[0]!='#')LW[w]={r,m}}
 let extra=[];
 function tok(s){const out=[];let i=0,buf='';while(i<s.length){const x=extra.find(t=>s.startsWith(t,i)),t=terms.find(t=>s.startsWith(t,i));
   if(x&&(!t||x.length>t.length)){out.push(...plain(buf));buf='';if(!G[x])G[x]={...LW[x],t:''};out.push([x,hasK(x)?G[x].r||LW[x]?.r||rd(x):'',x]);seen[x]=1;i+=x.length;continue}if(t){out.push(...plain(buf));buf='';out.push([t,hasK(t)?G[t].r||rd(t):'',t]);seen[t]=1;i+=t.length}else buf+=s[i++]}out.push(...plain(buf));
   const m=[];for(const x of out){if(typeof x=='string'&&typeof m[m.length-1]=='string')m[m.length-1]+=x;else m.push(x)}return m}
 const two=s=>{const i=s.indexOf('||');return i<0?[s.trim(),'']:[s.slice(0,i).trim(),s.slice(i+2).trim()]};
 // Link a word to the exact wording present in its own Vietnamese translation when possible.
 const inTranslation=(tokens,vi)=>tokens.map(t=>{if(!Array.isArray(t)||!t[2]||!vi||t[3]!=null)return t;const meanings=(G[t[2]]?.m||'').split(/[,;，]/).map(x=>x.trim()).filter(Boolean);const text=vi.normalize('NFC'),low=text.toLowerCase();for(const m of meanings){const term=m.normalize('NFC').toLowerCase();let i=low.indexOf(term);while(i>=0){if(!/\p{L}/u.test(text[i-1]||' ')&&!/[\p{L}\d]/u.test(text[i+term.length]||' '))return [...t,text.slice(i,i+term.length)];i=low.indexOf(term,i+1)}}return t});
 // Reviewed expressions and proper names for the story: longest surface first, then the normal tokenizer.
 const storyWords=JSON.parse(R('story-vocab.json')).sort((a,b)=>b.s.length-a.s.length);
 for(const x of storyWords)if(!G[x.b])G[x.b]={r:x.br||x.r,m:x.v,t:''};
 function storyTok(s){let out=[],buf='',i=0;const flush=()=>{if(buf){out.push(...tok(buf));buf=''}};while(i<s.length){const x=storyWords.find(x=>s.startsWith(x.s,i));if(x){flush();out.push([x.s,x.r,x.b,x.v,x.kind||'']);i+=x.s.length}else buf+=s[i++]}flush();return out}
 // stories
 const eps=[];let ep;for(const l of R('stories.txt').split('\n')){if(!l.trim())continue;
  if(l[0]=='#'){const p=l.slice(1).split('|').map(x=>x.trim());ep={id:p[0],jp:tok(p[1]),t:p[1],vi:p[2],place:p[3],scene:p[4],laws:p[5].split(','),series:p[6]||'',episode:p[7]||'',lines:[],keys:[]};eps.push(ep)}
  else if(l[0]=='*')ep.keys.push(l.slice(2));
  else{let who='',b=l;if(l[0]=='>')b=l.slice(1);else{const m=l.match(/^([^:]+): /);who=m[1];b=l.slice(m[0].length)}const[j,v]=two(b);const words=ep.id=='s1e7'?storyTok(j):tok(j);ep.lines.push([who,ep.id=='s1e7'?inTranslation(words,v):words,v])}}
 // questions
 const qs=[];let q,last;for(const f of ['past.txt','review.txt','questions.txt'])for(const l of R(f).split('\n')){if(!l.trim())continue;
  const h=l.slice(0,2);
  if(h=='Q '){const p=l.slice(2).split('|').map(x=>x.trim());q={id:p[0],ep:p[1]||'',type:p[2],topic:p[3],subj:p[4]||({s1:1,s2:2,s3:2}[p[1].slice(0,2)]),de:p[5]||'',year:p[6]||'',s:'',o:[],e:''};qs.push(q);last='s'}
  else if(h=='S '){q.s=l.slice(2);last='s'}
  else if(/^o[+-]? /.test(l)){extra=q.de||q.id.startsWith('on')?Object.keys(LW).sort((a,b)=>b.length-a.length):[];const p=l.replace(/^o[+-]? /,'').split('||').map(x=>x.trim());if(l[1]=='+')(q.a=q.a||[]).push(q.o.length);const words=q.ep=='s1e7'?storyTok(p[0]):tok(p[0]);q.o.push([q.ep=='s1e7'?inTranslation(words,p[1]):words,p[1]||'',(p[2]||'').replace(/\\n/g,'\n')]);last='o'}
  else if(h=='A '){const a=l.slice(2).trim();if(q.type=='cloze'){q.a={};for(const x of a.split(',')){const[k,v]=x.split('=');q.a[k]=+v-1}}else if(q.type=='calc')q.a=+a;else q.a=a?a.split(',').map(x=>+x-1):[]}
  else if(h=='E ')q.e=l.slice(2).replace(/\\n/g,'\n');
  else if(last=='s')q.s+='\n'+l; else throw l}
 for(const q of qs){const[j,v]=two(q.s);extra=q.de||q.id.startsWith('on')?Object.keys(LW).sort((a,b)=>b.length-a.length):[];const words=q.ep=='s1e7'?storyTok(j):tok(j);q.s=q.ep=='s1e7'?inTranslation(words,v):words;q.v=v;if(q.a===undefined)q.a=[];}
 // laws
 const law=require('./laws.js')(plain,rd);const laws=law.laws;let a;console.log('law words with a match in the translation',law.st.ok,'without',law.st.no);
for(const l of R('laws.txt').split('\n')){if(!l.trim())continue;
  if(l[0]=='#'){const p=l.slice(1).split('|').map(x=>x.trim());a={id:p[0],law:p[1],no:p[2],jp:tok(p[3]),t:p[3],vi:p[4],ch:p[5]||'',p:[],tip:'',sample:1};laws.push(a)}
  else if(l[0]=='*')a.tip=l.slice(2);else{const[j,v]=two(l);a.p.push([tok(j),v,j,''])}}
 const D={};for(const k in G)D[k]=[G[k].r||(hasK(k)?rd(k):''),G[k].m,G[k].t?1:0];
 // one topic list for the 通関業法 questions, in the order of the law
 const T=require('./topics.js');for(const q of qs){const n=T.id[q.id]??T.name[q.topic]??(T.list.indexOf(q.topic)+1||undefined);if(String(q.subj)=='1'){if(n===undefined)throw new Error('no topic for '+q.id);q.topic=T.list[n-1];q.tn=n}}
 // readings for Japanese quoted inside Vietnamese text (explanations, headings)
 const Y={},RUN=/[一-龠々〆ヶぁ-んァ-ヺー]+/g;const scan=s=>{for(const x of String(s||'').match(RUN)||[])if(hasK(x)&&!Y[x]){extra=Object.keys(LW).sort((a,b)=>b.length-a.length);Y[x]=tok(x).map(t=>typeof t=='string'?t:[t[0],t[1]])}};
 for(const q of qs){scan(q.e);scan(q.v);for(const o of q.o){scan(o[1]);scan(o[2])}}
 for(const a of laws){scan(a.ch);scan(a.no);scan(a.t);scan(a.vi);scan(a.tip);for(const p of a.p){scan(p[1]);scan(p[3])}}
 for(const e of eps){e.keys.forEach(scan);e.lines.forEach(l=>scan(l[2]))}scan('該当するものはない');
 // headings, labels, names and the raw text behind tokens
 const isTok=x=>Array.isArray(x)&&x.length&&x.every(t=>typeof t=='string'||(Array.isArray(t)&&typeof t[0]=='string'&&typeof t[1]=='string'))&&x.some(t=>typeof t!='string');
 const walk=x=>{if(typeof x=='string')scan(x);else if(isTok(x))scan(x.map(t=>typeof t=='string'?t:t[0]).join(''));else if(x&&typeof x=='object')Object.values(x).forEach(walk)};
 walk(qs);walk(eps);walk(laws);scan(R('../app.js'));scan(R('../art.js'));
 const out=path.join(__dirname,'../data');fs.mkdirSync(out,{recursive:true});
 const w=(n,x)=>{const s=Array.isArray(x)?'[\n'+x.map(y=>JSON.stringify(y)).join(',\n')+'\n]':JSON.stringify(x);fs.writeFileSync(out+'/'+n,s);console.log(n,s.length)};
 w('stories.json',eps);w('questions.json',qs);w('laws.json',laws);w('dict.json',D);w('yomi.json',Y);
 const ms=Object.entries(miss).sort((a,b)=>b[1]-a[1]);console.log('eps',eps.length,'q',qs.length,'laws',laws.length,'missing',ms.length);fs.writeFileSync(''+require('os').tmpdir()+'/miss.txt',ms.map(x=>x[0]).join(' '));
});
