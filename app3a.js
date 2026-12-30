// ---------- العملة: سعر واحد معلن ووقته
function curRate(){ const r=(D&&D.rates)||{}; const iq=r.iqUsd||(r.iq?r.iq/100:null); return {iq:iq, iq100:r.iq||null, eg:r.eg||null, upd:r.iqUpd||r.egUpd||null}; }
function toUsd(v,c){ const q=curRate(); if(c==='USD') return v; if(c==='IQD') return q.iq? v/q.iq : null; if(c==='EGP') return q.eg? v/q.eg : null; return null; }
function fromUsd(u,c){ const q=curRate(); if(u===null) return null; if(c==='USD') return u; if(c==='IQD') return q.iq? u*q.iq : null; if(c==='EGP') return q.eg? u*q.eg : null; return null; }
function curSym(c){ return c==='IQD'?'دينار':c==='EGP'?'جنيه':'دولار'; }
function curDec(c){ return c==='IQD'?0:2; }
function curInit(){ const sel=document.getElementById('curSel')||document.getElementById('curSel2'); if(!sel) return;
  try{ const v=localStorage.getItem('khal-cur'); if(v) CUR=v; }catch(e){}
  sel.value=CUR;
  sel.onchange=function(){ CUR=sel.value; try{localStorage.setItem('khal-cur',CUR);}catch(e){} route(); };
}
function money(v,from){ const u=toUsd(Number(v),from); const m=fromUsd(u,CUR);
  if(m===null) return null; return num(m,curDec(CUR))+' '+curSym(CUR); }
function moneySub(v,from){ const u=toUsd(Number(v),from); if(u===null) return '';
  const others=['IQD','EGP','USD'].filter(function(c){return c!==CUR;});
  const c=others[0]; const m=fromUsd(u,c); return m===null?'':num(m,curDec(c))+' '+curSym(c); }
function rateLine(){ const q=curRate(); if(!q.iq||!q.eg) return '';
  return 'سعر التحويل: 100 دولار = '+num(q.iq100||q.iq*100,0)+' دينار (موازي بغداد) · 1 دولار = '+num(q.eg,2)+' جنيه'+(q.upd?(' · آخر تحديث '+hm(new Date(q.upd))):''); }
// ستايل بيتحمّل مع النسخة نفسها عشان يتجاوز كاش الصفحة على الموبايل
(function(){ try{ var st=document.createElement('style'); st.id='vstyle';
 st.textContent='nav.tabs{flex-wrap:wrap !important;overflow:visible !important;row-gap:4px}'+
  'nav.tabs a{flex:none}'+
  '@media(max-width:430px){nav.tabs a{padding:6px 10px !important;font-size:12.5px !important}.chips{gap:5px}.chip{padding:5px 10px;font-size:11.5px}}';
 document.head.appendChild(st); }catch(e){} })();
// خالد بورتال · قائمة الأقسام هي المصدر الوحيد. قسم جديد = سطر هنا + دالة رسم.
const SECTIONS=[
 {k:'home',   t:'الرئيسية', i:'🏠', r:renderHome},
 {k:'news',   t:'الأخبار',  i:'📰', r:renderNews},
 {k:'flights',t:'الطيران',  i:'✈️', r:renderFlights},
 {k:'jobs',   t:'الوظايف',  i:'💼', r:renderJobs},
 {k:'salary', t:'المرتب',   i:'🧮', r:renderSalary, nav:0},
 {k:'overtime',t:'أوفر تايم', i:'⏱️', r:renderOT, nav:0},
 {k:'problems',t:'مشاكل وحلول', i:'🧩', r:renderProblems},
 {k:'recs',   t:'التوصيات', i:'💡', r:renderRecs}
];
const AR='٠١٢٣٤٥٦٧٨٩';
const ar=s=>String(s);
const $=s=>document.querySelector(s);
let D=null,h24=false,Q='',SCOPE='الكل',SUB='',SUBSHOW=false,ESUB='cur',CSUB='films',CTAB='now',CUR='IQD',SCUR='IQD';
function num(n,dec){ if(n===null||n===undefined||isNaN(n))return '—';
  return Number(n).toLocaleString('en-US',{minimumFractionDigits:dec||0,maximumFractionDigits:dec||0}); }
function histDays(){ const h=(D&&D.hist)||{}; let all=[];
  ['eg','iq','gold'].forEach(function(k){ (h[k]||[]).forEach(function(p){ if(p&&p.t) all.push(new Date(p.t).getTime()); }); });
  if(!all.length) return 0; return (Math.max.apply(null,all)-Math.min.apply(null,all))/864e5; }
function chartNote(){ const h=D&&D.hist7;
  if(!h||!h.eg||h.eg.length<2) return 'الخط محتاج تاريخ يومي من المصدر، ولسه مفيش.';
  return 'الخط: '+num(h.eg.length,0)+' إغلاق يومي لحد '+h.asof+' · '+h.src+'. السعر فوق من المصدر اللحظي. الموازي العراقي مفيش له تاريخ يومي منشور، فمن غير خط.'; }
