import io, glob, os, shutil

TAG = '<script src="kp-player.js?v=1" defer></script>\n'
SKIP = {'music.html'}
changed = []
for p in sorted(glob.glob('*.html')):
    if p in SKIP or ' (' in p:
        continue
    s = io.open(p, encoding='utf-8').read()
    if 'kp-player.js' in s:
        continue
    i = s.lower().rfind('</body>')
    if i < 0:
        continue
    io.open(p, 'w', encoding='utf-8').write(s[:i] + TAG + s[i:])
    changed.append(p)
print('patched', len(changed), changed)

if os.path.exists('music2.html'):
    shutil.copyfile('music2.html', 'music.html')
    os.remove('music2.html')
    print('music.html replaced from music2.html')

JUNK = ['index (2).html', 'live (2).html', 'music (2).html', 'music (3).html', 'orders (2).html',
        'player (2).js', 'purchases (2).html', 'sap-codes (2).html', 'stock (2).html']
for f in JUNK:
    if os.path.exists(f):
        os.remove(f)
        print('removed', f)
