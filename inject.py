import io, glob, os, re

pat = re.compile(r'<script src="kp-player\.js[^"]*" defer></script>\n?')
changed = []
for p in sorted(glob.glob('*.html')):
    s = io.open(p, encoding='utf-8').read()
    if 'kp-player.js' not in s:
        continue
    s2 = pat.sub('', s)
    if s2 != s:
        io.open(p, 'w', encoding='utf-8').write(s2)
        changed.append(p)

print('cleaned', len(changed))
for c in changed:
    print(' -', c)

for f in ['kp-player.js', '.github/workflows/inject-player.yml', 'inject.py']:
    if os.path.exists(f):
        os.remove(f)
        print('removed', f)
