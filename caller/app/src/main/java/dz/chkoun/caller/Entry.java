package dz.chkoun.caller;

import android.net.Uri;

/** One row on screen: a person with one number. */
final class Entry {
    String name = "", number = "", key = "";
    boolean saved;          // in the phone's contacts
    long contactId;
    int type, count = 1;    // call log only
    long time;
    Uri whatsapp, whatsappCall, viber, viberCall; // set only when the account is known to exist
    String whatsappMime, whatsappCallMime, viberMime, viberCallMime;

    String title() { return name.isEmpty() ? "\u200E" + Phones.pretty(number) : name; }
}
