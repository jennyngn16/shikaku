// Saved study data: kept in this browser, and synced to the viewer's private rows when signed in.
const Store=(()=>{const L=['eps','ans','voc','mark'],KEY='tsukanshi.v1';let d={eps:{},ans:{},voc:{},mark:{}},db=null,base='',cb=()=>{},failed=false;
try{const x=JSON.parse(localStorage.getItem(KEY));if(x)for(const l of L)d[l]=x[l]||{}}catch{}
const local=()=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}};
const id=k=>'k'+Array.from(new TextEncoder().encode(k),b=>b.toString(16).padStart(2,'0')).join('');
const chain={};const push=(l,k)=>{if(!db)return;const p=l+k;chain[p]=(chain[p]||Promise.resolve()).then(()=>db.doc(`${base}/${l}/${id(k)}`).set({k,...d[l][k]})).then(()=>{if(failed){failed=false;status()}},()=>{failed=true;status()})};
const status=()=>{const e=document.getElementById('sync');if(e)e.textContent=failed?'Chưa đồng bộ được. Dữ liệu vẫn lưu trên máy này.':db?'Đã đồng bộ giữa các thiết bị của bạn':'Đang lưu trên trình duyệt này'};
return{get:(l,k)=>{const v=d[l][k];return v&&!v.del?v:null},all:l=>Object.entries(d[l]).filter(([,v])=>!v.del),
set(l,k,v){d[l][k]={...v,t:Date.now()};local();push(l,k)},del(l,k){d[l][k]={del:1,t:Date.now()};local();push(l,k)},
async init(f){cb=f;status();try{const[a,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!a||!u)return status();const uid=await u.id();if(!uid)return status();base=`data/users/${uid}/lists`;
 for(const l of L){const s=await a.collection(`${base}/${l}`).get(),seen={};for(const x of s.docs){const v={...x.data()},k=v.k;delete v.k;seen[k]=v;if(!d[l][k]||v.t>d[l][k].t)d[l][k]=v}
  if(!db)db=a;for(const k in d[l])if(!seen[k]||d[l][k].t>seen[k].t)push(l,k)}
 local();status();cb()}catch{failed=!!db;status()}}}})();
