package dz.chkoun.caller;

import static org.junit.Assert.*;
import org.junit.Test;

public class PhonesTest {
    @Test public void sameKeyForEveryForm() {
        for (String s : new String[] {"0550 12 34 56", "+213550123456", "00213 550-12-34-56", "213550123456", "٠٥٥٠١٢٣٤٥٦"})
            assertEquals("213550123456", Phones.key(s));
    }
    @Test public void foreignAndShort() {
        assertEquals("33612345678", Phones.key("+33 6 12 34 56 78"));
        assertEquals("1548", Phones.key("1548"));
        assertFalse(Phones.canChat("1548"));
        assertEquals("", Phones.carrier("+33612345678"));
    }
    @Test public void carriers() {
        assertEquals("موبيليس", Phones.carrier("0661123456"));
        assertEquals("ثابت", Phones.carrier("023456789"));
        assertEquals("0550 12 34 56", Phones.pretty("+213550123456"));
    }
    @Test public void chatRows() {
        assertEquals("w", Book.kind("vnd.android.cursor.item/vnd.com.whatsapp.profile"));
        assertEquals("W", Book.kind("vnd.android.cursor.item/vnd.com.whatsapp.voip.call"));
        assertNull(Book.kind("vnd.android.cursor.item/vnd.com.whatsapp.video.call"));
        assertEquals("v", Book.kind("vnd.android.cursor.item/vnd.com.viber.voip.viber_number_message"));
        assertNull(Book.kind("vnd.android.cursor.item/vnd.com.viber.voip.viber_out_call_none_viber"));
        assertEquals("213550123456", Book.rowKey("213550123456@s.whatsapp.net", null));
        assertEquals("213550123456", Book.rowKey("99887766554433@lid", "Message +213 550 12 34 56"));
        assertEquals("213550123456", Book.rowKey("+213550123456", null));
    }
}
