package dz.chkoun.caller;

import android.Manifest;
import android.content.ContentUris;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CallLog;
import android.provider.ContactsContract;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import android.provider.ContactsContract.Data;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Contacts, call log and favourites, loaded in one go off the main thread. */
final class Book {
    final List<Entry> contacts = new ArrayList<>(), calls = new ArrayList<>(), favourites = new ArrayList<>();
    final Map<String, Integer> callCount = new HashMap<>();
    private final Map<String, Entry> byKey = new HashMap<>();

    static Book load(Context c) {
        Book b = new Book();
        if (!SetupActivity.allowed(c)) return b;
        Set<String> starred = b.readContacts(c);
        b.readChatApps(c);
        b.readCalls(c);
        b.readFavourites(c, starred);
        return b;
    }

    private Set<String> readContacts(Context c) {
        Set<String> starred = new LinkedHashSet<>(), seen = new HashSet<>();
        try (Cursor q = c.getContentResolver().query(Phone.CONTENT_URI,
                new String[] {Phone.CONTACT_ID, Phone.DISPLAY_NAME, Phone.NUMBER, Phone.STARRED}, null, null, Phone.DISPLAY_NAME + " COLLATE LOCALIZED")) {
            while (q != null && q.moveToNext()) {
                Entry e = new Entry();
                e.contactId = q.getLong(0);
                e.name = q.getString(1) == null ? "" : q.getString(1);
                e.number = q.getString(2) == null ? "" : q.getString(2);
                e.key = Phones.key(e.number);
                e.saved = true;
                if (e.key.isEmpty() || !seen.add(e.contactId + ":" + e.key)) continue;
                contacts.add(e);
                byKey.putIfAbsent(e.key, e);
                if (q.getInt(3) == 1) starred.add(e.key);
            }
        }
        return starred;
    }

    /** WhatsApp and Viber add their own rows to the contacts of people who have an account. */
    private void readChatApps(Context c) {
        Map<String, Object[]> found = new HashMap<>();
        try (Cursor q = chatRows(c, null)) {
            while (q != null && q.moveToNext()) {
                String kind = kind(q.getString(1));
                String key = rowKey(q.getString(2), q.getString(3));
                if (kind != null && !key.isEmpty())
                    found.put(kind + key, new Object[] {ContentUris.withAppendedId(Data.CONTENT_URI, q.getLong(0)), q.getString(1)});
            }
        }
        for (Entry e : contacts) {
            Object[] r;
            if ((r = found.get("w" + e.key)) != null) { e.whatsapp = (Uri) r[0]; e.whatsappMime = (String) r[1]; }
            if ((r = found.get("W" + e.key)) != null) { e.whatsappCall = (Uri) r[0]; e.whatsappCallMime = (String) r[1]; }
            if ((r = found.get("v" + e.key)) != null) { e.viber = (Uri) r[0]; e.viberMime = (String) r[1]; }
            if ((r = found.get("V" + e.key)) != null) { e.viberCall = (Uri) r[0]; e.viberCallMime = (String) r[1]; }
        }
    }

    private static Cursor chatRows(Context c, Long contactId) {
        String where = "(" + Data.MIMETYPE + " LIKE '%whatsapp%' OR " + Data.MIMETYPE + " LIKE '%viber%')";
        if (contactId != null) where += " AND " + Data.CONTACT_ID + "=" + contactId;
        return c.getContentResolver().query(Data.CONTENT_URI, new String[] {Data._ID, Data.MIMETYPE, Data.DATA1, Data.DATA3}, where, null, null);
    }

    static String kind(String mime) {
        if (mime.contains("whatsapp")) return mime.endsWith(".profile") ? "w" : mime.endsWith(".voip.call") ? "W" : null;
        // "viber_out_call_none_viber" rows are for people WITHOUT Viber.
        if (mime.contains("none_viber")) return null;
        return mime.endsWith("viber_number_message") ? "v" : mime.endsWith("viber_number_call") ? "V" : null;
    }

    /** WhatsApp stores 213550123456@s.whatsapp.net; when the id is not a phone number, the label has the number. */
    static String rowKey(String data1, String data3) {
        if (data1 == null) data1 = "";
        int at = data1.indexOf('@');
        if (at < 0) return Phones.key(data1);
        if (data1.endsWith("@s.whatsapp.net")) return Phones.digits(data1.substring(0, at));
        int plus = data3 == null ? -1 : data3.indexOf('+');
        return plus < 0 ? "" : Phones.digits(data3.substring(plus));
    }

