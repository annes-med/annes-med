package dz.chkoun.caller;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Names for numbers that are not in the contacts: read from Truecaller ("t:") or typed by the user ("u:"). */
final class Names {
    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("names", Context.MODE_PRIVATE); }

    static String get(Context c, String number) {
        String k = Phones.key(number);
        String mine = prefs(c).getString("u:" + k, "");
        return mine.isEmpty() ? prefs(c).getString("t:" + k, "") : mine;
    }

    static void learn(Context c, String number, String name) { put(c, "t:", number, name); }
    static void set(Context c, String number, String name) { put(c, "u:", number, name); }

    private static void put(Context c, String kind, String number, String name) {
        String k = Phones.key(number);
        if (k.isEmpty()) return;
        if (name.isEmpty()) prefs(c).edit().remove(kind + k).apply(); else prefs(c).edit().putString(kind + k, name).apply();
    }

    /** Version 0.1 kept names only inside its call list. */
    static void importOld(Context c) {
        if (prefs(c).getBoolean("imported", false)) return;
        JSONArray a = CallSession.saved(c);
        for (int i = a.length() - 1; i >= 0; i--) {
            JSONObject o = a.optJSONObject(i);
            if (!o.optString("name").isEmpty() && !o.optString("via").equals("after")) learn(c, o.optString("number"), o.optString("name"));
        }
        prefs(c).edit().putBoolean("imported", true).apply();
    }
}
