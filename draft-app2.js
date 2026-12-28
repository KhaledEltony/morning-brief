// البوابة: قائمة الأقسام هي المصدر الوحيد. قسم جديد = سطر هنا + دالة رسم.
const SECTIONS=[
 {k:'home',   t:'الرئيسية',  r:renderHome},
 {k:'news',   t:'الأخبار',   r:renderNews},
 {k:'purch',  t:'المشتريات', r:renderPurch},
 {k:'cinema', t:'السينما',   r:renderCinema},
 {k:'flights',t:'الطيران',   r:renderFlights},
 {k:'jobs',   t:'الوظايف',   r:renderJobs},
 {k:'salary', t:'المرتب',    r:renderSalary}
];
let D0=null;const AR='٠١٢٣٤٥٦٧٨٩', ar=x=>String(x).replace(/[0-9]/g,d=>AR[+d]);
let D=null,h24=true;
const $=s=>document.querySelector(s);
function hm(d){let h=d.getHours(),m=d.getMinutes();if(!h24){const ap=h<12?'ص':'م';h=h%12||12;return ar(h)+':'+ar(String(m).padStart(2,'0'))+' '+ap;}return ar(String(h).padStart(2,'0'))+':'+ar(String(m).padStart(2,'0'));}
function clocks(){const now=new Date();
 $('#clkIQ').textContent=hm(new Date(now.toLocaleString('en-US',{timeZone:'Asia/Baghdad'})));
 $('#clkEG').textContent=hm(new Date(now.toLocaleString('en-US',{timeZone:'Africa/Cairo'})));}
