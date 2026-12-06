# بوت تيليغرام: دورة الزهراوين (البقرة + آل عمران في 100 يوم)

كل مشترك يدخل بكود، ويوصلو **غير اليوم تاعو**: صفحة الكتاب، والتسجيل، وعدّاد التكرار (15/20/15)،
ويوم مراجعة بعد كل 3 أيام مع ورقة متشابهات. المحتوى محمي من التحويل والحفظ (`protect_content`).

## الملفات
- `program.py` — جدول الـ 100 يوم (75 حفظ + 25 مراجعة). `python3 program.py` يطبعو.
- `bot.py` — البوت (Python برك، بلا مكتبات).
- `content/pages/p2.jpg … p76.jpg` — صفحات الكتاب (إذا ناقصة يبان `demo_page.jpg`).
- `content/audio/p2.mp3 …` — التسجيلات (اختيارية).
- `content/mutashabihat/` — صفحات ملف المتشابهات (مخرجة من `mutashabihat/*.pdf`).

## التشغيل
```bash
TELEGRAM_BOT_TOKEN=xxx UNLOCK_MODE=instant python3 bot.py   # تجربة: اليوم الجاي يتفتح دركا
TELEGRAM_BOT_TOKEN=xxx python3 bot.py                        # حقيقي: يتفتح غدوة 6:00 (توقيت الجزائر)
```
أول تشغيل يطبع 3 أكواد للتجربة. المدير: اكتب `/admin` في البوت (أول واحد يولي مدير، ولا حط `ADMIN_PASS`)،
ومن بعد `/newcode 5` و `/stats` و `/codes`.

## باش يخدم 24/24
لازم سيرفر صغير (VPS ~5$/شهر، ولا خدمة كيما Railway / Render / PythonAnywhere) يشغّل `python3 bot.py` دايماً.
المعطيات تتحفظ في `bot.db` (SQLite).
