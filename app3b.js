function renderFlights(){
  const f=D&&D.flights;
  if(!f) return '<h1 class="sec">الطيران</h1><div class="card"><div class="empty">بيانات الرحلات بتتحدث مع تقرير الصباح.</div></div>';
  const days=(f.days||[]).slice();
  const rt=(f.rt||[]).map(function(x){ return {label:x.label, rows:[{al:x.al,code:x.code,typ:x.typ+' · رجوع '+x.rdep,dep:x.dep,arr:x.arr,usd:x.usd,prev:x.prev,o:x.o,d:x.d}]}; });
  return '<h1 class="sec">الطيران</h1><div class="sub2">'+srcAr(f.src)+' · آخر تحديث '+hm(new Date(f.upd))+'</div>'+
   '<div class="note">'+f.note+'</div>'+
   '<h2 class="sec2">ذهاب فقط</h2>'+flBlock('ذهاب فقط',days)+
   (rt.length?('<h2 class="sec2">ذهاب وعودة</h2>'+flBlock('ذهاب وعودة',rt)):'');
}


// ---------- المرتب
function salaryCard(){ const r=D.rates||{},s=D.sal||{};
  const below=(s.par&&s.base)?((s.base/s.par)*100):null;
  return '<div class="card"><div class="ch"><h2>سطر المرتب</h2><span class="sub">بالحساب مش بالتوصية</span></div>'+
   '<div class="salbox"><div class="k">1650 مقابل الموازي في بغداد</div><div class="v">'+(below?ar((100-below).toFixed(2))+'٪ تحت الموازي':'—')+'</div>'+
   '<div class="t">1250 دولار = '+num(s.amount,0)+' دينار · الموازي '+num(r.iqUsd,0)+' للدولار</div></div>'+
   link('salary','حاسبة المرتب')+'</div>';}
function renderSalary(){
  const r=D.rates||{}, egp=r.eg||54.3;
  return '<h1 class="sec">حاسبة المرتب</h1><div class="sub2">الدولار في مصر اليوم '+num(egp,2)+' جنيه · سعر السوق · مجمع أسعار عالمي'+(r.egUpd?(' · '+hm(new Date(r.egUpd))):'')+'</div>'+
   '<div class="card"><div class="ch"><h2>المبلغ اللي استلمته (دينار)</h2></div>'+
   '<input class="amt" id="amt" inputmode="numeric" value="2,062,500">'+
   '<div class="note">اكتب المبلغ بالدينار والنتيجة بتتحدث على طول</div></div>'+
   '<div id="res"></div>';
}

