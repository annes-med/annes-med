"""Build assets/capture-cards.pdf (4 corner cards + how-to) and assets/capture-guide.png. Needs cv2 and node+playwright."""
import cv2, os, subprocess, tempfile
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
D = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
def marker(i, x, y, s):
    """Marker i as crisp vector squares, s mm wide."""
    g = cv2.aruco.generateImageMarker(D, i, 6); u = s / 6
    return f'<rect x="{x}" y="{y}" width="{s}" height="{s}" fill="#000"/>' + "".join(
        f'<rect x="{x+c*u:.3f}" y="{y+r*u:.3f}" width="{u+.02:.3f}" height="{u+.02:.3f}" fill="#fff"/>' for r in range(6) for c in range(6) if g[r, c])
def text(x, y, s, t, w=400, col="#222", a="middle"):
    return f'<text x="{x}" y="{y}" font-size="{s}" font-weight="{w}" fill="{col}" text-anchor="{a}" direction="rtl">{t}</text>'
NAMES = ["فوق · يسار", "فوق · يمين", "تحت · يمين", "تحت · يسار"]
def card(i, x, y):
    """60x100 mm. The 52 mm marker part stays visible; the 48 mm grey part goes under the page."""
    top = i < 2; my = y + 6 if top else y + 54; line = y + 52 if top else y + 48; gy = line if top else y
    left = i in (0, 3); ex = x if left else x + 60
    o = f'<rect x="{x}" y="{gy}" width="60" height="48" fill="#e9e9e9"/>' + marker(i, x + 10, my, 40)
    o += f'<rect x="{x}" y="{y}" width="60" height="100" fill="none" stroke="#777" stroke-width=".25" stroke-dasharray="2 1.5"/>'
    o += f'<line x1="{x}" x2="{x+60}" y1="{line}" y2="{line}" stroke="#d3222a" stroke-width=".5"/>'
    o += f'<line x1="{ex}" x2="{ex}" y1="{gy}" y2="{gy+48}" stroke="#1769d2" stroke-width="1.4"/>'
    o += text(x + 30, gy + 17, 7, NAMES[i], 700) + text(x + 30, gy + 27, 4, "هذا الجزء تحت الصفحة") + text(x + 30, gy + 35, 3.6, "حافة الصفحة على الخط الأحمر", 400, "#d3222a") + text(x + 30, gy + 42, 3.6, "وجنب الصفحة مع الخط الأزرق", 400, "#1769d2")
    return o
p1 = text(105, 14, 7, "بطاقات تصوير صفحات الكتاب", 700) + text(105, 22, 4.2, "اطبع بالحجم الحقيقي 100% (Actual size)، ومن بعد قص على الخطوط المتقطعة")
for i, (x, y) in enumerate([(35, 30), (115, 30), (115, 142), (35, 142)]): p1 += card(i, x, y)
p1 += '<line x1="55" x2="155" y1="262" y2="262" stroke="#000" stroke-width=".5"/>' + "".join(f'<line x1="{55+k*10}" x2="{55+k*10}" y1="{258 if k%5 else 256}" y2="262" stroke="#000" stroke-width=".4"/>' for k in range(11))
p1 += text(105, 270, 4.4, "قيس هذا الخط بالمسطرة: لازم يكون 10 سم بالضبط", 700) + text(105, 277, 3.8, "إذا ماشي 10 سم، عاود الطباعة بلا «ملاءمة للصفحة» (Fit to page)")
# how-to page
def lines(x, y, w, n, gap): return "".join(f'<rect x="{x}" y="{y+k*gap}" width="{w}" height="1.1" rx=".5" fill="#c9c0aa"/>' for k in range(n))
def mini(i, x, y, s):
    return f'<rect x="{x-1.5}" y="{y-1.5}" width="{s+3}" height="{s+3}" fill="#fff" stroke="#999" stroke-width=".2"/>' + marker(i, x, y, s)
px, py, pw, ph = 104, 62, 60, 84
g = '<rect width="210" height="297" fill="#f5f7f6"/>' + text(105, 20, 9, "كيفاش تصوّر الصفحة", 700, "#0b4a3a")
g += '<rect x="22" y="36" width="166" height="136" rx="5" fill="#4a5552"/>'
g += f'<rect x="{px-pw-1}" y="{py}" width="{pw}" height="{ph}" fill="#ece6d6"/>' + lines(px - pw + 6, py + 10, 48, 11, 6.5)
for i, (x, y) in enumerate([(px + 3, py - 15), (px + pw - 16, py - 15), (px + pw - 16, py + ph + 2), (px + 3, py + ph + 2)]): g += mini(i, x, y, 13)
g += f'<rect x="{px}" y="{py}" width="{pw}" height="{ph}" fill="#fffdf5" stroke="#0b4a3a" stroke-width=".5"/>' + lines(px + 6, py + 10, 48, 11, 6.5)
g += '<rect x="88" y="41" width="92" height="126" rx="3" fill="none" stroke="#ffd34d" stroke-width="1" stroke-dasharray="4 2"/>' + text(62, 52, 4.6, "المربع الأصفر:", 700, "#ffd34d") + text(62, 59, 4.2, "هذا اللي يبان في التليفون", 400, "#ffd34d")
S = ["حط البطاقات الأربع تحت الصفحة: الأسود يبان، والرمادي مخبّي تحتها.", "حافة الصفحة على الخط الأحمر، وجنبها مع الخط الأزرق.", "سقّم الصفحة مليح، وما تغطيش الكتابة بصبعك.", "ضو النهار قدّام الطاقة، بلا فلاش وبلا ظل التليفون.", "التليفون فوق الصفحة ديراكت، بعيد 40 حتى 50 سم، بالكاميرا العادية (1x).", "لازم يبانو المربعات السوداء الأربعة كاملين في التصويرة.", "ابعث التصويرة كملف (Document) باش ما تنقصش الجودة."]
for k, t in enumerate(S):
    y = 187 + k * 14.5
    g += f'<circle cx="190" cy="{y-1.6}" r="5" fill="#0b4a3a"/>' + text(190, y + .3, 5.4, str(k + 1), 700, "#fff") + text(181, y, 4.9, t, 400, "#222", "start")
svg = lambda b: f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297">{b}</svg>'
html = f'''<!doctype html><meta charset="utf-8"><style>@page{{size:210mm 297mm;margin:0}}body{{margin:0}}svg{{display:block;width:210mm;height:297mm;break-after:page;font-family:"Noto Kufi Arabic"}}svg:last-child{{break-after:auto}}</style>{svg(p1)}{svg(g)}'''
f = os.path.join(tempfile.mkdtemp(), "c.html"); open(f, "w").write(html)
subprocess.run(["node", "-e", f'''const {{chromium}}=require("playwright");(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:794,height:1123}},deviceScaleFactor:2}});await p.goto("file://{f}");await p.evaluate(()=>document.fonts.ready);await p.pdf({{path:"{A}/capture-cards.pdf",preferCSSPageSize:true,printBackground:true}});const s=await p.$$("svg");await s[1].screenshot({{path:"{A}/capture-guide.png"}});await s[0].screenshot({{path:"{f}.png"}});await b.close()}})()'''], check=True, cwd="/tmp")
print(f + ".png")
