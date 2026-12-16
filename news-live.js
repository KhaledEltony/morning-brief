/* news-live.js — الأخبار بتتسحب من المصادر نفسها لحظة ما تفتح الصفحة.
   قبل كده الصفحة كانت بتقرا ملفين ثابتين (news_reddit.json و news_global.json)
   مش بيتحدثوا غير لما حد يرفعهم، فكان الريفريش بيجيب نفس المحتوى القديم.
   الشكل: بلوكين بس — «مصادر عالمية» (وفيه الأخبار الحية) و«أهم الأخبار» (ريديت). */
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
  function key(u){ return String(u||'').replace(/[?#].*$/,'').replace(/^https?:\/\/(www\.)?/,'').replace(/\/+$/,'').toLowerCase(); }
  function ms(dt){ var t=dt?new Date(dt).getTime():0; return isNaN(t)?0:t; }
  // كل الأخبار في قائمة واحدة: سحب مباشر + آخر بناء للبيانات + المصادر العالمية المحفوظة
  function allNews(){
    var pack=window.__live||cache(), arr=[], seen={};
    function add(x){ var k=key(x.u); if(!k||seen[k]) return; seen[k]=1; arr.push(x); }
    ((pack&&pack.items)||[]).forEach(function(x){ add({n:x.n,u:x.u,sub:x.sub,dt:x.dt}); });
    var sn=(typeof sec==='function')?sec('news'):{items:[]};
    (sn.items||[]).forEach(function(x){ add({n:x.t,u:x.u,sub:x.m||'خبر',dt:x.ts,y:x.y}); });
    (gnAll()||[]).forEach(function(x){ add({n:x.n,u:x.u,sub:x.sub,dt:x.dt,y:x.y}); });
    arr.sort(function(a,b){ return ms(b.dt)-ms(a.dt); });
    return arr;
  }
  function sourcesLine(){
    var pack=window.__live||cache(), G=(typeof D!=='undefined'&&D)?D.gnews:null;
    var out=[];
    if(pack&&pack.src) out=out.concat(pack.src);
    if(G&&G.srcs) G.srcs.forEach(function(s){ if(out.indexOf(s)<0) out.push(s); });
    if(!out.length){ try{ var s=sec('news').src; if(s) out=[s]; }catch(e){} }
    return out.join(' · ')||'مصادر الأخبار';
  }
  function worldCard(){
    var L=allNews().slice(0,20);
    if(!L.length) return '';
    var pack=window.__live||cache();
    var stamp=(pack&&pack.at)?pack.at:((typeof D!=='undefined'&&D&&D.gnews&&D.gnews.upd)||null);
    return '<div class="card"><div class="ch"><h2>مصادر عالمية</h2><span class="sub">'+sourcesLine()+'</span>'+(stamp?stmp(stamp):'')+'</div>'+
      L.map(function(x){
        return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
          '<div class="t">'+x.n+'</div>'+
          '<div class="m"><span class="srcbadge">'+x.sub+'</span>'+(x.dt?age(x.dt):'')+'</div>'+
          (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
          '</div></a>';
      }).join('')+'</div>';
  }
  function redditCard(){
    var DD=(typeof D!=='undefined'&&D)?D:{};
    var R=DD.reddit;
    var L=(rdAll()||[]).slice().sort(function(a,b){ return (b.sc||0)-(a.sc||0); });
    if(!L.length) return '';
    return '<div class="card"><div class="ch"><h2>أهم الأخبار</h2><span class="sub">ريديت · أعلى الأسبوع</span>'+stmp(R&&R.upd)+'</div>'+
      L.map(function(x){
        return '<a class="row" href="'+x.u+'" target="_blank" rel="noopener"><div>'+
          '<div class="t">'+x.n+'</div>'+
          '<div class="m"><span class="srcbadge">من ريديت</span>'+num(x.sc,0)+' صوت · '+num(x.cm,0)+' تعليق'+(gnAge(x.dt)?(' · '+gnAge(x.dt)):'')+'</div>'+
          (x.y?'<div class="why">ليه يهمك: '+x.y+'</div>':'')+
          '</div></a>';
      }).join('')+'</div>';
  }
  window.renderNews=function(){
    var L=allNews();
    var head='<h1 class="sec">الأخبار</h1>'+
      '<div class="sub2">'+(L.length?('مباشر من المصادر · أحدث خبر '+age(L[0].dt)+' · '+num(L.length,0)+' خبر'):'لسه مفيش أخبار محمّلة — اعمل ريفريش')+'</div>';
    return head+worldCard()+redditCard();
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