function calcSalary(){
  const inp=$('#amt'), out=$('#res'); if(!inp||!out) return;
  const r=D.rates||{}, egp=r.eg||54.3, per=1650;
  const v=parseFloat((inp.value||'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9.]/g,''))||0;
  const usd=v/per, egpAll=usd*egp;
  out.innerHTML='<div class="res">'+
   '<div class="b"><div class="l">المرتب بالدولار · على 1650</div><div class="v">'+num(usd,0)+' دولار</div>'+
     '<div class="s"><span dir="ltr">'+num(Math.round(v),0)+' ÷ 1650 = '+num(usd,2)+'</span></div></div>'+
   '<div class="b"><div class="l">بالجنيه المصري · بسعر مصر</div><div class="v">'+num(Math.round(egpAll),0)+' جنيه</div>'+
     '<div class="s"><span dir="ltr">'+num(usd,2)+' × '+num(egp,2)+' = '+num(egpAll,2)+'</span></div></div>'+
   '<div class="b"><div class="l">سعر الدولار المستخدم في مصر</div><div class="v">'+num(egp,2)+' جنيه</div>'+
     '<div class="s">سعر السوق · مجمع أسعار عالمي'+(r.egUpd?(' · '+hm(new Date(r.egUpd))):'')+'</div></div>'+
   '</div>';
  inp.oninput=calcSalary;
}


// ---------- التقويم
let calShift=0;
function calGrid(){
  const now=new Date();
  const base=new Date(now.getFullYear(), now.getMonth()+calShift, 1);
  const y=base.getFullYear(), m=base.getMonth();
  const startDow=new Date(y,m,1).getDay();
  const days=new Date(y,m+1,0).getDate();
  const ini=['ح','ن','ث','ر','خ','ج','س'];
  let cells=[];
  for(let i=0;i<startDow;i++) cells.push('<span class="cd e"></span>');
  for(let d=1;d<=days;d++){
    const t=(calShift===0&&d===now.getDate());
    cells.push('<span class="cd'+(t?' today':'')+'">'+ar(d)+'</span>');
  }
  let mn='';
  try{ mn=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{month:'long',year:'numeric'}).format(base); }catch(e){}
  return '<div class="cal"><div class="calh"><button class="cbtn" data-d="-1" aria-label="الشهر اللي فات">‹</button>'+
    '<span>'+mn+'</span><button class="cbtn" data-d="1" aria-label="الشهر الجاي">›</button></div>'+
    '<div class="calw">'+ini.map(function(x){return '<span>'+x+'</span>';}).join('')+'</div>'+
    '<div class="calg">'+cells.join('')+'</div></div>';
}
function calendarCard(){
  const now=new Date();
  let greg='',hij='';
  try{ greg=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);}catch(e){}
  try{ hij=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(now).replace(/\s*هـ\s*$/,'');}catch(e){}
  return '<div class="card"><div class="ch"><h2>التقويم</h2><span class="sub">'+(hij?hij+' هـ':'')+'</span></div>'+
    '<div class="calclock" id="calclk">'+hm(now)+'</div>'+
    '<div class="caldate">'+greg+'</div>'+calGrid()+'</div>';
}
function bindCal(){
  document.querySelectorAll('#view .cbtn').forEach(function(b){
    b.onclick=function(){ calShift+=parseInt(b.dataset.d,10); route(); };
  });
}

function renderCalendar(){
  const now=new Date();
  let greg='—',hij='—';
  try{ greg=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(now);}catch(e){}
  try{ hij=new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(now).replace(/\s*هـ\s*$/,'');}catch(e){}
  return '<h1 class="sec">التقويم</h1><div class="sub2">الساعة والتاريخ · بيتحدث لوحده مع كل فتحة للصفحة</div>'+
   '<div class="card" style="text-align:center;padding:30px 16px">'+
   '<div id="bigclk" style="font-size:46px;font-weight:800;letter-spacing:-1.5px">'+hm(now)+'</div>'+
   '<div style="font-size:11.5px;color:var(--grey);margin-top:2px">بتوقيت بغداد</div>'+
   '<div style="font-size:17px;font-weight:800;margin-top:20px">'+greg+'</div>'+
   '<div style="font-size:15.5px;font-weight:700;color:var(--grey);margin-top:6px">'+hij+' هـ</div>'+
   '<div style="margin-top:18px;text-align:start">'+calGrid()+'</div></div>';
}

