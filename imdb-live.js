/* imdb-live.js — قسم IMDb في السينما: بلوكات زي صفحات IMDb، والسحب وقت فتح الصفحة.
   IMDb مش بيسمح بالنداء المباشر من المتصفح (مفيش CORS)، فالسحب عبر r.jina.ai (وسيط مجاني
   بيرجع الصفحة كنص). الصور من m.media-amazon.com بتتعرض مباشرة.
   مفيش أي رقم أو اسم متحسب هنا: كل بلوك بيقول مصدره ووقت السحب، ولو السحب فشل بيقول كده. */
(function(){
  var PROXY='https://r.jina.ai/';
  var KEY='khal-imdb-sec2';
  var MAXAGE=20*60*1000;
  var DATA={};
  try{ DATA=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ DATA={}; }
  var BUSY={};

  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(DATA)); }catch(e){} }
  function mmdd(){ var d=new Date(),m=d.getMonth()+1,day=d.getDate(); return (m<10?'0':'')+m+'-'+(day<10?'0':'')+day; }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function big(u){ return u?String(u).replace(/\._V1_[^\/]*\.jpg$/,'._V1_QL75_UX190_CR0,0,190,281_.jpg'):u; }
  var PMAP=null;
  function normT(s){ return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g,' ').replace(/\s+/g,' ').trim(); }
  function loadMap(cb){
    if(PMAP){ cb(); return; }
    fetch('imdb_posters2.json?t='+Date.now(),{cache:'no-store'})
      .then(function(r){ return r.ok? r.json():null; })
      .then(function(j){ PMAP=(j&&j.by_id)?j:{by_id:{},by_title:{}}; cb(); })
      .catch(function(){ PMAP={by_id:{},by_title:{}}; cb(); });
  }
  var PLOTS=null;
  function loadPlots(cb){
    if(PLOTS){ cb(); return; }
    fetch('imdb_plots.json?t='+Date.now(),{cache:'no-store'})
      .then(function(r){ return r.ok? r.json():null; })
      .then(function(j){ PLOTS=(j&&j.by_id)?j:{by_id:{},news:{}}; cb(); })
      .catch(function(){ PLOTS={by_id:{},news:{}}; cb(); });
  }
  function plotOf(x){
    if(!PLOTS) return '';
    var id=tid(x.u);
    if(id && PLOTS.by_id && PLOTS.by_id[id]) return PLOTS.by_id[id];
    if(x.u && x.u.indexOf('/title/')<0){ var k=normT(x.t); if(PLOTS.news && PLOTS.news[k]) return PLOTS.news[k]; }
    return '';
  }
  function tid(u){ var m=String(u||'').match(/\/title\/(tt\d+)/); return m?m[1]:''; }
  function resolve(x){
    if(x.img) return x;
    if(!PMAP) return x;
    var id=tid(x.u), hit=id?(PMAP.by_id||{})[id]:null;
    if(!hit){ var k=normT(x.t)+'|'+String(x.y||''); var id2=(PMAP.by_title||{})[k]; if(id2) hit=(PMAP.by_id||{})[id2]; }
    if(!hit){ var id3=(PMAP.by_title_any||{})[normT(x.t)]; if(id3) hit=(PMAP.by_id||{})[id3]; }
    if(hit){ x.img=hit.img; if(!x.u&&hit.id) x.u='https://www.imdb.com/title/'+hit.id+'/'; }
    return x;
  }
  function img(md,i){ for(var j=i-1;j>=Math.max(0,i-10);j--){ var m=md[j].match(/!\[[^\]]*\]\((https:\/\/m\.media-amazon\.com\/images\/M\/[^)]+)\)/); if(m) return big(m[1]); } return ''; }

  var SECS=[
    {k:'picks', t:'اختيارات محسوبة لك', u:'https://www.imdb.com/chart/top/', p:'chart', lim:10,
     note:'ده مش «Top picks just for you» بتاعة IMDb، لأنها شخصنة على حساب المستخدم ومفيش لها مصدر عام. دي اختيارات محسوبة: أعلى 10 تقييمًا في IMDb Top 250.'},
    {k:'top10', t:'Top 10 على IMDb الأسبوع ده', u:'https://www.imdb.com/chart/moviemeter/', p:'ranked', lim:10,
     note:'من صفحة الأكثر شعبية على IMDb (Most popular movies).'},
    {k:'fans', t:'المفضلة عند الجمهور', u:'https://www.imdb.com/chart/toptv/', p:'chart', lim:10,
     note:'أعلى 10 مسلسلات تقييمًا على IMDb (Top 250 TV) — أقرب مصدر عام لبلوك Fan favorites.'},
    {k:'stream', t:'إيه اللي بيتعرض على المنصات', u:'https://www.imdb.com/what-to-watch/', p:'links', lim:10,
     note:'مفيش صفحة IMDb ثابتة اسمها «Explore what’s streaming»؛ أقرب مصدر عام هو صفحة what-to-watch، وده اللي البلوك بيقراه (اختيارات IMDb نفسها مش بيانات مستخدم). لو الصفحة رجعت فاضية بيقول إن المصدر غير متاح.'},
    {k:'box', t:'إيرادات الشباك (أمريكا)', u:'https://www.imdb.com/chart/boxoffice/', p:'box', lim:10,
     note:'من صفحة Top box office (US) على IMDb: إيراد الأسبوع والإجمالي زي ما IMDb بتنشرهم.'},
    {k:'soon', t:'قريب في السينمات', u:'https://www.imdb.com/calendar/', p:'cal', lim:12,
     note:'من تقويم إصدارات IMDb لأمريكا (أقرب 4 تواريخ).'},
    {k:'born', t:'مواليد النهاردة', u:'https://www.imdb.com/search/name/?birth_monthday='+mmdd(), p:'born', lim:10,
     note:'من بحث IMDb لأسماء مواليد نفس اليوم، مرتبة بالشعبية.'},
    {k:'news', t:'أهم أخبار IMDb', u:'https://www.imdb.com/news/top/', p:'news', lim:6,
     note:'من صفحة أخبار IMDb (Top news).'}
  ];

  // ---- parsers
  function pChart(md,lim){
    var out=[],L=md;
    for(var i=0;i<L.length;i++){
      var m=L[i].match(/^#(\d+)\s*$/); if(!m) continue;
      var title=(L[i+1]||'').trim(); if(!title||title.length>120) continue;
      var year='',rate='',votes='';
      for(var k=i+2;k<Math.min(L.length,i+8);k++){
        var ln=(L[k]||'').trim();
        var my=ln.match(/\b((?:19|20)\d{2})\b/); if(!year&&my) year=my[1];
        var mr=ln.match(/^(\d\.\d)$/); if(!rate&&mr) rate=mr[1];
        var mv=ln.match(/^\(([\d.,]+[KM]?)\)$/); if(!votes&&mv) votes=mv[1];
      }
      out.push({rank:+m[1],t:title,y:year,r:rate,v:votes,img:img(L,i)});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  function pLinks(md,lim){
    var out=[],seen={};
    for(var i=0;i<md.length;i++){
      var m=md[i].match(/\[([^\]]{2,120})\]\((https:\/\/www\.imdb\.com\/(?:title|video)\/[^)]+)\)/);
      if(!m) continue;
      var t=m[1].trim();
      if(/^\d+:\d+$/.test(t)) continue;
      if(/^see full article/i.test(t)) continue;
      var key=m[2].split('?')[0];
      if(seen[key]) continue;
      seen[key]=1;
      out.push({t:t,u:m[2],img:img(md,i)});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  function pBox(md,lim){
    var out=[];
    for(var i=0;i<md.length;i++){
      var m=md[i].match(/####\s*\[([^\]]+)\]\((https:\/\/www\.imdb\.com\/title\/[^)]+)\)/); if(!m) continue;
      var wk='',tot='';
      for(var k=i+1;k<Math.min(md.length,i+10);k++){
        var a=md[k].match(/Weekend Gross:\s*(\$[^\s]+)/); if(a&&!wk) wk=a[1];
        var b=md[k].match(/Total Gross:\s*(\$[^\s]+)/); if(b&&!tot) tot=b[1];
      }
      out.push({t:m[1].trim(),u:m[2],wk:wk,tot:tot,img:img(md,i)});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  function pCal(md,lim){
    var out=[],date='',dates=0;
    for(var i=0;i<md.length;i++){
      var d=md[i].match(/^####\s*([A-Z][a-z]{2} \d{1,2}, \d{4})\s*$/);
      if(d){ if(date&&dates>=4) break; date=d[1]; dates++; continue; }
      if(!date) continue;
      var m=md[i].match(/\[([^\]]+)\]\((https:\/\/www\.imdb\.com\/title\/[^)]+)\)/); if(!m) continue;
      if(out.length&&out[out.length-1].u===m[2]) continue;
      out.push({t:m[1].trim(),u:m[2],d:date,img:img(md,i)});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  function pBorn(md,lim){
    var out=[];
    for(var i=0;i<md.length;i++){
      var m=md[i].match(/!\[Image \d+: ([^\]]{2,60})\]\((https:\/\/m\.media-amazon\.com\/images\/M\/[^)]+)\)/);
      if(!m) continue;
      var u='';
      for(var k=i+1;k<Math.min(md.length,i+4);k++){
        var a=md[k].match(/\]\(https:\/\/www\.imdb\.com\/name\/(nm\d+)\//); if(a){ u='https://www.imdb.com/name/'+a[1]+'/'; break; }
      }
      if(!u) continue;
      var nm=m[1].split(' in ')[0].replace(/\s*\(\d{4}\)\s*$/,'').trim();
      out.push({t:nm,u:u,img:big(m[2])});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  function pNews(md,lim){
    var out=[];
    for(var i=0;i<md.length;i++){
      var m=md[i].match(/^\[([^\]]{15,200})\]\((https?:\/\/(?!www\.imdb\.com)[^)]+)\)\s*$/);
      if(!m) continue;
      if(/^see full article/i.test(m[1].trim())) continue;
      var d='',src='';
      for(var k=i+1;k<Math.min(md.length,i+25);k++){
        var a=md[k].match(/^\*\s+(\d{1,2}\/\d{1,2}\/\d{4})/); if(a&&!d) d=a[1];
        var b=md[k].match(/^\*\s+\[([^\]]+)\]\(https?:\/\/(?!www\.imdb\.com)/); if(b&&!src) src=b[1];
      }
      out.push({t:m[1].trim(),u:m[2],d:d,src:src});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  function pRanked(md,lim){
    var out=[],re=/^#(\d+)\s+####\s+\[([^\]]+)\]\((https:\/\/www\.imdb\.com\/title\/[^)]+)\)/;
    for(var i=0;i<md.length;i++){
      var m=md[i].match(re); if(!m) continue;
      var y='',r='',v='';
      for(var k=i;k<Math.min(md.length,i+12);k++){
        var ln=(md[k]||'').trim();
        if(!y){ var my=ln.match(/^\*\s*((?:19|20)\d{2})/); if(my) y=my[1]; }
        if(!r){ var mr=ln.match(/^(\d\.\d)\s*\(([\d.,]+[KM]?)\)/); if(mr){ r=mr[1]; v=mr[2]; } }
      }
      out.push({rank:+m[1],t:m[2].trim(),u:m[3],y:y,r:r,v:v,img:img(md,i)});
      if(lim&&out.length>=lim) break;
    }
    return out;
  }
  var PARSERS={chart:pChart,ranked:pRanked,links:pLinks,box:pBox,cal:pCal,born:pBorn,news:pNews};

  // ---- render
  function rowsHTML(k,items){
    if(!items||!items.length) return '';
    return items.map(function(x){
      resolve(x);
      var meta=[];
      if(x.y) meta.push('<span dir="ltr">'+esc(x.y)+'</span>');
      if(x.r) meta.push('<span class="imr">★ '+esc(x.r)+'</span>');
      if(x.v) meta.push('<span class="imv"><span dir="ltr">'+esc(x.v)+'</span> تقييم</span>');
      if(x.wk) meta.push('إيراد الأسبوع <span dir="ltr">'+esc(x.wk)+'</span>');
      if(x.tot) meta.push('الإجمالي <span dir="ltr">'+esc(x.tot)+'</span>');
      if(x.d) meta.push(esc(x.d));
      if(x.src) meta.push(esc(x.src));
      return '<div class="imrow">'+(x.img?('<div class="imp"><img src="'+esc(x.img)+'" alt="" loading="lazy" onerror="this.parentNode.style.display=\'none\'"></div>'):'')+
        '<div class="imb"><div class="imt">'+(x.rank?('<span dir="ltr">#'+x.rank+'</span> '):'')+esc(x.t)+'</div>'+
        (meta.length?'<div class="imr2">'+meta.join(' · ')+'</div>':'')+
        (function(){ var pl=plotOf(x); if(pl) return '<div class="ims">'+esc(pl)+'</div>'; if(x.u&&x.u.indexOf('/title/')>=0) return '<div class="ims ims-no">مفيش ملخص متاح</div>'; return ''; })()+
        (x.u?'<a class="jbtn2" href="'+esc(x.u)+'" target="_blank" rel="noopener">افتح على IMDb →</a>':'')+'</div></div>';
    }).join('');
  }
  function blk(s){
    var d=DATA[s.k];
    var body, note=s.note||'';
    if(!d) body='<div class="empty">بنسحب من IMDb دلوقتي…</div>';
    else if(d.fail) body='<div class="empty">المصدر غير متاح دلوقتي ('+esc(d.fail)+').</div>';
    else if(!d.items||!d.items.length) body='<div class="empty">المصدر رجع فاضي.</div>';
    else body=rowsHTML(s.k,d.items);
    var stamp=d&&d.at?('آخر سحب '+hm(new Date(d.at))+' · '+age(d.at)):'لسه بيتسحب';
    return '<details class="imblk" open><summary><span class="imbt">'+esc(s.t)+'</span><span class="imbc">'+(d&&d.items?num(d.items.length,0):'—')+'</span></summary>'+
      '<div class="imb2">'+body+'</div><div class="note">'+note+' · '+stamp+'</div></details>';
  }
  window.imdbTab=function(){
    return '<div class="note" style="margin:0 0 10px">الأقسام دي من صفحات IMDb نفسها، وكل بلوك بيقول مصدره. مفيش رقم أو اسم متحسب هنا.</div>'+
      SECS.map(blk).join('');
  };

  function lazyPosters(){
    var need=[];
    for(var i=0;i<SECS.length;i++){
      var d=DATA[SECS[i].k]; if(!d||!d.items) continue;
      for(var j=0;j<d.items.length;j++){ var x=d.items[j]; if(!x.img) need.push(x); }
    }
    need=need.slice(0,8);
    var n=0;
    function step(){
      if(n>=need.length) return;
      var x=need[n++];
      fetch(PROXY+'https://v2.sg.media-imdb.com/suggestion/x/'+encodeURIComponent(x.t)+'.json',{cache:'no-store'})
        .then(function(r){ return r.text(); })
        .then(function(txt){
          var a=txt.indexOf('{'), b=txt.lastIndexOf('}');
          if(a<0||b<a) return;
          var j=null; try{ j=JSON.parse(txt.slice(a,b+1)); }catch(e){ return; }
          var list=(j&&j.d)||[];
          for(var k=0;k<list.length;k++){
            var c=list[k]; if(!c||String(c.id||'').indexOf('tt')!==0) continue;
            if(normT(c.l)!==normT(x.t)) continue;
            var im=c.i&&c.i.imageUrl; if(!im) continue;
            x.img=im; if(!x.u) x.u='https://www.imdb.com/title/'+c.id+'/';
            save(); rerender(); break;
          }
        }).catch(function(){}).then(function(){ setTimeout(step,600); });
    }
    step();
  }

  function rerender(){
    try{ if((location.hash||'#home').slice(1)==='cinema' && typeof CTAB!=='undefined' && CTAB==='imdb' && typeof route==='function'){ var y=window.scrollY; route(); window.scrollTo(0,y); } }catch(e){}
  }
  function fresh(k){ var d=DATA[k]; return d&&d.at&&(Date.now()-new Date(d.at).getTime())<MAXAGE; }
  function pull(i){
    var s=SECS[i]; if(!s||fresh(s.k)||BUSY[s.k]) return Promise.resolve();
    BUSY[s.k]=1;
    return fetch(PROXY+s.u,{cache:'no-store'})
      .then(function(r){ return r.ok? r.text():''; })
      .then(function(t){
        var md=String(t||'').split('\n');
        var items=PARSERS[s.p](md,s.lim)||[];
        if(!items.length) throw new Error('مفيش عناصر');
        DATA[s.k]={at:new Date().toISOString(),items:items,u:s.u};
        save(); rerender();
      })
      .catch(function(e){ DATA[s.k]={at:new Date().toISOString(),items:[],fail:(e&&e.message)?e.message:'فشل السحب'}; save(); rerender(); })
      .then(function(){ BUSY[s.k]=0; if(i>=SECS.length) setTimeout(lazyPosters,800); });
  }
  function all(){
    var i=0;
    function next(){ if(i>=SECS.length) return; pull(i++).then(function(){ setTimeout(next,800); }); }
    next();
  }
  loadMap(function(){ loadPlots(function(){ setTimeout(function(){ all(); setTimeout(lazyPosters,2500); },600); }); });
})();
