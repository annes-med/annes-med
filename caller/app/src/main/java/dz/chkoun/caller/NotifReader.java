package dz.chkoun.caller;

import android.app.Notification;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

/** Reads Truecaller's own notifications, only while a call is in progress or has just ended. */
public class NotifReader extends NotificationListenerService {
    @Override public void onNotificationPosted(StatusBarNotification n) {
        CallSession s = CallSession.current();
        if (s == null || !ScreenReader.TRUECALLER.equals(n.getPackageName()) || n.getPostTime() < s.start - 2000) return;
        Bundle b = n.getNotification().extras;
        for (String k : new String[] {Notification.EXTRA_TITLE, Notification.EXTRA_TEXT, Notification.EXTRA_BIG_TEXT, Notification.EXTRA_SUB_TEXT}) {
            CharSequence t = b.getCharSequence(k);
            if (t != null) s.add(t.toString(), k, k.equals(Notification.EXTRA_TITLE) ? 60 : 20, "notif");
        }
    }
}
