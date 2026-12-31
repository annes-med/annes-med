package dz.chkoun.caller;

import static org.junit.Assert.*;
import java.util.Arrays;
import org.junit.Test;

public class NamePickerTest {
    private static NamePicker.Item w(String t, String id, int h) { return new NamePicker.Item(t, id, h, "window"); }
    private static String pick(NamePicker.Item... i) { NamePicker.Item r = NamePicker.pick(Arrays.asList(i)); return r == null ? null : r.text; }

    @Test public void picksNameAmongLabels() {
        assertEquals("Karim Plombier", pick(w("Identified by Truecaller", "", 40), w("Karim Plombier", "", 70),
            w("+213 550 12 34 56", "", 40), w("Djezzy, Algeria", "", 40), w("Block", "", 90)));
    }
    @Test public void idBeatsSize() { assertEquals("كريم", pick(w("شي حاجة كبيرة", "", 190), w("كريم", "caller_name", 50))); }
    @Test public void nothingWhenOnlyLabels() { assertNull(pick(w("مكالمة واردة", "", 40), w("0550123456", "", 80), w("SPAM", "", 40))); }
    @Test public void companyWithCountryInName() { assertEquals("Algérie Télécom", pick(w("Algérie Télécom", "", 60))); }
    @Test public void directionMarksRemoved() { assertEquals("Amine B", pick(w("\u200FAmine  B\u200E", "", 60))); }
    @Test public void afterCallTextsComeLast() {
        assertEquals("Sara", pick(new NamePicker.Item("Big Promo", "name", 200, "after"), new NamePicker.Item("Sara", "android.title", 60, "notif")));
    }
    @Test public void numbersMasked() { assertEquals("a 055xxxxx b", NamePicker.maskNumbers("a 0550 12 34 56 b")); }
}
