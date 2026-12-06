/**
 * صفحة هبوط: الزبون يعمّر الاستمارة، والطلبية تتبعث مباشرة لـ World Express (EcoTrack)
 * وتتسجل في ورقة Google Sheet.
 *
 * التوكن: Project Settings → Script properties → ECOTRACK_TOKEN
 */

const CFG = {
  product: 'كتاب تحفيظ',
  price: 3500,        // سعر الكتاب
  shipHome: 400,      // التوصيل للدار
  shipDesk: 400,      // التوصيل للمكتب (Stop Desk)
  maxQty: 10,
  pageTitle: 'كتاب تحفيظ القرآن'
};

const API = 'https://world-express.ecotrack.dz/api/v1/';

function doGet() {
  const t = HtmlService.createTemplateFromFile('Index');
  t.cfg = CFG;
  return t.evaluate()
    .setTitle(CFG.pageTitle)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function normTel_(t) {
  let x = String(t || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
  if (x.indexOf('00213') === 0) x = x.slice(5); else if (x.indexOf('213') === 0) x = x.slice(3);
  if (x.length === 9 && /^[567]/.test(x)) x = '0' + x;
  return x;
}

function clean_(s, n) { return String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return null;
  let sh = ss.getSheetByName('طلبيات');
  if (!sh) {
    sh = ss.insertSheet('طلبيات');
    sh.appendRow(['التاريخ', 'الاسم', 'الهاتف', 'الولاية', 'البلدية', 'العنوان', 'الرواية', 'الكمية', 'Stop Desk', 'المبلغ', 'الحالة', 'رقم التتبع', 'الخطأ']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function submitOrder(o) {
  o = o || {};
  if (o.website) return { ok: true };                       // فخ للروبوتات
  const name = clean_(o.name, 60);
  const tel = normTel_(o.tel);
  const w = parseInt(o.wilaya, 10);
  const commune = clean_(o.commune, 60);
  const adresse = clean_(o.adresse, 150) || commune;
  const edition = o.edition === 'ورش' ? 'ورش' : 'حفص';
  const qty = Math.min(CFG.maxQty, Math.max(1, parseInt(o.qty, 10) || 1));
  const desk = o.desk ? 1 : 0;

  if (name.length < 2) return { ok: false, msg: 'اكتب الاسم الكامل' };
  if (!/^0[567]\d{8}$/.test(tel)) return { ok: false, msg: 'رقم الهاتف لازم 10 أرقام ويبدا بـ 05 / 06 / 07' };
  if (!(w >= 1 && w <= 58)) return { ok: false, msg: 'اختار الولاية' };
  if (!commune) return { ok: false, msg: 'اختار البلدية' };

  // نفس الرقم ما يطلبش جوج مرات في 12 ساعة
  const cache = CacheService.getScriptCache();
  if (cache.get('t' + tel)) return { ok: true, again: true };

  const montant = qty * CFG.price + (desk ? CFG.shipDesk : CFG.shipHome);
  const ref = 'LP' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const payload = {
    reference: ref, nom_client: name, telephone: tel, adresse: adresse,
    code_wilaya: String(w), commune: commune, montant: String(montant),
    remarque: edition, produit: CFG.product + ' ' + edition + (qty > 1 ? ' x' + qty : ''),
    quantite: String(qty), type: '1', stop_desk: String(desk)
  };

  let tracking = '', err = '';
  const token = PropertiesService.getScriptProperties().getProperty('ECOTRACK_TOKEN');
  if (!token) err = 'ECOTRACK_TOKEN ناقص';
  else {
    try {
      const r = UrlFetchApp.fetch(API + 'create/order', {
        method: 'post', payload: payload, muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }
      });
      const txt = r.getContentText();
      let j = {}; try { j = JSON.parse(txt); } catch (e) {}
      if (j.success && j.tracking) tracking = j.tracking;
      else err = (j.message || ('HTTP ' + r.getResponseCode())) + (j.errors ? ' ' + JSON.stringify(j.errors) : '');
    } catch (e) { err = String(e); }
  }

  const sh = sheet_();
  if (sh) sh.appendRow([new Date(), name, "'" + tel, w, commune, adresse, edition, qty, desk ? 'نعم' : '', montant,
    tracking ? 'تبعثت' : 'ما تبعثتش', tracking, err]);

  cache.put('t' + tel, '1', 12 * 3600);
  // حتى إذا World Express رفضت، الطلبية تسجلت في الورقة: الزبون ما يشوفش الخطأ
  return { ok: true, total: montant };
}
