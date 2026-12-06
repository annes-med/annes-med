"""بوت دورة الزهراوين (البقرة + آل عمران في 100 يوم) — تيليغرام.

بلا مكتبات خارجية: Python 3.9+ برك.
التشغيل:  TELEGRAM_BOT_TOKEN=... python3 bot.py
المتغيرات:
  TELEGRAM_BOT_TOKEN  التوكن من @BotFather (إجباري)
  UNLOCK_MODE         daily (اليوم الجاي يتفتح غدوة 6:00) | instant (للتجربة: يتفتح دركا)
  ADMIN_PASS          كلمة سر للمدير: /admin كلمة_السر  (إذا ما كانتش، أول واحد يكتب /admin يولي مدير)
"""
import json, os, random, sqlite3, string, sys, time, urllib.request, urllib.error, uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

import program as P

HERE = Path(__file__).resolve().parent
TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
UNLOCK_MODE = os.environ.get("UNLOCK_MODE", "daily")
ADMIN_PASS = os.environ.get("ADMIN_PASS", "")
DZ = timezone(timedelta(hours=1))  # توقيت الجزائر
SEND_HOUR = 6
API = f"https://api.telegram.org/bot{TOKEN}/"
STAGES = [("البناء", 15), ("التثبيت", 20), ("الترسيخ", 15)]
COLORS = ["🟨", "🟩", "🟧", "🟦"]  # ذهبي، أخضر، برتقالي، أزرق

db = sqlite3.connect(HERE / "bot.db", check_same_thread=False)
db.row_factory = sqlite3.Row
db.executescript("""
create table if not exists users(id integer primary key, name text, code text, day integer default 1,
  done integer default 0, last_done text, last_sent_day integer default 0, last_seen text, nudged text);
create table if not exists codes(code text primary key, used_by integer, created text);
create table if not exists admins(id integer primary key);
create table if not exists files(key text primary key, file_id text);
create table if not exists counters(user integer, day integer, frame integer, stage integer, count integer,
  primary key(user, day));
create table if not exists kv(k text primary key, v text);
""")


def now():
    return datetime.now(DZ)


# ---------------- Telegram API ----------------
def call(method, **params):
    data = json.dumps(params).encode()
    req = urllib.request.Request(API + method, data, {"Content-Type": "application/json"})
    return _send(req)


def _send(req):
    try:
        with urllib.request.urlopen(req, timeout=70) as r:
            return json.load(r).get("result")
    except urllib.error.HTTPError as e:
        print("API error", e.code, e.read()[:300].decode(errors="ignore"), file=sys.stderr)
    except Exception as e:  # شبكة
        print("net error", e, file=sys.stderr)
        time.sleep(3)
    return None


def send_file(method, field, chat_id, path, key, **params):
    """يبعث صورة/صوت؛ أول مرة يرفعها ومن بعد يستعمل file_id المحفوظ."""
    row = db.execute("select file_id from files where key=?", (key,)).fetchone()
    if row:
        return call(method, chat_id=chat_id, **{field: row["file_id"]}, **params)
    b = uuid.uuid4().hex
    parts = []
    fields = dict(chat_id=chat_id, **params)
    for k, v in fields.items():
        v = json.dumps(v) if isinstance(v, (dict, list, bool)) else str(v)
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{field}"; filename="{Path(path).name}"\r\n'
                 f'Content-Type: application/octet-stream\r\n\r\n'.encode() + Path(path).read_bytes() + b"\r\n")
    parts.append(f"--{b}--\r\n".encode())
    req = urllib.request.Request(API + method, b"".join(parts), {"Content-Type": f"multipart/form-data; boundary={b}"})
    res = _send(req)
    if res:
        media = res.get("photo") or res.get("audio") or res.get("voice") or res.get("document")
        fid = media[-1]["file_id"] if isinstance(media, list) else media["file_id"]
        db.execute("insert or replace into files values(?,?)", (key, fid)); db.commit()
    return res


def kb(*rows):
    return {"inline_keyboard": [[{"text": t, "callback_data": d} for t, d in row] for row in rows]}


