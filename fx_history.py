#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""currency-history.json — نقطة يومية لسعر الدولار مقابل الدينار العراقي وجرام الذهب.

المصادر: ياهو فاينانس (IQD=X للدولار الرسمي، GC=F للذهب بالأونصة)،
والسعر الموازي من rates.json اللي fetch_data.py بيجيبه من xeiqd.

القواعد:
- سطر واحد لكل يوم (نفس اليوم بيتحدّث مش بيتكرر لو السكربت اشتغل أكتر من مرة).
- أي نقطة أقدم من سنة بتتمسح، فالملف بيفضل صغير.
- لو مصدر فشل، بنكمل بالباقي من غير ما نضيّع النقط القديمة.

الاستخدام: python3 fx_history.py currency-history.json rates.json
"""
import datetime
import json
import os
import sys
import urllib.request

PATH = sys.argv[1] if len(sys.argv) > 1 else "currency-history.json"
RATES = sys.argv[2] if len(sys.argv) > 2 else "rates.json"
UA = "Mozilla/5.0"
KEEP_DAYS = 366


def get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def series(sym, rng="1y"):
    """إغلاق يومي من ياهو فاينانس: {تاريخ: قيمة}"""
    u = "https://query1.finance.yahoo.com/v8/finance/chart/%s?range=%s&interval=1d" % (sym, rng)
    j = json.loads(get(u))
    res = j["chart"]["result"][0]
    ts = res.get("timestamp") or []
    cl = (res["indicators"]["quote"][0].get("close") or [])
    out = {}
    for t, c in zip(ts, cl):
        if c is None:
            continue
        out[datetime.datetime.utcfromtimestamp(t).strftime("%Y-%m-%d")] = float(c)
    return out


def load_points():
    try:
        with open(PATH, encoding="utf-8") as f:
            d = json.load(f)
        pts = d.get("points") or []
        return [p for p in pts if isinstance(p, dict) and p.get("d")]
    except Exception:
        return []


def parallel_rate():
    """سعر الدولار الموازي (بغداد) لكل دولار، من xeiqd مباشرة.
    ملاحظة: rates.json / data.json بيعتمدوا على سحب أرقام من صفحة xeiqd، وساعات بياخدوا سعر عملة تانية،
    فبنقرا الـJSON الرسمي بتاعهم: usd.iqd_per_1."""
    try:
        j = json.loads(get("https://xeiqd.com/rates.json", timeout=20))
        v = ((j.get("usd") or {}).get("iqd_per_1"))
        if v:
            return round(float(v))
    except Exception as e:
        print("xeiqd json fail:", e, file=sys.stderr)
    # بديل: من ملفات البورتال لو النت قطع
    for path, keys in ((RATES, ("iqBuy", "iqUsd")), ("data.json", ("rates",))):
        try:
            with open(path, encoding="utf-8") as f:
                r = json.load(f)
            r = r.get("rates", r) if keys == ("rates",) else r
            if r.get("iqBuy"):
                return round(float(r["iqBuy"]) / 100.0)
            if r.get("iqUsd"):
                return round(float(r["iqUsd"]))
        except Exception:
            pass
    return None


def main():
    today = datetime.datetime.utcnow().strftime("%Y-%m-%d")
    cutoff = (datetime.datetime.utcnow() - datetime.timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%d")

    by_date = {}
    for p in load_points():
        by_date[p["d"]] = p

    usd = gold_oz = {}
    try:
        usd = series("IQD=X")
    except Exception as e:
        print("usd series fail:", e, file=sys.stderr)
    try:
        gold_oz = series("GC=F")
    except Exception as e:
        print("gold series fail:", e, file=sys.stderr)

    added = 0
    for d, v in usd.items():
        p = by_date.get(d) or {"d": d}
        p["usd"] = round(v, 1)
        if d in gold_oz:
            # جرام الذهب عيار 21 بالدينار = سعر الأونصة ÷ 31.1035 × 0.875 × سعر الدولار
            p["gold"] = round(gold_oz[d] / 31.1035 * 0.875 * v)
        by_date[d] = p
        added += 1

    par = parallel_rate()
    if par:
        p = by_date.get(today) or {"d": today}
        p["par"] = par
        by_date[today] = p

    pts = [p for d, p in by_date.items() if d >= cutoff]
    pts.sort(key=lambda p: p["d"])

    out = {
        "src": "ياهو فاينانس (IQD=X و GC=F) · الموازي من xeiqd",
        "unit": "الدولار: دينار لكل دولار · الذهب: دينار لجرام عيار 21",
        "updated": datetime.datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
        "points": pts,
    }
    with open(PATH, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print("points:", len(pts), "last:", pts[-1] if pts else None, "merged:", added, "par:", par)


if __name__ == "__main__":
    main()
