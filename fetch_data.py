#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""يبني data.json لبوابة خالد من مصادر عامة مفتوحة. مكتبة بايثون القياسية بس.
الاستخدام: python3 fetch_data.py [data.json]
"""
import json, os, re, sys, time, urllib.request
from collections import Counter
from datetime import datetime, timezone, timedelta
from email.utils import parsedate_to_datetime
from urllib.parse import quote
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/120.0 Safari/537.36")
BAG = timezone(timedelta(hours=3))
OUT = sys.argv[1] if len(sys.argv) > 1 else "data.json"
AR = "٠١٢٣٤٥٦٧٨٩"
WD = ["الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"]
MO = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس",
      "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]


def ard(s):
    return "".join(AR[int(c)] if c.isdigit() else c for c in str(s))


def ardate(dt):
    return "%s %s %s %s" % (WD[dt.weekday()], ard(dt.day), MO[dt.month - 1], ard(dt.year))


def get(url, timeout=25, ua=UA):
    req = urllib.request.Request(url, headers={
        "User-Agent": ua, "Accept": "*/*", "Accept-Language": "ar,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def iso(dt):
    return dt.astimezone(BAG).replace(microsecond=0).isoformat()


def prev_data():
    try:
        with open(OUT, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


# ---------------------------------------------------------------- العملات
def rates():
    out = {}
    try:
        j = json.loads(get("https://open.er-api.com/v6/latest/USD"))
        r = j["rates"]
        out["eg"] = round(float(r["EGP"]), 2)
        out["egUsd"] = out["eg"]
        out["iqOfficial"] = round(float(r["IQD"]), 2)
        try:
            out["egUpd"] = iso(datetime.fromtimestamp(j["time_last_update_unix"], timezone.utc))
        except Exception:
            out["egUpd"] = iso(datetime.now(timezone.utc))
    except Exception as e:
        print("rates eg fail:", e, file=sys.stderr)
    try:
        j = json.loads(get("https://api.gold-api.com/price/XAU"))
        oz = float(j["price"])
        if out.get("eg"):
            # سعر الدهب عيار ٢١ محسوب من السعر العالمي للوقية
            out["gold"] = round(oz / 31.1035 * 0.875 * out["eg"])
        out["goldOz"] = round(oz, 2)
        out["goldUpd"] = iso(datetime.now(timezone.utc))
    except Exception as e:
        print("gold fail:", e, file=sys.stderr)
    # سعر الدولار الموازي: بنجرّب JSON بتاع xeiqd الأول، وبعدين صفحة الدولار، ولو الاتنين فشلوا
    # بنسيب آخر قيمة معروفة ونعلّم إن المصدر مش متاح (مفيش رقم مخترع).
    try:
        v = None
        src = None
        try:
            j = json.loads(get("https://xeiqd.com/rates.json", timeout=20))
            v = ((j.get("usd") or {}).get("iqd_per_1"))
            if v:
                v = float(v)
                src = "xeiqd json"
        except Exception as e:
            print("xeiqd json fail:", e, file=sys.stderr)
        if not v:
            h = get("https://xeiqd.com/ar/usd-iqd", timeout=25)
            m = re.search(r"100\s*دولار.{0,80}?([0-9]{3},[0-9]{3})", h)
            if m:
                v = float(m.group(1).replace(",", "")) / 100.0
                src = "xeiqd usd page"
        if not v:
            raise ValueError("مفيش سعر دولار في xeiqd")
        if not (500 < v < 5000):
            raise ValueError("سعر خارج المدى: %s" % v)
        out["iqUsd"] = round(v, 2)
        out["iq"] = round(v * 100)
        out["iqBuy"] = round(v * 100)
        out["iqUpd"] = iso(datetime.now(timezone.utc))
        out["iqSrcOk"] = True
        out["iqSrc"] = src
    except Exception as e:
        print("xeiqd fail:", e, file=sys.stderr)
        old = (prev_data().get("rates") or {})
        for k in ("iq", "iqUsd", "iqBuy", "iqUpd"):
            if old.get(k) is not None:
                out[k] = old[k]
        out["iqSrcOk"] = False
        out["iqNote"] = "المصدر غير متاح"
    return out


# ---------------------------------------------------------------- الجو
def hist7():
    """سبعة أيام إغلاق يومي حقيقي للدولار/جنيه وللدهب. مفيش تاريخ للموازي العراقي."""
    try:
        def series(sym):
            u = "https://query1.finance.yahoo.com/v8/finance/chart/%s?range=10d&interval=1d" % sym
            j = json.loads(get(u, ua="Mozilla/5.0"))
            res = j["chart"]["result"][0]
            ts = res.get("timestamp") or []
            cl = (res["indicators"]["quote"][0].get("close") or [])
            out = {}
            for t, c in zip(ts, cl):
                if c is None:
                    continue
                out[datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%d")] = float(c)
            return out
        eg = series("EGP=X")
        au = series("GC=F")
        days = sorted(set(eg) & set(au))[-8:]
        if len(days) < 2:
            return {}
        return {"eg": [{"d": d, "v": round(eg[d], 2)} for d in days],
                "gold": [{"d": d, "v": round(au[d] * eg[d] / 31.1035 * 21 / 24.0)} for d in days],
                "src": "ياهو فاينانس · إغلاق يومي",
                "asof": days[-1]}
    except Exception:
        return {}


def cbi_rate():
    """سعر الدولار الرسمي من موقع البنك المركزي العراقي نفسه."""
    try:
        h = get("https://cbi.iq/", timeout=25, ua="Mozilla/5.0")
        t = re.sub(r"<[^>]+>", " ", h)
        i = t.find("U.S. dollar")
        if i < 0:
            return {}
        seg = t[i:i + 160]
        m = re.search(r"(1[,\.]?[0-9]{3}(?:\.\d+)?)", seg)
        if not m:
            return {}
        v = float(m.group(1).replace(",", ""))
        if 500 < v < 5000:
            return {"cbiUsd": v, "cbiNote": "من موقع البنك المركزي"}
    except Exception:
        pass
    return {}


def weather():
    out = {}
    spots = {"bag": (33.31, 44.36), "cai": (30.04, 31.24)}
    for k, (la, lo) in spots.items():
        try:
            u = ("https://api.open-meteo.com/v1/forecast?latitude=%s&longitude=%s"
                 "&current=temperature_2m,weather_code&daily=temperature_2m_max,"
                 "temperature_2m_min&timezone=auto&forecast_days=1" % (la, lo))
            j = json.loads(get(u))
            out[k] = {"t": round(j["current"]["temperature_2m"]),
                      "code": int(j["current"]["weather_code"]),
                      "max": round(j["daily"]["temperature_2m_max"][0]),
                      "min": round(j["daily"]["temperature_2m_min"][0])}
        except Exception as e:
            print("wx %s fail:" % k, e, file=sys.stderr)
    out["upd"] = iso(datetime.now(timezone.utc))
    out["src"] = "open-meteo"
    return out


def head_html(url, cap=400000, timeout=16):
    """يقرا أول جزء من الصفحة بس (كفاية للـ head)."""
    try:
        req = urllib.request.Request(url, headers={
            "User-Agent": UA, "Accept": "text/html,*/*", "Accept-Language": "ar,en;q=0.8"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.read(cap).decode("utf-8", "replace")
    except Exception:
        return ""


def og_image(url):
    h = head_html(url)
    if not h:
        return None
    m = re.search(r'property=["\']og:image["\'][^>]*content=["\']([^"\']+)', h)
    if not m:
        m = re.search(r'content=["\']([^"\']+)["\'][^>]*property=["\']og:image', h)
    if not m:
        m = re.search(r'name=["\']twitter:image["\'][^>]*content=["\']([^"\']+)', h)
    return m.group(1) if m else None


# ---------------------------------------------------------------- الأخبار
FEEDS = [
    ("مصر", "eg", "https://news.google.com/rss?hl=ar&gl=EG&ceid=EG:ar"),
    ("العراق", "iq", "https://news.google.com/rss?hl=ar&gl=IQ&ceid=IQ:ar"),
    ("الشرق الأوسط", "me",
     "https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%B4%D8%B1%D9%82+%D8%A7%D9%84%D8%A3%D9%88%D8%B3%D8%B7&hl=ar&gl=EG&ceid=EG:ar"),
    ("عالمي", "wd",
     "https://news.google.com/rss/headlines/section/topic/WORLD?hl=ar&gl=EG&ceid=EG:ar"),
]

# صحف بعينها: بتيجي منها صورة الخبر ووصف حقيقي
PUBS = [
    ("https://feeds.bbci.co.uk/arabic/rss.xml", "BBC عربي"),
    ("https://arabic.cnn.com/api/v1/rss/rss.xml", "CNN عربي"),
    ("https://arabic.rt.com/rss/", "RT عربي"),
]

EG_W = ("مصر", "القاهرة", "السيسي", "الجيزة", "الإسكندرية", "الأهلي", "الزمالك")
IQ_W = ("العراق", "بغداد", "البصرة", "أربيل", "الموصل", "السوداني", "الكاظمي", "كردستان")


def scope_of(title, cat=""):
    t = title or ""
    if any(k in t for k in EG_W):
        return ("مصر", "eg")
    if any(k in t for k in IQ_W):
        return ("العراق", "iq")
    if cat and any(k in cat for k in ("شرق", "عربي", "الوطن العربي")):
        return ("الشرق الأوسط", "me")
    return ("عالمي", "wd")


def strip_tags(x):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", x or "")).strip()


def news():
    items, seen = [], set()

    def add(t, u, m, scl, cls, ts, q=None, img=None):
        key = re.sub(r"\W+", "", t or "")[:45]
        if not key or key in seen:
            return False
        seen.add(key)
        it = {"t": t, "u": u, "m": m, "scl": scl, "sc": cls, "ts": ts}
        if q:
            it["q"] = q[:170]
        if img:
            it["img"] = img
        items.append(it)
        return True

    # ١) الصحف: صورة ووصف حقيقي
    for url, label in PUBS:
        try:
            root = ET.fromstring(get(url))
        except Exception as e:
            print("pub %s fail:" % label, e, file=sys.stderr)
            continue
        n = 0
        for el in root.iter("item"):
            title = (el.findtext("title") or "").strip()
            link = (el.findtext("link") or "").strip()
            if not title or not link:
                continue
            desc = strip_tags(el.findtext("description") or "")
            cat = (el.findtext("category") or "").strip()
            blob = ET.tostring(el, encoding="unicode")
            m = re.search(r'(?:url|href)="([^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"', blob)
            try:
                ts = iso(parsedate_to_datetime(el.findtext("pubDate") or ""))
            except Exception:
                ts = None
            scl, cls = scope_of(title, cat)
            if add(title, link, label, scl, cls, ts, desc, m.group(1) if m else None):
                n += 1
            if n >= 6:
                break

    # ٢) أخبار جوجل: عرض لكل نطاق
    for label, cls, url in FEEDS:
        try:
            root = ET.fromstring(get(url))
        except Exception as e:
            print("news %s fail:" % label, e, file=sys.stderr)
            continue
        n = 0
        for it in root.iter("item"):
            title = (it.findtext("title") or "").strip()
            link = (it.findtext("link") or "").strip()
            src = (it.findtext("source") or "").strip()
            if not title or not link:
                continue
            if src and title.endswith(" - " + src):
                title = title[: -(len(src) + 3)].strip()
            try:
                ts = iso(parsedate_to_datetime(it.findtext("pubDate") or ""))
            except Exception:
                ts = None
            if add(title, link, src or label, label, cls, ts):
                n += 1
            if n >= 10:
                break

    items.sort(key=lambda x: x["ts"] or "", reverse=True)
    per, keep = {}, []
    for it in items:
        k = it["sc"]
        if per.get(k, 0) >= 12:
            continue
        per[k] = per.get(k, 0) + 1
        keep.append(it)
    items = keep[:44]
    return {"upd": iso(datetime.now(timezone.utc)),
            "src": "BBC عربي · CNN عربي · RT عربي · أخبار جوجل",
            "items": items}


# ---------------------------------------------------------------- السينما
def _cinemas(code, limit=8):
    out = []
    try:
        h = get("https://elcinema.com/en/theater/%s/" % code, timeout=25)
    except Exception as e:
        print("cinemas %s fail:" % code, e, file=sys.stderr)
        return out
    ids, seen = re.findall(r'href="/en/theater/(\d+)/"[^>]*>([^<]{2,60})</a>', h), set()
    for cid, name in ids:
        if cid in seen:
            continue
        seen.add(cid)
        if len(out) >= limit:
            break
        try:
            page = get("https://elcinema.com/en/theater/%s/" % cid, timeout=25)
        except Exception as e:
            print("cinema %s fail:" % cid, e, file=sys.stderr)
            continue
        city = ""
        m = re.search(r"<title>([^<]*)</title>", page)
        if m:
            parts = [x.strip() for x in m.group(1).split("-")]
            if len(parts) >= 2:
                city = parts[1]
        films = []
        for seg in re.split(r'(?=<a href="/en/work/\d+/)', page)[1:]:
            t = re.search(r'<a href="/en/work/(\d+)/"[^>]*>([^<]{2,70})</a>', seg)
            if not t:
                continue
            times = re.findall(r'<strong>(\d{1,2}:\d{2}\s?(?:am|pm))</strong>', seg, re.I)
            pr = re.search(r'class="price">\s*([\d,\.]+)\s*([A-Z]{3})?', seg)
            bk = re.search(r'href="(/en/booking/\d+/)"', seg)
            films.append({"t": t.group(2).strip(),
                          "b": ("https://elcinema.com" + bk.group(1)) if bk else None,
                          "u": "https://elcinema.com/en/work/%s/" % t.group(1),
                          "times": times[:8],
                          "p": pr.group(1).replace(",", "") if pr else None,
                          "cur": pr.group(2) if pr and pr.group(2) else None})
            if len(films) >= 6:
                break
        out.append({"n": name.strip(), "city": city,
                    "u": "https://elcinema.com/en/theater/%s/" % cid, "films": films})
    return out


def cinema():
    items, seen = [], set()
    try:
        h = get("https://elcinema.com/en/theater/")
    except Exception as e:
        print("cinema fail:", e, file=sys.stderr)
        h = ""
    for wid, poster in re.findall(r'<a href="/en/work/(\d+)/"><img[^>]*data-src="([^"]+)"', h):
        if wid in seen:
            continue
        m = re.search(r'href="/en/work/%s/">([^<]{2,70})</a>' % wid, h)
        if not m:
            continue
        seen.add(wid)
        items.append({"t": m.group(1).strip(), "u": "https://elcinema.com/en/work/%s/" % wid,
                      "img": poster})
        if len(items) >= 12:
            break
    iq = _cinemas("IQ", 8)
    eg = _cinemas("EG", 8)
    return {"upd": iso(datetime.now(timezone.utc)),
            "src": "elcinema · السينمات ومواعيد العرض في العراق ومصر",
            "items": items, "cinemas": {"iq": iq, "eg": eg}}


# ---------------------------------------------------------------- المشتريات
SHOP = [
    ("Biotherm غسول أكواباور ١٢٥ مل", "https://miswag.com/en/products/1756390706"),
    ("Dove غسول وجه وجسم ٥٣٢ مل", "https://miswag.com/en/products/1756351932"),
    ("Rock Face مرطب All Weather", "https://miswag.com/en/products/1737138194"),
    ("Nivea Men Max Hydration ٤٨ ساعة", "https://miswag.com/en/products/1756561244"),
    ("PACINOS غسول للوجه واللحية", "https://miswag.com/en/products/1599558051"),
    ("Aveo شامبو فريش آند سبورت", "https://miswag.com/en/products/1756564852"),
]


def cinema_tabs():
    """أقسام السينما زي جزء الـPDF: مسلسلات، أفلام معروضة، أفلام جاية، بوكس أوفيس."""
    def grab(path, cap=12):
        try:
            h = get("https://elcinema.com/en/" + path, timeout=25, ua="Mozilla/5.0")
        except Exception:
            return []
        out, seen = [], set()
        for m in re.finditer(r'href="(/en/work/\d+/)"[^>]*>\s*([^<]{2,80})', h):
            u, t = m.group(1), m.group(2)
            t = t.replace("&#39;", "'").replace("&amp;", "&").strip()
            if not t or u in seen:
                continue
            seen.add(u)
            out.append({"t": t, "u": "https://elcinema.com" + u})
            if len(out) >= cap:
                break
        imgs = [x for x in re.findall(r'data-src="([^"]+)"', h) if "uploads" in x]
        for i, it in enumerate(out):
            if i < len(imgs):
                it["img"] = imgs[i]
        return out
    return {"series": grab("tvguide/"), "now": grab("now/"), "soon": grab("soon/"), "box": grab("boxoffice/")}


def work_details(urls):
    """تفاصيل العمل من صفحته على elcinema: التقييم وأول ٣ ممثلين. مفيش ملخص قصة منشور، فمش هنخترعه."""
    out = {}
    for u in urls:
        try:
            h = get(u, timeout=18, ua="Mozilla/5.0")
        except Exception:
            continue
        r = None
        m = re.search(r'title="التقييم\s*:\s*([0-9.]+)"', h)
        if m:
            r = m.group(1)
        cast = []
        seg = h
        ci = h.find('Cast:')
        if ci > 0:
            seg = h[ci:ci + 4000]
        for mm in re.finditer(r'href="/en/person/\d+/"[^>]*>\s*([^<]{2,40})', seg):
            n = mm.group(1).strip()
            if n and n not in cast:
                cast.append(n)
            if len(cast) >= 3:
                break
        d = {}
        if r:
            d["r"] = r
        if cast:
            d["cast"] = cast
        if d:
            out[u] = d
    return out


def shop(prev):
    old = {}
    for it in (prev.get("sections", {}).get("shop", {}) or {}).get("items", []):
        if it.get("u"):
            old[it["u"]] = it.get("p")
    items = []
    for name, u in SHOP:
        p = None
        try:
            h = get(u, timeout=20)
            m = re.search(r'"price"\s*:\s*"([0-9.]+)"', h)
            if m:
                p = round(float(m.group(1)))
        except Exception as e:
            print("shop fail:", e, file=sys.stderr)
        if p is None:
            p = old.get(u)
        items.append({"n": name, "p": p, "u": u, "s": "Miswag", "prev": old.get(u)})
    return {"upd": iso(datetime.now(timezone.utc)),
            "src": "Miswag · أسعار المنتجات اللي بتشتريها",
            "items": items}


# ---------------------------------------------------------------- الوظايف
QUERIES = [("operations manager", "Egypt"), ("operations manager", "Iraq"),
           ("supply chain manager", "Egypt"), ("logistics manager", "Iraq")]


def job_req(jid):
    """المتطلبات من صفحة الإعلان نفسها."""
    try:
        h = get("https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/%s" % jid, timeout=20)
    except Exception as e:
        print("job req %s fail:" % jid, e, file=sys.stderr)
        return None
    m = re.search(r'show-more-less-html__markup[^>]*>(.*?)</div>', h, re.S)
    if not m:
        return None
    t = re.sub(r"<li>", " • ", m.group(1))
    t = re.sub(r"<[^>]+>", " ", t)
    t = re.sub(r"\s+", " ", t).strip()
    for kw in ("Requirements", "Qualifications", "What you'll need",
               "What we are looking for", "Skills and Experience"):
        i = t.lower().find(kw.lower())
        if i >= 0:
            t = t[i + len(kw):].strip(" :•-")
            break
    return t[:340] or None


def jobs():
    items, seen, seen_tc = [], set(), set()
    for kw, loc in QUERIES:
        u = ("https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search"
             "?keywords=%s&location=%s&start=0" % (quote(kw), quote(loc)))
        h = ""
        for attempt in range(3):
            try:
                h = get(u, timeout=25)
                break
            except Exception as e:
                print("jobs try %d fail:" % attempt, e, file=sys.stderr)
                time.sleep(4 * (attempt + 1))
        if not h:
            continue
        for m in re.finditer(r'urn:li:jobPosting:(\d+)(.*?)(?=urn:li:jobPosting:|\Z)', h, re.S):
            jid, blob = m.group(1), m.group(2)
            if jid in seen:
                continue
            tm = re.search(r'base-search-card__title">\s*(.*?)\s*</h3>', blob, re.S)
            if not tm:
                continue
            cm = re.search(r'base-search-card__subtitle">\s*(.*?)\s*</h4>', blob, re.S)
            lm = re.search(r'job-search-card__location">\s*(.*?)\s*</span>', blob, re.S)
            dm = re.search(r'datetime="([^"]+)"', blob)
            clean = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s or "")).strip()
            title, comp, loc2 = clean(tm.group(1)), clean(cm.group(1) if cm else ""), clean(lm.group(1) if lm else "")
            tc = (title.lower(), comp.lower())
            if not title or tc in seen_tc:
                continue
            seen.add(jid)
            seen_tc.add(tc)
            items.append({"t": title, "c": comp, "m": loc2, "d": dm.group(1) if dm else None,
                          "u": "https://www.linkedin.com/jobs/view/%s/" % jid, "q": kw})
    items = items[:10]
    if items:
        try:
            with ThreadPoolExecutor(max_workers=5) as ex:
                reqs = list(ex.map(lambda it: job_req(it["u"].rstrip("/").split("/")[-1]), items))
            for it, rq in zip(items, reqs):
                if rq:
                    it["req"] = rq
        except Exception as e:
            print("jobs req pass fail:", e, file=sys.stderr)
    out = {"upd": iso(datetime.now(timezone.utc)),
           "src": "LinkedIn · وظايف مفتوحة دلوقتي (مصر والعراق)",
           "items": items}
    if not items:
        old = (prev_data().get("sections", {}).get("jobs") or {})
        if old.get("items"):
            out = dict(old)
            out["stale"] = True
    return out


# ---------------------------------------------------------------- التجميع
def main():
    prev = prev_data()
    now = datetime.now(timezone.utc)
    ps = (prev.get("sections") or {})
    fl = ps.get("flights")
    if not fl:
        old = prev.get("fl") or []
        fl = {"upd": prev.get("gen") or None,
              "src": "Duffel · آخر فحص مع تقرير الصباح",
              "items": old}
    if not fl.get("items"):
        fl["src"] = "أسعار الطيران بتتحدث مع تقرير الصباح"
    r = rates()
    pr = prev.get("rates") or {}
    for k in ("eg", "gold", "iq"):
        if k in pr and k in r:
            r["prev_" + k] = pr[k]
    r.update(cbi_rate())
    wx = weather()
    sal = {"usd": 1250, "base": 1650, "amount": 2062500, "out": 1520}
    if r.get("iqUsd"):
        sal["par"] = r["iqUsd"]
    hist = prev.get("hist") or {}
    stamp = iso(now)
    for k in ("eg", "iq", "gold"):
        arr = [p for p in (hist.get(k) or []) if isinstance(p, dict)][-671:]
        if r.get(k):
            arr.append({"t": stamp, "v": r[k]})
        hist[k] = arr
    cin = cinema()
    _urls = []
    try:
        for _k in ("iq", "eg"):
            for _c in ((cin.get("cinemas") or {}).get(_k) or []):
                for _f in (_c.get("films") or []):
                    if _f.get("u") and _f["u"] not in _urls:
                        _urls.append(_f["u"])
    except Exception:
        pass
    cin["tabs"] = cinema_tabs()
    cin["works"] = work_details(_urls[:40])
    # السينما بقت بتتبني في cinema_update.py (تحديث كل 3 ساعات + cinema.json).
    # البناء ده مبيلمسهاش: بناخد قسم السينما اللي في الملف الحالي زي ما هو بدل ما نعيد بناءه ناقص.
    try:
        _prev = json.load(open(OUT, encoding="utf-8"))
        _pc = ((_prev.get("sections") or {}).get("cinema"))
        if _pc and (_pc.get("cinemas")):
            cin = _pc
            print("cinema: carried over from existing file")
    except Exception as _e:
        print("cinema carry-over skipped:", _e, file=sys.stderr)
    D = {
        "hist": hist,
        "hist7": hist7(),
        "gen": iso(now),
        "genAr": ard(now.astimezone(BAG).strftime("%H:%M")),
        "date": ardate(now.astimezone(BAG)),
        "rates": r,
        "wx": wx,
        "sal": sal,
        "sections": {
            "news": news(),
            "cinema": cin,
            "shop": shop(prev),
            "flights": fl,
            "jobs": jobs(),
        },
    }
    tmp = OUT + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(D, f, ensure_ascii=False, indent=1)
    os.replace(tmp, OUT)
    # rates.json نسخة من نفس الأسعار الطازة: الصفحة بتقراه كمان (merge)، فلو فضل قديم بيغطي على الجديد
    try:
        rp = os.path.join(os.path.dirname(os.path.abspath(OUT)), "rates.json")
        tmp2 = rp + ".tmp"
        with open(tmp2, "w", encoding="utf-8") as f:
            json.dump(r, f, ensure_ascii=False, indent=1)
        os.replace(tmp2, rp)
    except Exception as e:
        print("rates.json write fail:", e, file=sys.stderr)
    print("ok:", OUT, "news", len(D["sections"]["news"]["items"]),
          "cinema", len(D["sections"]["cinema"]["items"]),
          "shop", len(D["sections"]["shop"]["items"]),
          "jobs", len(D["sections"]["jobs"]["items"]),
          "eg", D["rates"].get("eg"), "gold", D["rates"].get("gold"), "iq", D["rates"].get("iq"))


if __name__ == "__main__":
    main()