function match(x){ if(!Q)return true; const s=(x.t||x.n||'')+' '+(x.c||'')+' '+(x.m||'')+' '+(x.q||'')+' '+(x.scl||''); return s.toLowerCase().indexOf(Q.toLowerCase())>=0;}
function sec(k){ return (D.sections&&D.sections[k])||{items:[],upd:null,src:''}; }
const SRCMAP=[[/open\.er-api/gi,'مجمع أسعار عالمي'],[/xeiqd/gi,'سعر الصرف الموازي'],[/gold-api/gi,'سعر الذهب العالمي'],[/cbi\.iq/gi,'البنك المركزي العراقي'],[/reddit/gi,'ريديت']];
function srcAr(t){ let x=String(t||''); SRCMAP.forEach(function(p){ x=x.replace(p[0],p[1]); }); return x; }
function stamp(s){ if(!s.upd) return 'لسه ما اتحدثش';
  return 'آخر تحديث '+hm(new Date(s.upd))+' · '+age(s.upd)+(s.stale?' · الأرقام دي من آخر تحديث ناجح':'');}
function stampRates(){ const r=D.rates||{};
  const u=[r.egUpd,r.goldUpd,r.iqUpd].filter(Boolean).sort().pop();
  return u?('آخر تحديث للأسعار '+hm(new Date(u))+' · '+age(u)):'آخر تحديث للأسعار —';}
function stmp(iso,label){ if(!iso) return '<span class="stamp">'+(label||'آخر تحديث')+' —</span>';
  return '<span class="stamp">'+(label||'آخر تحديث')+' '+hm(new Date(iso))+' · '+age(iso)+'</span>'; }
function link(k,t){ if(k==='econ') k='news'; return '<a class="more" href="#'+k+'">'+(t||'عرض الكافة')+' →</a>'; }

// ---------- الاقتصاد
function mxCell(v,cur,dec){ if(v===null||v===undefined) return '<span class="unk">غير معروف</span>';
  return '<b>'+num(v,dec)+'</b> <span class="cu">'+(cur==='IQD'?'دينار':cur==='EGP'?'جنيه':cur==='USD'?'دولار':'')+'</span>'; }
function ratesTable(full){
  const r=D.rates||{};
  const t=function(ts){ return ts?hm(new Date(ts)):'—'; };
  const rows=[
    {k:'دولار أمريكي',
     eg:[mxCell(r.eg,'EGP',2)+'<div class="src">سوق · مجمع أسعار عالمي · '+t(r.egUpd)+'</div>', mxCell(null)],
     iq:[mxCell(r.cbiUsd,'IQD',0)+'<div class="src">رسمي · البنك المركزي العراقي · '+t(r.cbiUpd)+'</div>', mxCell(r.iqUsd,'IQD',0)+'<div class="src">موازي · سعر الصرف الموازي · '+t(r.iqUpd)+'</div>'],
     us:[mxCell(1,'USD',0)+'<div class="src">الأساس</div>']},
    {k:'دهب عيار 21',
     eg:[mxCell(r.gold,'EGP',0)+'<div class="src">محسوب من الأونصة × سعر الدولار · سعر الذهب العالمي · '+t(r.goldUpd)+'</div>'],
     iq:[mxCell(null)],
     us:[mxCell(r.goldOz,'USD',0)+'<div class="src">الأونصة · سعر الذهب العالمي · '+t(r.goldUpd)+'</div>']},
    {k:'جنيه مصري / دينار',
     eg:[mxCell(r.iqUsd&&r.eg?r.eg/r.iqUsd:null,'',4)+'<div class="src">محسوب من سعرين سوق</div>']}
  ];
  const head='<div class="mx"><div class="mxh"><span class="mxc0">البند</span><span>مصر</span><span>العراق</span><span>أمريكا</span></div>'+
   rows.map(function(x){ return '<div class="mxr"><div class="mck">'+x.k+'</div>'+
     '<div class="mcc">'+(x.eg?x.eg.join(''):'<span class="unk">غير معروف</span>')+'</div>'+
     '<div class="mcc">'+(x.iq?x.iq.join(''):'<span class="unk">غير معروف</span>')+'</div>'+
     '<div class="mcc">'+(x.us?x.us.join(''):'<span class="unk">غير معروف</span>')+'</div></div>'; }).join('')+'</div>';
  return head+(full?'<div class="note">كل رقم بمصدره ووقته. مفيش تحويل سعر من سوق لسوق: سعر مصر من مصدر مصري، والعراق من مصدرين عراقيين، والأونصة عالمية. خانة الذهب بالعراق «غير معروف» لأن مفيش مصدر عراقي منشور للجرام عندنا.</div>'
    :'<div class="note">الأسعار بتتحدث كل ساعة · '+chartNote()+'</div>');
}