// ---------- الرئيسية
const IDEAS=[
  'اقتراح: نضيف عمود «آخر تحديث» لكل بلوك عشان تعرف الأرقام عمرها كام قبل ما تعتمد عليها.',
  'اقتراح: نضيف صفحة واحدة لكل دار عرض فيها مواعيد اليوم بدل ما تتكتب في الكارت.',
  'اقتراح: نضيف تنبيه على الموبايل لما سعر الدولار الموازي يتحرك أكتر من نسبة تحددها.',
  'اقتراح: نضيف مقارنة أسبوعية للدهب جنب جدول العملات.'
];
let RECI=0;
function salaryCard(){
  return '<div class="card"><div class="ch"><h2>حساب المرتب</h2><span class="sub">دينار ← دولار ← جنيه</span></div>'+
   '<input class="amt" id="amt" inputmode="numeric" value="2,062,500">'+
   '<div class="note">اكتب المبلغ بالدينار والنتيجة بتتحدث على طول</div><div id="res"></div></div>';
}
function otCard(){ return '<div class="otwrap">'+renderOT(1).replace('<h2>الأرقام</h2>','<h2>الأوفر تايم</h2>')+'</div>'; }
function recsCard(){
  const n=IDEAS.length; RECI=((RECI%n)+n)%n;
  return '<div class="card"><div class="ch"><h2>التوصيات والمقترحات</h2><span class="sub">اقتراح واحد كل مرة</span></div>'+
   '<div class="adhbox" style="min-height:84px"><div class="adhtext" style="font-size:14px;max-width:32em" id="recTxt">'+IDEAS[RECI]+'</div></div>'+
   '<div class="adhbar"><button class="adhbtn" id="recPrev" type="button" aria-label="الاقتراح السابق">›</button>'+
   '<span class="adhpos" id="recPos">'+ar(RECI+1)+' من '+ar(n)+'</span>'+
   '<button class="adhbtn" id="recNext" type="button" aria-label="الاقتراح التالي">‹</button></div>'+
   '<div class="note"><a href="#recs" style="color:var(--blue);font-weight:800;text-decoration:none">كل التوصيات والمصادر →</a></div></div>';
}
function recsBind(){
  const pv=document.getElementById('recPrev'), nx=document.getElementById('recNext');
  if(!pv||!nx) return;
  const paint=function(){ const n=IDEAS.length; RECI=((RECI%n)+n)%n;
    const t=document.getElementById('recTxt'); if(t) t.textContent=IDEAS[RECI];
    const p=document.getElementById('recPos'); if(p) p.textContent=ar(RECI+1)+' من '+ar(n); };
  pv.onclick=function(){ RECI--; paint(); };
  nx.onclick=function(){ RECI++; paint(); };
}
function renderHome(){
  setTimeout(bindCal,0);
  return '<div class="top2">'+calendarCard()+adhkarCard()+'</div>'+econCard()+
   '<div class="grid2">'+salaryCard()+otCard()+'</div>'+
   '<div class="stack">'+recsCard()+alertCard()+newsCard()+jobsCard()+cinemaCard()+flightsCard()+'</div>';
}

