package dz.chkoun.caller;

/** Phone number helpers. Numbers without a country code are taken as Algerian. */
final class Phones {
    static String digits(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; s != null && i < s.length(); i++) {
            int v = Character.digit(s.charAt(i), 10);
            if (v >= 0) b.append(v);
        }
        return b.toString();
    }

    /** International form without "+": 213550123456. */
    static String intl(String s) {
        String d = digits(s);
        if (s != null && s.trim().startsWith("+")) return d;
        if (d.startsWith("00")) return d.substring(2);
        if (d.startsWith("0") && (d.length() == 10 || d.length() == 9)) return "213" + d.substring(1);
        return d;
    }

    /** Same key for 0550123456, +213550123456 and 00213550123456. */
    static String key(String s) { return intl(s); }

    /** Emergency and service numbers have no chat account. */
    static boolean canChat(String s) { return intl(s).length() >= 10; }

    static String carrier(String s) {
        String k = intl(s);
        if (!k.startsWith("213") || k.length() < 11) return "";
        if (k.length() == 12) switch (k.charAt(3)) {
            case '5': return "أوريدو";
            case '6': return "موبيليس";
            case '7': return "جيزي";
        }
        return "ثابت";
    }

    static String pretty(String s) {
        String k = intl(s);
        if (k.startsWith("213") && k.length() == 12)
            return "0" + k.substring(3, 6) + " " + k.substring(6, 8) + " " + k.substring(8, 10) + " " + k.substring(10);
        return s == null ? "" : s;
    }
}
