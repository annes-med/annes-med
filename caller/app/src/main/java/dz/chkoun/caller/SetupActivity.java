package dz.chkoun.caller;

import android.Manifest;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public class SetupActivity extends Activity {
    private LinearLayout box;
    private float d;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        d = getResources().getDisplayMetrics().density;
        ScrollView s = new ScrollView(this);
        s.setFitsSystemWindows(true);
        s.setBackgroundColor(0xFFF4F6F5);
        box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        box.setPadding(px(16), px(20), px(16), px(32));
        s.addView(box);
        setContentView(s);
    }

    private final android.content.SharedPreferences.OnSharedPreferenceChangeListener changed = (p, k) -> draw();

    @Override protected void onResume() {
        super.onResume();
        draw();
        box.postDelayed(this::draw, 1000); // A service enabled a moment ago needs time to start.
        getSharedPreferences("calls", MODE_PRIVATE).registerOnSharedPreferenceChangeListener(changed);
    }
    @Override protected void onPause() {
        getSharedPreferences("calls", MODE_PRIVATE).unregisterOnSharedPreferenceChangeListener(changed);
        super.onPause();
    }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) { draw(); }

    static final String[] NEEDED = {Manifest.permission.READ_PHONE_STATE, Manifest.permission.READ_CALL_LOG,
        Manifest.permission.READ_CONTACTS, Manifest.permission.CALL_PHONE};

    static boolean allowed(android.content.Context c) {
        for (String p : NEEDED) if (c.checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        return true;
    }

    /** True when names can be read from Truecaller. */
    static boolean ready(android.content.Context c) {
        return allowed(c) && ScreenReader.self != null && listed(c, "enabled_notification_listeners", NotifReader.class);
    }

    private int px(int v) { return (int) (v * d); }

    private static boolean listed(android.content.Context c, String key, Class<?> service) {
        String v = Settings.Secure.getString(c.getContentResolver(), key);
        if (v == null) return false;
        ComponentName me = new ComponentName(c, service);
        for (String part : v.split(":")) if (me.equals(ComponentName.unflattenFromString(part))) return true;
        return false;
    }

    private void draw() {
        box.removeAllViews();
        text(box, "الإعدادات", 24, 0xFF12201A, true);
        boolean tc;
        try { getPackageManager().getPackageInfo(ScreenReader.TRUECALLER, 0); tc = true; } catch (PackageManager.NameNotFoundException e) { tc = false; }
        boolean phone = allowed(this);
        boolean screenOn = listed(this, "enabled_accessibility_services", ScreenReader.class);
        boolean screen = screenOn && ScreenReader.self != null; // Enabled is not enough: the phone may have stopped it.
        boolean notif = listed(this, "enabled_notification_listeners", NotifReader.class);
        boolean all = tc && phone && screen && notif;
        text(box, all ? "كلش واجد." : "كمل هاذ الخطوات بالترتيب:", 16, 0xFF4A5A52, false);

        step("تروكولر مثبت", tc, null, null);
        step("1. إذن المكالمات وجهات الاتصال", phone, "اسمح", v -> requestPermissions(NEEDED, 1));
        step(screenOn && !screen ? "2. قراءة الشاشة مفعلة بصح حابسة: طفيها وعاود شعلها" : "2. قراءة شاشة تروكولر", screen, "افتح الإعدادات", v -> open(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
        step("3. قراءة إشعارات تروكولر", notif, "افتح الإعدادات", v -> open(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));
        if (Build.VERSION.SDK_INT >= 33 && !(screen && notif)) {
            LinearLayout c = panel();
            text(c, "إذا قالك «إعداد مقيّد»: افتح معلومات التطبيق، اضغط ⋮ الفوق، ومن بعد «السماح بالإعدادات المقيّدة»، وعاود الخطوة.", 14, 0xFF4A5A52, false);
            button(c, "معلومات التطبيق", v -> open(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        }

        JSONArray calls = CallSession.saved(this);
        text(box, "آخر ما قرينا من تروكولر", 20, 0xFF12201A, true);
        if (calls.length() == 0) text(box, "مازال ما كاين حتى مكالمة.", 15, 0xFF4A5A52, false);
        for (int i = 0; i < calls.length(); i++) {
            JSONObject o = calls.optJSONObject(i);
            LinearLayout c = panel();
            String name = o.optString("name"), number = o.optString("number");
            text(c, name.isEmpty() ? "ما قرينا حتى اسم" : name, 19, name.isEmpty() ? 0xFFB3261E : 0xFF0B6E4F, true);
            text(c, (number.isEmpty() ? "بلا رقم" : "\u200E" + number + "\u200E") + "  ·  " + time(o.optLong("t")), 14, 0xFF4A5A52, false);
        }
        if (calls.length() > 0) {
            button(box, "ابعث التقرير", v -> share());
            button(box, "امسح القائمة", v -> { CallSession.clear(this); draw(); });
        }
    }

    private static String time(long t) { return new SimpleDateFormat("dd/MM HH:mm", Locale.FRANCE).format(new Date(t)); }

    private void share() {
        StringBuilder r = new StringBuilder("chkoun 0.2 / Android " + Build.VERSION.RELEASE + " / " + Build.MANUFACTURER + " " + Build.MODEL);
        try { r.append(" / Truecaller ").append(getPackageManager().getPackageInfo(ScreenReader.TRUECALLER, 0).versionName); }
        catch (PackageManager.NameNotFoundException e) { r.append(" / no Truecaller"); }
        JSONArray calls = CallSession.saved(this);
        for (int i = 0; i < Math.min(calls.length(), 5); i++) {
            JSONObject o = calls.optJSONObject(i);
            r.append("\n\n== ").append(time(o.optLong("t"))).append(" name=").append(o.optString("name")).append(" via=").append(o.optString("via"));
            JSONArray raw = o.optJSONArray("raw");
            for (int k = 0; raw != null && k < raw.length(); k++) r.append("\n").append(raw.optString(k));
        }
        open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain")
            .putExtra(Intent.EXTRA_TEXT, NamePicker.maskNumbers(r.toString())), "ابعث التقرير"));
    }

    private void open(Intent i) { startActivity(i); }

    private void step(String label, boolean ok, String action, View.OnClickListener l) {
        LinearLayout c = panel();
        text(c, (ok ? "✓  " : "✗  ") + label, 17, ok ? 0xFF0B6E4F : 0xFFB3261E, true);
        if (!ok && action != null) button(c, action, l);
    }

    private LinearLayout panel() {
        LinearLayout c = new LinearLayout(this);
        c.setOrientation(LinearLayout.VERTICAL);
        c.setPadding(px(16), px(12), px(16), px(12));
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.WHITE);
        g.setCornerRadius(px(14));
        c.setBackground(g);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2);
        p.topMargin = px(10);
        box.addView(c, p);
        return c;
    }

    private void text(LinearLayout to, String s, int size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(size);
        t.setTextColor(color);
        if (bold) t.setTypeface(null, android.graphics.Typeface.BOLD);
        t.setPadding(0, px(4), 0, px(4));
        to.addView(t);
    }

    private void button(LinearLayout to, String s, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(s);
        b.setTextSize(16);
        b.setOnClickListener(l);
        to.addView(b);
    }
}
