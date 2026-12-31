package dz.chkoun.caller;

import android.accessibilityservice.AccessibilityService;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;
import android.widget.TextView;

/** Reads the texts in Truecaller's windows during a call and shows our own card with the name. */
public class ScreenReader extends AccessibilityService {
    static final String TRUECALLER = "com.truecaller";
    static ScreenReader self;

    private final Handler main = new Handler(Looper.getMainLooper());
    private TextView card;
    private final Runnable poll = new Runnable() {
        @Override public void run() {
            if (CallSession.current() == null) return;
            readWindows();
            if (CallSession.current().ended) hideCard();
            main.postDelayed(this, 400);
        }
    };

    @Override protected void onServiceConnected() { self = this; if (CallSession.current() != null) start(); }
    @Override public void onDestroy() { stop(); if (self == this) self = null; super.onDestroy(); }
    @Override public void onInterrupt() { }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (CallSession.current() != null && TRUECALLER.contentEquals(e.getPackageName() == null ? "" : e.getPackageName())) readWindows();
    }

    void start() { main.removeCallbacks(poll); main.post(poll); }
    void stop() { main.removeCallbacks(poll); hideCard(); }

    private void readWindows() {
        for (AccessibilityWindowInfo w : getWindows()) {
            AccessibilityNodeInfo root = w.getRoot();
            if (root != null && TRUECALLER.contentEquals(root.getPackageName() == null ? "" : root.getPackageName())) read(root, 0);
        }
    }

    private void read(AccessibilityNodeInfo n, int depth) {
        if (n == null || depth > 40 || !n.isVisibleToUser() || n.isPassword()) return;
        CharSequence t = n.getText();
        boolean described = t == null || t.length() == 0;
        if (described) t = n.getContentDescription();
        if (t != null && t.length() > 0) {
            Rect r = new Rect();
            n.getBoundsInScreen(r);
            String id = n.getViewIdResourceName();
            CallSession.current().add(t.toString(), id == null ? "" : id.substring(id.indexOf('/') + 1),
                described ? 0 : r.height(), "window");
        }
        for (int i = 0; i < n.getChildCount(); i++) read(n.getChild(i), depth + 1);
    }

    void showCard(String name, String number, String apps) {
        String text = name + (number.isEmpty() ? "" : "\n\u200E" + Phones.pretty(number)) + (apps.isEmpty() ? "" : "\n" + apps);
        if (card != null) { card.setText(text); return; }
        float d = getResources().getDisplayMetrics().density;
        card = new TextView(this);
        card.setText(text);
        card.setTextColor(Color.WHITE);
        card.setTextSize(24);
        card.setGravity(Gravity.CENTER);
        card.setPadding((int) (20 * d), (int) (16 * d), (int) (20 * d), (int) (16 * d));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xFF0B6E4F);
        bg.setCornerRadius(20 * d);
        card.setBackground(bg);
        // Touches go through, so the card never blocks the answer and decline buttons.
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(
            getResources().getDisplayMetrics().widthPixels - (int) (32 * d), WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP;
        p.y = (int) (getResources().getDisplayMetrics().heightPixels * 0.6f);
        getSystemService(WindowManager.class).addView(card, p);
    }

    private void hideCard() {
        if (card != null) { getSystemService(WindowManager.class).removeView(card); card = null; }
    }
}
