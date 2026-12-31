/* live-data.js — بيانات حيّة من APIs مجانية (بدون مفاتيح) للبورتال.
   كل كارت بيجيب بياناته لوحده؛ لو فشل بيقول كده من غير ما يوقف الصفحة. */
(function(){
  "use strict";
  var LS = "kp-live-pins", TZ = "Asia/Baghdad";

  function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
  function num(n, d){
    if(n==null || isNaN(n)) return "—";
    return Number(n).toLocaleString("en-US", {minimumFractionDigits:(d==null?0:d), maximumFractionDigits:(d==null?0:d)});
  }
  function clock(d){
    try{ return new Intl.DateTimeFormat("en-GB",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hour12:false}).format(d); }catch(e){ return "--:--"; }
  }
  /* نفس الوقت بس بنظام 12 ساعة مع ص/م */
  function clock12(d){
    var s = clock(d), m = /^(\d{1,2}):(\d{2})$/.exec(s);
    if(!m) return s;
    var h = +m[1], mi = m[2], ap = h < 12 ? "ص" : "م", h12 = h % 12;
    if(h12 === 0) h12 = 12;
    return h12 + ":" + mi + " " + ap;
  }
  function dayAr(iso){
    try{ return new Intl.DateTimeFormat("ar-EG-u-nu-latn",{timeZone:TZ,weekday:"long",day:"numeric",month:"long"}).format(new Date(iso)); }catch(e){ return String(iso||""); }
  }
  function getJSON(url, ms){
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var t = setTimeout(function(){ if(ctl) ctl.abort(); }, ms || 9000);
    return fetch(url, ctl ? {signal: ctl.signal} : {}).then(function(r){
      if(!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function(j){ clearTimeout(t); return j; }, function(e){ clearTimeout(t); throw e; });
  }
  function west(s){
    return String(s==null?"":s).replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0)-0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function(c){ return String(c.charCodeAt(0)-0x06F0); });
  }
  function fail(msg){ return '<div class="ld-fail">تعذّر الجلب دلوقتي · ' + esc(msg || "المصدر مش راد") + '</div>'; }
  function getText(url, ms){
    var ctl = ("AbortController" in window) ? new AbortController() : null;
    var t = setTimeout(function(){ if(ctl) ctl.abort(); }, ms || 9000);
    return fetch(url, ctl ? {signal: ctl.signal} : {}).then(function(r){
      if(!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function(s){ clearTimeout(t); return s; }, function(e){ clearTimeout(t); throw e; });
  }

  /* ---------- محطة الفضاء الدولية: المسافة من بغداد، «فوقك؟»، أقرب مرور ---------- */
  var BAGHDAD = { lat:33.3152, lon:44.3661 };
  var OVER_KM = 400, NEAR_KM = 1500;      /* حدود «فوقك» و«قريبة منك» */

  /* اسم الاتجاه من زاوية السمت (0° = شمال، وبعدها مع عقارب الساعة) */
  var DIRS = ["شمال","شمال شرق","شرق","جنوب شرق","جنوب","جنوب غرب","غرب","شمال غرب"];
  function dirAr(az){ var a = ((az % 360) + 360) % 360; return DIRS[Math.round(a / 45) % 8]; }

  /* بوصلة صغيرة: سهم على اتجاه المرور + اسم الاتجاه + السمت والارتفاع.
     لو مفيش سمت محسوب، بترجع فاضية (أحسن من اتجاه غلط). */
  function compassHtml(az, el){
    if(az == null || isNaN(az) || el == null || isNaN(el) || el <= 0) return "";
    var a = Math.round(((az % 360) + 360) % 360), name = dirAr(a);
    return '<div class="ld-cmp" role="img" aria-label="اتجاه المرور '+esc(name)+'، سمت '+num(a,0)+' درجة، ارتفاع '+num(el,0)+' درجة">'+
      '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'+
        '<circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="2"/>'+
        '<circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" stroke-opacity=".10" stroke-width="1"/>'+
        '<line x1="50" y1="3" x2="50" y2="13" stroke="currentColor" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>'+
        '<line x1="50" y1="97" x2="50" y2="87" stroke="currentColor" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>'+
        '<line x1="3" y1="50" x2="13" y2="50" stroke="currentColor" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>'+
        '<line x1="97" y1="50" x2="87" y2="50" stroke="currentColor" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>'+
        '<text x="50" y="27" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor" fill-opacity=".5">ش</text>'+
        '<g transform="rotate('+a+' 50 50)">'+
          '<path d="M50 29 L57 58 L50 52 L43 58 Z" fill="var(--cyan,#00D2FF)"/>'+
        '</g>'+
        '<circle cx="50" cy="50" r="3.2" fill="var(--ink,#E9EEF9)"/>'+
      '</svg>'+
      '<div class="ld-cmp-t">'+esc(name)+'</div>'+
      '<div class="ld-cmp-d">سمت '+num(a,0)+'°</div>'+
      '<div class="ld-cmp-d">ارتفاع '+num(el,0)+'°</div>'+
    '</div>';
  }

  function distKm(lat1, lon1, lat2, lon2){
    var R = 6371, r = Math.PI/180;
    var dLat = (lat2-lat1)*r, dLon = (lon2-lon1)*r;
    var a = Math.sin(dLat/2)*Math.sin(dLat/2) +
            Math.cos(lat1*r)*Math.cos(lat2*r)*Math.sin(dLon/2)*Math.sin(dLon/2);
    return 2*R*Math.asin(Math.sqrt(a));
  }

  var satLibP = null;
  function satLib(){
    if(satLibP) return satLibP;
    satLibP = new Promise(function(res, rej){
      if(window.satellite) return res(window.satellite);
      var s = document.createElement("script");
      s.src = "satellite.min.js";
      s.async = true;
      s.onload = function(){ window.satellite ? res(window.satellite) : rej(new Error("مكتبة حساب المدار مش موجودة")); };
      s.onerror = function(){ rej(new Error("مكتبة حساب المدار مش راضية تحمّل")); };
      document.head.appendChild(s);
    });
    return satLibP;
  }

  function baghDay(ms){
    try{ return new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(ms)); }
    catch(e){ return ""; }
  }

  /* أول مرور فوق بغداد ارتفاعه 10° أو أكتر، من TLE حقيقي وحساب SGP4 في المتصفح */
  function issNextPass(){
    return Promise.all([ satLib(), getText("https://api.wheretheiss.at/v1/satellites/25544/tles?format=text", 9000) ])
    .then(function(a){
      var sat = a[0], lines = String(a[1]||"").split(/\r?\n/).map(function(l){ return l.trim(); });
      var l1 = "", l2 = "";
      for(var i=0;i<lines.length;i++){
        if(/^1 25544/.test(lines[i])) l1 = lines[i];
        if(/^2 25544/.test(lines[i])) l2 = lines[i];
      }
      if(!l1 || !l2) throw new Error("مفيش TLE في الرد");
      var rec = sat.twoline2satrec(l1, l2);
      var obs = { latitude: BAGHDAD.lat*Math.PI/180, longitude: BAGHDAD.lon*Math.PI/180, height: 0.034 };
      /* اتجاه الرؤية من بغداد محسوب هنا من هندسة ECF نفسها:
         شرق/شمال/سمت أعلى نقطة في مكان الراصد — مش معتمد على اصطلاح مكتبة. */
      var obsEcf = sat.geodeticToEcf(obs);
      var phi = obs.latitude, lam = obs.longitude;
      var ux = Math.cos(phi)*Math.cos(lam), uy = Math.cos(phi)*Math.sin(lam), uz = Math.sin(phi);
      var ex = -Math.sin(lam), ey = Math.cos(lam);
      var nx = -Math.sin(phi)*Math.cos(lam), ny = -Math.sin(phi)*Math.sin(lam), nz = Math.cos(phi);
      function lookAngles(ecf){
        var vx = ecf.x-obsEcf.x, vy = ecf.y-obsEcf.y, vz = ecf.z-obsEcf.z;
        var r = Math.sqrt(vx*vx + vy*vy + vz*vz);
        if(!r) return null;
        var el = Math.asin((vx*ux + vy*uy + vz*uz)/r)*180/Math.PI;
        var az = Math.atan2(vx*ex + vy*ey, vx*nx + vy*ny + vz*nz)*180/Math.PI;
        if(az < 0) az += 360;
        return { el:el, az:az };
      }
      var step = 30*1000, start = Date.now(), end = start + 48*3600*1000;
      var cur = null, best = null;
      for(var t=start; t<=end; t+=step){
        var d = new Date(t), pv = sat.propagate(rec, d);
        if(!pv || !pv.position) continue;
        var ecf = sat.eciToEcf(pv.position, sat.gstime(d));
        var la = lookAngles(ecf);
        if(!la) continue;
        var el = la.el;
        if(el > 0){
          if(!cur) cur = { aos:t, peak:t, los:t, maxEl:el, az:la.az };
          else { cur.los = t; if(el > cur.maxEl){ cur.maxEl = el; cur.peak = t; cur.az = la.az; } }
        } else if(cur){
          if(cur.maxEl >= 10){ best = cur; break; }
          cur = null;
        }
      }
      if(!best && cur && cur.maxEl >= 10) best = cur;
      return best;
    });
  }

  /* ---------- التثبيت على الجهاز ---------- */
  function pins(){
    try{ var a = JSON.parse(localStorage.getItem(LS) || "[]"); return Array.isArray(a) ? a : []; }catch(e){ return []; }
  }
  function savePins(a){ try{ localStorage.setItem(LS, JSON.stringify(a)); }catch(e){} }
  function isPinned(id){ return pins().indexOf(id) > -1; }
  function togglePin(id){
    var a = pins(), i = a.indexOf(id);
    if(i > -1) a.splice(i,1); else a.push(id);
    savePins(a); return i === -1;
  }

  var WMO = {0:"صافي",1:"صافي غالبًا",2:"غائم جزئيًا",3:"غائم",45:"ضباب",48:"ضباب متجمد",
    51:"رذاذ خفيف",53:"رذاذ",55:"رذاذ كثيف",56:"رذاذ متجمد",57:"رذاذ متجمد كثيف",
    61:"مطر خفيف",63:"مطر",65:"مطر غزير",66:"مطر متجمد",67:"مطر متجمد غزير",
    71:"ثلج خفيف",73:"ثلج",75:"ثلج غزير",77:"حبيبات ثلج",
    80:"زخات مطر خفيفة",81:"زخات مطر",82:"زخات مطر غزيرة",85:"زخات ثلج",86:"زخات ثلج غزيرة",
    95:"عاصفة رعدية",96:"عاصفة رعدية مع برد",99:"عاصفة رعدية قوية مع برد"};

  function weatherOne(city, lat, lon, tz){
    var u = "https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+
      "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m"+
      "&daily=temperature_2m_max,temperature_2m_min&timezone="+encodeURIComponent(tz)+"&forecast_days=1";
    return getJSON(u).then(function(j){
      var c = j.current || {}, d = j.daily || {};
      return '<div class="ld-row"><span class="ld-k">'+esc(city)+'</span><span class="ld-v">'+num(c.temperature_2m,0)+'°</span>'+
        '<span class="ld-s">'+esc(WMO[c.weather_code] || ("كود "+c.weather_code))+' · محسوس '+num(c.apparent_temperature,0)+'°</span></div>'+
        '<div class="ld-sub">أعلى '+num((d.temperature_2m_max||[])[0],0)+'° · أدنى '+num((d.temperature_2m_min||[])[0],0)+
        '° · رطوبة '+num(c.relative_humidity_2m,0)+'% · رياح '+num(c.wind_speed_10m,0)+' كم/س</div>';
    });
  }

  var CARDS = [
    /* ---------- الطقس والجو ---------- */
    { id:"weather", group:"الطقس والجو", title:"الطقس", icon:"🌤", src:"Open-Meteo", srcUrl:"https://open-meteo.com/",
      load:function(){
        return Promise.all([ weatherOne("بغداد",33.3152,44.3661,"Asia/Baghdad"),
                             weatherOne("القاهرة",30.0444,31.2357,"Africa/Cairo") ]).then(function(a){ return a.join(""); });
      }},

    { id:"air", group:"الطقس والجو", title:"جودة الهواء", icon:"🌫", src:"Open-Meteo Air Quality", srcUrl:"https://open-meteo.com/en/docs/air-quality-api",
      load:function(){
        function one(city, lat, lon){
          return getJSON("https://air-quality-api.open-meteo.com/v1/air-quality?latitude="+lat+"&longitude="+lon+"&current=pm2_5,european_aqi&timezone=auto")
          .then(function(j){
            var c = j.current || {}, aqi = c.european_aqi;
            var label = aqi==null?"—":(aqi<=20?"جيد جدًا":aqi<=40?"جيد":aqi<=60?"متوسط":aqi<=80?"سيئ":aqi<=100?"سيئ جدًا":"خطير");
            return '<div class="ld-row"><span class="ld-k">'+esc(city)+'</span><span class="ld-v">'+num(aqi,0)+'</span>'+
              '<span class="ld-s">'+esc(label)+' · PM2.5 '+num(c.pm2_5,1)+'</span></div>';
          });
        }
        return Promise.all([ one("بغداد",33.3152,44.3661), one("القاهرة",30.0444,31.2357) ]).then(function(a){ return a.join(""); });
      }},

    { id:"sun", group:"الطقس والجو", title:"الشروق والغروب", icon:"🌅", src:"sunrise-sunset.org", srcUrl:"https://sunrise-sunset.org/api",
      load:function(){
        function one(city, lat, lon){
          return getJSON("https://api.sunrise-sunset.org/json?lat="+lat+"&lng="+lon+"&formatted=0").then(function(j){
            var r = j.results || {};
            var f = function(iso){
              try{ return new Intl.DateTimeFormat("en-GB",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(iso)); }
              catch(e){ return "—"; }
            };
            var h = r.day_length ? Math.floor(r.day_length/3600)+":"+String(Math.floor((r.day_length%3600)/60)).padStart(2,"0") : "—";
            return '<div class="ld-row"><span class="ld-k">'+esc(city)+'</span><span class="ld-v">'+f(r.sunrise)+'</span>'+
              '<span class="ld-s">شروق · غروب '+f(r.sunset)+' · النهار '+h+'</span></div>';
          });
        }
        return Promise.all([ one("بغداد",33.3152,44.3661), one("القاهرة",30.0444,31.2357) ]).then(function(a){ return a.join(""); });
      }},

    /* ---------- العملات والمعادن ---------- */
    { id:"rates", group:"العملات والمعادن", title:"أسعار العملات", icon:"💱", src:"open.er-api.com", srcUrl:"https://www.exchangerate-api.com/",
      load:function(){
        return getJSON("https://open.er-api.com/v6/latest/USD").then(function(j){
          var r = j.rates || {};
          if(r.IQD == null && r.EGP == null) throw new Error("مفيش أسعار في الرد");
          return '<div class="ld-row"><span class="ld-k">الدولار</span><span class="ld-v">'+num(r.IQD,0)+'</span><span class="ld-s">دينار عراقي</span></div>'+
            '<div class="ld-row"><span class="ld-k">الدولار</span><span class="ld-v">'+num(r.EGP,2)+'</span><span class="ld-s">جنيه مصري</span></div>'+
            '<div class="ld-sub">سعر مرجعي من المصدر — مش سعر السوق الموازي.</div><div class="ld-sub">اليورو '+num(r.EGP/(r.EUR||1),2)+' ج · الإسترليني '+num(r.EGP/(r.GBP||1),2)+' ج · الريال '+num(r.EGP/(r.SAR||1),2)+' ج</div>'+
            (j.time_last_update_utc ? '<div class="ld-sub">تحديث المصدر: '+esc(String(j.time_last_update_utc).slice(5,16))+'</div>' : '');
        });
      }},

    { id:"gold", group:"العملات والمعادن", title:"الذهب", icon:"🥇", src:"gold-api.com + er-api", srcUrl:"https://gold-api.com/",
      load:function(){
        return Promise.all([ getJSON("https://api.gold-api.com/price/XAU"), getJSON("https://open.er-api.com/v6/latest/USD") ]).then(function(a){
          var oz = a[0].price, r = a[1].rates || {};
          if(!oz) throw new Error("مفيش سعر أونصة");
          var g21 = (oz/31.1034768)*(21/24);
          return '<div class="ld-row"><span class="ld-k">أونصة</span><span class="ld-v">$'+num(oz,0)+'</span><span class="ld-s">دولار</span></div>'+
            '<div class="ld-row"><span class="ld-k">جرام 21</span><span class="ld-v">'+num(g21*(r.EGP||0),0)+'</span><span class="ld-s">جنيه مصري</span></div>'+
            '<div class="ld-row"><span class="ld-k">جرام 21</span><span class="ld-v">'+num(g21*(r.IQD||0),0)+'</span><span class="ld-s">دينار عراقي</span></div>'+
            '<div class="ld-sub">محسوب من سعر الأونصة العالمي وسعر الدولار — مش سعر الصاغة.</div>';
        });
      }},

    { id:"crypto", group:"العملات والمعادن", title:"العملات الرقمية", icon:"₿", src:"CoinGecko", srcUrl:"https://www.coingecko.com/",
      load:function(){
        return getJSON("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=usd&include_24hr_change=true").then(function(j){
          function row(k, label){
            var c = j[k]; if(!c) return "";
            var ch = c.usd_24h_change;
            var arrow = ch==null ? "" : (ch>=0 ? "▲ " : "▼ ") + num(Math.abs(ch),1) + "%";
            return '<div class="ld-row"><span class="ld-k">'+esc(label)+'</span><span class="ld-v">$'+num(c.usd,0)+'</span>'+
              '<span class="ld-s" style="color:'+(ch>=0?"var(--green,#10B981)":"#F87171")+'">'+esc(arrow)+'</span></div>';
          }
          return row("bitcoin","بيتكوين") + row("ethereum","إيثريوم") + '<div class="ld-sub">تغيّر آخر 24 ساعة.</div>';
        });
      }},

    /* ---------- المواقيت والمناسبات ---------- */
    { id:"prayer", group:"المواقيت والمناسبات", title:"مواقيت الصلاة", icon:"🕌", src:"AlAdhan", srcUrl:"https://aladhan.com/prayer-times-api",
      load:function(){
        function one(city, country, method, label){
          return getJSON("https://api.aladhan.com/v1/timingsByCity?city="+encodeURIComponent(city)+"&country="+encodeURIComponent(country)+"&method="+method)
          .then(function(j){
            var t = (j.data && j.data.timings) || {};
            var order = [["Fajr","الفجر"],["Sunrise","الشروق"],["Dhuhr","الظهر"],["Asr","العصر"],["Maghrib","المغرب"],["Isha","العشاء"]];
            return '<div class="ld-row"><span class="ld-k">'+esc(label)+'</span><span class="ld-s">'+
              order.map(function(p){ return p[1]+" "+esc(String(t[p[0]]||"—").slice(0,5)); }).join(" · ")+'</span></div>';
          });
        }
        return Promise.all([ one("Baghdad","Iraq",3,"بغداد"), one("Cairo","Egypt",5,"القاهرة") ]).then(function(a){ return a.join(""); });
      }},

    { id:"holidays", group:"المواقيت والمناسبات", title:"الأعياد الرسمية", icon:"📅", src:"date.nager.at", srcUrl:"https://date.nager.at/",
      load:function(){
        var y = new Date().getFullYear();
        var urls = ["/"+y+"/IQ","/"+(y+1)+"/IQ","/"+y+"/EG","/"+(y+1)+"/EG"].map(function(p){ return "https://date.nager.at/api/v3/PublicHolidays"+p; });
        return Promise.all(urls.map(function(u){ return getJSON(u).catch(function(){ return []; }); })).then(function(all){
          var today = new Date(); today.setHours(0,0,0,0);
          function next(list){
            return list.filter(function(h){ return new Date(h.date) >= today; }).sort(function(a,b){ return a.date < b.date ? -1 : 1; }).slice(0,3);
          }
          var iq = next([].concat(all[0]||[], all[1]||[])), eg = next([].concat(all[2]||[], all[3]||[]));
          if(!iq.length && !eg.length) throw new Error("مفيش أعياد جاية");
          function rows(list, label){
            if(!list.length) return "";
            return '<div class="ld-sub" style="margin-top:3px">'+esc(label)+'</div>' + list.map(function(h){
              return '<div class="ld-row"><span class="ld-k" style="min-width:0">'+esc(west(holAr(h.localName || h.name)))+'</span>'+
                '<span class="ld-s">'+esc(dayAr(h.date+"T12:00:00"))+'</span></div>';
            }).join("");
          }
          return rows(iq,"العراق") + rows(eg,"مصر");
        });
      }},

    { id:"onthisday", group:"المواقيت والمناسبات", title:"في مثل هذا اليوم", icon:"📜", src:"ويكيبيديا العربية", srcUrl:"https://ar.wikipedia.org/",
      load:function(){
        var d = new Date();
        var mm = String(d.getMonth()+1).padStart(2,"0"), dd = String(d.getDate()).padStart(2,"0");
        return getJSON("https://api.wikimedia.org/feed/v1/wikipedia/ar/onthisday/selected/"+mm+"/"+dd).then(function(j){
          var sel = (j.selected || []).slice(0,3);
          if(!sel.length) throw new Error("مفيش أحداث لليوم");
          return sel.map(function(e){
            return '<div class="ld-news"><a href="'+esc(e.pages && e.pages[0] ? e.pages[0].content_urls.desktop.page : "https://ar.wikipedia.org/")+'" target="_blank" rel="noopener">'+
              esc(west(String(e.text||"").slice(0,160)))+'</a><span class="ld-s">'+esc(e.year||"")+'</span></div>';
          }).join("");
        });
      }},

    /* ---------- الأخبار والوظائف ---------- */
    { id:"news", group:"الأخبار والوظائف", title:"أخبار التقنية", icon:"📰", src:"aitnews.com عبر rss2json", srcUrl:"https://aitnews.com/",
      load:function(){
        return getJSON("https://api.rss2json.com/v1/api.json?rss_url="+encodeURIComponent("https://aitnews.com/feed/")).then(function(j){
          var items = (j.items || []).slice(0,5);
          if(!items.length) throw new Error("الفييد رجع فاضي");
          return items.map(function(it){
            var t = String(it.title||"").replace(/<[^>]+>/g,"");
            return '<div class="ld-news"><a href="'+esc(it.link)+'" target="_blank" rel="noopener">'+esc(t)+'</a>'+
              '<span class="ld-s">'+esc(dayAr(it.pubDate))+'</span></div>';
          }).join("");
        });
      }},

    { id:"jobs", group:"الأخبار والوظائف", title:"وظائف عن بُعد", icon:"💼", src:"Remotive", srcUrl:"https://remotive.com/",
      load:function(){
        return getJSON("https://remotive.com/api/remote-jobs?limit=20").then(function(j){
          var jobs = (j.jobs || []).slice(0,5);
          if(!jobs.length) throw new Error("مفيش وظائف في الرد");
          return jobs.map(function(o){
            var loc = o.candidate_required_location || "";
            return '<div class="ld-news"><a href="'+esc(o.url)+'" target="_blank" rel="noopener">'+esc(o.title)+'</a>'+
              '<span class="ld-s">'+esc(o.company_name||"")+(loc?" · "+esc(loc):"")+'</span></div>';
          }).join("") + '<div class="ld-sub">العناوين بلغة المصدر.</div>';
        });
      }},

    /* ---------- الأرض والفضاء ---------- */
    { id:"quakes", group:"الأرض والفضاء", title:"زلازل آخر 24 ساعة", icon:"🌍", src:"USGS", srcUrl:"https://earthquake.usgs.gov/",
      load:function(){
        return getJSON("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson").then(function(j){
          var f = (j.features || []).slice().sort(function(a,b){ return (b.properties.mag||0)-(a.properties.mag||0); }).slice(0,3);
          if(!f.length) return '<div class="ld-sub">مفيش زلازل فوق 2.5 في آخر 24 ساعة.</div>';
          return f.map(function(e){
            var p = e.properties || {};
            return '<div class="ld-row"><span class="ld-k">'+num(p.mag,1)+'</span>'+
              '<span class="ld-s">'+esc(p.place||"")+'</span></div>';
          }).join("") + '<div class="ld-sub">أقوى 3 زلازل · قوة 2.5 أو أكثر.</div>';
        });
      }},

    { id:"iss", group:"الأرض والفضاء", title:"محطة الفضاء الدولية", icon:"🛰", src:"wheretheiss.at · SGP4", srcUrl:"https://wheretheiss.at/", h12:true,
      load:function(){
        return getJSON("https://api.wheretheiss.at/v1/satellites/25544").then(function(j){
          var d = distKm(BAGHDAD.lat, BAGHDAD.lon, j.latitude, j.longitude);
          var st = d < OVER_KM ? {t:"فوقك", c:"#10B981", bg:"rgba(16,185,129,.14)", br:"rgba(16,185,129,.45)"}
                 : d < NEAR_KM ? {t:"قريبة منك", c:"#F59E0B", bg:"rgba(245,158,11,.14)", br:"rgba(245,158,11,.45)"}
                 : {t:"بعيدة عنك", c:"var(--muted,#8B96AC)", bg:"rgba(139,150,172,.16)", br:"rgba(139,150,172,.5)"};
          var head =
            '<div class="ld-row"><span class="ld-k">خط العرض</span><span class="ld-v" dir="ltr">'+num(j.latitude,2)+'</span><span class="ld-s">درجة</span></div>'+
            '<div class="ld-row"><span class="ld-k">خط الطول</span><span class="ld-v" dir="ltr">'+num(j.longitude,2)+'</span><span class="ld-s">درجة</span></div>'+
            '<div class="ld-row"><span class="ld-k">بعدها عنك</span><span class="ld-v">'+num(d,0)+'</span><span class="ld-s">كم من بغداد</span>'+
              '<span style="font-size:10.5px;font-weight:800;color:'+st.c+';background:'+st.bg+';border:1px solid '+st.br+';border-radius:999px;padding:4px 9px;white-space:nowrap">'+st.t+'</span></div>'+
            '<div class="ld-sub">«فوقك» = أقل من '+num(OVER_KM,0)+' كم · «قريبة منك» = أقل من '+num(NEAR_KM,0)+' كم</div>';
          var tail = '<div class="ld-sub">ارتفاعها '+num(j.altitude,0)+' كم · سرعتها '+num(j.velocity,0)+' كم/س</div>';

          return issNextPass().then(function(p){
            if(!p) return head + '<div class="ld-sub">مفيش مرور واضح فوق بغداد في الـ48 ساعة الجاية.</div>' + tail;
            var today = baghDay(Date.now()), tomorrow = baghDay(Date.now()+86400000), pd = baghDay(p.peak);
            var when = pd === today ? "النهاردة " : (pd === tomorrow ? "بكرة " : "");
            var mins = Math.round((p.los - p.aos)/60000);
            var pass =
              '<div class="ld-row" style="border-top:1px solid var(--border,rgba(255,255,255,.07));padding-top:8px">'+
                '<span class="ld-k">أقرب مرور</span><span class="ld-v">'+esc(when)+clock12(new Date(p.peak))+'</span>'+
                '<span class="ld-s">أعلى نقطة '+num(p.maxEl,0)+'°</span></div>'+
              '<div class="ld-sub">يبدأ '+clock12(new Date(p.aos))+' · مدته '+num(mins,0)+' دقيقة · وقت ما تكون فوق بغداد.</div>';
            return '<div class="ld-iss"><div class="ld-iss-m">' + head + pass + tail + '</div>' + compassHtml(p.az, p.maxEl) + '</div>';
          }, function(){
            return head + '<div class="ld-sub">أقرب مرور: تعذّر حسابه دلوقتي — المسافة و«فوقك؟» شغالين عادي.</div>' + tail;
          });
        });
      }}
  ];

  var HOL = [["New Year","رأس السنة الميلادية"],["Orthodox","عيد الميلاد المجيد (الأرثوذكسي)"],["Christmas","عيد الميلاد المجيد"],
    ["Police","عيد الشرطة"],["Revolution","عيد الثورة"],["Sinai","عيد تحرير سيناء"],["Sham El-Nessim","شم النسيم"],
    ["Easter","عيد القيامة"],["Labour","عيد العمال"],["Labor","عيد العمال"],["Army","عيد الجيش"],["Nowruz","نوروز"],
    ["Armed Forces","عيد القوات المسلحة"],["Republic","عيد الجمهورية"],["Independence","عيد الاستقلال"],["Victory","عيد النصر"],
    ["Evacuation","عيد الجلاء"],["Mother","عيد الأم"],["Eid al-Fitr","عيد الفطر"],["Eid al-Adha","عيد الأضحى"],
    ["Islamic New Year","رأس السنة الهجرية"],["Prophet","المولد النبوي"],["Mawlid","المولد النبوي"],["Ashura","عاشوراء"],
    ["National Day","العيد الوطني"],["Liberation","عيد التحرير"]];
  function holAr(name){
    var n = String(name||"");
    if(/[\u0600-\u06FF]/.test(n)) return n;           /* أصلاً عربي */
    for(var i=0;i<HOL.length;i++){ if(n.toLowerCase().indexOf(HOL[i][0].toLowerCase())>-1) return HOL[i][1]; }
    return n;
  }

  function byId(id){ for(var i=0;i<CARDS.length;i++){ if(CARDS[i].id===id) return CARDS[i]; } return null; }

  function build(def, opts){
    opts = opts || {};
    var el = document.createElement("section");
    el.className = "ld-card";
    el.setAttribute("data-ld", def.id);
    var pinned = isPinned(def.id);
    el.innerHTML =
      '<div class="ld-h"><span class="ld-ic">'+def.icon+'</span><h3>'+esc(def.title)+'</h3>'+
        (opts.pinnedView
          ? '<button type="button" class="ld-x" title="شيلها من الرئيسية" aria-label="شيلها من الرئيسية">✕</button>'
          : '<button type="button" class="ld-pin'+(pinned?" on":"")+'" data-pin="'+def.id+'">'+(pinned?"مثبّتة ✓":"ثبّتها في الرئيسية")+'</button>')+
      '</div>'+
      '<div class="ld-b"><div class="ld-loading">بيجيب…</div></div>'+
      '<div class="ld-f"><span class="ld-src"><a href="'+esc(def.srcUrl)+'" target="_blank" rel="noopener">'+esc(def.src)+'</a></span>'+
        '<span class="ld-at">—</span></div>';

    var body = el.querySelector(".ld-b"), at = el.querySelector(".ld-at");
    var clockOf = def.h12 ? clock12 : clock;     /* كارت بيطلب 12 ساعة (ص/م) */
    def.load().then(function(html){
      body.innerHTML = html; at.textContent = "اتجابت " + clockOf(new Date());
    }, function(e){
      body.innerHTML = fail(e && e.message ? e.message : ""); at.textContent = "فشل " + clockOf(new Date());
    });

    if(opts.pinnedView){
      el.querySelector(".ld-x").addEventListener("click", function(ev){
        ev.preventDefault(); ev.stopPropagation();
        togglePin(def.id); el.remove();
        if(opts.onRemove) opts.onRemove(def.id);
      });
    }else{
      el.querySelector(".ld-pin").addEventListener("click", function(ev){
        var b = ev.currentTarget, now = togglePin(def.id);
        b.textContent = now ? "مثبّتة ✓" : "ثبّتها في الرئيسية";
        b.classList.toggle("on", now);
        if(opts.onToggle) opts.onToggle(def.id, now);
      });
    }
    return el;
  }

  function mountAll(container){
    if(!container) return;
    container.innerHTML = "";
    var groups = [], map = {};
    CARDS.forEach(function(def){
      var g = def.group || "بيانات";
      if(!map[g]){ map[g] = {name:g, items:[]}; groups.push(map[g]); }
      map[g].items.push(def);
    });
    groups.forEach(function(g){
      var sec = document.createElement("section");
      sec.className = "ld-group";
      sec.innerHTML = '<h2>'+esc(g.name)+'<span class="n">'+g.items.length+'</span><span class="ln"></span></h2>'+
        '<div class="ld-grid"></div>';
      var grid = sec.querySelector(".ld-grid");
      g.items.forEach(function(def){ grid.appendChild(build(def, {})); });
      container.appendChild(sec);
    });
  }

  function mountPins(container){
    if(!container) return;
    container.innerHTML = "";
    pins().map(byId).filter(Boolean).forEach(function(def){ container.appendChild(build(def, {pinnedView:true})); });
  }

  window.LiveData = { mountAll: mountAll, mountPins: mountPins, pins: pins, togglePin: togglePin, cards: CARDS, count: CARDS.length };
})();
