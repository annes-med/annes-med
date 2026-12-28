#!/usr/bin/env python3
"""Build the web preview into ./preview: flat files with relative links, so it runs from any address."""
import hashlib, os, re, shutil, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST, OUT = ROOT / 'dist', ROOT / 'preview'
SEARCH = ('تطبيق شخصي بالعربية فيه مهام اليوم وأصوات تساعد على النوم مثل المطر والريح والبحر. '
          'Personal Arabic app: a daily to-do list where a sun rises as tasks are completed, '
          'and a sleep sound mixer with a night landscape, volume sliders and a sleep timer.')

shutil.rmtree(DIST, ignore_errors=True)
shutil.rmtree(OUT, ignore_errors=True)
subprocess.run(['npx', 'expo', 'export', '--platform', 'web'], cwd=ROOT, check=True, stdout=subprocess.DEVNULL,
               env={**os.environ, 'CI': '1', 'EXPO_NO_TELEMETRY': '1'})
OUT.mkdir()
js = next((DIST / '_expo/static/js/web').glob('*.js')).read_text()
for f in (DIST / 'assets').rglob('*'):
    if f.is_file():
        rel = '/' + str(f.relative_to(DIST))
        name = re.sub(r'\.[0-9a-f]{32}(?=\.)', '', f.name)
        js = js.replace(rel, './media/' + name)
        (OUT / 'media').mkdir(exist_ok=True)
        shutil.copy(f, OUT / 'media' / name)
assert '"/assets/' not in js, 'an asset link was not rewritten'
(OUT / 'app.js').write_text(js)
version = hashlib.sha256(js.encode()).hexdigest()[:10]
html = (DIST / 'index.html').read_text()
html = re.sub(r'/_expo/static/js/web/[^"]+', f'./app.js?v={version}', html)
html = re.sub(r'<link rel="icon"[^>]*>', '', html)
html = html.replace('<html lang="ar">', '<html lang="ar" dir="rtl">')
html = html.replace('</title>', f'</title>\n    <meta name="claude:search" content="{SEARCH}">')
# Browsers keep the page for a while: ask for the live one, and move to it when it is newer
html = html.replace('</head>', '''<script>
fetch(location.pathname + '?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.text()).then((t) => {
  const live = (t.match(/app\\.js\\?v=(\\w+)/) || [])[1];
  if (live && live !== 'VERSION' && !location.search.includes(live)) location.replace(location.pathname + '?v=' + live + location.hash);
}).catch(() => {});
</script></head>'''.replace('VERSION', version))
(OUT / 'index.html').write_text(html)
# The second app is the same script, opened from ./hers/
(OUT / 'hers').mkdir()
hers = html.replace('<head>', '<head><base href="../">').replace('يومي</title>', 'يومياتنا</title>')
assert '<base' in hers and 'يومياتنا' in hers
(OUT / 'hers' / 'index.html').write_text(hers)
print(sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file()) // 1024, 'KB in', OUT)
