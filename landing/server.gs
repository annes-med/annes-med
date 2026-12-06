/**
 * صفحة هبوط + لوحة الطلبيات
 *  - الزبون يفتح الرابط ويعمّر الاستمارة → الطلبية تتحفظ في ورقة «طلبيات الصفحة» في Google Drive.
 *  - انت تفتح نفس الرابط وتزيد في الأخير  ?admin  → تشوف الطلبيات، وبضغطة تبعثها لـ World Express.
 */

const TOKEN = 'حط_التوكن_هنا';   // ← التوكن تاع World Express (السطر الوحيد اللي تبدلو)

const CFG = { product: 'كتاب تحفيظ', price: 3500, shipHome: 400, shipDesk: 400, maxQty: 10, pageTitle: 'كتاب تحفيظ القرآن' };
const API = 'https://world-express.ecotrack.dz/api/v1/';
const COLS = ['التاريخ', 'الاسم', 'الهاتف', 'الولاية', 'البلدية', 'العنوان', 'الرواية', 'الكمية', 'Stop Desk', 'المبلغ', 'الحالة', 'رقم التتبع', 'الخطأ', 'المرجع'];

function doGet(e) {
  const admin = e && e.parameter && 'admin' in e.parameter;
  if (admin && !isOwner_()) return HtmlService.createHtmlOutput('<p dir="rtl" style="font:18px sans-serif;padding:20px">هذي الصفحة غير لصاحب المتجر. ادخل بحساب Google تاعك.</p>');
  const t = HtmlService.createTemplate(admin ? ADMIN_PAGE : PAGE);
  t.cfg = CFG;
  return t.evaluate().setTitle(admin ? 'طلبيات الصفحة' : CFG.pageTitle)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function isOwner_() {
  const me = Session.getEffectiveUser().getEmail();
  return !!me && Session.getActiveUser().getEmail() === me;
}

function sheet_() {
  const P = PropertiesService.getScriptProperties();
  let ss = null;
  const id = P.getProperty('SHEET_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) {} }
  if (!ss) { ss = SpreadsheetApp.create('طلبيات الصفحة'); P.setProperty('SHEET_ID', ss.getId()); }
  let sh = ss.getSheets()[0];
  if (sh.getLastRow() === 0) { sh.appendRow(COLS); sh.setFrozenRows(1); sh.setRightToLeft(true); }
  return sh;
}

function normTel_(t) {
  let x = String(t || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
  if (x.indexOf('00213') === 0) x = x.slice(5); else if (x.indexOf('213') === 0) x = x.slice(3);
  if (x.length === 9 && /^[567]/.test(x)) x = '0' + x;
  return x;
}
function clean_(s, n) { return String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

/* ---------- الزبون ---------- */
function submitOrder(o) {
  o = o || {};
  if (o.website) return { ok: true };                     // فخ للروبوتات
  const name = clean_(o.name, 60), tel = normTel_(o.tel), w = parseInt(o.wilaya, 10);
  const commune = clean_(o.commune, 60), adresse = clean_(o.adresse, 150) || commune;
  const edition = o.edition === 'حفص' ? 'حفص' : 'ورش';
  const qty = Math.min(CFG.maxQty, Math.max(1, parseInt(o.qty, 10) || 1));
  const desk = o.desk ? 1 : 0;
  if (name.length < 2) return { ok: false, msg: 'اكتب الاسم الكامل' };
  if (!/^0[567]\d{8}$/.test(tel)) return { ok: false, msg: 'رقم الهاتف لازم 10 أرقام ويبدا بـ 05 / 06 / 07' };
  if (!(w >= 1 && w <= 58)) return { ok: false, msg: 'اختار الولاية' };
  if (!commune) return { ok: false, msg: 'اختار البلدية' };
  const cache = CacheService.getScriptCache();
  if (cache.get('t' + tel)) return { ok: true, again: true };
  const montant = qty * CFG.price + (desk ? CFG.shipDesk : CFG.shipHome);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    sheet_().appendRow([new Date(), name, "'" + tel, w, commune, adresse, edition, qty, desk ? 'نعم' : '', montant, 'جديدة', '', '', '']);
  } finally { lock.releaseLock(); }
  cache.put('t' + tel, '1', 12 * 3600);
  return { ok: true, total: montant };
}

/* ---------- صاحب المتجر ---------- */
function adminList() {
  if (!isOwner_()) throw new Error('ماشي مسموح');
  const sh = sheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  const tz = Session.getScriptTimeZone();
  return sh.getRange(2, 1, n - 1, COLS.length).getValues().map((r, i) => ({
    row: i + 2, date: r[0] instanceof Date ? Utilities.formatDate(r[0], tz, 'dd/MM HH:mm') : String(r[0]),
    name: r[1], tel: String(r[2]), w: r[3], commune: r[4], adresse: r[5], edition: r[6], qty: r[7],
    desk: r[8] === 'نعم', montant: r[9], status: r[10], tracking: r[11], error: r[12]
  })).reverse();
}

function adminSet(row, status) {
  if (!isOwner_()) throw new Error('ماشي مسموح');
  const sh = sheet_();
  if (sh.getRange(row, 11).getValue() !== 'تبعثت') sh.getRange(row, 11, 1, 3).setValues([[status, '', '']]);
  return adminList();
}

function adminSend(ids) {
  if (!isOwner_()) throw new Error('ماشي مسموح');
  if (TOKEN.indexOf('حط_') === 0) throw new Error('حط التوكن تاع World Express في السطر 7 من الكود');
  const sh = sheet_();
  (ids || []).slice(0, 60).forEach(row => {
    const r = sh.getRange(row, 1, 1, COLS.length).getValues()[0];
    if (r[10] === 'تبعثت' || r[10] === 'ملغية') return;
    const ref = r[13] || ('LP' + row + '-' + Date.now().toString(36));
    const qty = Number(r[7]) || 1;
    const payload = {
      reference: ref, nom_client: String(r[1]), telephone: String(r[2]).replace(/\D/g, ''), adresse: String(r[5] || r[4]),
      code_wilaya: String(r[3]), commune: String(r[4]), montant: String(r[9]), remarque: String(r[6]),
      produit: CFG.product + ' ' + r[6] + (qty > 1 ? ' x' + qty : ''), quantite: String(qty), type: '1',
      stop_desk: r[8] === 'نعم' ? '1' : '0'
    };
    let tracking = '', err = '';
    try {
      const res = UrlFetchApp.fetch(API + 'create/order', {
        method: 'post', payload: payload, muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/json' }
      });
      let j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) {}
      if (j.success && j.tracking) tracking = j.tracking;
      else err = (j.message || ('HTTP ' + res.getResponseCode())) + (j.errors ? ' ' + JSON.stringify(j.errors) : '');
    } catch (e) { err = String(e); }
    sh.getRange(row, 11, 1, 4).setValues([[tracking ? 'تبعثت' : 'جديدة', tracking, err, ref]]);
  });
  return adminList();
}