def say(chat_id, text, markup=None):
    p = dict(chat_id=chat_id, text=text, parse_mode="HTML", protect_content=True)
    if markup:
        p["reply_markup"] = markup
    return call("sendMessage", **p)


# ---------------- المحتوى ----------------
def page_img(page):
    for ext in ("jpg", "png"):
        f = HERE / "content" / "pages" / f"p{page}.{ext}"
        if f.exists():
            return f, False
    return HERE / "content" / "demo_page.jpg", True


def audio_file(page):
    for ext in ("mp3", "ogg", "m4a"):
        f = HERE / "content" / "audio" / f"p{page}.{ext}"
        if f.exists():
            return f
    return None


def bar(n, total=P.TOTAL, width=10):
    full = round(width * n / total)
    return "▰" * full + "▱" * (width - full) + f"  {n}/{total}"


def send_day(chat_id, n):
    d = P.DAYS[n - 1]
    if d["type"] == "hifz":
        f0, f1 = d["frames"]
        img, demo = page_img(d["page"])
        frames = " · ".join(f"{COLORS[(i - f0) % 4]} {i}" for i in range(f0, f1 + 1))
        cap = (f"📖 <b>اليوم {n} من {P.TOTAL}</b>\n"
               f"سورة {d['surah']} · الصفحة {d['page']}\n"
               f"الإطارات: {frames}\n\n"
               f"الطريقة لكل إطار:\n"
               f"١. البناء 15 مرة\n٢. التثبيت 20 مرة\n٣. الترسيخ 15 مرة\n"
               f"ومن بعد اربط الإطار باللي قبلو (الجزء الملوّن).")
        if demo:
            cap += "\n\n<i>(صورة مثال من الكتاب، صفحة اليوم تتحط هنا)</i>"
        send_file("sendPhoto", "photo", chat_id, img, f"page{d['page']}" if not demo else "demo",
                  caption=cap, parse_mode="HTML", protect_content=True)
        a = audio_file(d["page"])
        if a:
            send_file("sendAudio", "audio", chat_id, a, f"audio{d['page']}",
                      caption=f"🎧 تلاوة الصفحة {d['page']} برواية ورش", protect_content=True)
        else:
            say(chat_id, "🎧 <i>التسجيل الصوتي تاع الصفحة يتزاد هنا.</i>")
        say(chat_id, "كي تحب تبدا، استعمل عدّاد التكرار، وكي تكمّل اضغط ✅",
            kb([("🔢 عدّاد التكرار", f"cnt:{n}")], [("✅ كمّلت اليوم", f"done:{n}")]))
    else:
        recent = "، ".join(map(str, d["recent"]))
        txt = (f"🔁 <b>اليوم {n} من {P.TOTAL}: يوم مراجعة</b>\n\n"
               f"١. راجع الصفحات الجديدة: <b>{recent}</b>\n"
               f"   اقرأ كل صفحة 3 مرات من الحفظ، وصحّح من الكتاب.\n")
        if d["older"]:
            txt += f"٢. مراجعة القديم: الصفحات <b>{'، '.join(map(str, d['older']))}</b> (مرة وحدة)\n"
        txt += "\n📌 وزيد ورقة المتشابهات: ركّز على الكلمات الملوّنة، هوما اللي يتلخبطو."
        say(chat_id, txt)
        pages = sorted((HERE / "content" / "mutashabihat").glob("*.jpg"))
        if pages:
            pg = pages[(d["review_no"] - 1) % len(pages)]
            send_file("sendPhoto", "photo", chat_id, pg, f"mut:{pg.name}",
                      caption="📌 متشابهات البقرة وآل عمران (ورش)", protect_content=True)
        say(chat_id, "كي تكمّل المراجعة اضغط ✅", kb([("✅ كمّلت المراجعة", f"done:{n}")]))
    db.execute("update users set last_sent_day=? where id=?", (n, chat_id)); db.commit()


