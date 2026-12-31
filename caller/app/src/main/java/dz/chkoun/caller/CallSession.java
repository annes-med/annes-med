package dz.chkoun.caller;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The call in progress, and the saved list of past ones. Used from the main thread only. */
final class CallSession {
    private static final int KEEP = 50, AFTER_MS = 20000;
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static CallSession current;

    final long start = System.currentTimeMillis();
    String number = "";
    boolean ended;
    private String contact = "";
    private final List<NamePicker.Item> items = new ArrayList<>();
    private final Set<String> seen = new LinkedHashSet<>();
    private final Context app;
    private static final Runnable close = () -> { current = null; if (ScreenReader.self != null) ScreenReader.self.stop(); };

    private CallSession(Context c) { app = c.getApplicationContext(); }

    static CallSession current() { return current; }

    static void onState(Context c, String state, String number) {
        boolean idle = "IDLE".equals(state);
        if (idle) {
            if (current != null && !current.ended) { current.ended = true; current.save(); main.postDelayed(close, AFTER_MS); }
        } else if ("RINGING".equals(state) && (current == null || current.ended)) {
            main.removeCallbacks(close);
            current = new CallSession(c);
            if (ScreenReader.self != null) { ScreenReader.self.stop(); ScreenReader.self.start(); }
        }
        if (current != null && number != null && !number.isEmpty() && current.number.isEmpty()) {
            current.number = number;
            current.showKnown();
        }
        if (current != null) current.save();
    }

    /** A saved contact, or a name we already learned, shows at once without waiting for Truecaller. */
    private void showKnown() {
        contact = Book.contactName(app, number);
        String known = contact.isEmpty() ? Names.get(app, number) : contact;
        if (!known.isEmpty() && !ended && ScreenReader.self != null) ScreenReader.self.showCard(known, number, Book.appsLine(app, number));
    }

    void add(String text, String id, int height, String via) {
        NamePicker.Item it = new NamePicker.Item(text, id, height, ended && !via.equals("notif") ? "after" : via);
        if (it.text.isEmpty() || seen.size() >= 150 || !seen.add(it.via + "|" + it.id + "|" + it.text)) return;
        items.add(it);
        save();
        NamePicker.Item best = NamePicker.pick(items);
        if (best == null || best.via.equals("after") || !contact.isEmpty()) return;
        Names.learn(app, number, best.text);
        String mine = Names.get(app, number);
        if (!ended && ScreenReader.self != null) ScreenReader.self.showCard(mine.isEmpty() ? best.text : mine, number, "");
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("calls", Context.MODE_PRIVATE); }

    static JSONArray saved(Context c) {
        try { return new JSONArray(prefs(c).getString("list", "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    static void clear(Context c) { prefs(c).edit().clear().apply(); }

    private void save() {
        try {
            NamePicker.Item best = NamePicker.pick(items);
            JSONObject o = new JSONObject().put("t", start).put("number", number)
                .put("name", best == null ? "" : best.text).put("via", best == null ? "" : best.via);
            JSONArray raw = new JSONArray();
            for (NamePicker.Item i : items) raw.put(i.via + " | " + i.id + " | " + i.height + " | " + i.text);
            o.put("raw", raw);
            JSONArray old = saved(app), out = new JSONArray().put(o);
            for (int i = 0; i < old.length() && out.length() < KEEP; i++)
                if (old.getJSONObject(i).getLong("t") != start) out.put(old.getJSONObject(i));
            prefs(app).edit().putString("list", out.toString()).apply();
        } catch (JSONException e) { throw new IllegalStateException(e); }
    }
}
