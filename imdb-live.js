/* imdb-live.js — قسم IMDb في السينما: بوستر لكل فيلم + بيانات حديثة عند كل فتح.
   IMDb مش بيسمح بالنداء المباشر من المتصفح (مفيش CORS)، فالسحب بيمشي عبر r.jina.ai
   (وسيط مجاني، بيرجع الصفحة كنص، ومسموح منه CORS). البوسترات صور على m.media-amazon.com
   فبتتعرض مباشرة من غير أي وسيط.
   الترتيب: بنرسم من آخر داتا محفوظة فورًا، وبعدين السحب بيشتغل في الخلفية ويحدّث. */
(function(){
  var PROXY='https://r.jina.ai/';
  var SRC='https://www.imdb.com/chart/moviemeter/';
  var KEY='khal-imdb-live';
  var MAXAGE=20*60*1000;
  var POSTERS=null;
  var busy=false;
  function cache(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ return null; } }
  function save(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
  function norm(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]/g,'').replace(/\s+/g,' ').trim(); }
  function big(u){ return u? String(u).replace(/\._V1_[^\/]*\.jpg$/,'._V1_QL75_UX190_CR0,0,190,281_.jpg') : u; }
  function parse(md){
    var lines=String(md||'').split('\n'), out=[];
    var re=/^#(\d+)\s+####\s+\[(.+?)\]\((https:\/\/www\.imdb\.com\/title\/(tt\d+)\/[^)]*)\)/;
    for(var i=0;i<lines.length;i++){
      var m=lines[i].trim().match(re); if(!m) continue;
      var img='';
      for(var j=i-1;j>=Math.max(0,i-8);j--){
        var mi=lines[j].match(/!\[[^\]]*\]\((https:\/\/m\.media-amazon\.com\/images\/M\/[^)]+)\)/);
        if(mi){ img=big(mi[1]); break; }
      }
      var year='', rating='', votes='';
      for(var k=i;k<Math.min(lines.length,i+12);k++){
        var ln=lines[k].trim();
        if(!year && ln.charAt(0)==='*'){ var my=ln.match(/((?:19|20)\d{2})\s*$/); if(my) year=my[1]; }
        if(!rating){ var mr=ln.match(/^(\d(?:\.\d)?)\(([\d.,]+[KM]?)\)/); if(mr){ rating=mr[1]; votes=mr[2]; } }
      }
      out.push({rank:+m[1], t:m[2].trim(), tar:m[2].trim(), r:rating||null, v:votes||null, y:year||null, u:m[3], img:img||null});
    }
    out.sort(function(a,b){ return a.rank-b.rank; });
    return out;
  }
  function loadPosters(cb){
    if(POSTERS){ cb(); return; }
    fetch('imdb_posters.json?t='+Date.now(),{cache:'no-store'})
      .then(function(r){ return r.ok? r.json():null; })
      .then(function(j){ POSTERS=(j&&j.items)||{}; cb(); })
      .catch(function(){ POSTERS={}; cb(); });
  }
  function posterFor(x){
    if(x.img) return big(x.img);
    if(!POSTERS) return null;
    var p=POSTERS[norm(x.tar||x.t)];
    return p&&p.img? big(p.img) : null;
  }
  function liveData(){ var c=cache(); return (c&&c.items&&c.items.length)?c:null; }
  function committed(){ try{ return (typeof sec==='function'?sec('cinema'):{})||{}; }catch(e){ return {}; } }

  window.imdbTab=function(){
    var c=liveData();
    var M=c||committed().imdb||{};
    var L=(M.items||[]).slice(0,10);
    if(!L.length) return '<div class="card"><div class="empty">مفيش بيانات أفلام عالمية محفوظة.</div></div>';
    var rows=L.map(function(x){
      var g=(x.g||[]).join(' · '), ca=(x.c||[]).join(' · '), im=posterFor(x);
      var r=x.r?('<span class="imr">★ '+numL(x.r,1)+'</span>'+(x.v?'<span class="imv"><span dir="ltr">'+x.v+'</span> تقييم</span>':'')):'<span class="imv">مفيش تقييم IMDb لسه</span>';
      return '<div class="imrow"><div class="imp">'+(im?'<img src="'+im+'" alt="" loading="lazy">':'<div class="ph">'+String(x.tar||x.t).slice(0,1)+'</div>')+'</div>'+
        '<div class="imb"><div class="imt">'+(x.tar||x.t)+(x.y?' <span class="imy"><span dir="ltr">'+x.y+'</span></span>':'')+'</div>'+
        '<div class="imr2">'+r+'</div>'+
        (g?'<div class="imm">'+g+'</div>':'')+
        (ca?'<div class="imm">البطولة: '+ca+'</div>':'')+
        (x.p?'<div class="imp2">'+x.p+'</div>':'')+
        (x.u?'<a class="jbtn2" href="'+x.u+'" target="_blank" rel="noopener">صفحة الفيلم على IMDb →</a>':'')+'</div></div>'; }).join('');
    var src=(M.src?srcAr(M.src)+' · ':'');
    var upd=M.upd||M.at;
    return '<div class="card">'+rows+'<div class="note">'+src+(upd?('آخر سحب من IMDb '+hm(new Date(upd))+' · '+age(upd)):'')+' — العناوين والتقييمات وعدد المقيّمين زي ما IMDb بتنشرهم.'+(c?' · سحب مباشر وقت فتح الصفحة':'')+'</div></div>';
  };

  function rerender(){
    try{
      if((location.hash||'#home').slice(1)==='cinema' && typeof CTAB!=='undefined' && CTAB==='imdb' && typeof route==='function'){
        var y=window.scrollY; route(); window.scrollTo(0,y);
      }
    }catch(e){}
  }
  function refresh(){
    var c=cache();
    if(c && c.at && (Date.now()-new Date(c.at).getTime())<MAXAGE) return;
    if(busy) return;
    busy=true;
    var ctl=(typeof AbortController!=='undefined')?new AbortController():null;
    var to=ctl?setTimeout(function(){ try{ ctl.abort(); }catch(e){} },30000):null;
    fetch(PROXY+SRC,{cache:'no-store', signal: ctl?ctl.signal:undefined})
      .then(function(r){ return r.ok? r.text():''; })
      .then(function(t){
        var items=parse(t);
        if(items.length<8) return;
        var now=new Date().toISOString();
        save({at:now, upd:now, src:'IMDb · الأكثر شعبيّة', items:items});
        rerender();
      })
      .catch(function(){})
      .then(function(){ if(to) clearTimeout(to); busy=false; });
  }
  loadPosters(function(){ setTimeout(refresh, 1200); });
})();