# ---------------- عدّاد التكرار ----------------
def counter_text(n, frame_i, stage, count):
    d = P.DAYS[n - 1]
    f0, f1 = d["frames"]
    fr = f0 + frame_i
    name, goal = STAGES[stage]
    steps = "  ".join(("✅" if s < stage else "⏺" if s == stage else "⚪") + f" {STAGES[s][0]}" for s in range(3))
    return (f"🔢 <b>عدّاد التكرار: الإطار {COLORS[frame_i % 4]} {fr}</b>  ({frame_i + 1}/{f1 - f0 + 1})\n"
            f"{steps}\n\n<b>{name}</b>: {count} / {goal}\n" + "●" * min(count, goal) + "○" * (goal - min(count, goal)))


def counter(chat_id, n, msg_id=None, step=0):
    d = P.DAYS[n - 1]
    row = db.execute("select * from counters where user=? and day=?", (chat_id, n)).fetchone()
    fi, st, c = (row["frame"], row["stage"], row["count"]) if row else (0, 0, 0)
    nframes = d["frames"][1] - d["frames"][0] + 1
    finished = fi >= nframes
    if step and not finished:
        c += 1
        if c >= STAGES[st][1]:
            st, c = st + 1, 0
            if st == 3:
                fi, st = fi + 1, 0
        db.execute("insert or replace into counters values(?,?,?,?,?)", (chat_id, n, fi, st, c)); db.commit()
        finished = fi >= nframes
    if finished:
        text, markup = "🎉 <b>كمّلت تكرار كامل إطارات اليوم!</b>\nاقرأ الصفحة كاملة مرة من الحفظ، ومن بعد اضغط ✅", \
            kb([("✅ كمّلت اليوم", f"done:{n}")])
    else:
        text = counter_text(n, fi, st, c)
        markup = kb([("➕ مرة", f"inc:{n}")], [("⏭ المرحلة الجاية", f"skip:{n}"), ("↩️ من الأول", f"rst:{n}")])
    if msg_id:
        call("editMessageText", chat_id=chat_id, message_id=msg_id, text=text, parse_mode="HTML", reply_markup=markup)
    else:
        say(chat_id, text, markup)


# ---------------- المستخدمين ----------------
def user(uid):
    return db.execute("select * from users where id=?", (uid,)).fetchone()


def is_admin(uid):
    return db.execute("select 1 from admins where id=?", (uid,)).fetchone() is not None


def new_code():
    s = "".join(random.choices(string.ascii_uppercase.replace("O", "").replace("I", "") + "23456789", k=8))
    code = f"MR-{s[:4]}-{s[4:]}"
    db.execute("insert into codes values(?,?,?)", (code, None, now().isoformat())); db.commit()
    return code


def unlocked_today(u):
    """اليوم الحالي مفتوح؟ في daily: ما يتفتحش نفس النهار اللي كمّل فيه اليوم اللي قبلو."""
    if UNLOCK_MODE == "instant" or not u["last_done"]:
        return True
    return u["last_done"] < now().date().isoformat()


def on_done(uid, n, msg):
    u = user(uid)
    if not u or n != u["day"]:
        return
    nxt = n + 1
    db.execute("update users set day=?, done=?, last_done=? where id=?", (nxt, n, now().date().isoformat(), uid))
    db.commit()
    call("editMessageReplyMarkup", chat_id=uid, message_id=msg["message_id"], reply_markup={"inline_keyboard": []})
    if n == P.TOTAL:
        say(uid, f"🎉🎉 <b>مبروك {u['name']}!</b>\nكمّلت حفظ <b>البقرة وآل عمران</b> في 100 يوم.\n{bar(n)}\n\n"
                 "📜 شهادة الإتمام توصلك من عند الأستاذ إن شاء الله.\nاللهم اجعل القرآن ربيع قلوبنا 🤍")
        return
    if n == P.BAQARA_END:
        say(uid, f"🌟 <b>ما شاء الله! كمّلت سورة البقرة كاملة.</b>\n{bar(n)}\n"
                 "«اقرؤوا الزهراوين: البقرة وآل عمران» · نبداو آل عمران إن شاء الله.")
    else:
        say(uid, f"بارك الله فيك 🌿\n{bar(n)}")
    if UNLOCK_MODE == "instant":
        say(uid, "اليوم الجاي واجد:", kb([(f"▶️ ابدأ اليوم {nxt}", f"go:{nxt}")]))
    else:
        say(uid, f"⏰ اليوم {nxt} يتفتحلك غدوة على {SEND_HOUR}:00 الصباح إن شاء الله. ارتاح ورجّع الحفظ في بالك.")


