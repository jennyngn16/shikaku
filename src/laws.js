// Builds data/laws.json for 通関業法 and 関税法: every Japanese term carries the wording the Vietnamese translation uses in the same paragraph.
const fs=require('fs'),path=require('path');
const D={'〇':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9};
const num=s=>{let t=0,c=0;for(const x of s)if(x in D)c=D[x];else if(x=='十'){t+=(c||1)*10;c=0}else if(x=='百'){t+=(c||1)*100;c=0}return t+c};
const U=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう'];
const yomi=(n,u)=>{const h=Math.floor(n/100),t=Math.floor(n/10)%10,o=n%10;let s=({0:'',1:'ひゃく',2:'にひゃく',3:'さんびゃく'}[h])+(t?(t>1?U[t]:'')+'じゅう':'')+(o?U[o]:'');
 if(u=='年')return (o==4?s.replace(/よん$/,'よ'):s)+'ねん';
 if(u=='項'){if(o==1)s=s.replace(/いち$/,'いっ');if(o==8)s=s.replace(/はち$/,'はっ');if(!o&&t)s=s.replace(/じゅう$/,'じゅっ');if(o==6)s=s.replace(/ろく$/,'ろっ')}
 return s+{条:'じょう',項:'こう',号:'ごう','':''}[u]};
module.exports=(plain,rd)=>{const R=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
 const LAWS=[['tsukangyoho','通関業法','tsu'],['sekorei','通関業法施行令','rei'],['kisoku','通関業法施行規則','soku'],['tsutatsu','通関業法基本通達','tt'],['kanzei','関税法','kan']],N=JSON.parse(R('tsukangyoho.notes.json'));
 const map={};for(const l of R('tsukangyoho.map.txt').split('\n')){if(!l||l[0]=='#')continue;const[w,r,...v]=l.split('|');map[w]={r,v}}
 // 関税法 words the translation renders in its own way, tried before the shared wordings
 const mapK={...map};for(const l of R('kanzei.map.txt').split('\n')){if(!l||l[0]=='#')continue;const[w,r,...v]=l.split('|');mapK[w]={r:r||map[w]?.r,v:[...v,...(map[w]?.v||[])]}}
 const sorted=m=>Object.keys(m).sort((a,b)=>b.length-a.length);let M=map,keys=sorted(map);const KM=[mapK,sorted(mapK)],BM=[map,keys];
 const find=(vi,list)=>{const low=vi.toLowerCase().normalize('NFC');for(const v of list){const n=v.toLowerCase().normalize('NFC');let i=low.indexOf(n);while(i>=0){if(!/\p{L}/u.test(low[i-1]||' ')&&!/[\p{L}\d]/u.test(low[i+n.length]||' '))return vi.normalize('NFC').substr(i,n.length);i=low.indexOf(n,i+1)}}return''};
 const st={ok:0,no:0,miss:{}};
 // token: [surface, reading, lemma, wording in the translation]
 const tok=(s,vi)=>{const out=[];let i=0,buf='';const flush=()=>{for(const t of plain(buf)){if(typeof t=='string'){out.push(t);continue}if(t[2]){st.no++;st.miss[t[0]]=(st.miss[t[0]]||0)+1}out.push(t)}buf=''};
  const K='(?:[一二三四五六七八九十百]+|[0-9]+)',nn=x=>/^[0-9]+$/.test(x)?+x:num(x);
  while(i<s.length){const rest=s.slice(i);let m;
   if(m=rest.match(new RegExp(`^(明治|大正|昭和|平成)(${K})年`))){flush();const e={明治:['めいじ','Minh Trị'],大正:['たいしょう','Đại Chính'],昭和:['しょうわ','Chiêu Hòa'],平成:['へいせい','Bình Thành']}[m[1]],n=nn(m[2]);out.push([m[0],e[0]+yomi(n,'年'),m[0],find(vi,[`năm ${e[1]} thứ ${n}`])]);st.ok++;i+=m[0].length;continue}
   if(m=rest.match(new RegExp(`^第(${K})(条|項|号)(の(?:[二三四五六七八九十]+|[0-9]+))?`))){flush();const n=nn(m[1]),sub=m[3]?nn(m[3].slice(1)):0,law=m[2]=='号'&&/年法律$/.test(s.slice(0,i));
     const num_=`${n}${sub?'-'+sub:''}`,v=find(vi,law?[`Luật số ${n}`]:[`${{条:'Điều',項:'Khoản',号:'Điểm'}[m[2]]} ${num_}`,...(m[2]=='号'?[`Điểm (${num_})`]:[])]);
     out.push([m[0],'だい'+yomi(n,m[2])+(sub?'の'+yomi(sub,''):''),m[0],v]);v?st.ok++:(st.no++,st.miss[m[0]]=(st.miss[m[0]]||0)+1);i+=m[0].length;continue}
   if(/^(法(第|（|施行の日)|令(第|（|」))/.test(rest)&&!/[一-龠]/.test(s[i-1]||'')){flush();const w=rest[0],v=find(vi,[w=='法'?'Luật':'Nghị định']);out.push([w,w=='法'?'ほう':'れい',w,v]);v?st.ok++:st.no++;i++;continue}
   const k=keys.find(k=>s.startsWith(k,i));
   if(k){flush();const v=find(vi,M[k].v);if(v)st.ok++;else{st.no++;st.miss[k]=(st.miss[k]||0)+1}out.push([k,/[一-龠々]/.test(k)?M[k].r||rd(k):'',k,v||'']);i+=k.length;continue}
   buf+=s[i++]}
  flush();const r=[];for(const x of out)if(typeof x=='string'&&typeof r[r.length-1]=='string')r[r.length-1]+=x;else r.push(x);return r};
 const id=(pre,no)=>pre=='tt'?pre+no.replace('の','n'):no=='附則'?pre+'fu':pre+num(no.replace(/第|条.*/g,''))+(/の/.test(no)?'-'+num(no.split('の')[1]):'');
 const laws=LAWS.flatMap(([file,law,pre])=>([M,keys]=pre=='kan'?KM:BM,JSON.parse(R(file+'.pairs.json'))).map(a=>{const i=a.key?pre+a.key:id(pre,a.no);return{id:i,law,no:a.no,vno:a.vno,jp:a.cap?tok(a.cap,a.vcap):[],t:a.cap,vi:a.vcap||(a.no=='附則'?'Trích lược':pre=='tt'||pre=='kan'?'':'Chế tài xử phạt'),ch:[a.ch,a.sec].filter(Boolean).join('　'),tip:N.tips[i]||'',p:a.p.map(p=>[tok(p[1],p[2]),p[2],p[1],p[0]])}}));
 return{laws,map,st}};
