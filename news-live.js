/* news-live.js — الأخبار بتتسحب من المصادر نفسها لحظة ما تفتح الصفحة.
   قبل كده الصفحة كانت بتقرا ملفين ثابتين (news_reddit.json و news_global.json)
   مش بيتحدثوا غير لما حد يرفعهم، فكان الريفريش بيجيب نفس المحتوى القديم.
   الملف ده بيضيف سحب مباشر من مصادر بتسمح بالنداء من المتصفح، وبيعرض الأحدث الأول. */
(function(){
  var FEEDS=[
    {n:'CNN عربي', u:'https://arabic.cnn.com/api/v1/rss/rss.xml'},
    {n:'DW عربية', u:'https://rss.dw.com/rdf/rss-ar-all'}
  ];
  function cache(){ try{ return JSON.parse(localStorage.getItem('khal-live-news')||'null'); }catch(e){ return null; } }
  function save(o){ try{ localStorage.setItem('khal-live-news', JSON.stringify(o)); }catch(e){} }
  function txt(el,names){ for(var i=0;i<names.length;i++){ var x=el.getElementsByTagName(names[i]); if(x&&x.length&&x[0].textContent) return x[0].textContent.trim(); } return ''; }
  function parse(s,src){
    var out=[];
    try{
      var doc=new DOMParser().parseFromString(s,'text/xml');
      var items=doc.getElementsByTagName('item');
      if(!items.length) items=doc.getElementsByTagName('entry');
      for(var i=0;i<items.length;i++){
        var el=items[i];
        var t=txt(el,['title']), u=txt(el,['link','guid']);
        if(!u){ var a=el.getElementsByTagName('link'); if(a&&a.length) u=a[0].getAttribute('href')||''; }
        var d=txt(el,['pubDate','dc:date','date','published','updated']);
        var dt=d?new Date(d):null;
        if(!t||!u) continue;
        out.push({n:t,u:u,sub:src,dt:(dt&&!isNaN(dt.getTime()))?dt.toISOString():''});
      }
    }catch(e){}
    return out;
  }
  window.liveNews=function(){
    var got=[];
    return Promise.all(FEEDS.map(function(f){
      return fetch(f.u,{cache:'no-store'}).then(function(r){ return r.ok?r.text():''; })
        .then(function(t){ if(t) got.push.apply(got,parse(t,f.n)); })
        .catch(function(){});
    })).then(function(){
      if(!got.length) return null;
      got.sort(function(a,b){ return (b.dt?new Date(b.dt).getTime():0)-(a.dt?new Date(a.dt).getTime():0); });
      var pack={at:new Date().toISOString(), src:FEEDS.map(function(f){ return f.n; }), items:got.slice(0,40)};
      window.__live=pack; save(pack);
      return pack;
    });
  };
  function fresh(){
    var pack=window.__live||cache(), arr=[];
    ((pack&&pack.items)||[]).forEach(function(x){ arr.push({n:x.n,u:x.u,sub:x.sub,dt:x.dt,live:1}); });
    var sn=(typeof sec==='function')?sec('news'):{items:[]};
    (sn.items||[]).forEach(function(x){ arr.push({n:x.t,u:x.u,sub:x.m||'خبر',dt:x.ts,y:x.y}); });
    var seen={}, out=[];
    arr.forEach(function(x){
      if(!x.dt) return;
      var k=String(x.u||'').replace(/[?#].*$/,'').replace(/^https?:\/\/(www\.)?/,'').replace(/\/+$/,'').toLowerCase();
      if(!k||seen[k]) return; seen[k]=1; out.push(x);
    });
    out.sort(function(a,b){ return (b.dt?new Date(b.dt).getTime():0)-(a.dt?new Date(a.dt).getTime():0); });
    return out;
  }
  function card(){
    var L=fresh().slice(0,16);
    if(!L.length) return '';
    var pack=window.__live||cache();
    var srcs=(pack&&pack.src&&pack.src.length)?pack.src.join(' · '):(((typeof sec==='function')&&sec('news').src)||'مصادر الأخبار');
    return '<div class="card"><div class="ch"><h2>الأخبار دلوقتي</h2><span class="sub">'+srcs+'</span>'+stmp(L[0].dt)+'</div>'+
      L.map(function(x){
        return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
          '<div class="t">'+x.n+'</div>'+
          '<div class="m"><span class="srcbadge">'+x.sub+'</span>'+(x.dt?age(x.dt):'')+(x.live?' · سحب مباشر':' · آخر بناء')+'</div>'+
          (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
          '</div></a>';
      }).join('')+'</div>';
  }
  window.renderNews=function(){
    var DD=(typeof D!=='undefined'&&D)?D:{};
    var R=DD.reddit, G=DD.gnews, GL=gnAll();
    var L=(rdAll()||[]).slice().sort(function(a,b){ return (b.sc||0)-(a.sc||0); });
    var fr=fresh();
    var head='<h1 class="sec">الأخبار</h1>'+
      '<div class="sub2">'+(fr.length?('مباشر من المصادر · أحدث خبر '+age(fr[0].dt)+' · '+num(fr.length,0)+' خبر'):'لسه مفيش أخبار محمّلة — اعمل ريفريش')+'</div>';
    var redditCard=L.length?('<div class="card"><div class="ch"><h2>أهم الأخبار</h2><span class="sub">ريديت · أعلى الأسبوع</span>'+stmp(R&&R.upd)+'</div>'+L.map(function(x){
      return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
        '<div class="t">'+x.n+'</div>'+
        '<div class="m"><span class="srcbadge">من ريديت</span>'+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق'+(gnAge(x.dt)?(' · '+gnAge(x.dt)):'')+'</div>'+
        (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
        '</div></a>';
    }).join('')+'</div>'):'';
    return head+card()+(GL.length?gnCard(true):'')+redditCard;
  };
  // جدول الأقسام في app3.js محتفظ بالدالة الأصلية وقت التحميل، فلازم نستبدلها جواه كمان
  try{
    if(typeof SECTIONS!=='undefined'){
      for(var i=0;i<SECTIONS.length;i++){ if(SECTIONS[i] && SECTIONS[i].k==='news') SECTIONS[i].r=window.renderNews; }
    }
  }catch(e){}
  function kick(){
    window.liveNews().then(function(p){
      if(!p) return;
      try{
        if((location.hash||'#home').slice(1)==='news' && typeof route==='function' && typeof D!=='undefined' && D){
          var y=window.scrollY; route(); window.scrollTo(0,y);
        }
      }catch(e){}
    });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',kick); else kick();
  document.addEventListener('visibilitychange',function(){ if(!document.hidden) kick(); });
  setInterval(kick,15*60*1000);
})();
