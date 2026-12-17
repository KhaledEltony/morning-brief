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
 {k:'cinema', t:'السينما',  i:'🎬', r:renderCinema},
 {k:'flights',t:'الطيران',  i:'✈️', r:renderFlights},
 {k:'jobs',   t:'الوظايف',  i:'💼', r:renderJobs},
 {k:'freelance',t:'العمل الحر', i:'💻', r:renderFreelance},
 {k:'salary', t:'المرتب',   i:'🧮', r:renderSalary, nav:0},
 {k:'overtime',t:'أوفر تايم', i:'⏱️', r:renderOT, nav:0},
 {k:'problems',t:'مشاكل وحلول', i:'🧩', r:renderProblems},
 {k:'recs',   t:'التوصيات', i:'💡', r:renderRecs, nav:0},
 {k:'tasks',  t:'المهام',   i:'🗒️', r:renderTasks, nav:0}
];
const AR='٠١٢٣٤٥٦٧٨٩';
const ar=s=>String(s);
const $=s=>document.querySelector(s);
let FPLAT='الكل',FTAG='';
let D=null,h24=false,Q='',SCOPE='الكل',SUB='',SUBSHOW=false,ESUB='cur',CSUB='films',CTAB='now',CUR='IQD',SCUR='IQD';
function num(n,dec){ if(n===null||n===undefined||isNaN(n))return '—';
  return Number(n).toLocaleString('en-US',{minimumFractionDigits:dec||0,maximumFractionDigits:dec||0}); }
function hm(d){let h=d.getHours(),m=d.getMinutes();
  if(!h24){const ap=h<12?'ص':'م';h=h%12||12;return ar(h)+':'+ar(String(m).padStart(2,'0'))+' '+ap;}
  return ar(String(h).padStart(2,'0'))+':'+ar(String(m).padStart(2,'0'));}
function age(ts){ if(!ts)return ''; const d=(Date.now()-new Date(ts))/1000;
  if(d<0) return 'لسه'; if(d<90)return 'دلوقتي';
  if(d<3600) return 'قبل '+ar(Math.round(d/60))+' دقيقة';
  if(d<86400*2) return 'قبل '+ar(Math.round(d/3600))+' ساعة';
  if(d<86400*30) return 'قبل '+ar(Math.round(d/86400))+' يوم'; return '';}
function pct(now,prev){ if(!now||!prev)return null; const p=(now-prev)/prev*100; return p; }
function pctHtml(p){ if(p===null)return '<span class="c">—</span>';
  if(Math.abs(p)<0.005) return '<span class="c" style="color:#a1a1a6">ثابت</span>';
  const up=p>0, s=(up?'▲ ':'▼ ')+ar(Math.abs(p).toFixed(2))+'٪';
  return '<span class="c '+(up?'up':'dn')+'">'+s+'</span>';}
function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function numL(n,dec){ if(n===null||n===undefined||isNaN(n))return '—';
  return Number(n).toLocaleString('en-US',{minimumFractionDigits:dec||0,maximumFractionDigits:dec||0}); }
function lat(s){ return String(s==null?'':s).replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c);}); }
function hm(d){let h=d.getHours(),m=d.getMinutes();
  if(!h24){const ap=h<12?'ص':'م';h=h%12||12;return ar(h)+':'+ar(String(m).padStart(2,'0'))+' '+ap;}
  return ar(String(h).padStart(2,'0'))+':'+ar(String(m).padStart(2,'0'));}
function age(ts){ if(!ts)return ''; const d=(Date.now()-new Date(ts))/1000;
  if(d<0) return 'لسه'; if(d<90)return 'دلوقتي';
  if(d<3600) return 'قبل '+ar(Math.round(d/60))+' دقيقة';
  if(d<86400) return 'قبل '+ar(Math.round(d/3600))+' ساعة';
  if(d<86400*30) return 'قبل '+ar(Math.round(d/86400))+' يوم'; return '';}
function pct(now,prev){ if(!now||!prev)return null; const p=(now-prev)/prev*100; return p; }
function pctHtml(p){ if(p===null)return '<span class="c">—</span>';
  if(Math.abs(p)<0.005) return '<span class="c" style="color:#a1a1a6">ثابت</span>';
  const up=p>0, s=(up?'▲ ':'▼ ')+ar(Math.abs(p).toFixed(2))+'٪';
  return '<span class="c '+(up?'up':'dn')+'">'+s+'</span>';}
function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function lat(s){ return String(s==null?'':s).replace(/[٠-٩]/g,function(c){return '٠١٢٣٤٥٦٧٨٩'.indexOf(c);}); }
function hm(d){let h=d.getHours(),m=d.getMinutes();
  if(!h24){const ap=h<12?'ص':'م';h=h%12||12;return ar(h)+':'+ar(String(m).padStart(2,'0'))+' '+ap;}
  return ar(String(h).padStart(2,'0'))+':'+ar(String(m).padStart(2,'0'));}
function age(ts){ if(!ts)return ''; const d=(Date.now()-new Date(ts))/1000;
  if(d<0) return 'لسه'; if(d<90)return 'دلوقتي';
  if(d<3600) return 'قبل '+ar(Math.round(d/60))+' دقيقة';
  if(d<86400) return 'قبل '+ar(Math.round(d/3600))+' ساعة';
  if(d<86400*30) return 'قبل '+ar(Math.round(d/86400))+' يوم'; return '';}
function pct(now,prev){ if(!now||!prev)return null; const p=(now-prev)/prev*100; return p; }
function pctHtml(p){ if(p===null)return '<span class="c">—</span>';
  if(Math.abs(p)<0.005) return '<span class="c" style="color:#a1a1a6">ثابت</span>';
  const up=p>0, s=(up?'▲ ':'▼ ')+ar(Math.abs(p).toFixed(2))+'٪';
  return '<span class="c '+(up?'up':'dn')+'">'+s+'</span>';}
function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function age(ts){ if(!ts)return ''; const d=(Date.now()-new Date(ts))/1000;
  if(d<0) return 'لسه'; if(d<90)return 'دلوقتي';
  if(d<3600) return 'قبل '+ar(Math.round(d/60))+' دقيقة';
  if(d<86400) return 'قبل '+ar(Math.round(d/3600))+' ساعة';
  if(d<86400*30) return 'قبل '+ar(Math.round(d/86400))+' يوم'; return '';}
function pct(now,prev){ if(!now||!prev)return null; const p=(now-prev)/prev*100; return p; }
function pctHtml(p){ if(p===null)return '<span class="c">—</span>';
  if(Math.abs(p)<0.005) return '<span class="c" style="color:#a1a1a6">ثابت</span>';
  const up=p>0, s=(up?'▲ ':'▼ ')+ar(Math.abs(p).toFixed(2))+'٪';
  return '<span class="c '+(up?'up':'dn')+'">'+s+'</span>';}
function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function pct(now,prev){ if(!now||!prev)return null; const p=(now-prev)/prev*100; return p; }
function pctHtml(p){ if(p===null)return '<span class="c">—</span>';
  if(Math.abs(p)<0.005) return '<span class="c" style="color:#a1a1a6">ثابت</span>';
  const up=p>0, s=(up?'▲ ':'▼ ')+ar(Math.abs(p).toFixed(2))+'٪';
  return '<span class="c '+(up?'up':'dn')+'">'+s+'</span>';}
function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function pctHtml(p){ if(p===null)return '<span class="c">—</span>';
  if(Math.abs(p)<0.005) return '<span class="c" style="color:#a1a1a6">ثابت</span>';
  const up=p>0, s=(up?'▲ ':'▼ ')+ar(Math.abs(p).toFixed(2))+'٪';
  return '<span class="c '+(up?'up':'dn')+'">'+s+'</span>';}
