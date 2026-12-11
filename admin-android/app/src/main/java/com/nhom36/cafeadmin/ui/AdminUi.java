package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public final class AdminUi {
    private AdminUi() {}

    public static int dp(Context c, float value) {
        return (int) (value * c.getResources().getDisplayMetrics().density + 0.5f);
    }

    public static LinearLayout page(Context c) {
        LinearLayout root = new LinearLayout(c);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(c, 18), dp(c, 16), dp(c, 18), dp(c, 24));
        root.setBackgroundColor(Color.rgb(247, 248, 250));
        return root;
    }

    public static TextView text(Context c, String value, int size, boolean bold, int color) {
        TextView t = new TextView(c);
        t.setText(value == null ? "" : value);
        t.setTextSize(size);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return t;
    }

    public static LinearLayout card(Context c) {
        LinearLayout card = new LinearLayout(c);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(c, 16), dp(c, 14), dp(c, 16), dp(c, 14));
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.WHITE);
        bg.setCornerRadius(dp(c, 14));
        bg.setStroke(dp(c, 1), Color.rgb(230, 233, 238));
        card.setBackground(bg);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.bottomMargin = dp(c, 10);
        card.setLayoutParams(p);
        return card;
    }

    public static Button button(Context c, String label) {
        Button b = new Button(c);
        b.setText(label);
        b.setAllCaps(false);
        return b;
    }

    public static void gap(Context c, LinearLayout parent, int heightDp) {
        View v = new View(c);
        parent.addView(v, new LinearLayout.LayoutParams(1, dp(c, heightDp)));
    }

    public static TextView heading(Context c, String value) {
        TextView t = text(c, value, 22, true, Color.rgb(35, 42, 52));
        t.setPadding(0, 0, 0, dp(c, 4));
        return t;
    }

    public static TextView muted(Context c, String value) {
        return text(c, value, 13, false, Color.rgb(105, 113, 125));
    }

    public static void center(TextView t) {
        t.setGravity(Gravity.CENTER);
    }
}
