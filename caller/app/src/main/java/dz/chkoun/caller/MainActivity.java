package dz.chkoun.caller;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.Dialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.database.ContentObserver;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.CallLog;
import android.provider.ContactsContract;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.text.format.DateUtils;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import androidx.recyclerview.widget.ItemTouchHelper;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    static final int GREEN = 0xFF0B6E4F, INK = 0xFF12201A, MUTED = 0xFF5B6B63, RED = 0xFFB3261E, BG = 0xFFF4F6F5,
        WHATSAPP = 0xFF1FA855, VIBER = 0xFF7360F2, OFF = 0xFFA9B4AE;
    private static final int FAVOURITES = 0, CALLS = 1, CONTACTS = 2;

    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final Rows rows = new Rows();
    private final List<Entry> shown = new ArrayList<>();
    private Book book = new Book();
    private int tab;
    private EditText search;
    private TextView note, banner, order;
    private LinearLayout tabs;
    private RecyclerView list;
    private Dialog sheet;
    private final ContentObserver logChanged = new ContentObserver(new Handler(Looper.getMainLooper())) {
        @Override public void onChange(boolean self) { reload(); }
    };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        Names.importOld(this);
        tab = b == null ? FAVOURITES : b.getInt("tab");

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        root.setBackgroundColor(BG);
        root.setFitsSystemWindows(true);

        LinearLayout top = new LinearLayout(this);
        top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(px(16), px(12), px(8), px(8));
        LinearLayout field = new LinearLayout(this);
        field.setGravity(Gravity.CENTER_VERTICAL);
        field.setBackground(round(0xFFFFFFFF, 24));
        field.setPadding(px(14), 0, px(14), 0);
        field.addView(icon(R.drawable.ic_search, MUTED), new LinearLayout.LayoutParams(px(22), px(22)));
        search = new EditText(this);
        search.setHint("اسم ولا رقم");
        search.setTextSize(17);
        search.setTextColor(INK);
        search.setHintTextColor(MUTED);
        search.setSingleLine();
        search.setBackground(null);
        search.setPadding(px(10), 0, px(10), 0);
        field.addView(search, new LinearLayout.LayoutParams(0, px(48), 1));
        top.addView(field, new LinearLayout.LayoutParams(0, -2, 1));
        top.addView(iconButton(R.drawable.ic_gear, MUTED, "الإعدادات", v -> startActivity(new Intent(this, SetupActivity.class))));
        root.addView(top);

        banner = label("القراءة من تروكولر ماشي خدامة. اضغط هنا باش تكمل الإعداد.", 15, 0xFFFFFFFF, true);
        banner.setBackground(round(RED, 14));
        banner.setPadding(px(16), px(12), px(16), px(12));
        banner.setOnClickListener(v -> startActivity(new Intent(this, SetupActivity.class)));
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(-1, -2);
        bp.setMargins(px(16), 0, px(16), px(8));
        root.addView(banner, bp);

        order = label("", 14, GREEN, true);
        order.setPadding(px(20), px(10), px(20), px(10));
        order.setOnClickListener(v -> { Book.setAutoOrder(this, !Book.autoOrder(this)); reload(); });
        root.addView(order);

        FrameLayout middle = new FrameLayout(this);
        list = new RecyclerView(this);
        list.setLayoutManager(new LinearLayoutManager(this));
        list.setAdapter(rows);
        list.setClipToPadding(false);
        list.setPadding(0, 0, 0, px(12));
        new ItemTouchHelper(new Touch()).attachToRecyclerView(list);
        middle.addView(list, new FrameLayout.LayoutParams(-1, -1));
        note = label("", 16, MUTED, false);
        note.setGravity(Gravity.CENTER);
        note.setPadding(px(32), px(48), px(32), px(48));
        middle.addView(note, new FrameLayout.LayoutParams(-1, -2, Gravity.CENTER));
        root.addView(middle, new LinearLayout.LayoutParams(-1, 0, 1));

        tabs = new LinearLayout(this);
        tabs.setBackgroundColor(0xFFFFFFFF);
        root.addView(tabs, new LinearLayout.LayoutParams(-1, px(64)));
        setContentView(root);

        search.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int c, int d) { }
            @Override public void onTextChanged(CharSequence s, int a, int c, int d) { }
            @Override public void afterTextChanged(Editable e) { fill(); }
        });
        if (!SetupActivity.allowed(this)) requestPermissions(SetupActivity.NEEDED, 1);
        drawTabs();
    }

    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); b.putInt("tab", tab); }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) { reload(); }

    @Override protected void onResume() {
        super.onResume();
        reload();
        list.postDelayed(this::drawBanner, 1000); // The reader service may still be starting.
        if (SetupActivity.allowed(this)) getContentResolver().registerContentObserver(CallLog.Calls.CONTENT_URI, true, logChanged);
    }

    @Override protected void onPause() { getContentResolver().unregisterContentObserver(logChanged); super.onPause(); }
    @Override protected void onDestroy() { if (sheet != null) sheet.dismiss(); io.shutdown(); super.onDestroy(); }

    @Override public void onBackPressed() {
        if (search.length() > 0) search.setText(""); else super.onBackPressed();
    }

    private void reload() {
        io.execute(() -> {
            Book b = Book.load(getApplicationContext());
            runOnUiThread(() -> { if (!isDestroyed()) { book = b; fill(); } });
        });
    }

    private void drawBanner() { banner.setVisibility(SetupActivity.ready(this) ? View.GONE : View.VISIBLE); }

    private void fill() {
        String text = search.getText().toString().trim();
        shown.clear();
        if (text.isEmpty()) shown.addAll(tab == FAVOURITES ? book.favourites : tab == CALLS ? book.calls : book.contacts);
        else find(text);
        rows.notifyDataSetChanged();
        if (banner.getVisibility() != View.VISIBLE || SetupActivity.ready(this)) drawBanner();

        boolean fav = tab == FAVOURITES && text.isEmpty();
        order.setVisibility(fav && shown.size() > 1 ? View.VISIBLE : View.GONE);
        order.setText(Book.autoOrder(this) ? "الترتيب: الأكثر اتصالا" : "الترتيب: تاعي (اضغط مطولا على الاسم وحركو)");
        note.setVisibility(shown.isEmpty() ? View.VISIBLE : View.GONE);
        note.setOnClickListener(null);
        note.setClickable(false);
        if (!text.isEmpty()) note.setText("ما لقينا والو.");
        else if (!fav) note.setText(tab == CALLS ? "مازال ما كاين حتى مكالمة." : "ما كاين حتى جهة اتصال.");
        else if (book.callCount.isEmpty()) note.setText("المفضلة فارغة. اضغط على أي اسم ومن بعد «زيدو للمفضلة».");
        else {
            note.setText("المفضلة فارغة.\nاضغط هنا باش نزيدو الناس لي تهدر معاهم بزاف.");
            note.setOnClickListener(v -> {
                List<String> l = Book.favouriteNumbers(this);
                for (Entry e : book.mostCalled(this, 8)) l.add(e.number);
                Book.saveFavourites(this, l);
                reload();
            });
        }
    }

    private void find(String text) {
        String t = plain(text), d = Phones.digits(text);
        boolean number = !d.isEmpty() && text.matches("[+\\d\\s().-]+");
        String local = d.startsWith("0") ? d.substring(1) : d;
        List<String> seen = new ArrayList<>();
        for (List<Entry> from : List.of(book.contacts, book.calls)) for (Entry e : from) {
            boolean hit = number ? !local.isEmpty() && e.key.contains(local) : plain(e.name).contains(t);
            if (hit && !e.key.isEmpty() && !seen.contains(e.key)) { seen.add(e.key); shown.add(copyWithoutCall(e)); }
        }
        if (number && d.length() >= 2 && !seen.contains(Phones.key(text))) {
            Entry e = new Entry();
            e.number = text; e.key = Phones.key(text); e.name = Names.get(this, text);
            shown.add(0, e);
        }
    }

    private static Entry copyWithoutCall(Entry s) {
        if (s.time == 0) return s;
        Entry e = new Entry();
        e.name = s.name; e.number = s.number; e.key = s.key; e.saved = s.saved; e.contactId = s.contactId;
        e.whatsapp = s.whatsapp; e.whatsappMime = s.whatsappMime; e.whatsappCall = s.whatsappCall; e.whatsappCallMime = s.whatsappCallMime;
        e.viber = s.viber; e.viberMime = s.viberMime; e.viberCall = s.viberCall; e.viberCallMime = s.viberCallMime;
        return e;
    }

    private static String plain(String s) {
        return s.toLowerCase(Locale.ROOT).replaceAll("[\\u064B-\\u0652\\u0640]", "").replaceAll("[أإآ]", "ا").replace('ى', 'ي').replace('ة', 'ه');
    }

    // ---- Actions ----

    private void call(Entry e) {
        if (e.key.isEmpty()) { toast("الرقم مخفي"); return; }
        if (!SetupActivity.allowed(this)) { requestPermissions(SetupActivity.NEEDED, 1); return; }
        go(new Intent(Intent.ACTION_CALL, Uri.fromParts("tel", e.number, null)), "ما قدرناش نعيطو");
    }

    private void whatsapp(Entry e) {
        if (e.whatsapp != null) { go(new Intent(Intent.ACTION_VIEW).setDataAndType(e.whatsapp, e.whatsappMime), "واتساب ما تحلش"); return; }
        if (!Phones.canChat(e.number)) { toast("هاذ الرقم ما يمشيش ف واتساب"); return; }
        String pkg = installed("com.whatsapp") ? "com.whatsapp" : "com.whatsapp.w4b";
        go(new Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/" + Phones.intl(e.number))).setPackage(pkg), "واتساب ماشي مثبت");
    }

    private void viber(Entry e) {
        if (e.viber != null) { go(new Intent(Intent.ACTION_VIEW).setDataAndType(e.viber, e.viberMime), "فايبر ما تحلش"); return; }
        if (!Phones.canChat(e.number)) { toast("هاذ الرقم ما يمشيش ف فايبر"); return; }
        go(new Intent(Intent.ACTION_VIEW, Uri.parse("viber://chat?number=%2B" + Phones.intl(e.number))).setPackage("com.viber.voip"), "فايبر ماشي مثبت");
    }

    private boolean installed(String pkg) {
        try { getPackageManager().getPackageInfo(pkg, 0); return true; } catch (android.content.pm.PackageManager.NameNotFoundException x) { return false; }
    }

    private void go(Intent i, String failed) {
        try { startActivity(i); } catch (ActivityNotFoundException | SecurityException x) { toast(failed); }
    }

    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }

    private void openSheet(Entry e) {
        if (e.key.isEmpty()) return;
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        box.setBackground(round(0xFFFFFFFF, 24));
        box.setPadding(px(8), px(20), px(8), px(16));
        TextView name = label(e.title(), 22, INK, true);
        name.setPadding(px(16), 0, px(16), 0);
        box.addView(name);
        String carrier = Phones.carrier(e.number);
        TextView number = label("\u200E" + Phones.pretty(e.number) + "\u200E" + (carrier.isEmpty() ? "" : "  ·  " + carrier), 15, MUTED, false);
        number.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        name.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
        number.setPadding(px(16), px(4), px(16), px(10));
        box.addView(number);
        sheet = new Dialog(this);
        sheet.requestWindowFeature(Window.FEATURE_NO_TITLE);
        boolean fav = Book.isFavourite(this, e.key), chat = Phones.canChat(e.number);
        action(box, R.drawable.ic_phone, GREEN, "عيط", () -> call(e));
        if (e.whatsapp != null || !e.saved && chat) action(box, R.drawable.ic_whatsapp, WHATSAPP, e.whatsapp != null ? "رسالة واتساب" : "شوف إذا عندو واتساب", () -> whatsapp(e));
        if (e.whatsappCall != null) action(box, R.drawable.ic_whatsapp, WHATSAPP, "مكالمة واتساب",
            () -> go(new Intent(Intent.ACTION_VIEW).setDataAndType(e.whatsappCall, e.whatsappCallMime), "واتساب ما تحلش"));
        if (e.viber != null || !e.saved && chat) action(box, R.drawable.ic_viber, VIBER, e.viber != null ? "رسالة فايبر" : "شوف إذا عندو فايبر", () -> viber(e));
        if (e.viberCall != null) action(box, R.drawable.ic_viber, VIBER, "مكالمة فايبر",
            () -> go(new Intent(Intent.ACTION_VIEW).setDataAndType(e.viberCall, e.viberCallMime), "فايبر ما تحلش"));
        action(box, R.drawable.ic_sms, MUTED, "رسالة SMS", () -> go(new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", e.number, null)), "ما كاين حتى تطبيق رسائل"));
        action(box, fav ? R.drawable.ic_star : R.drawable.ic_star_outline, 0xFFC98A00, fav ? "نحيه من المفضلة" : "زيدو للمفضلة", () -> { Book.toggleFavourite(this, e); reload(); });
        if (!e.saved) {
            action(box, R.drawable.ic_edit, MUTED, "سميه ف التطبيق", () -> rename(e));
            action(box, R.drawable.ic_add, MUTED, "سجلو ف جهات الاتصال", () -> go(new Intent(Intent.ACTION_INSERT, ContactsContract.Contacts.CONTENT_URI)
                .putExtra(ContactsContract.Intents.Insert.PHONE, e.number).putExtra(ContactsContract.Intents.Insert.NAME, e.name), "ما قدرناش نسجلوه"));
        }
        action(box, R.drawable.ic_copy, MUTED, "انسخ الرقم", () -> {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("number", e.number));
            toast("تنسخ");
        });
        android.widget.ScrollView scroll = new android.widget.ScrollView(this);
        scroll.addView(box);
        sheet.setContentView(scroll);
        Window w = sheet.getWindow();
        w.setBackgroundDrawable(new ColorDrawable(0));
        w.setLayout(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.WRAP_CONTENT);
        w.setGravity(Gravity.BOTTOM);
        sheet.show();
    }

    private void action(LinearLayout box, int icon, int color, String text, Runnable run) {
        LinearLayout r = new LinearLayout(this);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(px(16), 0, px(16), 0);
        r.setBackground(ripple(0));
        r.addView(icon(icon, color), new LinearLayout.LayoutParams(px(24), px(24)));
        TextView t = label(text, 17, INK, false);
        t.setPadding(px(18), 0, px(18), 0);
        r.addView(t);
        r.setOnClickListener(v -> { sheet.dismiss(); run.run(); });
        box.addView(r, new LinearLayout.LayoutParams(-1, px(52)));
    }

    private void rename(Entry e) {
        EditText in = new EditText(this);
        in.setText(e.name);
        in.setSingleLine();
        FrameLayout f = new FrameLayout(this);
        f.setPadding(px(20), px(8), px(20), 0);
        f.addView(in);
        new AlertDialog.Builder(this).setTitle("الاسم").setView(f)
            .setPositiveButton("سجل", (d, w) -> { Names.set(this, e.number, in.getText().toString().trim()); reload(); })
            .setNegativeButton("إلغاء", null).show();
    }

    // ---- List ----

    private final class Row extends RecyclerView.ViewHolder {
        final TextView avatar, name, sub;
        final ImageView direction, wa, vb;

        Row() {
            super(new LinearLayout(MainActivity.this));
            LinearLayout r = (LinearLayout) itemView;
            r.setLayoutParams(new RecyclerView.LayoutParams(-1, px(72)));
            r.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
            r.setGravity(Gravity.CENTER_VERTICAL);
            r.setPadding(px(16), 0, px(8), 0);
            r.setBackground(ripple(BG));
            avatar = label("", 19, GREEN, true);
            avatar.setGravity(Gravity.CENTER);
            avatar.setBackground(round(0xFFDCEBE4, 24));
            r.addView(avatar, new LinearLayout.LayoutParams(px(48), px(48)));
            LinearLayout mid = new LinearLayout(MainActivity.this);
            mid.setOrientation(LinearLayout.VERTICAL);
            mid.setPadding(px(14), 0, px(8), 0);
            name = label("", 18, INK, true);
            name.setSingleLine();
            name.setEllipsize(TextUtils.TruncateAt.END);
            name.setTextAlignment(View.TEXT_ALIGNMENT_VIEW_START);
            mid.addView(name, new LinearLayout.LayoutParams(-1, -2));
            LinearLayout line = new LinearLayout(MainActivity.this);
            line.setGravity(Gravity.CENTER_VERTICAL);
            direction = icon(R.drawable.ic_in, MUTED);
            LinearLayout.LayoutParams dp = new LinearLayout.LayoutParams(px(16), px(16));
            dp.setMarginEnd(px(6));
            line.addView(direction, dp);
            sub = label("", 14, MUTED, false);
            sub.setSingleLine();
            line.addView(sub);
            mid.addView(line);
            r.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));
            wa = iconButton(R.drawable.ic_whatsapp, WHATSAPP, "واتساب", v -> whatsapp(entry()));
            vb = iconButton(R.drawable.ic_viber, VIBER, "فايبر", v -> viber(entry()));
            r.addView(wa);
            r.addView(vb);
            r.setOnClickListener(v -> { if (getBindingAdapterPosition() >= 0) openSheet(entry()); });
        }

        Entry entry() { return shown.get(getBindingAdapterPosition()); }

        void bind(Entry e) {
            name.setText(e.count > 1 ? e.title() + " (" + e.count + ")" : e.title());
            boolean missed = e.type == CallLog.Calls.MISSED_TYPE || e.type == CallLog.Calls.REJECTED_TYPE || e.type == CallLog.Calls.BLOCKED_TYPE;
            name.setTextColor(missed ? RED : INK);
            avatar.setText(e.name.isEmpty() || e.key.isEmpty() ? "?" : new String(Character.toChars(e.name.codePointAt(0))).toUpperCase(Locale.ROOT));
            String number = "\u200E" + Phones.pretty(e.number) + "\u200E", carrier = Phones.carrier(e.number);
            if (e.time > 0) sub.setText(when(e.time) + (e.name.isEmpty() ? (carrier.isEmpty() ? "" : "  ·  " + carrier) : e.key.isEmpty() ? "" : "  ·  " + number));
            else sub.setText(e.name.isEmpty() ? carrier : number);
            direction.setVisibility(e.time > 0 ? View.VISIBLE : View.GONE);
            direction.setImageResource(missed ? R.drawable.ic_missed : e.type == CallLog.Calls.OUTGOING_TYPE ? R.drawable.ic_out : R.drawable.ic_in);
            direction.setImageTintList(ColorStateList.valueOf(missed ? RED : MUTED));
            badge(wa, e.whatsapp != null, e, WHATSAPP);
            badge(vb, e.viber != null, e, VIBER);
        }

        /** Colour: the account exists. Grey: not a saved contact, so tap to check. Hidden: saved, without an account. */
        private void badge(ImageView v, boolean known, Entry e, int color) {
            v.setVisibility(known || !e.saved && Phones.canChat(e.number) ? View.VISIBLE : View.GONE);
            v.setImageTintList(ColorStateList.valueOf(known ? color : OFF));
        }
    }

    private static String when(long t) {
        // Isolated left to right, or the date and the hour swap places next to Arabic text.
        return "\u2066" + new SimpleDateFormat(DateUtils.isToday(t) ? "HH:mm" : "dd/MM HH:mm", Locale.FRANCE).format(new Date(t)) + "\u2069";
    }

    private final class Rows extends RecyclerView.Adapter<Row> {
        @Override public Row onCreateViewHolder(ViewGroup p, int type) { return new Row(); }
        @Override public void onBindViewHolder(Row r, int i) { r.bind(shown.get(i)); }
        @Override public int getItemCount() { return shown.size(); }
    }

    /** Swipe right to call, swipe left for WhatsApp, long press to move a favourite. */
    private final class Touch extends ItemTouchHelper.SimpleCallback {
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private boolean moved;

        Touch() { super(ItemTouchHelper.UP | ItemTouchHelper.DOWN, ItemTouchHelper.RIGHT | ItemTouchHelper.LEFT); }

        @Override public int getDragDirs(RecyclerView v, RecyclerView.ViewHolder h) {
            return tab == FAVOURITES && search.length() == 0 ? super.getDragDirs(v, h) : 0;
        }
        @Override public int getSwipeDirs(RecyclerView v, RecyclerView.ViewHolder h) {
            Entry e = ((Row) h).entry();
            boolean chat = e.whatsapp != null || !e.saved && Phones.canChat(e.number);
            return e.key.isEmpty() ? 0 : ItemTouchHelper.RIGHT | (chat ? ItemTouchHelper.LEFT : 0);
        }
        @Override public float getSwipeThreshold(RecyclerView.ViewHolder h) { return 0.4f; }
        // A quick flick while scrolling must not start a call: only the distance counts.
        @Override public float getSwipeEscapeVelocity(float v) { return Float.MAX_VALUE; }

        @Override public boolean onMove(RecyclerView v, RecyclerView.ViewHolder a, RecyclerView.ViewHolder b) {
            int from = a.getBindingAdapterPosition(), to = b.getBindingAdapterPosition();
            Collections.swap(shown, from, to);
            rows.notifyItemMoved(from, to);
            return moved = true;
        }
        @Override public void clearView(RecyclerView v, RecyclerView.ViewHolder h) {
            super.clearView(v, h);
            if (!moved) return;
            moved = false;
            List<String> l = new ArrayList<>();
            for (Entry e : shown) l.add(e.number);
            Book.saveFavourites(MainActivity.this, l);
            Book.setAutoOrder(MainActivity.this, false);
            reload();
        }
        @Override public void onSwiped(RecyclerView.ViewHolder h, int dir) {
            Entry e = ((Row) h).entry();
            rows.notifyItemChanged(h.getBindingAdapterPosition());
            if (dir == ItemTouchHelper.RIGHT) call(e); else whatsapp(e);
        }
        @Override public void onChildDraw(Canvas c, RecyclerView v, RecyclerView.ViewHolder h, float dx, float dy, int state, boolean active) {
            if (state == ItemTouchHelper.ACTION_STATE_SWIPE && dx != 0) {
                View i = h.itemView;
                boolean right = dx > 0;
                paint.setColor(right ? GREEN : WHATSAPP);
                c.drawRect(right ? i.getLeft() : i.getRight() + dx, i.getTop(), right ? i.getLeft() + dx : i.getRight(), i.getBottom(), paint);
                Drawable d = getDrawable(right ? R.drawable.ic_phone : R.drawable.ic_whatsapp);
                int s = px(28), x = right ? i.getLeft() + px(24) : i.getRight() - px(24) - s, y = i.getTop() + (i.getHeight() - s) / 2;
                d.setBounds(x, y, x + s, y + s);
                c.save();
                c.clipRect(right ? i.getLeft() : i.getRight() + dx, i.getTop(), right ? i.getLeft() + dx : i.getRight(), i.getBottom());
                d.draw(c);
                c.restore();
            }
            super.onChildDraw(c, v, h, dx, dy, state, active);
        }
    }

    // ---- Small view helpers ----

    private void drawTabs() {
        tabs.removeAllViews();
        int[] icons = {R.drawable.ic_star, R.drawable.ic_clock, R.drawable.ic_person};
        String[] names = {"المفضلة", "المكالمات", "جهات الاتصال"};
        for (int i = 0; i < 3; i++) {
            int me = i, color = i == tab ? GREEN : MUTED;
            LinearLayout t = new LinearLayout(this);
            t.setOrientation(LinearLayout.VERTICAL);
            t.setGravity(Gravity.CENTER);
            t.setBackground(ripple(0));
            t.setSelected(i == tab);
            t.addView(icon(icons[i], color), new LinearLayout.LayoutParams(px(24), px(24)));
            TextView text = label(names[i], 13, color, i == tab);
            text.setGravity(Gravity.CENTER);
            t.addView(text);
            t.setOnClickListener(v -> { tab = me; search.setText(""); drawTabs(); fill(); list.scrollToPosition(0); });
            tabs.addView(t, new LinearLayout.LayoutParams(0, -1, 1));
        }
    }

    private int px(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private GradientDrawable round(int color, int radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(px(radius));
        return g;
    }

    private Drawable ripple(int color) {
        return new RippleDrawable(ColorStateList.valueOf(0x22000000), color == 0 ? null : new ColorDrawable(color), new ColorDrawable(0xFFFFFFFF));
    }

    private TextView label(String s, int size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        if (bold) t.setTypeface(null, Typeface.BOLD);
        return t;
    }

    private ImageView icon(int res, int color) {
        ImageView v = new ImageView(this);
        v.setImageResource(res);
        v.setImageTintList(ColorStateList.valueOf(color));
        return v;
    }

    private ImageView iconButton(int res, int color, String what, View.OnClickListener l) {
        ImageView v = icon(res, color);
        v.setPadding(px(11), px(11), px(11), px(11));
        v.setContentDescription(what);
        v.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22000000), null, null));
        v.setOnClickListener(l);
        v.setLayoutParams(new LinearLayout.LayoutParams(px(46), px(48)));
        return v;
    }
}