async function wx(){const spots=[['بغداد',33.31,44.36],['القاهرة',30.04,31.24]];let out='';
 for(const [nm,la,lo] of spots){try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code`,{cache:'no-store'});
  const j=await r.json(),t=Math.round(j.current.temperature_2m),wc=j.current.weather_code;
  const ic=wc===0?'☀️':wc<4?'🌤️':wc<50?'☁️':wc<70?'🌧️':wc<80?'🌦️':'⛈️';
  out+=`<i>${ic} ${nm} ${ar(t)}°</i>`;}catch(e){out+=`<i>${nm} —</i>`;}}
 $('#wxmini').innerHTML=out;}
function renderHome(){const c=D.cur,s=D.sal;
 return `<h1>صباح الخير يا خالد</h1><div class="bluf">${D.bluf}</div>
 <h2><span class="n">١</span>العملات والدهب</h2>
 <div class="cards">${[['الدولار في مصر · CBE',c.eg,'جنيه',c.egchg,c.egsrc,1],['الدولار في العراق · الموازي (لكل ١٠٠ دولار)',c.iq,'دينار',c.iqchg,c.iqsrc,0],['دهب عيار ٢١ · مصر',c.gold,'جنيه',c.goldchg,c.goldsrc,0]].map(x=>`<div class="card"><div class="lab">${x[0]}</div><div class="big"${x[5]?' id="egbig"':''}>${x[1]}<span>${x[2]}</span></div><div class="sl">${x[3]}</div><div class="src">${x[4]}</div></div>`).join('')}</div>
 <div class="live" id="live">آخر تحديث للدولار: —</div>
 <div class="sal"><div class="k">سطر المرتب · ١٦٥٠ مقابل الموازي</div><div class="v">${s.below}٪ تحت الموازي</div><div class="t">١٦٥٠ = ${s.pct}٪ من الموازي (${s.par}) · ١٢٥٠ دولار = ${s.amount} دينار · حساب مش توصية</div></div>
 <h2><span class="n">٢</span>أرخص تذكرة</h2><div class="fl">${D.fl.slice(0,2).map(f=>`<div class="fc"><div class="d">${f.d}</div><div class="p">${f.p}<span> دولار</span></div><div class="l"><span class="${f.k}">${f.c}</span></div></div>`).join('')}</div>`;}
function renderNews(){
 setTimeout(()=>{const scopes=['مصر','العراق','الشرق الأوسط','عالمي'];let fs='الكل',so='eng';
  const bar=$('#newsbar');if(!bar)return;
  bar.innerHTML=scopes.map(x=>`<button class="chip" data-v="${x}">${x}</button>`).join('')+`<select class="sel" id="so"><option value="eng">بالتفاعل</option><option value="com">الأكتر تعليقات</option></select>`;
  const paint=()=>{bar.querySelectorAll('.chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v==fs?'true':'false'));
   let L=D.news.filter(x=>fs=='الكل'||x.scl==fs);
   if(so=='eng')L.sort((a,b)=>(b.v+b.c*2)-(a.v+a.c*2));else L.sort((a,b)=>b.c-a.c);
   $('#news').innerHTML=L.map((x,i)=>`<div class="ni"><div class="top"><span class="rk">${i+1}</span><a class="t" href="${x.u}" target="_blank" rel="noopener">${x.t}</a></div><div class="q">${x.q}</div><div class="y">ليك انت: ${x.y}</div><div class="m"><span class="tag ${x.sc}">${x.scl}</span>${x.m}</div></div>`).join('');};
  bar.onclick=e=>{const b=e.target.closest('.chip');if(!b)return;fs=(fs==b.dataset.v?'الكل':b.dataset.v);paint();};
  bar.onchange=e=>{if(e.target.id=='so'){so=e.target.value;paint();}};paint();},0);
 return '<h1>الأخبار</h1><div class="bar" id="newsbar"></div><div id="news"></div>';}
function renderPurch(){return `<h1>المشتريات</h1><div class="note">من ملف الأسبوع · ${D.weekdate}</div><div class="pu">${D.pu.map(p=>`<div class="pc"><div class="g">${p.g}</div><a class="nm" href="${p.u}" target="_blank" rel="noopener">${p.n}</a><div class="pr">${p.p}<span> دينار</span></div><div class="src">${p.s}</div></div>`).join('')}</div>`;}
function renderCinema(){return `<h1>السينما</h1><div class="note">من ملف الأسبوع · ${D.weekdate}</div><div class="note">القسم بيتغذى من ملف الأربع، وهيتضاف هنا في التحديث الجاي.</div>`;}
function renderFlights(){return `<h1>تذاكر الطيران</h1><div class="fl">${D.fl.map(f=>`<div class="fc"><div class="d">${f.d}</div><div class="p">${f.p}<span> دولار</span></div><div class="l">${f.l}<br><span class="${f.k}">${f.c}</span> عن إمبارك (${f.prev})</div></div>`).join('')}</div>`;}
function renderJobs(){return `<h1>الوظايف</h1>${D.jobs.map(j=>`<div class="jc" style="margin-bottom:10px"><div class="t">${j.t}</div><div class="c">${j.c} · ${j.m}</div><div class="f">الملاءمة: ${j.f}</div><a href="${j.u}" target="_blank" rel="noopener">قدّم</a></div>`).join('')}`;}
function renderSalary(){
 setTimeout(()=>{const inp=$('#salin'),out=$('#salout');
  const calc=()=>{const raw=(inp.value||'').replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٬/g,'');const v=parseFloat(raw.replace(/[^0-9.]/g,''))||0;
   const off=D.sal.par?1520:1520, par=parseFloat(String(D.cur.iq).replace(/[^0-9]/g,''))/100||1679;
   const egp=parseFloat(D.liveEGP||54.33);
   const usdOff=v/off, usdPar=v/par, eOff=usdOff*egp, ePar=usdPar*egp;
   out.innerHTML=`<div class="cards">
    <div class="card"><div class="lab">بالسعر الرسمي (١٥٢٠)</div><div class="big">${ar(Math.round(eOff).toLocaleString('en-US').replace(/,/g,'٬'))}<span>جنيه</span></div><div class="sl">${ar(usdOff.toFixed(1))} دولار</div><div class="src">الدولار ${ar(egp.toFixed(2))} جنيه</div></div>
    <div class="card"><div class="lab">بالموازي في بغداد (${ar(Math.round(par))})</div><div class="big">${ar(Math.round(ePar).toLocaleString('en-US').replace(/,/g,'٬'))}<span>جنيه</span></div><div class="sl">${ar(usdPar.toFixed(1))} دولار</div><div class="src">سعر الشارع</div></div>
    <div class="card"><div class="lab">الفرق</div><div class="big">${ar(Math.round(eOff-ePar).toLocaleString('en-US').replace(/,/g,'٬'))}<span>جنيه</span></div><div class="sl">لصالح الرسمي</div><div class="src">على نفس المبلغ</div></div></div>`;};
  inp.oninput=calc;calc();},0);
 return `<h1>حاسبة المرتب</h1>
 <div class="card" style="margin-bottom:10px"><div class="lab">المبلغ اللي استلمته (دينار)</div>
 <input id="salin" value="٢٬٠٦٢٬٥٠٠" inputmode="numeric" style="width:100%;border:0;background:transparent;font:inherit;font-size:24px;font-weight:800;margin-top:4px;color:var(--ink)">
 <div class="src">اكتب الرقم وتشوف النتيجة تحت على طول</div></div>
 <div id="salout"></div>`;}
function route(){const k=(location.hash||'#home').slice(1);const s=SECTIONS.find(x=>x.k==k)||SECTIONS[0];
 $('#view').innerHTML=s.r();document.querySelectorAll('#tabs a').forEach(a=>a.classList.toggle('on',a.dataset.k==s.k));
 if(s.k=='home')refreshEG();window.scrollTo(0,0);}
async function refreshEG(){const el=$('#egbig'),line=$('#live');if(!el||!line)return;
 try{const r=await fetch('https://open.er-api.com/v6/latest/USD',{cache:'no-store'});const j=await r.json();
  D.liveEGP=j.rates.EGP;el.firstChild.textContent=ar(j.rates.EGP.toFixed(2));line.textContent='آخر تحديث للدولار: '+hm(new Date())+' · الموازي والدهب من تقرير الصباح';}
 catch(e){line.textContent='آخر تحديث للدولار: — (تعذر التحديث، آخر قيمة وصلت)';}}
async function boot(){
 D=await (await fetch('data.json',{cache:'no-store'})).json();
 $('#tabs').innerHTML=SECTIONS.map(s=>`<a href="#${s.k}" data-k="${s.k}">${s.t}</a>`).join('');
 $('#fdate').textContent=D.date;$('#tickline').textContent=D.news.slice(0,6).map(n=>'● '+n.t).join('   ');
 $('#tog').onclick=()=>{h24=!h24;$('#tog').textContent=h24?'٢٤ ساعة':'١٢ ساعة';clocks();};
 clocks();setInterval(clocks,20000);wx();setInterval(wx,15*60*1000);
 window.addEventListener('hashchange',route);route();setInterval(()=>{if((location.hash||'#home')=='#home')refreshEG();},15*60*1000);}
boot();
