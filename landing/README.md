# صفحة هبوط → World Express

الزبون يفتح الرابط، يعمّر الاستمارة، والطلبية تتبعث **مباشرة** لـ World Express وتتسجل في ورقة Google Sheet.
الرابط خارجي (`https://script.google.com/macros/s/.../exec`)، يتحل لأي واحد بلا حساب، وتقدر تحطو في إعلانات فيسبوك.

## التركيب (مرة وحدة، 10 دقايق، خير من الكمبيوتر)

1. افتح https://sheets.new (ورقة Google جديدة) وسميها «طلبيات الصفحة».
2. من القائمة: **Extensions → Apps Script** (الإضافات → Apps Script).
3. في `Code.gs`: امسح كلش وحط محتوى الملف `Code.gs`.
4. اضغط **+** جنب Files → **HTML** → سميه `Index` بالضبط، وحط فيه محتوى `Index.html`.
5. **Project Settings** (⚙️) → **Script properties** → **Add script property**:
   - Property: `ECOTRACK_TOKEN`
   - Value: التوكن تاع World Express (من حسابك في EcoTrack، قسم API). بلا كلمة Bearer.
6. **Deploy → New deployment** → النوع **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   - اضغط Deploy، وقبل الأذونات (Google يقول «unsafe» لأنو سكريبت تاعك: Advanced → Go to …).
7. انسخ **Web app URL**: هذا هو رابط الصفحة.

## الإعدادات

في أول `Code.gs`، بلوك `CFG`: اسم المنتج، السعر (3500)، التوصيل للدار وللمكتب (400)، أكبر كمية.
من بعد كل تبديل: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (الرابط يبقى نفسو).

## واش تدير الصفحة

- الاسم، الهاتف (يتحقق: 10 أرقام 05/06/07)، الولاية، البلدية من لستة World Express الرسمية (1538).
- للدار ولا للمكتب: المكتب يتفتح غير في البلديات اللي فيها Stop Desk.
- الرواية ورش / حفص تتحط في الملاحظة واسم المنتج.
- الكمية، والمجموع يتحسب وحدو.
- نفس الرقم ما يقدرش يطلب جوج مرات في 12 ساعة.
- فخ مخبي للروبوتات.
- كل طلبية تتسجل في الورقة «طلبيات» مع رقم التتبع، ولا الخطأ إذا World Express رفضتها. الزبون ما يشوفش الخطأ، وانت تبعثها من بعد.

## ملاحظة

فوق الصفحة يبان سطر صغير من Google: «This application was created by a Google Apps Script user». هذا عادي ما يتنحاش.