function econCard(){
  return '<div class="card wide"><div class="ch"><h2>أسعار العملات والدهب</h2><span class="sub">بغداد</span>'+stmp((D.rates||{}).iqUpd)+'</div>'+
   ratesTable(false)+link('econ','كل الأرقام')+'</div>';
}
function alertCard(){
  const r=D.rates||{}, pct=D.alertPct||1.5;
  const par=r.iqUsd, prev=r.prev_iqUsd||r.iqUsd;
  const move=prev?((par-prev)/prev*100):0;
  const sign=move>0?'▲ ':move<0?'▼ ':'— ';
  return '<div class="card" style="margin-top:14px"><div class="ch"><h2>تنبيه الدولار الموازي</h2><span class="sub">حد <span dir="ltr">'+numL(pct,1)+'%</span></span></div>'+
   '<div class="alertbox"><div class="abig">'+numL(par,0)+' <span class="cu">دينار للدولار · موازي</span></div>'+
   '<div class="'+(move>0?'up':move<0?'dn':'')+'">'+sign+numL(Math.abs(move),2)+'% عن آخر قراءة ('+numL(prev,0)+')</div></div>'+
   '<div class="note">لو الدولار الموازي اتحرك أكتر من '+numL(pct,1)+'% في اليوم، بيوصلك تنبيه على واتساب من غير ما تراقب بنفسك. الرقم ده قابل للتغيير في أي وقت — قولي الحد اللي يريحك.</div></div>';
}
function renderEcon(){
  const r=D.rates||{};
  const tabs=[['cur','العملات'],['rd','ريديت اقتصادي']];
  const chips='<div class="chips" id="chips">'+tabs.map(t=>'<button class="chip" data-esub="'+t[0]+'" aria-pressed="'+(ESUB===t[0])+'">'+t[1]+'</button>').join('')+'</div>';
  const head='<h1 class="sec">الاقتصاد</h1>';
  if(ESUB==='rd'){
    const L=rdAll().filter(x=>(x.sub||'').toLowerCase()==='r/economics').filter(match).sort((a,b)=>(b.sc||0)-(a.sc||0));
    return head+'<div class="sub2">ريديت · الاقتصاد · أعلى الأسبوع · آخر تحديث '+hm(new Date((D.reddit&&D.reddit.upd)||Date.now()))+'</div>'+chips+
     '<div class="card">'+(L.length?L.map(x=>'<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div><div class="t">'+x.n+'</div>'+
       '<div class="m">'+subAr(x.sub)+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div>'+
       (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+'</div></a>').join(''):'<div class="empty">مفيش بوستات اقتصادية محفوظة الأسبوع ده.</div>')+'</div>';
  }
  return head+'<div class="sub2">'+stampRates()+' · المصادر: مجمع أسعار عالمي · سعر الصرف الموازي · سعر الذهب العالمي · تاريخ من ياهو فاينانس</div>'+chips+
   '<div class="card">'+ratesTable(true)+'</div>'+alertCard()+
   '<div class="card" style="margin-top:14px"><div class="ch"><h2>حاسبة المرتب</h2><span class="sub">تاب لوحده فوق</span></div>'+
   '<div class="salbox"><div class="k">1650 مقابل الموازي في بغداد</div><div class="v">'+num(r.iqUsd,0)+' دينار للدولار في السوق</div>'+
   '<div class="t">1250 دولار = '+num((D.sal||{}).amount,0)+' دينار · الحساب الكامل في تاب المرتب.</div></div>'+
   '<a class="more" href="#salary">افتح حاسبة المرتب →</a></div>';
}


// ---------- الأخبار
function newsRow(x){ return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener">'+
  (x.img?'<img src="'+x.img+'" alt="" loading="lazy">':'')+
  '<div><div class="t"><span class="tagn">'+x.scl+'</span>'+x.t+'</div>'+
  '<div class="m">'+x.m+' · '+age(x.ts)+'</div>'+(x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+'</div></a>';}
const ECONK=/دولار|جنيه|الجنيه|سعر الصرف|تضخم|inflation|econom|بنك|البنك|فايدة|فائدة|بورصة|أسهم|اسهم|stock|ذهب|gold|نفط|بترول|\boil\b|gdp|الناتج المحلي|imf|صندوق النقد|الدين العام|موازنة|budget|صادرات|واردات|استيراد|تصدير|تعريفة|جمارك|عملة|عملات|currency|forex|استثمار|invest|تمويل|credit rating|التصنيف الائتماني|المركزي|رواتب|معاش|أسعار|اسعار|غلاء/i;
const ECONSUBS=['economics','personalfinance','personalfinanceegypt','investing','stocks','economy','financialindependence'];
function isEcon(x){ const s=(x.sub||'').toLowerCase().replace(/^r\//,'');
  if(ECONSUBS.indexOf(s)>=0) return true;
  return ECONK.test((x.n||x.t||'')+' '+(x.y||'')); }
function rdCat(x){ const s=(x.sub||'').toLowerCase();
  if(isEcon(x)) return 'الاقتصاد';
  if(s.indexOf('egypt')>=0) return 'مصر';
  if(s.indexOf('iraq')>=0) return 'العراق';
  if(s.indexOf('socialmedia')>=0) return 'سوشيال ميديا';
  if(s.indexOf('logistics')>=0||s.indexOf('supplychain')>=0) return 'لوجيستكس';
  if(s.indexOf('sap')>=0) return 'SAP';
  if(s.indexOf('art')>=0||s.indexOf('music')>=0||s.indexOf('cinema')>=0) return 'أخبار الفن';
  if(s.indexOf('technology')>=0||s.indexOf('tech')>=0) return 'تكنولوجيا';
  return 'عالمي'; }
function subAr(sub){
  const R=D&&D.reddit; const key=String(sub||'').replace(/^r\//i,'').toLowerCase();
  const list=(R&&R.subs)||[];
  for(const x of list){ const o=(typeof x==='string')?{s:x,ar:''}:x; if((o.s||'').toLowerCase()===key) return o.ar||'ريديت'; }
  return 'ريديت';
}
function rdAll(){ const R=D&&D.reddit; return (R&&R.items)||[]; }
function rdList(){ let all=rdAll().filter(match);
  if(SUB) return all.filter(x=>(x.sub||'').toLowerCase()==='r/'+SUB.toLowerCase()).sort((a,b)=>(b.sc||0)-(a.sc||0));
  if(SCOPE==='الكل') return all.slice().sort((a,b)=>(b.sc||0)-(a.sc||0));
  return all.filter(x=>rdCat(x)===SCOPE); }
function subCount(name){ const k=('r/'+name).toLowerCase(); return rdAll().filter(x=>(x.sub||'').toLowerCase()===k).length; }
function newsCard(){
  const L=rdAll().filter(match).sort((a,b)=>(b.sc||0)-(a.sc||0));
  if(!L.length) return '<div class="card"><div class="ch"><h2>أهم الأخبار</h2></div><div class="empty">مفيش بوستات لحد دلوقتي.</div></div>';
  return '<div class="card"><div class="ch"><h2>أهم الأخبار</h2><span class="sub">ريديت · أعلى الأسبوع</span>'+stmp((D.reddit||{}).upd)+'</div>'+
   L.slice(0,6).map(x=>'<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div><div class="t">'+x.n+'</div>'+
     '<div class="m">'+x.sub+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div></div></a>').join('')+link('news','عرض كل الأخبار')+'</div>';
}
function newsCats(){
  const R=D&&D.reddit;
  const base=['الكل','الاقتصاد','مصر','العراق','عالمي'];
  const all=rdAll().filter(match);
  const cnt=function(c){ if(c==='الكل') return all.length;
    return all.filter(x=>rdCat(x)===c).length; };
  const rest=((R&&R.cats)||[]).filter(c=>base.indexOf(c)<0);
  const restOn=rest.map(c=>[c,cnt(c)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  return base.filter(c=>c==='الكل'||cnt(c)>0).concat(restOn);
}
function renderNews(){
  const R=D&&D.reddit;
  const cats=newsCats();
  if(cats.indexOf(SCOPE)<0) SCOPE='الكل';
  const L=rdList();
  return '<h1 class="sec">الأخبار</h1>'+
   '<div class="sub2">'+(R?(srcAr(R.src)+' · آخر تحديث '+hm(new Date(R.upd))+' · '+age(R.upd)):'ريديت · لسه مفيش تحديث')+'</div>'+
   '<div class="chips" id="chips">'+cats.map(x=>'<button class="chip" data-v="'+x+'" aria-pressed="'+(x===SCOPE&&!SUB)+'">'+x+'</button>').join('')+
   (SUB?'<button class="chip" data-sub="'+SUB+'" aria-pressed="true">r/'+SUB+' ✕</button>':'')+'</div>'+
   (L.length?('<div class="card">'+L.map(x=>'<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
     '<div class="t">'+x.n+'</div>'+
     '<div class="m">'+subAr(x.sub)+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div>'+
     (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
     '</div></a>').join('')+'</div>'):'')+
   econBlocks();
}
function econRedditSplit(){
  const R=D&&D.reddit;
  const all=rdAll().filter(isEcon);
  const eg=['r/egypt','r/personalfinanceegypt'];
  const isEg=function(x){ return eg.indexOf((x.sub||'').toLowerCase())>-1 || /مصر|الجنيه المصري|المصريين/.test((x.n||'')); };
  return {eg: all.filter(isEg), gl: all.filter(function(x){ return !isEg(x); })};
}
function econRow(x){
  return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div><div class="t">'+x.n+'</div>'+
   '<div class="m">'+subAr(x.sub)+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div>'+
   (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+'</div></a>';
}
function econBlocks(){
  const sp=econRedditSplit();
  return '<h2 class="gh" style="margin-top:18px">الاقتصاد</h2>'+
   '<div class="sub2">أخبار اقتصاد بس · مفيش عملات ولا دهب هنا، الأسعار في الصفحة الرئيسية</div>'+
   '<div class="card" style="margin-top:8px"><div class="ch"><h2 style="font-size:15px">الاقتصاد المصري</h2></div>'+
     (sp.eg.length?sp.eg.map(econRow).join(''):'<div class="empty">مفيش بوستات مصرية اقتصادية محفوظة الأسبوع ده.</div>')+'</div>'+
   '<div class="card" style="margin-top:12px"><div class="ch"><h2 style="font-size:15px">الاقتصاد العالمي والباقي</h2></div>'+
     (sp.gl.length?sp.gl.map(econRow).join(''):'<div class="empty">مفيش بوستات عالمية اقتصادية محفوظة الأسبوع ده.</div>')+'</div>';
}


// ---------- الوظايف
const JTAGS=[[/supply|سلسلة|سلاسل|إمداد/i,'سلاسل إمداد'],[/logistic|لوجست/i,'لوجستيات'],[/operation|عمليات/i,'عمليات'],
 [/warehouse|مخازن|مستودع/i,'مخازن'],[/data|بيانات|analyst|تحليل/i,'بيانات'],[/manager|مدير|head/i,'إدارة'],
 [/engineer|مهندس/i,'هندسة'],[/finance|مالي|محاسب/i,'مالية'],[/sales|مبيعات/i,'مبيعات']];
function jtags(x){ const t=(x.t||'')+' '+(x.q||''); const out=[];
  JTAGS.forEach(p=>{ if(p[0].test(t)&&out.length<3) out.push(p[1]); }); return out;}
function jobBox(x){ const tg=jtags(x);
  return '<a class="jb" href="'+x.u+'" target="_blank" rel="noopener"><div class="top">'+
   '<span class="badge">'+((x.c||'?').trim()[0]||'?')+'</span><span class="co">'+(x.c||'')+'</span></div>'+
   '<div class="t">'+x.t+'</div>'+
   '<div class="tags">'+tg.map(t=>'<span class="tag">'+t+'</span>').join('')+(x.m?'<span class="tag">'+x.m.split('،')[0].slice(0,18)+'</span>':'')+'</div></a>';}
function jobsCard(){
  const j=D&&D.jobs, L=(j&&j.rows)||[];
  return '<div class="card"><div class="ch"><h2>أهم الوظايف</h2>'+stmp(j&&j.upd)+'</div>'+
   (L.length?L.slice(0,3).map(function(x){ return '<div class="row"><div><div class="t">'+x.t+'</div><div class="m">'+x.c+' · '+x.m+'</div>'+
     '<div class="m" style="color:var(--green);font-weight:700">ملاءمة '+x.fit+'</div></div></div>'; }).join(''):'<div class="empty">مفيش وظايف دلوقتي.</div>')+
   link('jobs','عرض كل الوظايف')+'</div>';
}

function jobFull(x){
  const meta=[x.m,x.d].filter(Boolean).join(' · ');
  return '<div class="jcard"><div class="jh"><div class="jt">'+x.t+'</div><div class="jc2">'+(x.c||'')+'</div></div>'+
   (meta?'<div class="jm">'+meta+'</div>':'')+
   (x.req?'<div class="jr"><b>المتطلبات (من الإعلان):</b> '+x.req+'</div>'
        :'<div class="jr muted">صفحة الإعلان ما نشرتش المتطلبات بشكل نقدر نقراه، فمش هحطها من عندي.</div>')+
   '<a class="jbtn" href="'+x.u+'" target="_blank" rel="noopener">افتح الإعلان وقدّم →</a></div>';
}
function jpRow(x){
  const tag=(x.fit==='عالية')?'عالية':'متوسطة';
  return '<div class="jp"><div class="jpt">'+x.t+'</div>'+
   '<div class="jpco">'+x.c+' · '+x.m+'</div>'+
   '<div class="jpfit"><span class="tagx">ملاءمة '+tag+'</span> '+x.why+'</div>'+
   '<div class="jpm">'+(x.age||'')+'</div>'+
   '<div class="jpr">'+(x.req||'')+'</div>'+
   '<div class="jpbtn"><a class="jbtn" href="'+x.u+'" target="_blank" rel="noopener">قدم على هذه الوظيفة →</a></div></div>';
}
let JTAB='wz';
function renderJobs(){
  const j=D&&D.jobs;
  const head='<h1 class="sec">الوظايف</h1>';
  if(!j) return head+'<div class="card"><div class="empty">قائمة الوظايف بتتحدّث مع تقرير الصباح.</div></div>';
  const wz=j.wuzzuf||j.rows||[], li=j.linkedin||[];
  const tab=function(k,t){ return '<button class="chip" data-jtab="'+k+'" aria-pressed="'+(JTAB===k)+'">'+t+'</button>'; };
  let body;
  if(JTAB==='li'){
    body = li.length? '<div class="card">'+li.map(jpRow).join('')+'</div>'
      : '<div class="card"><div class="empty">'+(j.linkedinNote||'لينكدإن مش مقروء تلقائياً من غير جلسة مسجّلة، فمفيش أرقام من عندي.')+'</div></div>';
  } else {
    body = wz.length? '<div class="card">'+wz.map(jpRow).join('')+'</div>'
      : '<div class="card"><div class="empty">مفيش إعلانات مقروءة من Wuzzuf دلوقتي.</div></div>';
  }
  return head+'<div class="sub2">'+((JTAB==='li')?('LinkedIn · آخر قائمة محفوظة '+hm(new Date(j.liUpd||j.upd))+' · '+age(j.liUpd||j.upd)):('Wuzzuf · آخر تحديث '+hm(new Date(j.upd))+' · '+age(j.upd)))+'</div>'+
   '<div class="chips" id="jchips">'+tab('wz','Wuzzuf')+tab('li','LinkedIn')+'</div>'+
   (JTAB==='wz'?'<h2 class="gh">مرتّبة بالملاءمة لسيرتك</h2>':'')+body+
   '<div class="note">لينكات للإعلان الأصلي بس: مفيش تقديم، ولا فورم، ولا رسالة لأي شركة من هنا.</div>';
}



// ---------- مشاكل الناس على ريديت وإزاي حلوها
function renderProblems(){
  const P=window.__problems;
  const head='<h1 class="sec">مشاكل وحلول</h1>'+
   '<div class="note">مشاكل حقيقية كتبها أصحابها على ريديت، والحلول اللي الناس جربتها في التعليقات. كل واحدة بلينك البوست وصبّه وعدد التفاعل. الفكرة إنك تطلع منها مشروع، مش إنك تقرا حكاية.</div>';
  if(!P||!P.items||!P.items.length) return head+'<div class="card"><div class="empty">مفيش مشاكل محفوظة لسه.</div></div>';
  return head+P.items.map(function(x){
    return '<div class="card" style="margin-bottom:12px">'+
      '<div class="ch"><h2 style="font-size:15px">'+x.title+'</h2><span class="sub">'+x.sub+' · '+num(x.score,0)+' صوت · '+num(x.comments,0)+' تعليق · '+x.when+'</span></div>'+
      '<div class="row"><div><div class="t">المشكلة</div><div class="m">'+x.problem+'</div></div></div>'+
      '<div class="row"><div><div class="t">ليه تهمك</div><div class="m">'+x.why+'</div></div></div>'+
      '<div class="row"><div><div class="t">اللي الناس جربته والنتيجة</div><div class="m">'+x.tried+'</div></div></div>'+
      '<div class="row"><div><div class="t">فكرة مشروع</div><div class="m">'+x.idea+'</div></div></div>'+
      '<div class="row"><div><div class="t">أول خطوة</div><div class="m">'+x.step+'</div></div></div>'+
      '<a class="more" href="'+x.url+'" target="_blank" rel="noopener">البوست الأصلي على ريديت →</a></div>';
  }).join('');
}

// ---------- التوصيات (اقتراحات فقط، مش بتغيّر أي رقم)
function renderRecs(){
  const s=D.sections||{};
  const gaps=[];
  if(!window.__hadith) gaps.push('بلوك الأحاديث لسه مش منشور: مستني شرح منقول من شرح معتمد.');
  const srcs=[
    ['الأخبار','ريديت','https://www.reddit.com/'],
    ['الدولار الرسمي','البنك المركزي العراقي','https://cbi.iq/'],
    ['الدولار الموازي','سعر الصرف الموازي','https://xeiqd.com/'],
    ['الدهب','سعر الذهب العالمي','https://api.gold-api.com/price/XAU'],
    ['الأذكار','حصن المسلم','http://www.hisnmuslim.com/']
  ];
  const ideas=IDEAS;
  const _unused=[
    'اقتراح: نضيف عمود «آخر تحديث» لكل بلوك عشان تعرف الأرقام عمرها كام قبل ما تعتمد عليها.',
    'اقتراح: نضيف صفحة واحدة لكل دار عرض فيها مواعيد اليوم بدل ما تتكتب في الكارت.',
    'اقتراح: نضيف تنبيه على الموبايل لما سعر الدولار الموازي يتحرك أكتر من نسبة تحددها.',
    'اقتراح: نضيف مقارنة أسبوعية للدهب جنب جدول العملات.'
  ];
  return '<h1 class="sec">التوصيات</h1>'+
   '<div class="note">كل اللي هنا اقتراحات على الصفحة، مش قرارات. مفيش رقم رسمي أو أساسي بيتغير من هنا.</div>'+
   '<div class="card"><div class="ch"><h2>إيه الناقص دلوقتي</h2></div>'+
     (gaps.length?gaps.map(function(g){ return '<div class="row"><div><div class="t">'+g+'</div></div></div>'; }).join(''):'<div class="empty">مفيش نواقص معروفة دلوقتي.</div>')+'</div>'+
   '<div class="card" style="margin-top:12px"><div class="ch"><h2>مصادر الأخبار والأرقام</h2></div>'+
     srcs.map(function(x){ return '<a class="row" href="'+x[2]+'" target="_blank" rel="noopener"><div><div class="t">'+x[0]+'</div><div class="m">'+x[1]+'</div></div></a>'; }).join('')+'</div>'+
   '<div class="card" style="margin-top:12px"><div class="ch"><h2>اقتراحات على الصفحة</h2></div>'+
     ideas.map(function(i){ return '<div class="row"><div><div class="t">'+i+'</div></div></div>'; }).join('')+'</div>';
}

// ---------- كلام منتجات (ريديت)
function ptRow(x, full){
  return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
   '<div class="t">'+x.n+'</div>'+
   '<div class="m">'+subAr(x.sub)+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div>'+
   (x.v?'<div class="m" style="color:var(--green);font-weight:700">الحكم: '+x.v+'</div>':'')+
   (x.c?'<div class="m">الشكوى: '+x.c+'</div>':'')+
   (full?'<div class="m" style="color:var(--blue);font-weight:700">المصدر على ريديت ↗</div>':'')+
   '</div></a>';
}
function shopCard(){
  const p=D&&D.products;
  return '<div class="card"><div class="ch"><h2>كلام منتجات</h2>'+stmp(p&&p.upd)+'</div>'+
   (p&&p.items&&p.items.length?p.items.slice(0,2).map(function(x){return ptRow(x,false);}).join(''):'<div class="empty">الصفحة بتتحدث مع تقرير الصباح.</div>')+link('shop','عرض كلام المنتجات')+'</div>';
}
function renderShop(){
  const p=D&&D.products;
  if(!p||!p.items) return '<h1 class="sec">كلام منتجات</h1><div class="card"><div class="empty">مفيش بيانات لسه.</div></div>';
  return '<h1 class="sec">كلام منتجات</h1><div class="sub2">'+p.src+' · آخر تحديث '+hm(new Date(p.upd))+' · '+age(p.upd)+'</div>'+
   '<div class="note">الصفحة دي مش متجر. كلام ناس بتستخدم الحاجة سنين: السطر الأخضر حكمهم، واللي بعده الشكوى، ولينك المصدر تحت كل واحد.</div>'+
   '<div class="card">'+p.items.map(function(x){return ptRow(x,true);}).join('')+'</div>';
}

// ---------- شغل ولوجستيات
function renderWork(){
  const w=D&&D.worknews, head='<h1 class="sec">شغل ولوجستيات</h1>';
  if(!w||!w.items) return head+'<div class="card"><div class="empty">مفيش بيانات لسه.</div></div>';
  return head+'<div class="sub2">'+w.src+' · آخر تحديث '+hm(new Date(w.upd))+'</div>'+
   (w.li?'<div class="note">'+w.li+'</div>':'')+
   '<div class="card">'+w.items.map(function(x){
     return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
      '<div class="t">'+x.n+'</div>'+
      '<div class="m">'+subAr(x.sub)+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div>'+
      (x.y?'<div class="m" style="color:var(--green);font-weight:700">ليه يهمك: '+x.y+'</div>':'')+
      '</div></a>';}).join('')+'</div>';
}

// ---------- الطيران
function flRow(f){ return '<div class="row"><div><div class="t">'+f.d+'</div>'+
  '<div class="m">'+num(f.p,0)+' دولار · '+(f.l||'')+(f.c?' · '+f.c:'')+'</div></div></div>';}
function flightsCard(){
  const f=D&&D.flights;
  if(!f||!f.rows||!f.rows.length) return '<div class="card"><div class="ch"><h2>الطيران</h2></div><div class="empty">أسعار الطيران بتتحدث مع تقرير الصباح.</div></div>';
  const best=f.rows.slice().sort(function(a,b){ return a.usd-b.usd; }).slice(0,2);
  return '<div class="card"><div class="ch"><h2>الطيران</h2>'+stmp(f.upd,'أرخص رحلتين · آخر تحديث')+'</div>'+
   best.map(function(r){ const ch=(r.prev==null)?null:(r.usd-r.prev);
     return '<a class="row" href="'+gfUrl(r.o,r.d)+'" target="_blank" rel="noopener"><div>'+
       '<div class="t">'+r.dir+' · '+lat(r.date)+'</div>'+
       '<div class="m">'+numL(r.usd,2)+'$ · '+numL(Math.round(r.usd*((D.rates||{}).cbiUsd||1510)),0)+' دينار · '+numL(Math.round(r.usd*((D.rates||{}).cbeEgp||54.2996)),0)+' جنيه</div>'+
       '<div class="m">'+r.al+' · '+r.typ+'</div>'+
       '<div class="m">'+(ch==null?'سعر جديد':(ch>0.001?('▲ '+numL(ch,2)+' أغلى'):(ch<-0.001?('▼ '+numL(-ch,2)+' أرخص'):'زي إمبارح')))+'</div></div></a>'; }).join('')+
   link('flights','كل الرحلات والأسعار')+'</div>';
}
function gfUrl(o,d){ const dd=d.slice(5,7)+'/'+d.slice(8,10)+'/'+d.slice(0,4);
  const q=encodeURIComponent('Flights from '+o+' to '+(o==='BGW'?'CAI':'BGW')+' on '+dd+' one way');
  return 'https://www.google.com/travel/flights?q='+q+'&curr=USD&hl=en'; }
function flTable(rows,label){
  if(!rows.length) return '<div class="card"><div class="empty">مفيش رحلات '+label+' في الفحص الأخير.</div></div>';
  return '<div class="card"><div class="jtab" style="padding:0">'+rows.map(function(r){
    const iq=Math.round(r.usd*(curRate().iq||0)), eg=Math.round(r.usd*(curRate().eg||0));
    const ch=r.usd-r.prev, chs=ch>0?('<span class="up">▲ '+num(Math.abs(ch),2)+'$</span>'):(ch<0?('<span class="dn">▼ '+num(Math.abs(ch),2)+'$</span>'):'<span>زي ما هو</span>');
    return '<div class="frow"><div class="fc1"><div class="jt">'+r.dir+'</div><div class="jm2">'+r.date+' · '+r.dur+' · '+r.stops+'</div></div>'+
      '<div class="fc2"><div class="jlab">الوقت</div><bdi dir="ltr">'+r.dep+' → '+r.arr+'</bdi><div class="jlab" style="margin-top:6px">الشركة</div>'+r.al+'<div class="jm2"><bdi dir="ltr">'+r.code+'</bdi></div></div>'+
      '<div class="fc3"><div class="jlab">السعر (Duffel)</div><div class="jprice">'+num(r.usd,2)+' دولار</div>'+
        '<div class="jf"><span>بالتحويل: '+num(iq,0)+' دينار · '+num(eg,0)+' جنيه</span><span>مقابل الفحص السابق: '+chs+'</span>'+
        '<span>الشنط: '+(r.bag?r.bag:'غير معلن في بيانات Duffel')+'</span></div></div>'+
      '</div>'+
      '<div class="fcbar"><a class="jbtn" href="'+gfUrl(r.o,r.d)+'" target="_blank" rel="noopener">احجز الآن →</a></div></div>';
  }).join('')+'</div></div>';
}
function flPrice(usd){
  const R=D.rates||{};
  const iqRate=R.cbiUsd||1510, egRate=R.cbeEgp||54.2996;
  return {usd:numL(usd,2)+'$', iq:numL(Math.round(usd*iqRate),0)+' دينار', eg:numL(Math.round(usd*egRate),0)+' جنيه',
    capIQ:'مركزي العراق '+numL(iqRate,0)+' · 13 ديسمبر', capEG:'مركزي مصر '+numL(egRate,4)+' · 10 ديسمبر'};
}
function flBook(r){ return '<a class="jbtn sm" href="'+gfUrl(r.o,r.d)+'" target="_blank" rel="noopener">احجز →</a>'; }
function flChange(r){
  if(r.prev==null) return '<span class="ev">—</span>';
  const ch=r.usd-r.prev;
  if(ch>0.001) return '<span class="up">▲ '+numL(ch,2)+'</span>';
  if(ch<-0.001) return '<span class="dn">▼ '+numL(-ch,2)+'</span>';
  return '<span class="ev">زي قبل كده</span>';
}
function flBlock(label, days){
  if(!days.length) return '';
  const p0=flPrice(days[0].rows.length?days[0].rows[0].usd:0);
  let t='<div class="card" style="margin-bottom:12px">'+
   '<table class="ftab"><colgroup><col style="width:13%"><col style="width:25%"><col style="width:12%"><col style="width:14%"><col style="width:14%"><col style="width:12%"><col style="width:10%"></colgroup>'+
   '<thead><tr><th>الوقت</th><th>الشركة</th><th>دولار</th><th>دينار</th><th>مصري</th><th>التغيير</th><th></th></tr>'+
   '<tr class="rrow"><th></th><th></th><th>سعر التذكرة</th><th>'+p0.capIQ+'</th><th>'+p0.capEG+'</th><th></th><th></th></tr></thead><tbody>';
  days.forEach(function(d){
    t+='<tr class="dayrow"><td colspan="7">'+d.label+'</td></tr>';
    if(!d.rows.length){ t+='<tr><td colspan="7" class="na">غير متاح — مفيش عروض في البحث</td></tr>'; return; }
    d.rows.forEach(function(r){
      const p=flPrice(r.usd);
      t+='<tr><td><b>'+lat(r.dep)+'</b><div class="fsm">وصول '+lat(r.arr)+'</div></td>'+
         '<td><b>'+r.al+'</b><div class="fsm">'+r.typ+' · <span dir="ltr" class="ltr">'+r.code+'</span></div></td>'+
         '<td><b><span dir="ltr" class="ltr">'+p.usd+'</span></b></td>'+
         '<td>'+p.iq+'</td><td>'+p.eg+'</td>'+
         '<td class="fch"><span dir="ltr" class="ltr">'+flChange(r)+'</span></td>'+
         '<td>'+flBook(r)+'</td></tr>';
    });
  });
  t+='</tbody></table><div class="fdays">';
  days.forEach(function(d){
    t+='<div class="fday"><div class="fdayh">'+d.label+'</div>';
    if(!d.rows.length){ t+='<div class="fna">غير متاح — مفيش عروض في البحث</div></div>'; return; }
    d.rows.forEach(function(r){
      const p=flPrice(r.usd);
      t+='<div class="foff">'+
        '<div class="fr"><span class="k">الوقت</span><span class="v">'+lat(r.dep)+' <i>وصول '+lat(r.arr)+'</i></span></div>'+
        '<div class="fr"><span class="k">الشركة</span><span class="v">'+r.al+' <i>'+r.typ+' · <span dir="ltr" class="ltr">'+r.code+'</span></i></span></div>'+
        '<div class="fr"><span class="k">السعر دولار</span><span class="v">'+p.usd+' <i>سعر التذكرة الأصلي</i></span></div>'+
        '<div class="fr"><span class="k">السعر دينار</span><span class="v">'+p.iq+' <i>'+p.capIQ+'</i></span></div>'+
        '<div class="fr"><span class="k">السعر مصري</span><span class="v">'+p.eg+' <i>'+p.capEG+'</i></span></div>'+
        (r.prev!=null?('<div class="fr"><span class="k">التغيير</span><span class="v">'+flChange(r)+'</span></div>'):'')+
        '<div class="fbtns2">'+flBook(r)+'</div>'+
      '</div>';
    });
    t+='</div>';
  });
  return t+'</div></div>';
    }