def handle_message(m):
    uid, text = m["chat"]["id"], (m.get("text") or "").strip()
    name = m["from"].get("first_name", "")
    u = user(uid)
    if u:
        db.execute("update users set last_seen=? where id=?", (now().isoformat(), uid)); db.commit()
    cmd = text.split()[0].lower() if text else ""

    # أوامر المدير
    if cmd == "/admin":
        has_admin = db.execute("select 1 from admins").fetchone()
        arg = text.split(maxsplit=1)[1] if len(text.split()) > 1 else ""
        if (ADMIN_PASS and arg == ADMIN_PASS) or (not ADMIN_PASS and not has_admin):
            db.execute("insert or ignore into admins values(?)", (uid,)); db.commit()
            say(uid, "✅ راك مدير.\n/newcode — كود جديد (/newcode 5 لخمسة)\n/stats — الإحصائيات\n/codes — الأكواد")
        return
    if is_admin(uid) and cmd == "/newcode":
        k = int(text.split()[1]) if len(text.split()) > 1 and text.split()[1].isdigit() else 1
        say(uid, "🎟 أكواد جديدة:\n" + "\n".join(f"<code>{new_code()}</code>" for _ in range(min(k, 50))))
        return
    if is_admin(uid) and cmd == "/stats":
        rows = db.execute("select * from users where code is not null order by day desc").fetchall()
        lines = [f"• {r['name'] or r['id']}: اليوم {r['day']} ({r['done']}/100)" for r in rows[:40]]
        say(uid, f"📊 <b>المشتركين: {len(rows)}</b>\n" + ("\n".join(lines) or "حتى واحد مازال."))
        return
    if is_admin(uid) and cmd == "/codes":
        rows = db.execute("select * from codes order by created desc limit 40").fetchall()
        say(uid, "\n".join(f"<code>{r['code']}</code> {'✅ مستعمل' if r['used_by'] else '🆕'}" for r in rows) or "ما كانش أكواد.")
        return

    # مشترك جديد / الدخول بالكود
    if not u or not u["code"]:
        if not u:
            db.execute("insert into users(id,name,last_seen) values(?,?,?)", (uid, name, now().isoformat())); db.commit()
        code = text.upper().replace(" ", "")
        if code.startswith("MR-"):
            row = db.execute("select * from codes where code=?", (code,)).fetchone()
            if not row:
                say(uid, "❌ هذا الكود ماشي صحيح. تأكد منو وعاود.")
            elif row["used_by"] and row["used_by"] != uid:
                say(uid, "⚠️ هذا الكود مستعمل من قبل في حساب آخر. اتصل بالإدارة.")
            else:
                db.execute("update codes set used_by=? where code=?", (uid, code))
                db.execute("update users set code=?, day=1 where id=?", (code, uid)); db.commit()
                say(uid, f"✅ <b>تم التفعيل، مرحبا بيك {name}!</b>\n\n"
                         "برنامجك: <b>البقرة وآل عمران في 100 يوم</b> برواية ورش.\n"
                         "• 75 يوم حفظ (4 إطارات في النهار)\n• 25 يوم مراجعة (بعد كل 3 أيام)\n\n"
                         "كل يوم يوصلك وردك هنا، وكي تكمّل تضغط ✅ ويتفتحلك اللي بعدو.",
                    kb([("▶️ ابدأ اليوم 1", "go:1")]))
        else:
            say(uid, "السلام عليكم ورحمة الله 🌿\nمرحبا بك في <b>دورة الزهراوين</b>: حفظ البقرة وآل عمران في 100 يوم "
                     "بطريقة الإطارات الملونة.\n\n🔑 أدخل <b>كود الاشتراك</b> تاعك (مثال: MR-ABCD-2345):")
        return

    if cmd in ("/today", "/start", "اليوم"):
        if u["day"] > P.TOTAL:
            say(uid, "🎉 كمّلت البرنامج كامل، بارك الله فيك!")
        elif unlocked_today(u):
            send_day(uid, u["day"])
        else:
            say(uid, f"⏰ اليوم {u['day']} يتفتح غدوة على {SEND_HOUR}:00. اليوم راجع اللي حفظت 🤍")
    elif cmd in ("/progress", "/تقدمي"):
        say(uid, f"📈 <b>تقدمك</b>\n{bar(u['done'])}\nراك في اليوم {min(u['day'], P.TOTAL)}.")
    else:
        say(uid, "الأوامر:\n/today — ورد اليوم\n/progress — تقدمي")


