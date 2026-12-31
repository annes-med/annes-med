package dz.chkoun.caller;

import java.util.List;
import java.util.Locale;

/** Picks the caller's name out of the texts Truecaller shows. Plain Java so it can be unit tested. */
final class NamePicker {
    static final class Item {
        final String text, id, via;
        final int height;
        Item(String text, String id, int height, String via) {
            this.text = clean(text); this.id = id == null ? "" : id; this.height = height; this.via = via;
        }
    }

    private static final String[] PHRASES = {
        "truecaller", "تروكولر", "incoming call", "missed call", "ongoing call", "appel entrant", "appel manqué",
        "appel en cours", "مكالمة", "identified by", "identifié par", "unknown", "inconnu", "مجهول", "غير معروف",
        "private number", "numéro masqué", "spam report", "signalements", "searching", "recherche", "جار البحث",
        "جارٍ البحث", "view profile", "voir le profil", "عرض الملف", "tap to", "appuyez", "premium", "upgrade",
        "calling from", "calls you", "last call", "dernier appel", "advertisement", "sponsored", "إعلان"
    };
    private static final String[] WORDS = {
        "spam", "block", "bloquer", "حظر", "message", "رسالة", "sms", "whatsapp", "واتساب", "viber", "call", "appeler",
        "appel", "اتصال", "save", "enregistrer", "حفظ", "close", "fermer", "إغلاق", "answer", "répondre", "رد", "decline",
        "refuser", "رفض", "reply", "more", "plus", "المزيد", "edit", "modifier", "تعديل", "comment", "comments", "mobile",
        "mobilis", "موبيليس", "djezzy", "جيزي", "ooredoo", "أوريدو", "algeria", "algérie", "algerie", "الجزائر", "alger",
        "algiers", "home", "work", "ad", "ok", "now", "verified", "business", "priority", "ringing", "sim 1", "sim 2"
    };

    static String clean(String s) {
        if (s == null) return "";
        return s.replaceAll("[\\u200B-\\u200F\\u202A-\\u202E\\u2066-\\u2069\\uFEFF]", "").replaceAll("\\s+", " ").trim();
    }

    static boolean canBeName(String t) {
        if (t.length() < 2 || t.length() > 60) return false;
        int letters = 0, digits = 0;
        for (int i = 0; i < t.length(); i++) {
            char c = t.charAt(i);
            if (Character.isLetter(c)) letters++; else if (Character.isDigit(c)) digits++;
        }
        if (letters < 2 || digits > letters) return false;
        String low = t.toLowerCase(Locale.ROOT);
        for (String p : PHRASES) if (low.contains(p)) return false;
        for (String w : WORDS) if (low.equals(w)) return false;
        // Places such as "Oran, Algeria" and carriers such as "Djezzy, Algérie" sit under the name.
        return !low.matches(".*[,،·•-]\\s*(algeria|algérie|algerie|الجزائر|dz)$");
    }

    static Item pick(List<Item> items) {
        Item best = null;
        int bestScore = Integer.MIN_VALUE;
        for (Item it : items) {
            if (!canBeName(it.text)) continue;
            String id = it.id.toLowerCase(Locale.ROOT);
            int score = Math.min(it.height, 200);
            if (id.contains("name") && !id.contains("app") && !id.contains("alt")) score += 1000;
            if (id.contains("ad_") || id.contains("button") || id.contains("tag") || id.contains("address")) score -= 500;
            if (it.via.equals("window")) score += 100;
            if (it.via.equals("after")) score -= 2000;
            if (score > bestScore) { bestScore = score; best = it; }
        }
        return best;
    }

    /** Hides the middle of phone numbers so a shared report does not expose them. */
    static String maskNumbers(String s) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("\\+?\\d[\\d \\-().]{6,}\\d").matcher(s);
        StringBuffer out = new StringBuffer();
        while (m.find()) {
            String d = m.group().replaceAll("[^+\\d]", "");
            m.appendReplacement(out, java.util.regex.Matcher.quoteReplacement(d.substring(0, 3) + "xxxxx"));
        }
        return m.appendTail(out).toString();
    }
}