// ---------- التوجيه والتحديث
function route(){
  let k=(location.hash||'#home').slice(1); if(k==='econ') k='news';
  const s=SECTIONS.find(x=>x.k===k)||SECTIONS[0];
  $('#view').innerHTML=s.r();
  if(typeof adhkarStart==='function') adhkarStart();
  document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.k===s.k));
  const chips=$('#chips');
  const sheet=document.getElementById('subsheet');
  if(sheet) sheet.onclick=e=>{const b=e.target.closest('.chip'); if(!b)return;
    const v=b.dataset.sub; SUB=(SUB===v)?'':v; SUBSHOW=false; route();};
  if(chips) chips.onclick=e=>{const b=e.target.closest('.chip'); if(!b)return;
    if(b.dataset.csub){ CSUB=b.dataset.csub; route(); return; }
    if(b.dataset.scur){ const nv=b.dataset.scur; const inp=document.getElementById('amt');
      if(inp&&nv!==SCUR){ const rr=D.rates||{}; const par=rr.iqUsd||1678.5, egp=rr.eg||54.3;
        const v=parseFloat((inp.value||'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^0-9.]/g,''))||0;
        const usd=(SCUR==='USD')?v:(SCUR==='EGP')?v/egp:v/par;
        const conv=(nv==='USD')?usd:(nv==='EGP')?usd*egp:usd*par;
        SCUR=nv; route(); const i2=document.getElementById('amt'); if(i2) i2.value=num(Math.round(conv),0); if(typeof calcSalary==='function') calcSalary(); return; }
      SCUR=nv; route(); return; }
    if(b.dataset.ctab){ CTAB=b.dataset.ctab; route(); return; }
    if(b.dataset.esub){ ESUB=b.dataset.esub; route(); return; }
    if(b.id==='moreSubs'){ SUBSHOW=!SUBSHOW; route(); return; }
    if(b.dataset.sub){ const v=b.dataset.sub; SUB=(SUB===v)?'':v; SUBSHOW=false; route(); return; }
    SCOPE=b.dataset.v; SUB=''; route();};
  if(s.k==='salary') calcSalary();
  if(s.k==='overtime') bindOT();
  if(document.getElementById('amt')) calcSalary();
  const jch=document.getElementById('jchips');
  if(jch) jch.onclick=function(e){ const b=e.target.closest('.chip'); if(!b)return; JTAB=b.dataset.jtab; route(); };
  if(document.getElementById('recPrev')) recsBind();
  if(s.k==='calendar') bindCal();
  window.scrollTo(0,0);
}
function baghDate(){ try{ return new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'Asia/Baghdad',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date()); }catch(e){ return D.date||''; } }
function baghDateShort(){ try{ return new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'Asia/Baghdad',weekday:'long',day:'numeric',month:'numeric'}).format(new Date()); }catch(e){ return D.date||''; } }
function hdHTML(){ return '<span class="dL">'+baghDate()+'</span><span class="dS">'+baghDateShort()+'</span>'; }
function hmHTML(d){ const s=hm(d), m=s.match(/^(.*?)\s(ص|م)$/); return m? m[1]+' <span class="ap">'+m[2]+'</span>' : s; }
function clocks(){
  const now=new Date();
  const cc=$('#calclk'); if(cc) cc.textContent=hm(new Date(now.toLocaleString('en-US',{timeZone:'Asia/Baghdad'})));
  const bc=$('#bigclk'); if(bc) bc.textContent=hm(new Date(now.toLocaleString('en-US',{timeZone:'Asia/Baghdad'})));
  $('#clkIQ').innerHTML=hmHTML(new Date(now.toLocaleString('en-US',{timeZone:'Asia/Baghdad'})));
  $('#clkEG').innerHTML=hmHTML(new Date(now.toLocaleString('en-US',{timeZone:'Africa/Cairo'})));
  const hd=$('#hdate'); if(hd) hd.innerHTML=hdHTML();
  const fd=$('#fdate'); if(fd) fd.textContent=baghDate();
  const hj=$('#hijri'); if(hj) hj.textContent=baghHijri();
}
function baghHijri(){ try{ return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{timeZone:'Asia/Baghdad',day:'numeric',month:'long',year:'numeric'}).format(new Date()).replace(/\s*هـ\s*$/,'')+' هـ'; }catch(e){ return ''; } }
function wxTop(){
  const w=(D.wx||{}).bag; if(!w){ $('#wxTop').textContent='—'; return; }
  const ic=w.code===0?'☀️':w.code<4?'🌤️':w.code<50?'☁️':w.code<70?'🌧️':w.code<80?'🌦️':'⛈️';
  $('#wxTop').textContent=ic+' '+ar(w.t)+'°';
}
async function load(){
  try{
    const r=await fetch('data.json?t='+Date.now(),{cache:'no-store'});
    D=await r.json();
  }catch(e){ if(!D){ $('#view').innerHTML='<div class="card"><div class="empty">مش قادر أقرا البيانات. جرّب تحديث الصفحة.</div></div>'; return; } }
  try{
    const rr=await fetch('reddit.json?t='+Date.now(),{cache:'no-store'});
    if(rr.ok){ const j=await rr.json();
      if(j&&j.news&&j.news.length){ D.sections.news.items=j.news.concat(D.sections.news.items||[]); D.sections.news.reddit={upd:j.upd,src:j.src}; } }
  }catch(e){}
  try{ const rp=await fetch('products.json?t='+Date.now(),{cache:'no-store'}); if(rp.ok) D.products=await rp.json(); }catch(e){}
  try{ const rw=await fetch('worknews.json?t='+Date.now(),{cache:'no-store'}); if(rw.ok) D.worknews=await rw.json(); }catch(e){}
  try{ const rn=await fetch('news_reddit.json?t='+Date.now(),{cache:'no-store'}); if(rn.ok) D.reddit=await rn.json(); }catch(e){}
  try{ const rf=await fetch('flights.json?t='+Date.now(),{cache:'no-store'}); if(rf.ok) D.flights=await rf.json(); }catch(e){}
  try{ const rj=await fetch('jobs_pdf.json?t='+Date.now(),{cache:'no-store'}); if(rj.ok) D.jobs=await rj.json(); }catch(e){}
  try{ const rp2=await fetch('problems.json?t='+Date.now(),{cache:'no-store'}); if(rp2.ok) window.__problems=await rp2.json(); }catch(e){}
  $('#hdate').innerHTML=hdHTML();
  $('#fdate').textContent=baghDate();
  $('#fgen').textContent=D.genAr?('آخر بناء للبيانات '+D.genAr):'';
  wxTop();
  adhkarStart();
  route();
  musicBar();
  curInit();
}
// ---------- شريط الصوت (مطر وريح بالكامل في المتصفح، بدون ملفات)
function musicBar(){
  if(document.getElementById('mbar')) return;
  var bar=document.createElement('div'); bar.id='mbar';
  bar.innerHTML='<span class="ml" id="mnow">مطر</span>'+
    '<button class="mb pv" id="mprev" aria-label="السابق">⏮</button>'+
    '<button class="mb" id="mplay" aria-label="تشغيل/إيقاف">▶</button>'+
    '<button class="mb" id="mnext" aria-label="التالي">⏭</button>'+
    '<input id="mvol" type="range" min="0" max="100" value="25" aria-label="مستوى الصوت">';
  document.body.appendChild(bar);
  var ctx=null,gain=null,cur=null,curKind='';
  function ensure(){ if(!ctx){ var A=window.AudioContext||window.webkitAudioContext; ctx=new A(); gain=ctx.createGain(); gain.gain.value=0.25; gain.connect(ctx.destination);} if(ctx.state==='suspended'){ctx.resume();} }
  function buf(sec){ var n=ctx.sampleRate*sec, b=ctx.createBuffer(1,n,ctx.sampleRate), d=b.getChannelData(0); var last=0;
    for(var i=0;i<n;i++){ var w=Math.random()*2-1; last=(last+0.02*w)/1.02; d[i]=last*3.5; } return b; }
  function stop(){ if(cur){ try{cur.stop?cur.stop():cur.disconnect();}catch(e){} cur=null; curKind=''; } document.querySelectorAll('#mbar .mb').forEach(function(b){ b.setAttribute('aria-pressed','false'); }); }
  function start(k){ ensure(); stop();
    var src=ctx.createBufferSource(); src.buffer=buf(4); src.loop=true;
    var f=ctx.createBiquadFilter(), f2=ctx.createBiquadFilter();
    if(k==='rain'){ f.type='highpass'; f.frequency.value=700; f2.type='lowpass'; f2.frequency.value=5200; }
    else { f.type='lowpass'; f.frequency.value=420; f2.type='lowpass'; f2.frequency.value=900; }
    src.connect(f); f.connect(f2); f2.connect(gain);
    if(k==='wind'){ var lfo=ctx.createOscillator(), lg=ctx.createGain(); lfo.frequency.value=0.12; lg.gain.value=180; lfo.connect(lg); lg.connect(f.frequency); lfo.start(); src._lfo=lfo; }
    src.start(); cur=src; curKind=k;
    document.querySelectorAll('#mbar .mb').forEach(function(b){ b.setAttribute('aria-pressed', b.dataset.k===k ? 'true':'false'); });
    try{ localStorage.setItem('khal-music',k); }catch(e){}
  }
  bar.addEventListener('click', function(e){ var b=e.target.closest('.mb'); if(!b) return;
    if(b.dataset.k==='stop'){ stop(); try{localStorage.removeItem('khal-music');}catch(e){} return; }
    if(curKind===b.dataset.k){ stop(); return; }
    start(b.dataset.k); });
  var vol=document.getElementById('mvol');
  try{ var sv=localStorage.getItem('khal-mvol'); if(sv) vol.value=sv; }catch(e){}
  vol.addEventListener('input', function(){ var v=Number(vol.value)/100; if(gain) gain.gain.value=v; try{localStorage.setItem('khal-mvol',vol.value);}catch(e){} });
  var KINDS=['rain','wind'], KI=0;
  function label(k){ var e=document.getElementById('mnow'); if(e) e.textContent=(k==='rain'?'مطر':k==='wind'?'ريح':'متوقف'); }
  var pb=document.getElementById('mplay'); if(pb) pb.onclick=function(){ if(curKind){ stop(); label(''); pb.textContent='▶'; } else { start(KINDS[KI]); label(KINDS[KI]); pb.textContent='⏸'; } };
  var nb=document.getElementById('mnext'); if(nb) nb.onclick=function(){ KI=(KI+1)%KINDS.length; if(curKind) start(KINDS[KI]); label(curKind?KINDS[KI]:''); };
  var vb=document.getElementById('mprev'); if(vb) vb.onclick=function(){ KI=(KI-1+KINDS.length)%KINDS.length; if(curKind) start(KINDS[KI]); label(curKind?KINDS[KI]:''); };
  document.addEventListener('visibilitychange', function(){ if(document.hidden){ stop(); var p=document.getElementById('mplay'); if(p) p.textContent='▶'; } });
}