function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function spark(arr,w,h){ w=w||64;h=h||22; const v=(arr||[]).map(p=>p.v).filter(x=>typeof x==='number');
  if(v.length<2) return '<svg class="spark" viewBox="0 0 '+w+' '+h+'"><line x1="1" y1="'+(h/2)+'" x2="'+(w-1)+'" y2="'+(h/2)+'" stroke="#d2d2d7" stroke-width="1.4" stroke-dasharray="3 3"/></svg>';
  const mn=Math.min.apply(null,v),mx=Math.max.apply(null,v),rng=(mx-mn)||1;
  const pts=v.map((x,i)=>((i/(v.length-1))*w).toFixed(1)+','+(h-2-((x-mn)/rng)*(h-4)).toFixed(1)).join(' ');
  const col=v[v.length-1]>=v[0]?'#c0392b':'#1a7f37';
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none"><polyline points="'+pts+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}

function chart7(arr,w,h){ w=w||92;h=h||26;
  const pts=(arr||[]).filter(p=>p&&typeof p.v==='number'&&p.d).map(p=>({d:new Date(p.d+'T00:00:00Z').getTime(),v:p.v})).sort((a,b)=>a.d-b.d);
  if(pts.length<2) return '';
  const t0=pts[0].d, t1=pts[pts.length-1].d, span=(t1-t0)||1;
  const vs=pts.map(p=>p.v), mn=Math.min.apply(null,vs), mx=Math.max.apply(null,vs), rng=(mx-mn)||1;
  const px=p=>(2+((p.d-t0)/span)*(w-6)).toFixed(1), py=p=>(h-4-((p.v-mn)/rng)*(h-9)).toFixed(1);
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+
    '<line x1="2" y1="'+(h-1)+'" x2="'+(w-2)+'" y2="'+(h-1)+'" stroke="#d2d2d7" stroke-width="1"/>'+
    '<polyline points="'+pts.map(p=>px(p)+','+py(p)).join(' ')+'" fill="none" stroke="#8e8e93" stroke-width="1.6" stroke-linejoin="round"/>'+
    '<circle cx="'+px(pts[pts.length-1])+'" cy="'+py(pts[pts.length-1])+'" r="2.6" fill="#0071e3"/></svg>';
}
function histDays(){ const h=(D&&D.hist)||{}; let all=[];
  ['eg','iq','gold'].forEach(function(k){ (h[k]||[]).forEach(function(p){ if(p&&p.t) all.push(new Date(p.t).getTime()); }); });
  if(!all.length) return 0; return (Math.max.apply(null,all)-Math.min.apply(null,all))/864e5; }
function chartNote(){ const h=D&&D.hist7;
  if(!h||!h.eg||h.eg.length<2) return 'الخط محتاج تاريخ يومي من المصدر، ولسه مفيش.';
  return 'الخط: '+num(h.eg.length,0)+' إغلاق يومي لحد '+h.asof+' · '+h.src+'. السعر فوق من المصدر اللحظي. الموازي العراقي مفيش له تاريخ يومي منشور، فمن غير خط.'; }
function match(x){ if(!Q)return true; const s=(x.t||x.n||'')+' '+(x.c||'')+' '+(x.m||'')+' '+(x.q||'')+' '+(x.scl||''); return s.toLowerCase().indexOf(Q.toLowerCase())>=0;}
function sec(k){ return (D.sections&&D.sections[k])||{items:[],upd:null,src:''}; }
const SRCMAP=[[/elcinema/gi,'السينما المصرية'],[/open\.er-api/gi,'مجمع أسعار عالمي'],[/xeiqd/gi,'سعر الصرف الموازي'],[/gold-api/gi,'سعر الذهب العالمي'],[/cbi\.iq/gi,'البنك المركزي العراقي'],[/reddit/gi,'ريديت']];
function srcAr(t){ let x=String(t||''); SRCMAP.forEach(function(p){ x=x.replace(p[0],p[1]); }); return x; }
function stamp(s){ if(!s.upd) return 'لسه ما اتحدثش';
  return 'آخر تحديث '+hm(new Date(s.upd))+' · '+age(s.upd)+(s.stale?' · الأرقام دي من آخر تحديث ناجح':'');}
function stampRates(){ const r=D.rates||{};
  const L=[r.egUpd,r.goldUpd,r.iqUpd].filter(Boolean); let u=null;
  L.forEach(function(x){ if(!u||new Date(x).getTime()>new Date(u).getTime()) u=x; });
  return u?('آخر تحديث للأسعار '+hm(new Date(u))+' · '+age(u)):'آخر تحديث للأسعار —';}
function stmp(iso,label){ if(!iso) return '<span class="stamp">'+(label||'آخر تحديث')+' —</span>';
  return '<span class="stamp">'+(label||'آخر تحديث')+' '+hm(new Date(iso))+' · '+age(iso)+'</span>'; }
function link(k,t){ if(k==='econ') k='news'; return '<a class="more" href="#'+k+'">'+(t||'عرض الكافة')+' →</a>'; }

// ---------- الاقتصاد
function mxCell(v,cur,dec){ if(v===null||v===undefined) return '<span class="unk">غير معروف</span>';
  return '<b>'+num(v,dec)+'</b> <span class="cu">'+(cur==='IQD'?'دينار':cur==='EGP'?'جنيه':cur==='USD'?'دولار':'')+'</span>'; }
function ratesTable(full){
  const r=D.rates||{};
  const t=function(ts){ return ts?(hm(new Date(ts))+' · '+age(ts)):'—'; };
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
  return head+(full?'<div class="note">كل رقم بمصدره ووقته. مفيش تحويل سعر من سوق لسوق: سعر مصر من مصدر مصري، والعراق من مصدرين عراقيين، والأونصة عالمية. خانة الذهب بالعراق «غير معروف» لأن مفيش مصدر عراقي منشور للجرام عندنا. الدولار والدهب بيتسحبوا لحظة التحميل؛ الموازي في بغداد آخر لقطة مسجّلة.</div>'
    :'<div class="note">الدولار والدهب بيتجابوا من المصدر لحظة ما تفتح الصفحة أو تعمل ريفريش. الموازي في بغداد آخر لقطة مسجّلة (موقعه مش بيسمح بالسحب من المتصفح)، ووقته مكتوب جنبه.</div>');
}


function ratesUpd(){ const r=D.rates||{}; const L=[r.egUpd,r.goldUpd,r.iqUpd,r.cbiUpd].filter(Boolean); if(!L.length) return null;
  let best=L[0]; L.forEach(function(x){ if(new Date(x).getTime()>new Date(best).getTime()) best=x; }); return best; }
function econCard(){
  return '<div class="card wide"><div class="ch"><h2>أسعار العملات والدهب</h2><span class="sub">بغداد</span>'+stmp(ratesUpd(),'آخر تحديث للأسعار')+'</div>'+
   ratesTable(false)+link('econ','كل الأرقام')+'</div>';
}
function alertCard(){
  const r=D.rates||{}, pct=D.alertPct||1.5;
  const par=r.iqUsd, prev=r.prev_iqUsd||r.iqUsd;
  const move=prev?((par-prev)/prev*100):0;
  const sign=move>0?'▲ ':move<0?'▼ ':'— ';
  return '<div class="card"><div class="ch"><h2>تنبيه الدولار الموازي</h2><span class="sub">حد <span dir="ltr">'+numL(pct,1)+'%</span></span></div>'+
   '<div class="alertbox"><div class="abig">'+numL(par,0)+' <span class="cu">دينار للدولار · موازي</span></div>'+
   '<div class="'+(move>0?'up':move<0?'dn':'')+'">'+sign+numL(Math.abs(move),2)+'% عن آخر قراءة ('+numL(prev,0)+')</div></div>'+
   stmp(r.iqUpd,'آخر قراءة · آخر تحديث')+
   '<div class="note">لو الدولار الموازي اتحرك أكتر من '+numL(pct,1)+'% في اليوم، بيوصلك تنبيه على واتساب من غير ما تراقب بنفسك. الرقم ده قابل للتغيير في أي وقت — قولي الحد اللي يريحك.</div></div>';
}
function renderEcon(){
  const r=D.rates||{};
  const tabs=[['cur','العملات'],['rd','ريديت اقتصادي']];
  const chips='<div class="chips" id="chips">'+tabs.map(t=>'<button class="chip" data-esub="'+t[0]+'" aria-pressed="'+(ESUB===t[0])+'">'+t[1]+'</button>').join('')+'</div>';
  const head='<h1 class="sec">الاقتصاد</h1>';
  if(ESUB==='rd'){
    const L=rdAll().filter(x=>(x.sub||'').toLowerCase()==='r/economics').filter(match).sort((a,b)=>(b.sc||0)-(a.sc||0));
    return head+'<div class="sub2">ريديت · الاقتصاد · أعلى الأسبوع · آخر تحديث '+hm(new Date((D.reddit&&D.reddit.upd)||Date.now()))+(((D.reddit||{}).upd)?(' · '+age(D.reddit.upd)):'')+'</div>'+chips+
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
function gnAll(){ const G=D&&D.gnews; return (G&&G.items)||[]; }
function gnAge(dt){ if(!dt) return ''; const d=new Date(dt); return isNaN(d)?'':age(d.toISOString()); }
function gnRow(x){
  return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
    '<div class="t">'+x.n+'</div>'+
    '<div class="m"><span class="srcbadge">من '+x.sub+'</span>'+(gnAge(x.dt)?gnAge(x.dt):'')+'</div>'+
    (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
    '</div></a>';
}
function gnCard(all){
  const G=D&&D.gnews, L=gnAll();
  if(!L.length) return '';
  const S=(G&&G.srcs&&G.srcs.length)?G.srcs.join(' · '):'مصادر عربية عالمية';
  return '<div class="card"><div class="ch"><h2>مصادر عالمية</h2><span class="sub">'+S+'</span>'+stmp(G&&G.upd)+'</div>'+
    L.map(gnRow).join('')+'</div>';
}
function renderNews(){
  // صفحة الأخبار: بلوك مصادر عالمية فوق، وبلوك ريديت تحته مرتب بالأصوات. مفيش فلاتر ولا تبويبات.
  const R=D&&D.reddit, G=D&&D.gnews, GL=gnAll();
  const L=(rdAll()||[]).slice().sort(function(a,b){ return (b.sc||0)-(a.sc||0); });
  const stamps=[];
  if(R&&R.upd) stamps.push(new Date(R.upd).getTime());
  if(G&&G.upd) stamps.push(new Date(G.upd).getTime());
  const newest=stamps.length?new Date(Math.max.apply(null,stamps)).toISOString():'';
  const redditCard=L.length?('<div class="card">'+L.map(function(x){
     return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
       '<div class="t">'+x.n+'</div>'+
       '<div class="m"><span class="srcbadge">من ريديت</span>'+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق'+(gnAge(x.dt)?(' · '+gnAge(x.dt)):'')+'</div>'+
       (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
       '</div></a>'; }).join('')+'</div>'):'';
  return '<h1 class="sec">الأخبار</h1>'+
   '<div class="sub2">'+(newest?('ريديت + مصادر عالمية عربية · آخر تحديث '+hm(new Date(newest))+' · '+age(newest)):'ريديت · لسه مفيش تحديث')+'</div>'+
   (GL.length?gnCard(true):'')+
   redditCard;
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
   '<div class="note">التحديث مش تلقائي: Wuzzuf بيتقري بسكريبت عند الطلب، ولينكدإن محتاج جلسة مسجّلة — عشان كده الطابع فوق بيقول آخر قراءة فعلية.</div>'+
   '<div class="note">لينكات للإعلان الأصلي بس: مفيش تقديم، ولا فورم، ولا رسالة لأي شركة من هنا.</div>';
}



// ---------- السينما
function poster(x){ return '<a class="poster" href="'+x.u+'" target="_blank" rel="noopener">'+
  (x.img?'<img src="'+x.img+'" alt="" loading="lazy">':'')+
  '<div class="t">'+x.t+'</div>'+(x.r?'<div class="r"><span class="star">★</span> '+ar(x.r)+' / 10</div>':'')+'</a>';}
function adhkarCard(){
  return '<div class="card adhcard"><div class="ch"><h2>أذكار</h2><span class="sub" id="adhkarWhen">حسب وقت الجهاز</span></div>'+
   '<div class="adhbox"><div id="adhkarBox" class="adhtext">—</div></div>'+
   '<div class="adhbar"><button class="adhbtn" id="adhPrev" type="button" aria-label="الذكر السابق">›</button>'+
   '<span class="adhpos" id="adhPos"></span>'+
   '<button class="adhbtn" id="adhNext" type="button" aria-label="الذكر التالي">‹</button></div>'+
   '<div class="note" id="adhkarSrc">المصدر: حصن المسلم</div></div>';
}
function hadithCard(){
  const H=window.__hadith||null;
  if(!H||!H.items||!H.items.length) return '';
  const i=(new Date().getDate())%H.items.length, it=H.items[i];
  return '<div class="card"><div class="ch"><h2>حديث اليوم</h2><span class="sub">'+it.grade+'</span></div>'+
   '<div class="adhtext">'+it.matn+'</div>'+
   (it.isnad?'<div class="note">السند: '+it.isnad+'</div>':'')+
   (it.sharh?'<div class="note">الشرح: '+it.sharh+'</div>':'')+
   '<a class="more" href="'+it.src+'" target="_blank" rel="noopener">المصدر →</a></div>';
}
function cinemaCard(){
  const s=sec('cinema'), cs=s.cinemas||{}, PM={};
  (s.items||[]).forEach(function(x){ if(x.u&&x.img) PM[x.u]=x.img; });
  const seen={}, L=[];
  ['iq','eg'].forEach(function(k){ (cs[k]||[]).forEach(function(c){ (c.films||[]).forEach(function(f){
    if(f.times&&f.times.length&&!seen[f.u]&&isFilm(f.u)&&hasPlot(f.u)){ seen[f.u]=1; L.push({t:f.t,u:f.u,img:PM[f.u],cin:c.n,times:f.times,p:f.p,cur:f.cur}); } }); }); });
  return '<div class="card"><div class="ch"><h2>أهم أخبار السينما</h2>'+stmp(s.upd)+'</div>'+
   (L.length?L.slice().sort(function(a,b){ const wa=(window.__works||{})[a.u]||{}, wb=(window.__works||{})[b.u]||{}; return (wb.plot?1:0)-(wa.plot?1:0); }).slice(0,3).map(filmCard).join(''):'<div class="empty">مفيش أفلام.</div>')+
   link('cinema','عرض صفحة السينما')+'</div>';
}

function t12(t){ const m=/^(\d{1,2}):(\d{2})\s?(am|pm)$/i.exec((t||'').trim()); if(!m) return t;
  let h=parseInt(m[1],10); const ap=(m[3]||'').toLowerCase()==='pm'?'م':'ص'; h=h%12||12; return ar(h)+':'+ar(m[2])+' '+ap; }
function likes(){ try{ return JSON.parse(localStorage.getItem('khal-cinema-likes')||'{}'); }catch(e){ return {}; } }
function toggleLike(id){ const L=likes(); if(L[id]) delete L[id]; else L[id]=Date.now();
  try{ localStorage.setItem('khal-cinema-likes',JSON.stringify(L)); }catch(e){}
  route(); }
function suggestFor(f, all, cinName){
  const L=likes();
  const same=(all||[]).filter(function(x){ return x.u!==f.u; });
  if(!same.length) return null;
  const sameCin=same.filter(function(x){ return x.cin===cinName; });
  const pool=sameCin.length?sameCin:same;
  const likedNames=Object.keys(L);
  const likedInPool=pool.filter(function(x){ return L[x.u]; });
  const pick=(likedInPool.length?likedInPool:pool)[0];
  const basis=sameCin.length?'من الأفلام المعروضة في نفس السينما':'من الأفلام المعروضة في نفس البلد';
  return {f:pick,basis:basis};
}
function cinemaGroup(label,arr){
  if(!arr||!arr.length) return '';
  return '<h2 class="gh">'+label+'</h2>'+arr.map(function(c){
    const films=(c.films||[]).filter(function(f){return f.times&&f.times.length && isFilm(f.u) && hasPlot(f.u);});
    const noT=(c.films||[]).filter(function(f){return isFilm(f.u) && hasPlot(f.u);}).length-films.length;
    return '<div class="card" style="margin-bottom:12px"><div class="ch"><h2 style="font-size:15px">'+(c.nAr||c.n)+'</h2><span class="sub">'+(c.cityAr||'')+'</span></div>'+
      (films.length? films.map(function(f){
        return filmCard({t:f.t,u:f.u,img:(window.__posters||{})[f.u],cin:(c.nAr||c.n),times:f.times});}).join('')
       : '<div class="empty">المصدر بينشر أفلام السينما دي من غير مواعيد، فمش هحط أوقات من عندي.</div>')+
      (noT&&films.length?'<div class="note">فيه '+ar(String(noT))+' أفلام على صفحة السينما من غير مواعيد منشورة.</div>':'')+
      '</div>';
  }).join('');
}
function isFilm(u){ const w=(window.__works||{})[u]; if(!w||!w.kind) return true; return w.kind.indexOf('فيلم')>-1; }
function hasPlot(u){ const w=(window.__works||{})[u]; return !!(w&&String(w.plot_ar||'').trim()); }
function filmCard(x){
  const wd=(window.__works||{})[x.u]||{};
  const pm=x.img||wd.img;
  const nm=wd.title_ar||x.t||'بدون عنوان';
  const bell=(function(){ try{ return JSON.parse(localStorage.getItem('khal-notify')||'{}')[x.u]?1:0; }catch(e){ return 0; } })();
  return '<div class="fcard">'+
   '<div class="fposter">'+(pm?'<img src="'+pm+'" alt="" loading="lazy">':'<div class="ph">'+nm.slice(0,1)+'</div>')+'</div>'+
   '<div class="fbody"><div class="ftitle">'+nm+'</div>'+
    '<div class="fbtns">'+(wd.trailer?'<a class="fbtn" href="'+wd.trailer+'" target="_blank" rel="noopener">▶ الإعلان</a>':'')+
      '<button class="fbell'+(bell?' on':'')+'" data-notify="'+x.u+'" aria-pressed="'+!!bell+'">🔔 عند العرض</button></div>'+
    (wd.r?'<div class="fmeta">التقييم ★ '+ar(wd.r)+'</div>':'')+
    ((wd.year||(wd.genres_ar&&wd.genres_ar.length))?'<div class="fmeta">'+(wd.year?ar(wd.year):'')+((wd.year&&wd.genres_ar&&wd.genres_ar.length)?' · ':'')+((wd.genres_ar&&wd.genres_ar.length)?wd.genres_ar.join(' · '):'')+'</div>':'')+
    (wd.cast_ar&&wd.cast_ar.length?'<div class="fmeta">البطولة: '+wd.cast_ar.slice(0,3).join(' · ')+'</div>':'')+
    (wd.plot_ar?'<div class="fplot">'+wd.plot_ar+'</div>':'')+
    '<div class="fbtns2"><a class="jbtn" href="'+(wd.ar_url||x.u)+'" target="_blank" rel="noopener">المواعيد والأسعار والتفاصيل →</a></div>'+
   '</div></div>';
}
function bindNotify(){ document.querySelectorAll('[data-notify]').forEach(function(b){ b.onclick=function(){
  let m={}; try{ m=JSON.parse(localStorage.getItem('khal-notify')||'{}'); }catch(e){}
  if(m[b.dataset.notify]){ delete m[b.dataset.notify]; b.classList.remove('on'); b.setAttribute('aria-pressed','false'); }
  else { m[b.dataset.notify]=1; b.classList.add('on'); b.setAttribute('aria-pressed','true'); }
  try{ localStorage.setItem('khal-notify', JSON.stringify(m)); }catch(e){} }; }); }
function cinemaTabs(s){
  const tb=(s&&s.tabs)||null;
  const list=[['films','أفلام معروضة'],['series','مسلسلات'],['soon','أفلام جاية'],['box','بوكس أوفيس']];
  return '<div class="chips" id="chips">'+list.map(x=>'<button class="chip" data-csub="'+x[0]+'" aria-pressed="'+(CSUB===x[0])+'">'+x[1]+(tb&&tb[x[0]]?' · '+num(tb[x[0]].length,0):'')+'</button>').join('')+
    '<select class="tog" id="curSel2" aria-label="عملة الأسعار" style="margin-inline-start:auto"><option value="IQD">دينار</option><option value="EGP">جنيه</option><option value="USD">دولار</option></select></div>';
}
function posterGrid(list){
  return '<div class="card"><div class="pgrid" style="grid-template-columns:repeat(3,1fr)">'+list.map(function(x){
    return '<a class="pc" href="'+x.u+'" target="_blank" rel="noopener">'+(x.img?'<img src="'+x.img+'" alt="" loading="lazy">':'')+
      '<span class="nm">'+(((window.__works||{})[x.u]||{}).title_ar||x.t||'بدون عنوان')+'</span></a>'; }).join('')+'</div></div>';
}
function renderCinema(){
  const s=(window.__cinema&&window.__cinema.cinemas)?window.__cinema:sec('cinema'), cs=s.cinemas||{}, tb=s.tabs||null;
  const PM={}; (s.items||[]).forEach(function(x){ if(x.u&&x.img) PM[x.u]=x.img; });
  ['series','now','soon','box'].forEach(function(k){ ((tb&&tb[k])||[]).forEach(function(x){ if(x.u&&x.img) PM[x.u]=x.img; }); });
  window.__posters=PM; window.__works=(s.works||{});
  const head='<h1 class="sec">السينما</h1><div class="sub2">'+srcAr(s.src)+' · '+stamp(s)+'</div>';
  const TT=[['now','حالياً'],['soon','قريباً'],['imdb','IMDb']];
  const chips='<div class="chips" id="chips">'+TT.map(function(t){ return '<button class="chip" data-ctab="'+t[0]+'" aria-pressed="'+(CTAB===t[0])+'">'+t[1]+'</button>'; }).join('')+'</div>';
  let body='';
  if(CTAB==='imdb'){ body=imdbTab(); }
  else if(CTAB==='soon'){
    const soon=((tb&&tb.soon)||[]).filter(function(x){ return isFilm(x.u); });
    body=soon.length?posterGrid(soon):'<div class="card"><div class="empty">مفيش أفلام قريبة منشورة دلوقتي.</div></div>';
  } else {
    const rank={}; ((tb&&tb.box)||[]).forEach(function(x,i){ rank[x.u]=i; });
    const seen={}, now=[];
    ['iq','eg'].forEach(function(k){ (cs[k]||[]).forEach(function(c){ (c.films||[]).forEach(function(f){
      if(seen[f.u]||!f.times||!f.times.length||!isFilm(f.u)) return; seen[f.u]=1;
      now.push({t:f.t,u:f.u,img:PM[f.u],cin:(c.nAr||c.n),times:f.times}); }); }); });
    now.sort(function(a,b){ const ra=(rank[a.u]===undefined?999:rank[a.u]), rb=(rank[b.u]===undefined?999:rank[b.u]); return ra-rb; });
    body=now.length?('<div class="card">'+now.map(filmCard).join('')+'</div>'):'<div class="card"><div class="empty">مفيش مواعيد عرض منشورة دلوقتي.</div></div>';
  }
  setTimeout(function(){ document.querySelectorAll('#view .like').forEach(function(b){ b.onclick=function(){ toggleLike(b.dataset.id); }; }); bindNotify(); },0);
  return head+chips+body;
}
function imdbTab(){
  const s=sec('cinema'), M=s.imdb||{}, L=M.items||[];
  if(!L.length) return '<div class="card"><div class="empty">مفيش بيانات أفلام عالمية محفوظة.</div></div>';
  const rows=L.map(function(x){
    const g=(x.g||[]).join(' · '), c=(x.c||[]).join(' · ');
    const r=x.r?('<span class="imr">★ '+numL(x.r,1)+'</span>'+(x.v?'<span class="imv"><span dir="ltr">'+x.v+'</span> تقييم</span>':'')):'<span class="imv">مفيش تقييم IMDb لسه</span>';
    return '<div class="imrow"><div class="imp">'+(x.img?'<img src="'+x.img+'" alt="" loading="lazy">':'<div class="ph">'+String(x.tar||x.t).slice(0,1)+'</div>')+'</div>'+
      '<div class="imb"><div class="imt">'+(x.tar||x.t)+(x.y?' <span class="imy"><span dir="ltr">'+x.y+'</span></span>':'')+'</div>'+
      '<div class="imr2">'+r+'</div>'+
      (g?'<div class="imm">'+g+'</div>':'')+
      (c?'<div class="imm">البطولة: '+c+'</div>':'')+
      (x.p?'<div class="imp2">'+x.p+'</div>':'')+
      (x.u?'<a class="jbtn2" href="'+x.u+'" target="_blank" rel="noopener">صفحة الفيلم على IMDb →</a>':'')+'</div></div>'; }).join('');
  return '<div class="card">'+rows+'<div class="note">'+(M.src?srcAr(M.src)+' · ':'')+'آخر سحب من IMDb '+hm(new Date(M.upd))+' · '+age(M.upd)+' — العناوين والتقييمات وعدد المقيّمين زي ما IMDb بتنشرهم.</div></div>';
}




// ---------- فرص العمل الحر
function renderFreelance(){
  const F=window.__free||{items:[]};
  const all=F.items||[];
  const ORDER=['مستقل','Upwork'];
  const plats=['الكل'].concat(Array.from(new Set(all.map(function(x){return x.platform;}))).sort(function(a,b){ const ia=ORDER.indexOf(a),ib=ORDER.indexOf(b); return (ia<0?9:ia)-(ib<0?9:ib); }));
  const tags=['الكل'].concat(Array.from(new Set([].concat.apply([],all.map(function(x){return x.tags||[];})))));
  let L=all.filter(function(x){ return FPLAT==='الكل'||x.platform===FPLAT; });
  if(FTAG) L=L.filter(function(x){ return (x.tags||[]).indexOf(FTAG)>-1; });
  L=L.slice().sort(function(a,b){
    const f=(b.fit_rank||0)-(a.fit_rank||0); if(f) return f;
    return (a.bids_rank||999)-(b.bids_rank||999);
  });
  const head='<h1 class="sec">فرص العمل الحر</h1>'+
   '<div class="sub2">'+num(all.length,0)+' فرصة · مستقل وUpwork · آخر تحديث '+(F.upd?(hm(new Date(F.upd))+' · '+age(F.upd)):'—')+'</div>'+
   '<div class="note">فرص منشورة على مستقل وUpwork قريبة من شغلك: SAP Business One، إكسل، مخزون وجرد، مطابقات، إدخال بيانات. الترتيب بالأقرب لمهاراتك والأقل عروض، مش الأحدث. الميزانية وعدد العروض والوقت مكتوبين زي ما المنصة بتقولهم، ومفيش رقم متحسب هنا.</div>';
  if(!all.length) return head+'<div class="card"><div class="empty">مفيش فرص محفوظة لسه.</div></div>';
  const chips='<div id="chips" style="margin-top:12px">'+
   '<div class="chips">'+plats.map(function(p){ return '<button class="chip" data-fplat="'+p+'" aria-pressed="'+(FPLAT===p)+'">'+p+'</button>'; }).join('')+'</div>'+
   '<div class="chips">'+tags.map(function(t){ return '<button class="chip" data-ftag="'+t+'" aria-pressed="'+(((FTAG||'الكل')===t)?'true':'false')+'">'+t+'</button>'; }).join('')+'</div></div>';
  const cards=L.map(function(x){
    return '<div class="card" style="margin-bottom:12px">'+
      '<div class="ch"><h2 style="font-size:15px">'+x.title+'</h2><span class="sub">'+x.platform+' · '+x.posted+'</span></div>'+
      '<div class="m" style="margin-top:2px"><span class="srcbadge">'+x.budget+'</span> '+x.bids+(x.budget_kind?(' · '+x.budget_kind):'')+'</div>'+
      '<div class="row"><div><div class="t">ليه مناسبة ليك</div><div class="m">'+x.fit+'</div></div></div>'+
      '<div class="row"><div><div class="t">التخصص</div><div class="m">'+(x.tags||[]).join(' · ')+'</div></div></div>'+
      '<a class="more" href="'+x.url+'" target="_blank" rel="noopener">افتح الفرصة على '+x.platform+' →</a></div>';
  }).join('');
  const count='<div class="sub2" style="margin-top:4px">'+num(L.length,0)+' من '+num(all.length,0)+' فرصة</div>';
  return head+chips+count+(L.length?cards:'<div class="card"><div class="empty">مفيش فرصة بالفلتر ده.</div></div>');
}

// ---------- مشاكل الناس على ريديت وإزاي حلوها
function renderProblems(){
  const P=window.__problems;
  const head='<h1 class="sec">مشاكل وحلول</h1>'+
   '<div class="sub2">ريديت · '+(P&&P.items?num(P.items.length,0)+' مشكلة · ':'')+(P&&P.upd?('آخر تحديث '+hm(new Date(P.upd))+' · '+age(P.upd)):'آخر تحديث مش مسجّل في الملف')+'</div>'+
   '<div class="note">مشاكل حقيقية كتبها أصحابها على ريديت، والحلول اللي الناس جربتها في التعليقات. كل واحدة بلينك البوست وصبّه وعدد التفاعل. الفكرة إنك تطلع منها مشروع، مش إنك تقرا حكاية.</div>';
  if(!P||!P.items||!P.items.length) return head+'<div class="card"><div class="empty">مفيش مشاكل محفوظة لسه.</div></div>';
  return head+P.items.map(function(x){
    return '<div class="card" style="margin-bottom:12px">'+
      '<div class="ch"><h2 style="font-size:15px">'+x.title+'</h2><span class="sub">'+x.sub+' · '+num(x.score,0)+' صوت · '+num(x.comments,0)+' تعليق · '+(x.dt?age(x.dt):(x.when||''))+'</span></div>'+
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
  const s=D.sections||{}, cin=s.cinema||{}, w=cin.works||{};
  const urls=Object.keys(w);
  const noPlot=urls.filter(function(u){ return !w[u].plot_ar; }).length;
  const noYear=urls.filter(function(u){ return !w[u].year; }).length;
  const cs=cin.cinemas||{};
  const cins=(cs.iq||[]).concat(cs.eg||[]);
  const noTimes=cins.filter(function(c){ return !(c.films||[]).some(function(f){ return f.times&&f.times.length; }); }).length;
  const gaps=[];
  if(noPlot) gaps.push('عدد '+ar(noPlot)+' فيلم من غير وصف عربي منشور في قاعدة بيانات السينما.');
  if(noYear) gaps.push('عدد '+ar(noYear)+' فيلم من غير سنة إصدار.');
  if(noTimes) gaps.push('عدد '+ar(noTimes)+' دار عرض من غير مواعيد منشورة.');
  if(!window.__hadith) gaps.push('بلوك الأحاديث لسه مش منشور: مستني شرح منقول من شرح معتمد.');
  const srcs=[
    ['الأخبار','ريديت','https://www.reddit.com/'],
    ['السينما','السينما المصرية','https://elcinema.com/'],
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
     ideas.map(function(i){ return '<div class="row"><div><div class="t">'+(i&&i.t?i.t:i)+'</div></div></div>'; }).join('')+'</div>';
}

// ---------- كلام منتجات (ريديت)
function ptRow(x, full){
  return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
   '<div class="t">'+x.n+'</div>'+
   '<div class="m">'+subAr(x.sub)+' · '+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق</div>'+
   (x.v?'<div class="m" style="color:var(--green);font-weight:700">الحكم: '+x.v+'</div>':'')+
   (x.c?'<div class="m">الشكوى: '+x.c+'</div>':'')+
   (full?'<div class="m" style="color:var(--amber);font-weight:700">المصدر على ريديت ↗</div>':'')+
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
function renderFlights(){
  const f=D&&D.flights;
  if(!f) return '<h1 class="sec">الطيران</h1><div class="card"><div class="empty">بيانات الرحلات بتتحدث مع تقرير الصباح.</div></div>';
  const days=(f.days||[]).slice();
  const rt=(f.rt||[]).map(function(x){ return {label:x.label, rows:[{al:x.al,code:x.code,typ:x.typ+' · رجوع '+x.rdep,dep:x.dep,arr:x.arr,usd:x.usd,prev:x.prev,o:x.o,d:x.d}]}; });
  return '<h1 class="sec">الطيران</h1><div class="sub2">'+srcAr(f.src)+' · آخر تحديث '+new Date(f.upd).toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long'})+' · '+age(f.upd)+' · '+hm(new Date(f.upd))+'</div>'+
   '<div class="note">'+f.note+'</div>'+
   '<div class="note">التحديث مش تلقائي: كل بحث Duffel بياخد من رصيد بحوث الحساب، فالسعر بيتجدد لما تطلب رحلة معيّنة — والطابع فوق بيقول آخر بحث فعلي، مش النهاردة.</div>'+
   '<h2 class="sec2">ذهاب فقط</h2>'+flBlock('ذهاب فقط',days)+
   (rt.length?('<h2 class="sec2">ذهاب وعودة</h2>'+flBlock('ذهاب وعودة',rt)):'');
}


// ---------- المرتب
function salaryCard(){ const r=D.rates||{},s=D.sal||{};
  const below=(s.par&&s.base)?((s.base/s.par)*100):null;
  return '<div class="card"><div class="ch"><h2>سطر المرتب</h2><span class="sub">بالحساب مش بالتوصية</span></div>'+
   '<div class="salbox"><div class="k">1650 مقابل الموازي في بغداد</div><div class="v">'+(below?ar((100-below).toFixed(2))+'٪ تحت الموازي':'—')+'</div>'+
   '<div class="t">1250 دولار = '+num(s.amount,0)+' دينار · الموازي '+num(r.iqUsd,0)+' للدولار</div></div>'+
   stmp(ratesUpd(),'الأسعار المستخدمة · آخر تحديث')+link('salary','حاسبة المرتب')+'</div>';}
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
   '</div>'+
   '<div class="salsteps">'+
     '<div class="ostep"><div class="onum">1</div><div class="obody"><div class="olab">الدولار</div>'+
       '<div class="ofml">المبلغ بالدينار ÷ 1650 = '+num(Math.round(v),0)+' ÷ 1650</div></div>'+
       '<div class="oval">'+num(usd,2)+' <span class="ou">دولار</span></div></div>'+
     '<div class="ostep"><div class="onum">2</div><div class="obody"><div class="olab">الجنيه المصري</div>'+
       '<div class="ofml">الدولار × سعر مصر = '+num(usd,2)+' × '+num(egp,2)+'</div></div>'+
       '<div class="oval">'+num(Math.round(egpAll),0)+' <span class="ou">جنيه</span></div></div>'+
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
  {id:'rec-upd-col',t:'اقتراح: نضيف عمود «آخر تحديث» لكل بلوك عشان تعرف الأرقام عمرها كام قبل ما تعتمد عليها.'},
  {id:'rec-cinema-day',t:'اقتراح: نضيف صفحة واحدة لكل دار عرض فيها مواعيد اليوم بدل ما تتكتب في الكارت.'},
  {id:'rec-usd-alert',t:'اقتراح: نضيف تنبيه على الموبايل لما سعر الدولار الموازي يتحرك أكتر من نسبة تحددها.'},
  {id:'rec-gold-week',t:'اقتراح: نضيف مقارنة أسبوعية للدهب جنب جدول العملات.'}
];
let RECI=0;
function recRej(){ try{ return JSON.parse(localStorage.getItem('recRej')||'[]')||[]; }catch(e){ return []; } }
function recSaveRej(x){ try{ localStorage.setItem('recRej',JSON.stringify(x)); }catch(e){} }
function recVisible(){ const r=recRej(); return IDEAS.filter(function(x){ return r.indexOf(x.id)<0; }); }
function salaryCard(){
  return '<div class="card"><div class="ch"><h2>حساب المرتب</h2><span class="sub">دينار ← دولار ← جنيه</span></div>'+
   '<input class="amt" id="amt" inputmode="numeric" value="2,062,500">'+
   '<div class="note">اكتب المبلغ بالدينار والنتيجة بتتحدث على طول</div><div id="res"></div></div>';
}
function otCard(){ return '<div class="otwrap">'+renderOT(1).replace('<h2>الأرقام</h2>','<h2>الأوفر تايم</h2>')+'</div>'; }
function recsCard(){
  const vis=recVisible();
  if(!vis.length){
    return '<div class="card"><div class="ch"><h2>التوصيات والمقترحات</h2><span class="sub">اقتراح واحد كل مرة</span></div>'+
     '<div class="empty">كل الاقتراحات اترفضت على الجهاز ده.</div></div>';
  }
  RECI=((RECI%vis.length)+vis.length)%vis.length;
  const cur=vis[RECI];
  return '<div class="card"><div class="ch"><h2>التوصيات والمقترحات</h2><span class="sub">اقتراح واحد كل مرة</span></div>'+
   '<div class="adhbox" style="min-height:84px"><div class="adhtext" style="font-size:14px;max-width:32em" id="recTxt">'+cur.t+'</div></div>'+
   '<div class="adhbar"><button class="adhbtn" id="recPrev" type="button" aria-label="الاقتراح السابق">›</button>'+
   '<span class="adhpos" id="recPos"><bdi>'+ar(RECI+1)+'</bdi> من <bdi>'+ar(vis.length)+'</bdi></span>'+
   '<button class="adhbtn" id="recNext" type="button" aria-label="الاقتراح التالي">‹</button></div>'+
   '<div class="recacts"><button class="recdo" type="button" id="recDo">نفذ</button>'+
   '<button class="recno" type="button" id="recNo">مش عايزا</button></div>'+
   '<div class="recok" id="recOk" hidden></div>'+
   '<div class="note"><a href="#recs" style="color:var(--amber);font-weight:800;text-decoration:none">كل التوصيات والمصادر →</a></div></div>';
}
function recsBind(){
  const pv=document.getElementById('recPrev'), nx=document.getElementById('recNext');
  if(!pv||!nx) return;
  const cur=function(){ const v=recVisible(); if(!v.length) return null; RECI=((RECI%v.length)+v.length)%v.length; return v[RECI]; };
  const paint=function(){ const v=recVisible(); if(!v.length) return;
    RECI=((RECI%v.length)+v.length)%v.length;
    const t=document.getElementById('recTxt'); if(t) t.textContent=v[RECI].t;
    const p=document.getElementById('recPos'); if(p) p.textContent=ar(RECI+1)+' من '+ar(v.length);
    const ok=document.getElementById('recOk'); if(ok){ ok.hidden=true; ok.textContent=''; } };
  pv.onclick=function(){ RECI--; paint(); };
  nx.onclick=function(){ RECI++; paint(); };
  const doBtn=document.getElementById('recDo');
  if(doBtn) doBtn.onclick=async function(){
    const c=cur(); if(!c) return;
    const line='نفذ: '+c.t.replace(/^اقتراح:\s*/,'')+' [id: '+c.id+']';
    let okc=false;
    try{ await navigator.clipboard.writeText(line); okc=true; }
    catch(e){ try{ const ta=document.createElement('textarea'); ta.value=line; document.body.appendChild(ta); ta.select(); okc=document.execCommand('copy'); ta.remove(); }catch(e2){} }
    const el=document.getElementById('recOk');
    if(el){ el.hidden=false; el.textContent=okc?'اتنسخ، الصقه لنور في الشات':'مقدرتش أنسخ، جرّب تاني'; }
  };
  const noBtn=document.getElementById('recNo');
  if(noBtn) noBtn.onclick=function(){
    const c=cur(); if(!c) return;
    const r=recRej(); if(r.indexOf(c.id)<0) r.push(c.id); recSaveRej(r);
    const y=window.scrollY; route(); window.scrollTo(0,y);
  };
}

// ---------- اختبار ذكاء
const IQ_NAMES={easy:'سهل',med:'متوسط',hard:'صعب'};
const IQ_BANK={
 easy:[
  {"qt": "كمّل التسلسل:", "seq": ["2", "4", "6", "8", "؟"], "o": ["9", "10", "11", "12"], "a": 1, "rule": "كل رقم بيزيد 2 عن اللي قبله", "notes": [], "steps": ["2 + 2 = 4", "4 + 2 = 6", "6 + 2 = 8", "8 + 2 = 10"]},
  {"qt": "كمّل التسلسل:", "seq": ["5", "10", "20", "40", "؟"], "o": ["50", "60", "70", "80"], "a": 3, "rule": "كل رقم = اللي قبله × 2", "notes": [], "steps": ["5 × 2 = 10", "10 × 2 = 20", "20 × 2 = 40", "40 × 2 = 80"]},
  {"qt": "كمّل التسلسل:", "seq": ["100", "90", "80", "؟"], "o": ["60", "65", "70", "75"], "a": 2, "rule": "كل رقم بينقص 10 عن اللي قبله", "notes": [], "steps": ["100 − 10 = 90", "90 − 10 = 80", "80 − 10 = 70"]},
  {"qt": "إيه المختلف: تفاح، موز، جزر، عنب؟", "seq": null, "o": ["تفاح", "موز", "جزر", "عنب"], "a": 2, "rule": "التلاتة فاكهة وواحد خضار", "notes": ["الجزر خضار، والتفاح والموز والعنب فاكهة"], "steps": []},
  {"qt": "كمّل التسلسل:", "seq": ["1", "2", "1", "2", "1", "؟"], "o": ["1", "2", "3", "4"], "a": 1, "rule": "الرقمين بيتبادلوا: 1 ثم 2 ثم 1 ثم 2", "notes": [], "steps": ["1", "2", "1", "2", "1", "2"]},
  {"qt": "كل الطلاب في الفصل عندهم كتب، وأحمد طالب في الفصل. إذن:", "seq": null, "o": ["أحمد عنده كتب", "أحمد مش عنده كتب", "مش معروف", "أحمد مش طالب"], "a": 0, "rule": "لو كل الطلاب عندهم كتب، وأحمد واحد منهم، يبقى عنده كتب", "notes": ["أحمد طالب، وكل الطلاب عندهم كتب، فيبقى عنده كتب"], "steps": []},
  {"qt": "لو النهارده الثلاثاء، بعد 3 أيام يكون:", "seq": null, "o": ["الخميس", "الجمعة", "السبت", "الأربعاء"], "a": 1, "rule": "نعدّ 3 أيام بعد الثلاثاء", "notes": ["الأربعاء بعد يوم", "الخميس بعد يومين", "الجمعة بعد تلات أيام"], "steps": []},
  {"qt": "القلم للكتابة زي السكين لـ:", "seq": null, "o": ["الطبخ", "التقطيع", "الأكل", "الغسل"], "a": 1, "rule": "الأداة واستخدامها: القلم بيكتب والسكين بتقطع", "notes": ["القلم بيكتب، والسكين بتقطع"], "steps": []},
  {"qt": "كلمة «كتاب» لو شيلنا أول حرف تبقى:", "seq": null, "o": ["تاب", "كتا", "ات", "كاب"], "a": 0, "rule": "نشيل أول حرف من الكلمة ونقرا الباقي", "notes": ["كتاب من غير الكاف = تاب"], "steps": []},
  {"qt": "عندك 3 صناديق، في كل صندوق 4 أقلام. كام قلم؟", "seq": null, "o": ["7", "12", "34", "43"], "a": 1, "rule": "عدد الصناديق × عدد الأقلام في الصندوق", "notes": [], "steps": ["3 × 4 = 12"]},
 ],
 med:[
  {"qt": "كمّل التسلسل:", "seq": ["1", "4", "9", "16", "؟"], "o": ["20", "24", "25", "36"], "a": 2, "rule": "كل حد = عدد × نفسه (مربع كامل)", "notes": [], "steps": ["1 × 1 = 1", "2 × 2 = 4", "3 × 3 = 9", "4 × 4 = 16", "5 × 5 = 25"]},
  {"qt": "كمّل التسلسل:", "seq": ["2", "3", "5", "8", "13", "؟"], "o": ["18", "20", "21", "26"], "a": 2, "rule": "كل رقم = مجموع الرقمين اللي قبله", "notes": [], "steps": ["2 + 3 = 5", "3 + 5 = 8", "5 + 8 = 13", "8 + 13 = 21"]},
  {"qt": "كمّل التسلسل:", "seq": ["3", "7", "15", "31", "؟"], "o": ["47", "55", "62", "63"], "a": 3, "rule": "كل رقم = اللي قبله × 2 + 1", "notes": [], "steps": ["3 × 2 + 1 = 7", "7 × 2 + 1 = 15", "15 × 2 + 1 = 31", "31 × 2 + 1 = 63"]},
  {"qt": "إيه المختلف:", "seq": ["2", "3", "5", "7", "9", "11", "؟"], "o": ["2", "3", "5", "9"], "a": 3, "rule": "كلهن أعداد أولية إلا واحد", "notes": ["والباقي كله أعداد أولية"], "steps": ["9 = 3 × 3"]},
  {"qt": "سارة أطول من منى، ومنى أطول من هدى. مين الأقصر؟", "seq": null, "o": ["سارة", "منى", "هدى", "كلهم نفس الطول"], "a": 2, "rule": "نرتب من الأطول للأقصر", "notes": ["سارة أطول من منى، ومنى أطول من هدى، فالأقصر هدى"], "steps": []},
  {"qt": "الكتاب للمكتبة زي اللوحة لـ:", "seq": null, "o": ["المتحف", "الورق", "الحيطة", "الرسام"], "a": 0, "rule": "المكان اللي بيحفظ الحاجة", "notes": ["الكتاب في المكتبة، واللوحة في المتحف"], "steps": []},
  {"qt": "كمّل التسلسل:", "seq": ["2", "5", "14", "41", "؟"], "o": ["108", "118", "122", "126"], "a": 2, "rule": "كل رقم = اللي قبله × 3 − 1", "notes": [], "steps": ["2 × 3 − 1 = 5", "5 × 3 − 1 = 14", "14 × 3 − 1 = 41", "41 × 3 − 1 = 122"]},
  {"qt": "كمّل التسلسل:", "seq": ["1", "2", "4", "7", "11", "؟"], "o": ["14", "15", "16", "18"], "a": 2, "rule": "الزيادة بتكبر 1 كل مرة: +1 ثم +2 ثم +3 ثم +4 ثم +5", "notes": [], "steps": ["1 + 1 = 2", "2 + 2 = 4", "4 + 3 = 7", "7 + 4 = 11", "11 + 5 = 16"]},
  {"qt": "كمّل التسلسل:", "seq": ["96", "48", "24", "12", "؟"], "o": ["3", "6", "8", "9"], "a": 1, "rule": "كل رقم = اللي قبله ÷ 2", "notes": [], "steps": ["96 ÷ 2 = 48", "48 ÷ 2 = 24", "24 ÷ 2 = 12", "12 ÷ 2 = 6"]},
  {"qt": "5 عمال يخلصوا شغل في 12 يوم. 10 عمال بنفس السرعة يخلصوه في كام يوم؟", "seq": null, "o": ["3 أيام", "6 أيام", "9 أيام", "24 يوم"], "a": 1, "rule": "نفس الشغل موزع على عمال أكتر بنفس السرعة", "notes": [], "steps": ["5 × 12 = 60", "60 ÷ 10 = 6"]},
 ],
 hard:[
  {"qt": "كمّل التسلسل:", "seq": ["8", "27", "64", "125", "؟"], "o": ["196", "206", "216", "225"], "a": 2, "rule": "مكعبات الأعداد 2 ثم 3 ثم 4 ثم 5", "notes": [], "steps": ["2 × 2 × 2 = 8", "3 × 3 × 3 = 27", "4 × 4 × 4 = 64", "5 × 5 × 5 = 125", "6 × 6 × 6 = 216"]},
  {"qt": "كمّل التسلسل:", "seq": ["1", "2", "4", "7", "12", "؟"], "o": ["17", "18", "20", "23"], "a": 2, "rule": "كل رقم = مجموع الرقمين اللي قبله + 1", "notes": [], "steps": ["1 + 2 + 1 = 4", "2 + 4 + 1 = 7", "4 + 7 + 1 = 12", "7 + 12 + 1 = 20"]},
  {"qt": "كمّل التسلسل:", "seq": ["2", "5", "10", "17", "26", "؟"], "o": ["33", "35", "37", "40"], "a": 2, "rule": "كل حد = عدد × نفسه + 1", "notes": [], "steps": ["1 × 1 + 1 = 2", "2 × 2 + 1 = 5", "3 × 3 + 1 = 10", "4 × 4 + 1 = 17", "5 × 5 + 1 = 26", "6 × 6 + 1 = 37"]},
  {"qt": "كمّل التسلسل:", "seq": ["5", "6", "12", "13", "26", "27", "؟"], "o": ["40", "52", "54", "56"], "a": 2, "rule": "تسلسلين متبادلين: زود 1 ثم اضرب في 2", "notes": [], "steps": ["5 + 1 = 6", "6 × 2 = 12", "12 + 1 = 13", "13 × 2 = 26", "26 + 1 = 27", "27 × 2 = 54"]},
  {"qt": "تلات صناديق A و B و C، الجائزة في واحد منهم. على A: «الجائزة هنا». على B: «الجائزة مش هنا». على C: «الجائزة مش في A». عبارة واحدة بس صحيحة. الجائزة فين؟", "seq": null, "o": ["A", "B", "C", "مش معروف"], "a": 1, "rule": "عبارة واحدة بس صحيحة، فنجرّب كل صندوق", "notes": ["لو الجائزة في A: عبارة A صح وعبارة B صح، يعني عبارتين، مرفوض", "لو الجائزة في B: عبارة A غلط، وعبارة B غلط، وعبارة C صح، يعني عبارة واحدة، مقبول", "لو الجائزة في C: عبارة B صح وعبارة C صح، يعني عبارتين، مرفوض"], "steps": []},
  {"qt": "كمّل التسلسل:", "seq": ["1", "2", "6", "24", "120", "؟"], "o": ["600", "660", "720", "840"], "a": 2, "rule": "نضرب في 2 ثم 3 ثم 4 ثم 5 ثم 6 بالترتيب", "notes": [], "steps": ["1 × 2 = 2", "2 × 3 = 6", "6 × 4 = 24", "24 × 5 = 120", "120 × 6 = 720"]},
  {"qt": "إيه المختلف:", "seq": ["111", "222", "333", "345", "؟"], "o": ["111", "222", "333", "345"], "a": 3, "rule": "كل رقم متكرر تلات مرات إلا واحد", "notes": ["111 و 222 و 333 كل رقم فيهم متكرر تلات مرات", "345 أرقامه مختلفة"], "steps": []},
  {"qt": "بخيل ضد كريم زي جبان ضد:", "seq": null, "o": ["خايف", "شجاع", "ضعيف", "هادي"], "a": 1, "rule": "المطلوب ضد الكلمة، زي ما بخيل ضد كريم", "notes": ["ضد الجبن الشجاعة"], "steps": []},
  {"qt": "لو 40% من مبلغ = 160، المبلغ كله كام؟", "seq": null, "o": ["320", "360", "400", "480"], "a": 2, "rule": "نقسم الجزء على نسبته عشان نطلع المبلغ كله", "notes": [], "steps": ["160 ÷ 0.4 = 400"]},
  {"qt": "رقمين مجموعهما 30 والفرق بينهما 8. الرقم الأكبر؟", "seq": null, "o": ["11", "15", "19", "23"], "a": 2, "rule": "الأكبر = (المجموع + الفرق) ÷ 2", "notes": ["والرقم التاني 11"], "steps": ["30 + 8 = 38", "38 ÷ 2 = 19", "30 − 19 = 11"]},
 ],
};
let IQ={lv:null,i:0,ans:[],phase:'idle'};
function iqLast(){ try{ return JSON.parse(localStorage.getItem('iqLast')||'null'); }catch(e){ return null; } }
function iqSaveLast(o){ try{ localStorage.setItem('iqLast',JSON.stringify(o)); }catch(e){} }
function iqScore(){ const set=IQ_BANK[IQ.lv]; let s=0; for(let j=0;j<set.length;j++){ if(IQ.ans[j]===set[j].a) s++; } return s; }
function iqRow(items,cls){
  if(!items||!items.length) return '';
  return '<div class="iqsteps'+(cls?' '+cls:'')+'">'+items.map(function(s){ return '<span class="iqstep">'+s+'</span>'; }).join('<span class="iqsep">·</span>')+'</div>';
}
function iqWhy(q){
  return '<div class="iqrule">القاعدة: '+q.rule+'</div>'+
    ((q.notes&&q.notes.length)?q.notes.map(function(n){ return '<div class="iqnote">'+n+'</div>'; }).join(''):'')+
    iqRow(q.steps);
}
function iqHtml(){
  if(IQ.phase==='q'){
    const set=IQ_BANK[IQ.lv], q=set[IQ.i], picked=IQ.ans[IQ.i];
    const answered=(picked!==undefined&&picked!==null);
    return '<div class="iqprog"><span>سؤال '+num(IQ.i+1,0)+' من '+num(set.length,0)+'</span>'+
      '<span class="iqbar"><i style="width:'+Math.round(((IQ.i+1)/set.length)*100)+'%"></i></span></div>'+
      '<div class="iqqtxt">'+q.qt+'</div>'+iqRow(q.seq,'iqseq')+
      '<div class="iqopts">'+q.o.map(function(t,k){
        let cls='iqopt';
        if(answered){ if(k===q.a) cls+=' ok'; else if(k===picked) cls+=' no'; }
        return '<button class="'+cls+'" type="button" data-iqopt="'+k+'"'+(answered?' disabled':'')+'>'+t+'</button>';
      }).join('')+'</div>'+
      (answered?('<div class="iqfb '+(picked===q.a?'ok':'no')+'">'+(picked===q.a?'صح':'غلط')+'</div>'+iqWhy(q)+
        '<div class="iqnav"><button class="iqbtn" type="button" id="iqNext">'+(IQ.i+1<set.length?'السؤال اللي بعده':'اعرض النتيجة')+'</button></div>'):'');
  }
  if(IQ.phase==='res'){
    const set=IQ_BANK[IQ.lv], sc=iqScore(), pct=sc/set.length;
    const read = pct>=0.9?(IQ.lv==='hard'?'نتيجة عالية على أصعب مستوى هنا: التسلسلات والمنطق مضبوطين.':'نتيجة عالية: التسلسلات والمنطق مضبوطين. جرّب المستوى الأصعب.')
      : pct>=0.7?'نتيجة كويسة: الأساسيات ثابتة، والغلط في الأنماط اللي محتاجة نظرة تانية.'
      : pct>=0.5?'نتيجة متوسطة: فيه نمط واضح في الغلطات، راجع شرح كل سؤال تحت.'
      :'محتاج تدريب: ابدأ بالمستوى السهل وراجع شرح كل سؤال.';
    return '<div class="iqprog"><span>النتيجة · '+IQ_NAMES[IQ.lv]+'</span><span class="iqbar"><i style="width:100%"></i></span></div>'+
      '<div class="iqscore">'+num(sc,0)+' من '+num(set.length,0)+'</div>'+
      '<div class="iqread">'+read+'</div>'+
      '<div class="iqnav"><button class="iqbtn" type="button" id="iqAgain">أعد الاختبار</button>'+
      '<button class="recno" type="button" id="iqChange">غيّر الصعوبة</button></div>'+
      '<div class="iqrev">'+set.map(function(q,j){
        const p=IQ.ans[j], ok=(p===q.a);
        return '<div class="iqrevrow"><div class="iqrq">'+num(j+1,0)+'. '+q.qt+'</div>'+iqRow(q.seq,'iqseq')+
          '<div class="iqra">إجابتك: <b class="'+(ok?'iqgood':'iqbad')+'">'+q.o[p]+'</b> · الصح: <b class="iqgood">'+q.o[q.a]+'</b></div>'+
          iqWhy(q)+'</div>';
      }).join('')+'</div>';
  }
  const last=iqLast();
  return '<div class="iqintro">عشرة أسئلة قصيرة في التسلسلات والأنماط والمنطق. اختار الصعوبة الأول وبعدين ابدأ.</div>'+
   '<div class="iqlv">'+['easy','med','hard'].map(function(k){
     return '<button class="iqchip'+(IQ.lv===k?' on':'')+'" type="button" data-iqlv="'+k+'">'+IQ_NAMES[k]+'</button>';
   }).join('')+'</div>'+
   '<div class="iqnav"><button class="iqbtn" type="button" id="iqStart"'+(IQ.lv?'':' disabled')+'>ابدأ الاختبار</button></div>'+
   (last?('<div class="iqlast">آخر نتيجة على الجهاز ده: '+num(last.score,0)+' من '+num(last.total,0)+' · '+IQ_NAMES[last.lv]+'</div>'):'');
}
function iqBody(){
  const b=document.getElementById('iqbody'); if(!b) return;
  b.innerHTML=iqHtml(); iqBind();
}
function iqBind(){
  const b=document.getElementById('iqbody'); if(!b) return;
  b.querySelectorAll('[data-iqlv]').forEach(function(x){ x.onclick=function(){ IQ.lv=x.dataset.iqlv; iqBody(); }; });
  const st=document.getElementById('iqStart');
  if(st) st.onclick=function(){ if(!IQ.lv) return; const lv=IQ.lv; IQ={lv:lv,i:0,ans:[],phase:'q'}; iqBody(); };
  b.querySelectorAll('[data-iqopt]').forEach(function(x){ x.onclick=function(){
    const k=parseInt(x.dataset.iqopt,10);
    if(IQ.ans[IQ.i]!==undefined&&IQ.ans[IQ.i]!==null) return;
    IQ.ans[IQ.i]=k; iqBody(); }; });
  const nx=document.getElementById('iqNext');
  if(nx) nx.onclick=function(){
    const set=IQ_BANK[IQ.lv];
    if(IQ.i+1<set.length){ IQ.i++; }
    else { IQ.phase='res'; iqSaveLast({lv:IQ.lv,score:iqScore(),total:set.length}); }
    iqBody();
  };
  const ag=document.getElementById('iqAgain');
  if(ag) ag.onclick=function(){ const lv=IQ.lv; IQ={lv:lv,i:0,ans:[],phase:'q'}; iqBody(); };
  const ch=document.getElementById('iqChange');
  if(ch) ch.onclick=function(){ const lv=IQ.lv; IQ={lv:lv,i:0,ans:[],phase:'idle'}; iqBody(); };
}
function iqCard(){
  return '<div class="card"><div class="ch"><h2>اختبار ذكاء</h2><span class="sub">عشرة أسئلة · تلات مستويات</span></div>'+
   '<div id="iqbody">'+iqHtml()+'</div></div>';
}
const HOME_IDS=['cal','adh','econ','sal','ot','iq','alert'];
function homeCfg(){ try{ return JSON.parse(localStorage.getItem('homeCfg')||'{}')||{}; }catch(e){ return {}; } }
function homeSave(c){ try{ localStorage.setItem('homeCfg',JSON.stringify(c)); }catch(e){} }
function homeCards(){
  return [
    {id:'cal',n:'التقويم',h:calendarCard()},
    {id:'adh',n:'أذكار',h:adhkarCard()},
    {id:'econ',n:'أسعار العملات والذهب',h:econCard()},
    {id:'sal',n:'حساب المرتب',h:salaryCard()},
    {id:'ot',n:'الأوفر تايم',h:otCard()},
    {id:'iq',n:'اختبار ذكاء',h:iqCard()},
    {id:'alert',n:'تنبيه الدولار الموازي',h:alertCard()}
  ];
}
let HOME_CTL=false;
window.addEventListener('resize',function(){ if(typeof adhFitLater==='function') adhFitLater(); });
let DRAG_ON=false;
function bindDrag(){
  if(DRAG_ON) return; DRAG_ON=true;
  const wrap=()=>document.querySelector('.home1');
  let cur=null,ph=null,startY=0,moved=false;
  function cards(){ const w=wrap(); return w?Array.prototype.slice.call(w.querySelectorAll('.hcard[data-hid]')):[]; }
  function orderNow(){ return cards().map(function(c){ return c.dataset.hid; }); }
  function saveOrder(){
    const cfg=homeCfg();
    cfg.order=orderNow();
    homeSave(cfg);
  }
  document.addEventListener('pointerdown',function(ev){
    const h=ev.target.closest?ev.target.closest('.hdrag'):null;
    if(!h) return;
    const card=h.closest('.hcard'); if(!card) return;
    ev.preventDefault();
    cur=card; moved=false; startY=ev.clientY;
    card.classList.add('dragging');
    const w=wrap(); if(w) w.classList.add('dragmode');
    try{ h.setPointerCapture(ev.pointerId); }catch(e){}
  });
  document.addEventListener('pointermove',function(ev){
    if(!cur) return;
    ev.preventDefault();
    if(Math.abs(ev.clientY-startY)>6) moved=true;
    const el=document.elementFromPoint(ev.clientX,ev.clientY);
    if(!el) return;
    const over=el.closest?el.closest('.hcard[data-hid]'):null;
    if(!over||over===cur) return;
    const r=over.getBoundingClientRect();
    const after=ev.clientY > r.top + r.height/2;
    if(after) over.parentNode.insertBefore(cur,over.nextSibling);
    else over.parentNode.insertBefore(cur,over);
  });
  document.addEventListener('pointerup',function(){
    if(!cur) return;
    const c=cur; cur=null;
    c.classList.remove('dragging');
    const w=wrap(); if(w) w.classList.remove('dragmode');
    if(moved) saveOrder();
  });
  document.addEventListener('pointercancel',function(){
    if(!cur) return;
    cur.classList.remove('dragging');
    const w=wrap(); if(w) w.classList.remove('dragmode');
    cur=null;
  });
}

function bindHomeCtl(){
  if(HOME_CTL) return; HOME_CTL=true;
  document.addEventListener('click',function(ev){
    const t=ev.target;
    const btn=(t&&t.closest)?t.closest('.hmenu-btn,.hmenus button,#homeReset,.hchip'):null;
    if(!btn){ document.querySelectorAll('.hmenus.open').forEach(function(m){ m.classList.remove('open'); }); return; }
    if(btn.classList.contains('hmenu-btn')){
      ev.preventDefault(); ev.stopPropagation();
      const m=btn.parentNode.querySelector('.hmenus');
      const wasOpen=!!(m&&m.classList.contains('open'));
      document.querySelectorAll('.hmenus.open').forEach(function(x){ x.classList.remove('open'); });
      if(m&&!wasOpen) m.classList.add('open');
      return;
    }
    const card=btn.closest('.hcard');
    const id=card?card.dataset.hid:null;
    const cfg=homeCfg();
    const y=window.scrollY;
    if(btn.id==='homeReset'){ try{ localStorage.removeItem('homeCfg'); }catch(e){} route(); window.scrollTo(0,y); return; }
    if(btn.classList.contains('hchip')){
      cfg.hidden=(cfg.hidden||[]).filter(function(x){ return x!==btn.dataset.show; });
      homeSave(cfg); route(); window.scrollTo(0,y); return;
    }
    const act=btn.dataset.act;
    if(!id||!act) return;
    let order=(cfg.order||[]).slice().filter(function(i){ return HOME_IDS.indexOf(i)>=0; });
    HOME_IDS.forEach(function(i){ if(order.indexOf(i)<0) order.push(i); });
    const i=order.indexOf(id);
    if(act==='hide'){ cfg.hidden=(cfg.hidden||[]).filter(function(x){ return x!==id; }).concat([id]); }
    else if(act==='size'){ const h=(cfg.half||[]).filter(function(x){ return x!==id; });
      if((cfg.half||[]).indexOf(id)<0) h.push(id); cfg.half=h; }
    else if(act==='up'&&i>0){ order.splice(i,1); order.splice(i-1,0,id); cfg.order=order; }
    else if(act==='down'&&i>=0&&i<order.length-1){ order.splice(i,1); order.splice(i+1,0,id); cfg.order=order; }
    homeSave(cfg); route(); window.scrollTo(0,y);
  },true);
}
function renderHome(){
  setTimeout(function(){ bindCal(); recsBind(); iqBind(); bindHomeCtl(); bindDrag(); },0);
  const def=homeCards(), ids=def.map(function(x){ return x.id; });
  const cfg=homeCfg();
  let order=(cfg.order||[]).filter(function(i){ return ids.indexOf(i)>=0; });
  ids.forEach(function(i){ if(order.indexOf(i)<0) order.push(i); });
  const hidden=(cfg.hidden||[]).filter(function(i){ return ids.indexOf(i)>=0; });
  const half=(cfg.half||[]).filter(function(i){ return ids.indexOf(i)>=0; });
  const map={}, name={};
  def.forEach(function(x){ map[x.id]=x.h; name[x.id]=x.n; });
  let out='';
  order.forEach(function(id){
    if(hidden.indexOf(id)>=0) return;
    out+='<div class="hcard'+(half.indexOf(id)>=0?' half':'')+'" data-hid="'+id+'">'+
      '<button class="hdrag" type="button" aria-label="اسحب لتغيير ترتيب الكارت">⠿</button>'+
      '<button class="hmenu-btn" type="button" aria-label="ترتيب أو إخفاء الكارت">⋯</button>'+
      '<div class="hmenus">'+
        '<button type="button" data-act="up">↑ فوق</button>'+
        '<button type="button" data-act="down">↓ تحت</button>'+
        '<button type="button" data-act="hide">إخفاء من الرئيسية</button>'+
        '<button type="button" data-act="size">تقليص وتكبير</button>'+
      '</div>'+map[id]+'</div>';
  });
  out+='<div class="hcard hrecs">'+recsCard()+'</div>';
  let foot='<div class="hfoot">';
  if(hidden.length){
    foot+='<span class="hfl">كروت مخفية:</span>';
    hidden.forEach(function(id){ foot+='<button class="hchip" type="button" data-show="'+id+'">'+name[id]+' +</button>'; });
  }
  foot+='<button class="hbtn2" type="button" id="homeReset">رجّع الافتراضي</button></div>';
  return '<div class="home1">'+out+foot+'</div>';
}

// ---------- التوجيه والتحديث

function latinize(root){
  if(!root) return;
  const map={'٠':'0','١':'1','٢':'2','٣':'3','٤':'4','٥':'5','٦':'6','٧':'7','٨':'8','٩':'9','٫':'.','٬':','};
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);
  const nodes=[]; while(w.nextNode()) nodes.push(w.currentNode);
  nodes.forEach(function(n){
    if(/[٠-٩٫٬]/.test(n.nodeValue)) n.nodeValue=n.nodeValue.replace(/[٠-٩٫٬]/g,function(c){ return map[c]||c; });
  });
}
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
    if(b.dataset.fplat){ FPLAT=b.dataset.fplat; route(); return; }
    if(b.dataset.ftag){ const fv=b.dataset.ftag; FTAG=(fv==='الكل'||FTAG===fv)?'':fv; route(); return; }
    if(b.id==='moreSubs'){ SUBSHOW=!SUBSHOW; route(); return; }
    if(b.dataset.sub){ const v=b.dataset.sub; SUB=(SUB===v)?'':v; SUBSHOW=false; route(); return; }
    const nv=b.dataset.v; SCOPE=(SCOPE===nv)?'الكل':nv; SUB=''; route();};

  if(s.k==='salary') calcSalary();
  if(s.k==='overtime') bindOT();
  if(document.getElementById('amt')) calcSalary();
  const jch=document.getElementById('jchips');
  if(jch) jch.onclick=function(e){ const b=e.target.closest('.chip'); if(!b)return; JTAB=b.dataset.jtab; route(); };
  if(document.getElementById('recPrev')) recsBind();
  if(s.k==='calendar') bindCal();
  latinize(document.body);
  if(typeof tkBadge==='function') tkBadge();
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
// ---------- المهام (Google Keep-style, local per device)
const TK_KEY='khal-tasks';
function tkLoad(){ try{ return JSON.parse(localStorage.getItem(TK_KEY)||'[]')||[]; }catch(e){ return []; } }
function tkSave(a){ try{ localStorage.setItem(TK_KEY,JSON.stringify(a)); }catch(e){} }
function tkOpenCount(){ return tkLoad().filter(function(x){ return !x.done; }).length; }
function tkBadge(){ const b=document.getElementById('tkBtn'); if(!b) return;
  const n=tkOpenCount(); let s=b.querySelector('.tkbadge');
  if(!s){ s=document.createElement('span'); s.className='tkbadge'; b.appendChild(s); }
  s.textContent=String(n); s.style.display=n? 'inline-grid':'none'; }
function tkPlural(n){ if(n===0) return 'مفيش مهام مفتوحة'; if(n===1) return 'مهمة لسه مفتوحة'; return 'مهام لسه مفتوحة'; }
function tkId(){ return 't'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
const TK_COLS=['','#fff3cd','#d7f0e0','#dbe7ff','#f6d9e0'];
function tkCard(x){
  const steps=(x.steps||[]).map(function(s,i){
    return '<li class="'+(s.done?'on':'')+'"><input type="checkbox" data-tkstep="'+x.id+'" data-i="'+i+'"'+(s.done?' checked':'')+'>'+
      '<span>'+s.t+'</span><button class="tkmini" data-tkdelstep="'+x.id+'" data-i="'+i+'">✕</button></li>';
  }).join('');
  const bg=x.col?('background:'+x.col):'';
  return '<div class="tkcard'+(x.pin?' pin':'')+(x.done?' done':'')+'" data-tkid="'+x.id+'" style="'+bg+'">'+
    '<div class="tkt">'+x.t+'</div>'+
    (steps?'<ul class="tksteps">'+steps+'</ul>':'')+
    '<div class="tkrow">'+
      '<button class="tkmini" data-tkaddstep="'+x.id+'">+ خطوة</button>'+
      '<input class="tkdue" type="date" value="'+(x.due||'')+'" data-tkdue="'+x.id+'">'+
      '<div class="tkcolors">'+TK_COLS.map(function(c){ return '<span class="tkc" data-tkcol="'+x.id+'" data-c="'+c+'" style="background:'+(c||'var(--card)')+'"></span>'; }).join('')+'</div>'+
      '<button class="tkmini" data-tkpin="'+x.id+'">'+(x.pin?'📌':'📍')+'</button>'+
      '<button class="tkmini" data-tkdone="'+x.id+'">'+(x.done?'↩':'✓')+'</button>'+
      '<button class="tkmini" data-tkdel="'+x.id+'">🗑</button>'+
    '</div></div>';
}
function renderTasks(){
  setTimeout(bindTasks,0);
  const a=tkLoad();
  const open=a.filter(function(x){ return !x.done; }).length;
  const q=(window.__tkq||'').trim();
  let L=a.filter(function(x){ if(!q) return true;
    const s=(x.t||'')+' '+(x.steps||[]).map(function(z){return z.t;}).join(' ');
    return s.indexOf(q)>=0; });
  L.sort(function(p,q2){ if(!!q2.pin!==!!p.pin) return q2.pin?1:-1; if(!!q2.done!==!!p.done) return q2.done?1:-1; return (q2.at||0)-(p.at||0); });
  return '<div class="tk">'+
    '<h1 class="sec">المهام</h1>'+
    (a.length?('<div class="tkcount'+(open?'':' ok')+'"><b>'+open+'</b><span>'+tkPlural(open)+'</span></div>'):'')+
    '<div class="sub2">مهامك على الجهاز ده بس · مش بتتزامن بين الموبايل واللابتوب</div>'+
    '<div class="tkadd"><input id="tkNew" placeholder="اكتب مهمة واضغط Enter" autocomplete="off"><button id="tkAdd" type="button" aria-label="إضافة مهمة">+</button></div>'+
    '<input class="tksearch" id="tkSearch" placeholder="دوّر في المهام" value="'+(window.__tkq||'')+'">'+
    (L.length?'<div class="tkgrid">'+L.map(tkCard).join('')+'</div>':'<div class="card"><div class="empty">مفيش مهام لسه. اكتب أول واحدة فوق.</div></div>')+
    '</div>';
}
function bindTasks(){
  const add=document.getElementById('tkAdd'), inp=document.getElementById('tkNew');
  function doAdd(){
    const v=(inp&&inp.value||'').trim(); if(!v) return;
    const a=tkLoad(); a.push({id:tkId(),t:v,steps:[],due:'',col:'',pin:0,done:0,at:Date.now()}); tkSave(a);
    window.__tkq=''; route();
    const n=document.getElementById('tkNew'); if(n) n.focus();
  }
  if(add) add.onclick=doAdd;
  if(inp) inp.onkeydown=function(e){ if(e.key==='Enter'){ e.preventDefault(); doAdd(); } };
  const se=document.getElementById('tkSearch');
  if(se) se.oninput=function(){ window.__tkq=se.value; const y=window.scrollY; route(); window.scrollTo(0,y);
    const s2=document.getElementById('tkSearch'); if(s2){ s2.focus(); s2.setSelectionRange(s2.value.length,s2.value.length); } };
  const g=document.getElementById('view');
  if(!g) return;
  g.onclick=function(ev){
    const t=ev.target, a=tkLoad(); const y=window.scrollY;
    function save(){ tkSave(a); route(); window.scrollTo(0,y); }
    if(t.dataset.tkaddstep){ const id=t.dataset.tkaddstep; const s=prompt('الخطوة:'); if(s&&s.trim()){ const c=a.find(function(x){return x.id===id;}); if(c){ c.steps=c.steps||[]; c.steps.push({t:s.trim(),done:0}); } save(); } return; }
    if(t.dataset.tkdelstep){ const id=t.dataset.tkdelstep, i=+t.dataset.i; const c=a.find(function(x){return x.id===id;}); if(c&&c.steps){ c.steps.splice(i,1); } save(); return; }
    if(t.dataset.tkcol!==undefined&&t.dataset.tkcol){ const id=t.dataset.tkcol, col=t.dataset.c||''; const c=a.find(function(x){return x.id===id;}); if(c){ c.col=col; } save(); return; }
    if(t.dataset.tkpin){ const c=a.find(function(x){return x.id===t.dataset.tkpin;}); if(c){ c.pin=c.pin?0:1; } save(); return; }
    if(t.dataset.tkdone){ const c=a.find(function(x){return x.id===t.dataset.tkdone;}); if(c){ c.done=c.done?0:1; } save(); return; }
    if(t.dataset.tkdel){ if(!confirm('تحذف المهمة دي؟')) return; const id=t.dataset.tkdel; const b=a.filter(function(x){return x.id!==id;}); tkSave(b); route(); window.scrollTo(0,y); return; }
  };
  g.onchange=function(ev){
    const t=ev.target;
    if(t.dataset.tkstep){ const a=tkLoad(); const c=a.find(function(x){return x.id===t.dataset.tkstep;}); if(c&&c.steps&&c.steps[+t.dataset.i]){ c.steps[+t.dataset.i].done=t.checked?1:0; tkSave(a); } }
    if(t.dataset.tkdue){ const a=tkLoad(); const c=a.find(function(x){return x.id===t.dataset.tkdue;}); if(c){ c.due=t.value; tkSave(a); } }
  };
}

async function ratesLive(){
  // سحب لحظي وقت فتح الصفحة/الريفريش — المصادر اللي بتسمح بالنداء من المتصفح بس
  try{
    const now=new Date();
    const [a,b]=await Promise.all([
      fetch('https://open.er-api.com/v6/latest/USD',{cache:'no-store'}).then(function(r){return r.json();}),
      fetch('https://api.gold-api.com/price/XAU',{cache:'no-store'}).then(function(r){return r.json();})
    ]);
    const eg=parseFloat(a&&a.rates&&a.rates.EGP), iqd=parseFloat(a&&a.rates&&a.rates.IQD), oz=parseFloat(b&&b.price);
    if(!(eg>0)||!(oz>0)) return;
    D.rates=Object.assign({},D.rates||{},{
      eg:Math.round(eg*100)/100, egUsd:Math.round(eg*100)/100,
      iqOfficial:Math.round(iqd*100)/100,
      goldOz:Math.round(oz*100)/100, gold:Math.round(oz/31.1035*0.875*eg),
      egUpd:now.toISOString(), goldUpd:now.toISOString(),
      live:1, liveAt:now.toISOString()
    });
    window.__ratesLive=now.toISOString();
    const k=(location.hash||'#home').slice(1);
    if(k==='home'||k==='salary'||k==='econ'){ const y=window.scrollY; route(); window.scrollTo(0,y); }
  }catch(e){ /* المصدر مش متاح: نسيب آخر أرقام معروفة بطابعها */ }
}

async function load(){
  try{
    const r=await fetch('data.json?t='+Date.now(),{cache:'no-store'});
    D=await r.json();
    window.__works=(((D.sections||{}).cinema||{}).works)||{};
  }catch(e){ if(!D){ $('#view').innerHTML='<div class="card"><div class="empty">مش قادر أقرا البيانات. جرّب تحديث الصفحة.</div></div>'; return; } }
  try{
    const rr=await fetch('reddit.json?t='+Date.now(),{cache:'no-store'});
    if(rr.ok){ const j=await rr.json();
      if(j&&j.news&&j.news.length){ D.sections.news.items=j.news.concat(D.sections.news.items||[]); D.sections.news.reddit={upd:j.upd,src:j.src}; } }
  }catch(e){}
  try{ const rp=await fetch('products.json?t='+Date.now(),{cache:'no-store'}); if(rp.ok) D.products=await rp.json(); }catch(e){}
  try{ const rw=await fetch('worknews.json?t='+Date.now(),{cache:'no-store'}); if(rw.ok) D.worknews=await rw.json(); }catch(e){}
  try{ const rn=await fetch('news_reddit.json?t='+Date.now(),{cache:'no-store'}); if(rn.ok) D.reddit=await rn.json(); }catch(e){}
  try{ const rg=await fetch('news_global.json?t='+Date.now(),{cache:'no-store'}); if(rg.ok) D.gnews=await rg.json(); }catch(e){}
  try{ const rc=await fetch('cinema.json?t='+Date.now(),{cache:'no-store'}); if(rc.ok){ const j=await rc.json(); if(j&&j.cinemas) window.__cinema=j; } }catch(e){}
  try{ const rr3=await fetch('rates.json?t='+Date.now(),{cache:'no-store'}); if(rr3.ok){ const j=await rr3.json(); if(j&&(j.iq||j.eg)){ D.rates=Object.assign({},D.rates||{},j); window.__rates=j; } } }catch(e){}
  try{ const rf=await fetch('flights.json?t='+Date.now(),{cache:'no-store'}); if(rf.ok) D.flights=await rf.json(); }catch(e){}
  try{ const rj=await fetch('jobs_pdf.json?t='+Date.now(),{cache:'no-store'}); if(rj.ok) D.jobs=await rj.json(); }catch(e){}
  try{ const rp2=await fetch('problems.json?t='+Date.now(),{cache:'no-store'}); if(rp2.ok) window.__problems=await rp2.json(); }catch(e){}
  try{ const rfr=await fetch('freelance.json?t='+Date.now(),{cache:'no-store'}); if(rfr.ok) window.__free=await rfr.json(); }catch(e){}
  $('#hdate').innerHTML=hdHTML();
  $('#fdate').textContent=baghDate();
  $('#fgen').textContent=D.genAr?('آخر بناء للبيانات '+D.genAr):'';
  wxTop();
  adhkarStart();
  route();
  musicBar();
  curInit();
  (function(){ if(document.getElementById('tkBtn')) return; var nv=document.getElementById('tabs')||document.querySelector('nav.tabs'); if(!nv) return;
    var b=document.createElement('button'); b.id='tkBtn'; b.type='button'; b.className='tog tkbtn'; b.textContent='🗒️ المهام';
    b.onclick=function(){ location.hash='#tasks'; };
    nv.appendChild(b);
    if(typeof tkBadge==='function') tkBadge();
  })();
  if(typeof ratesLive==='function') ratesLive();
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
  node.classList.remove('long');
  adhFit();
  if(node.scrollHeight>node.clientHeight+1){ ADH_FITH=node.scrollHeight; node.style.height=ADH_FITH+'px'; }
  const pos=document.getElementById('adhPos'); if(pos) pos.innerHTML='<bdi>'+ar(adhIdx+1)+'</bdi> من <bdi>'+ar(ADH.length)+'</bdi>';
}
function adhFit(){
  const node=document.getElementById('adhkarBox'); if(!node||!ADH.length) return;
  const w=Math.round(node.clientWidth); if(!w) return;
  if(ADH_FITW===w && ADH_FITH){ node.style.height=ADH_FITH+'px'; return; }
  const cur=node.textContent;
  node.style.height='auto';
  let max=0;
  for(let i=0;i<ADH.length;i++){
    const it=ADH[i];
    node.textContent=it.t+(it.n&&it.n!=='1'?'  ·  تتقال '+ar(it.n)+' مرة':'');
    const h=node.scrollHeight;
    if(h>max) max=h;
  }
  node.textContent=cur;
  if(max>0){ if(ADH_FITH&&ADH_FITH>max) max=ADH_FITH; ADH_FITW=w; ADH_FITH=max; node.style.height=max+'px'; }
}
let ADH_FITW=null, ADH_FITH=null;
let ADH_RT=null;
function adhFitLater(){ clearTimeout(ADH_RT); ADH_RT=setTimeout(adhFit,150); }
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
  setTimeout(function(){ ADH_FITW=null; adhFit(); },450);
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
     '<div class="note" style="margin-top:10px">مفيش رقم بتكتبه بيتحفظ في الموقع أو بيترفع على أي سيرفر: الحساب في متصفحك، والقيم بتتخزن في ذاكرة المتصفح عندك بس.</div>'+
   '</div>';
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
/* iq steps css (self-installed) */
(function(){try{if(document.getElementById('iqcss'))return;var s=document.createElement('style');s.id='iqcss';s.textContent=".tk{max-width:1008px;margin:0 auto}.tkbtn{font-weight:800}.tkadd{display:flex;gap:8px;margin:0 0 10px}.tkadd input{flex:1;min-width:0;border:1px solid var(--line);background:var(--card);border-radius:14px;padding:12px 14px;font:inherit;font-size:14px;color:var(--ink)}.tkadd button{width:46px;height:46px;border-radius:14px;border:0;background:var(--blue);color:#fff;font-size:22px;font-weight:700;cursor:pointer}.tksearch{width:100%;border:1px solid var(--line);background:var(--card);border-radius:12px;padding:10px 13px;font:inherit;font-size:13px;color:var(--ink);margin:0 0 12px}.tkgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;align-items:start}.tkcard{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 13px;min-width:0}.tkcard.pin{border-color:var(--blue);box-shadow:0 0 0 2px rgba(0,113,227,.18)}.tkcard.done{opacity:.65}.tkcard.done .tkt{text-decoration:line-through}.tkt{font-size:13.5px;font-weight:800;line-height:1.5;word-break:break-word}.tksteps{list-style:none;margin:8px 0 0;padding:0}.tksteps li{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;padding:2px 0;line-height:1.5}.tksteps li.on span{text-decoration:line-through;color:var(--grey)}.tkrow{display:flex;gap:5px;align-items:center;margin-top:9px;flex-wrap:wrap}.tkdue{font:inherit;font-size:11px;border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:8px;padding:3px 6px}.tkmini{border:0;background:transparent;color:var(--grey);font:inherit;font-size:12px;cursor:pointer;padding:4px 3px}.tkcolors{display:flex;gap:4px}.tkc{width:15px;height:15px;border-radius:50%;border:1px solid var(--line);cursor:pointer;display:inline-block}.adhbtn{direction:ltr;unicode-bidi:isolate}.adhpos{direction:rtl;unicode-bidi:isolate}.adhprobe{position:absolute!important;visibility:hidden!important;left:-9999px!important;top:0!important}.home1{grid-template-columns:repeat(2,minmax(0,1fr))}.home1>.hcard{grid-column:span 2;min-width:0}.home1>.hcard.half{grid-column:span 1;align-self:stretch;display:flex;flex-direction:column}.home1>.hcard.half>.card{flex:1 1 auto}.home1>.hfoot{grid-column:span 2}@media(max-width:760px){.home1>.hcard.half{grid-column:1 / span 1}}.why,.more,.recok,.jbtn2{color:var(--amber)}:root{--amber:#8D6B04}html[data-theme=dark]{--amber:#F9C937}.iqsteps{direction:ltr;display:flex;flex-wrap:wrap;align-items:center;gap:5px 6px;margin:7px 0 2px;max-width:100%}.iqstep{direction:ltr;unicode-bidi:isolate;font-weight:700;font-size:12px;line-height:1.5;background:var(--bg);border-radius:6px;padding:2px 7px;white-space:nowrap;font-variant-numeric:tabular-nums}.iqsep{direction:ltr;unicode-bidi:isolate;color:var(--grey);font-size:10.5px;line-height:1}.iqseq{margin:4px 0 0}.iqseq .iqstep{background:transparent;padding:0;font-size:13px}.iqrule{font-size:12px;color:var(--grey);line-height:1.75;margin-top:7px;max-width:58ch}.iqnote{font-size:12px;color:var(--grey);line-height:1.75;margin-top:2px;max-width:58ch}";document.head.appendChild(s);}catch(e){}})();
