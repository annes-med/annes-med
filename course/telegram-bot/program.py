"""برنامج 100 يوم: البقرة (48 يوم) + آل عمران (27 يوم) + يوم مراجعة بعد كل 3 أيام حفظ (25 يوم)."""

BAQARA = dict(name="البقرة", first_page=2, frames=189, days=48)
IMRAN = dict(name="آل عمران", first_page=50, frames=108, days=27)


def _hifz_days():
    out = []
    # البقرة: اليوم 1 = الصفحة 2 (إطاران)، ثم صفحة كل يوم (4 إطارات)
    for i in range(1, BAQARA["days"] + 1):
        if i == 1:
            f0, f1 = 1, 2
        else:
            f0, f1 = 4 * i - 5, min(4 * i - 2, BAQARA["frames"])
        out.append(dict(surah=BAQARA["name"], page=BAQARA["first_page"] + i - 1, frames=(f0, f1)))
    for j in range(1, IMRAN["days"] + 1):
        out.append(dict(surah=IMRAN["name"], page=IMRAN["first_page"] + j - 1, frames=(4 * j - 3, 4 * j)))
    return out


def build():
    days, hifz, done_pages, review_no = [], _hifz_days(), [], 0
    for k, h in enumerate(hifz, 1):
        days.append(dict(type="hifz", **h))
        done_pages.append(h["page"])
        if k % 3 == 0:
            review_no += 1
            recent = done_pages[-3:]
            older = done_pages[:-3]
            old_chunk = []
            if older:  # مراجعة قديمة بالتداول: 5 صفحات كل مرة
                start = ((review_no - 2) * 5) % len(older) if review_no > 1 else 0
                old_chunk = [older[(start + x) % len(older)] for x in range(min(5, len(older)))]
                old_chunk = sorted(set(old_chunk))
            days.append(dict(type="review", review_no=review_no, recent=recent, older=old_chunk,
                             surah=h["surah"]))
    for n, d in enumerate(days, 1):
        d["n"] = n
    return days


DAYS = build()
TOTAL = len(DAYS)
assert TOTAL == 100, TOTAL
# آخر يوم تاع البقرة (بعد مراجعتها)
BAQARA_END = max(d["n"] for d in DAYS if d["surah"] == BAQARA["name"])

if __name__ == "__main__":
    for d in DAYS:
        if d["type"] == "hifz":
            print(d["n"], "حفظ", d["surah"], "ص", d["page"], "إطارات", d["frames"])
        else:
            print(d["n"], "مراجعة", d["recent"], "قديمة", d["older"])
    print("آخر يوم البقرة:", BAQARA_END)