let ADH=[], adhIdx=0, adhStarted=false, adhEvening=null;
function adhPaint(){
  const node=document.getElementById('adhkarBox'); if(!node||!ADH.length) return;
  const it=ADH[((adhIdx%ADH.length)+ADH.length)%ADH.length];
  const txt=it.t+(it.n&&it.n!=='1'?'  ·  تتقال '+ar(it.n)+' مرة':'');
  node.textContent=txt;
  node.classList.toggle('long', txt.length>110);
  const pos=document.getElementById('adhPos'); if(pos) pos.textContent=ar(adhIdx+1)+' من '+ar(ADH.length);
}
function adhStep(d){ if(!ADH.length) return; adhIdx=((adhIdx+d)%ADH.length+ADH.length)%ADH.length; adhPaint(); }
async function adhkarStart(){
  const el=document.getElementById('adhkarBox'); if(!el) return;
  const isEvening=(function(){ const h=parseInt(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Baghdad',hour:'2-digit',hour12:false}).format(new Date()),10); return h>=18||h<4; })();
  if(!ADH.length||adhEvening!==isEvening){
    try{ const r=await fetch('adhkar2.json?t='+Date.now(),{cache:'no-store'}); if(r.ok){ const j=await r.json(); ADH=(isEvening?j.evening:j.morning)||[]; if(!ADH.length) ADH=(j.items)||[]; adhEvening=isEvening; adhIdx=0; } }catch(e){}
  }
  const lbl=document.getElementById('adhkarWhen'); if(lbl) lbl.textContent=isEvening?'أذكار المساء':'أذكار الصباح';
  if(!ADH.length){ el.textContent='أذكار الصباح والمساء'; return; }
  const pb=document.getElementById('adhPrev'), nb=document.getElementById('adhNext');
  if(pb) pb.onclick=function(){ adhStep(-1); };
  if(nb) nb.onclick=function(){ adhStep(1); };
  adhPaint();
}

function theme(init){
  const cur=document.documentElement.getAttribute('data-theme')||'light';
  if(init){ let saved='light'; try{ saved=localStorage.getItem('khal-portal-theme')||'light'; }catch(e){} apply(saved,true); return; }
  apply(cur==='dark'?'light':'dark');
}
function apply(t,quiet){
  document.documentElement.setAttribute('data-theme',t);
  if(!quiet){ try{ localStorage.setItem('khal-portal-theme',t); }catch(e){} }
  const b=$('#theme'); if(b) b.textContent=(t==='dark'?'☀️':'🌙');
}
function boot(){
  $('#tabs').innerHTML=SECTIONS.filter(s=>s.nav!==0).map(s=>'<a href="#'+s.k+'" data-k="'+s.k+'"><i class="ti">'+(s.i||'')+'</i>'+s.t+'</a>').join('');
  $('#tog').onclick=()=>{h24=!h24;const b=$('#tog');b.textContent=h24?'🕐':'🕧';b.setAttribute('aria-label',h24?'ساعة 24':'ساعة 12');b.title=h24?'24 ساعة':'12 ساعة';clocks();};
  (function(){ const sb=$('#sbtn'), box=document.querySelector('.sbox'), qi=$('#q');
    if(sb&&box&&qi){ sb.onclick=function(){ box.classList.add('open'); qi.focus(); };
      qi.addEventListener('blur', function(){ setTimeout(function(){ if(!qi.value) box.classList.remove('open'); },120); }); } })();
  theme(true); $('#theme').onclick=()=>theme(false);
  $('#q').oninput=e=>{Q=e.target.value.trim(); route();};
  window.addEventListener('hashchange',route);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) load(); });
  clocks(); setInterval(clocks,15000);
  load(); setInterval(load,15*60*1000);
}
boot();