    private void readCalls(Context c) {
        try (Cursor q = c.getContentResolver().query(CallLog.Calls.CONTENT_URI,
                new String[] {CallLog.Calls.NUMBER, CallLog.Calls.TYPE, CallLog.Calls.DATE}, null, null, CallLog.Calls.DATE + " DESC")) {
            Entry last = null;
            for (int n = 0; q != null && n < 1000 && q.moveToNext(); n++) {
                String number = q.getString(0) == null ? "" : q.getString(0), key = Phones.key(number);
                if (!key.isEmpty()) callCount.merge(key, 1, Integer::sum);
                if (last != null && last.key.equals(key)) { last.count++; continue; }
                last = person(c, number);
                last.type = q.getInt(1);
                last.time = q.getLong(2);
                calls.add(last);
            }
        }
    }

    /** A fresh row for a number, with what we know about it. */
    private Entry person(Context c, String number) {
        Entry e = new Entry(), k = byKey.get(Phones.key(number));
        e.number = number;
        e.key = Phones.key(number);
        if (e.key.isEmpty()) { e.name = "رقم مخفي"; return e; }
        if (k == null) { e.name = Names.get(c, number); return e; }
        e.name = k.name; e.saved = true; e.contactId = k.contactId;
        e.whatsapp = k.whatsapp; e.whatsappMime = k.whatsappMime; e.whatsappCall = k.whatsappCall; e.whatsappCallMime = k.whatsappCallMime;
        e.viber = k.viber; e.viberMime = k.viberMime; e.viberCall = k.viberCall; e.viberCallMime = k.viberCallMime;
        return e;
    }

    // ---- Favourites: our own ordered list of numbers ----

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("favourites", Context.MODE_PRIVATE); }

    static List<String> favouriteNumbers(Context c) {
        List<String> l = new ArrayList<>();
        for (String s : prefs(c).getString("list", "").split("\n")) if (!s.isEmpty()) l.add(s);
        return l;
    }

    static void saveFavourites(Context c, List<String> l) { prefs(c).edit().putString("list", String.join("\n", l)).apply(); }
    static boolean autoOrder(Context c) { return prefs(c).getBoolean("auto", true); }
    static void setAutoOrder(Context c, boolean on) { prefs(c).edit().putBoolean("auto", on).apply(); }

    static boolean isFavourite(Context c, String key) {
        for (String n : favouriteNumbers(c)) if (Phones.key(n).equals(key)) return true;
        return false;
    }

    static void toggleFavourite(Context c, Entry e) {
        List<String> l = favouriteNumbers(c);
        if (!l.removeIf(n -> Phones.key(n).equals(e.key))) l.add(e.number);
        saveFavourites(c, l);
    }

    private void readFavourites(Context c, Set<String> starred) {
        if (!prefs(c).contains("list")) { // First run: start from the phone's own starred contacts.
            List<String> l = new ArrayList<>();
            for (String k : starred) l.add(byKey.get(k).number);
            saveFavourites(c, l);
        }
        for (String n : favouriteNumbers(c)) favourites.add(person(c, n));
        if (autoOrder(c)) Collections.sort(favourites, (a, b) -> callCount.getOrDefault(b.key, 0) - callCount.getOrDefault(a.key, 0));
    }

    List<Entry> mostCalled(Context c, int max) {
        List<String> keys = new ArrayList<>(callCount.keySet());
        Collections.sort(keys, (a, b) -> callCount.get(b) - callCount.get(a));
        List<Entry> out = new ArrayList<>();
        for (String k : keys) if (out.size() < max && Phones.canChat(k)) for (Entry e : calls) if (e.key.equals(k)) { out.add(e); break; }
        return out;
    }

    // ---- Quick lookups while the phone rings ----

    private static Cursor lookup(Context c, String number) {
        if (number.isEmpty() || c.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) return null;
        return c.getContentResolver().query(Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number)),
            new String[] {ContactsContract.PhoneLookup._ID, ContactsContract.PhoneLookup.DISPLAY_NAME}, null, null, null);
    }

    static String contactName(Context c, String number) {
        try (Cursor q = lookup(c, number)) { return q != null && q.moveToFirst() && q.getString(1) != null ? q.getString(1) : ""; }
    }

    static String appsLine(Context c, String number) {
        boolean w = false, v = false;
        try (Cursor q = lookup(c, number)) {
            if (q == null || !q.moveToFirst()) return "";
            try (Cursor r = chatRows(c, q.getLong(0))) {
                while (r != null && r.moveToNext()) {
                    String k = kind(r.getString(1));
                    if (k == null || !rowKey(r.getString(2), r.getString(3)).equals(Phones.key(number))) continue;
                    if (k.equalsIgnoreCase("w")) w = true; else v = true;
                }
            }
        }
        return w && v ? "واتساب · فايبر" : w ? "واتساب" : v ? "فايبر" : "";
    }
}
