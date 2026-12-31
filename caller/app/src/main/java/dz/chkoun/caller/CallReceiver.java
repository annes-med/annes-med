package dz.chkoun.caller;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.telephony.TelephonyManager;

public class CallReceiver extends BroadcastReceiver {
    @SuppressWarnings("deprecation")
    @Override public void onReceive(Context c, Intent i) {
        if (!TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(i.getAction())) return;
        CallSession.onState(c, i.getStringExtra(TelephonyManager.EXTRA_STATE),
            i.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER));
    }
}