// ---------- حاسبة المرتب والأوفر تايم
const OT_DEF={salary:750000,monthDays:30,workDays:26,dayHours:10,otHours:35,mult:1.5};
function otLoad(){ try{ const o=JSON.parse(localStorage.getItem('khal-ot')||'null'); return Object.assign({},OT_DEF,o||{}); }catch(e){ return Object.assign({},OT_DEF); } }
function otSave(o){ try{ localStorage.setItem('khal-ot',JSON.stringify(o)); }catch(e){} }
function otCalc(o){
  const salary=+o.salary||0, md=+o.monthDays||0, wd=+o.workDays||0, dh=+o.dayHours||0, oth=+o.otHours||0, m=+o.mult||0;
  const dayRate = md>0 ? salary/md : null;
  const payable = dayRate===null ? null : dayRate*wd;
  const hourly = (dayRate===null || dh<=0) ? null : dayRate/dh;
  const otHour = hourly===null ? null : hourly*m;
  const otVal = otHour===null ? null : oth*otHour;
  const total = (payable===null||otVal===null) ? null : payable+otVal;
  return {salary:salary,md:md,wd:wd,dh:dh,oth:oth,m:m,dayRate:dayRate,payable:payable,hourly:hourly,otHour:otHour,otVal:otVal,total:total};
}
function renderOT(home){
  const o=otLoad();
  const wrap=home?'':'<h1 class="sec">حاسبة المرتب والأوفر تايم</h1><div class="sub2">الأرقام اللي تحت تجريبية وتقدر تغيرها · الحساب كله بيحصل في متصفحك</div>';
  const f=function(k,l,n){ return '<label class="otf"><span class="otl">'+l+'</span>'+
    '<input class="oti" id="ot_'+k+'" data-k="'+k+'" type="text" inputmode="decimal" autocomplete="off" value="'+o[k]+'">'+
    (n?'<span class="otn">'+n+'</span>':'')+'</label>'; };
  setTimeout(bindOT,0);
  return wrap+
   '<div class="card"><div class="ch"><h2>الأرقام</h2><span class="sub">أرقام تجريبية</span></div>'+
     '<div class="otgrid">'+
       f('salary','الراتب الشهري (دينار)','بالدينار')+
       f('monthDays','أيام الشهر','أيام الشهر كلها')+
       f('workDays','الأيام اللي اشتغلتها فعلاً','مش لازم 26 · ممكن 10')+
       f('dayHours','ساعات العمل في اليوم','افتراضي 10 · ممكن 9')+
       f('otHours','ساعات الأوفر تايم في الشهر','صفر لو مفيش أوفر تايم')+
       f('mult','معامل ساعة الأوفر تايم','1.5 = ساعة ونص')+
     '</div>'+
   '<div id="otout"></div>'+
     '<div class="otbtns"><button class="tog" id="otReset">رجّع الأرقام التجريبية</button><button class="tog" id="otCopy">انسخ النتيجة</button></div>'+
   '</div>'+
   '<div class="note">مفيش رقم بتكتبه بيتحفظ في الموقع أو بيترفع على أي سيرفر: الحساب في متصفحك، والقيم بتتخزن في ذاكرة المتصفح عندك بس.</div>';
}
function otText(o){
  const r=otCalc(o);
  if(r.total===null) return 'أيام الشهر أو ساعات العمل صفر، مفيش حساب.';
  const L=['حاسبة المرتب والأوفر تايم (أرقام تجريبية)',
    'الراتب الشهري: '+numL(r.salary,0)+' دينار',
    'أجر اليوم: '+numL(r.salary,0)+' ÷ '+numL(r.md,0)+' = '+numL(r.dayRate,2)+' دينار',
    'المستحق عن أيام العمل: '+numL(r.dayRate,2)+' × '+numL(r.wd,0)+' = '+numL(r.payable,2)+' دينار',
    'أجر الساعة: '+numL(r.dayRate,2)+' ÷ '+numL(r.dh,0)+' = '+numL(r.hourly,2)+' دينار',
    'أجر ساعة الأوفر تايم: '+numL(r.hourly,2)+' × '+numL(r.m,2)+' = '+numL(r.otHour,2)+' دينار',
    'قيمة الأوفر تايم: '+numL(r.oth,0)+' × '+numL(r.otHour,2)+' = '+numL(r.otVal,2)+' دينار',
    'الإجمالي: '+numL(r.payable,2)+' + '+numL(r.otVal,2)+' = '+numL(r.total,2)+' دينار'];
  return L.join('\n');
}
function otPaint(){
  const out=document.getElementById('otout'); if(!out) return;
  const o=otLoad(), r=otCalc(o);
  if(r.total===null){ out.innerHTML='<div class="empty">أيام الشهر وساعات العمل لازم يكونوا أكبر من صفر.</div>'; return; }
  const step=function(n,l,fml,v){ return '<div class="ostep"><div class="onum">'+ar(n)+'</div><div class="obody">'+
     '<div class="olab">'+l+'</div><div class="ofml">'+fml+'</div></div><div class="oval">'+v+'</div></div>'; };
  out.innerHTML='<div class="ottotal"><div class="ottl">الإجمالي المتوقع</div>'+
   '<div class="ottv" id="ottv">'+num(r.total,0)+' <span>دينار</span></div>'+
   '<div class="otts">المستحق عن أيام العمل '+num(r.payable,0)+' + قيمة الأوفر تايم '+num(r.otVal,0)+'</div></div>'+
   '<div class="otsteps">'+
    step(1,'أجر اليوم','الراتب الشهري ÷ أيام الشهر = '+num(r.salary,0)+' ÷ '+num(r.md,0),num(r.dayRate,2)+' <span class="ou">دينار</span>')+
    step(2,'المستحق عن أيام العمل','أجر اليوم × الأيام اللي اشتغلتها = '+num(r.dayRate,2)+' × '+num(r.wd,0),num(r.payable,0)+' <span class="ou">دينار</span>')+
    step(3,'أجر الساعة','أجر اليوم ÷ ساعات العمل في اليوم = '+num(r.dayRate,2)+' ÷ '+num(r.dh,0),num(r.hourly,2)+' <span class="ou">دينار</span>')+
    step(4,'أجر ساعة الأوفر تايم','أجر الساعة × المعامل = '+num(r.hourly,2)+' × '+num(r.m,2),num(r.otHour,2)+' <span class="ou">دينار</span>')+
    step(5,'قيمة الأوفر تايم','ساعات الأوفر × أجر ساعة الأوفر = '+num(r.oth,0)+' × '+num(r.otHour,2),num(r.otVal,0)+' <span class="ou">دينار</span>')+
    step(6,'الإجمالي','المستحق عن أيام العمل + قيمة الأوفر تايم = '+num(r.payable,0)+' + '+num(r.otVal,0),num(r.total,0)+' <span class="ou">دينار</span>')+
   '</div>';
}
function bindOT(){
  const wrap=document.getElementById('otout'); if(!wrap) return;
  otPaint();
  document.querySelectorAll('#view .oti').forEach(function(inp){
    inp.oninput=function(){
      const v=lat(inp.value).replace(/[^0-9.]/g,'');
      const o=otLoad(); o[inp.dataset.k]=v===''?0:parseFloat(v); otSave(o); otPaint();
    };
  });
  const rs=document.getElementById('otReset');
  if(rs) rs.onclick=function(){ otSave(Object.assign({},OT_DEF)); route(); };
  const cp=document.getElementById('otCopy');
  if(cp) cp.onclick=async function(){
    const txt=otText(otLoad());
    try{ await navigator.clipboard.writeText(txt); }catch(e){ const ta=document.createElement('textarea'); ta.value=txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(e2){} ta.remove(); }
    const old=cp.textContent; cp.textContent='اتنسخت ✓'; setTimeout(function(){ cp.textContent=old; },1600);
  };
}

// brand language switch (?en=1)
(function(){ try{ if(/[?&]en=1\b/.test(location.search)){ var b=document.getElementById('brandTxt'); if(b) b.textContent='Khaled Portal'; document.title='Khaled Portal'; } }catch(e){} })();
