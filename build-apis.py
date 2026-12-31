#!/usr/bin/env python3
"""يولّد apis.json من جداول README في github.com/public-apis/public-apis.
الاستخدام: python3 build-apis.py <مسار README.md> <commit> <تاريخ الكوميت YYYY-MM-DD>"""
import re, json, sys
lines = open(sys.argv[1], encoding='utf8').read().split('\n')
sec = None; apis = []; mcp = []; skipped = []
for i, l in enumerate(lines):
    m = re.match(r'^##+ (.*)', l)
    if m: sec = m.group(1).strip(); continue
    if not l.startswith('|') or sec == 'APILayer APIs': continue   # جدول إعلان الراعي
    c = [x.strip() for x in re.split(r'(?<!\\)\|', l.strip().strip('|'))]
    if c[0] in ('API', 'Name') or set(c[0]) <= set(':- '): continue
    m = re.match(r'\[(.+?)\]\((https?://\S+?)\s*\)$', c[0])
    if not m or len(c) < 5: skipped.append((i + 1, l[:120])); continue
    n, u, d = m.group(1), m.group(2), c[1].replace('\\|', '|')
    if sec == 'MCP Servers':
        mcp.append([n, u, d, c[2].strip('`'), c[3].replace('`', '')])
    else:
        apis.append([n, u, d, sec, c[2].strip('`'), c[3].strip('`'), c[4].strip('`')])
json.dump({"source": "https://github.com/public-apis/public-apis", "commit": sys.argv[2], "date": sys.argv[3],
           "apis": apis, "mcp": mcp}, open('apis.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(apis), 'APIs', len(mcp), 'MCP', 'skipped:', skipped)