def handle_callback(q):
    uid, data, msg = q["from"]["id"], q.get("data", ""), q.get("message", {})
    call("answerCallbackQuery", callback_query_id=q["id"])
    u = user(uid)
    if not u or not u["code"]:
        return
    act, _, n = data.partition(":")
    n = int(n or 0)
    if act == "go" and n == u["day"]:
        call("editMessageReplyMarkup", chat_id=uid, message_id=msg["message_id"], reply_markup={"inline_keyboard": []})
        send_day(uid, n)
    elif act == "done":
        on_done(uid, n, msg)
    elif act == "cnt" and n == u["day"]:
        counter(uid, n)
    elif act in ("inc", "skip", "rst") and n == u["day"]:
        if act == "skip":
            row = db.execute("select * from counters where user=? and day=?", (uid, n)).fetchone()
            fi, st = (row["frame"], row["stage"]) if row else (0, 0)
            st += 1
            if st == 3:
                fi, st = fi + 1, 0
            db.execute("insert or replace into counters values(?,?,?,?,?)", (uid, n, fi, st, 0)); db.commit()
        if act == "rst":
            db.execute("delete from counters where user=? and day=?", (uid, n)); db.commit()
        counter(uid, n, msg_id=msg.get("message_id"), step=1 if act == "inc" else 0)


# ---------------- التذكيرات اليومية ----------------
def daily_jobs():
    t = now()
    today = t.date().isoformat()
    if t.hour < SEND_HOUR:
        return
    for u in db.execute("select * from users where code is not null and day<=?", (P.TOTAL,)).fetchall():
        # ورد اليوم يتبعث وحدو الصباح
        if UNLOCK_MODE == "daily" and u["last_done"] and u["last_done"] < today and u["last_sent_day"] < u["day"]:
            say(u["id"], f"صباح الخير {u['name']} ☀️ وردك تاع اليوم واجد:")
            send_day(u["id"], u["day"])
        # تذكير للي غاب يومين
        elif u["last_done"] and (t.date() - datetime.fromisoformat(u["last_done"]).date()).days >= 2 \
                and (u["nudged"] or "") < today:
            say(u["id"], f"وحشتنا {u['name']} 🤍 راك في اليوم {u['day']}. كمّل وين حبست، ولو بإطار واحد.",
                kb([("▶️ كمّل", f"go:{u['day']}")]))
            db.execute("update users set nudged=? where id=?", (today, u["id"])); db.commit()


def main():
    if not TOKEN:
        sys.exit("TELEGRAM_BOT_TOKEN ناقص.")
    me = call("getMe")
    if not me:
        sys.exit("التوكن ماشي صحيح ولا تيليغرام ما تحلش.")
    if not db.execute("select 1 from codes").fetchone():
        print("أكواد للتجربة:", ", ".join(new_code() for _ in range(3)))
    call("setMyCommands", commands=[{"command": "today", "description": "ورد اليوم"},
                                    {"command": "progress", "description": "تقدمي"}])
    print(f"البوت @{me['username']} يخدم · UNLOCK_MODE={UNLOCK_MODE}", flush=True)
    offset, last_job = 0, 0
    while True:
        ups = call("getUpdates", offset=offset, timeout=50, allowed_updates=["message", "callback_query"]) or []
        for up in ups:
            offset = up["update_id"] + 1
            try:
                if "message" in up:
                    handle_message(up["message"])
                elif "callback_query" in up:
                    handle_callback(up["callback_query"])
            except Exception as e:
                print("error", repr(e), file=sys.stderr)
        if time.time() - last_job > 60:
            last_job = time.time()
            try:
                daily_jobs()
            except Exception as e:
                print("job error", repr(e), file=sys.stderr)


if __name__ == "__main__":
    main()
