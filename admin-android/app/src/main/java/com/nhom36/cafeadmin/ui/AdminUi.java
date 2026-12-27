package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.StateListDrawable;
import android.view.Gravity;
import android.view.View;
import android.text.InputType;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AlertDialog;

public final class AdminUi {
    private AdminUi() {}

    // Bang mau dung chung cho cac man hinh quan tri.
    public static final int PRIMARY = Color.rgb(184, 148, 74);
    public static final int TEXT = Color.rgb(35, 42, 52);
    public static final int MUTED = Color.rgb(105, 113, 125);
    public static final int OK = Color.rgb(46, 125, 50);
    public static final int WARN = Color.rgb(180, 83, 9);
    public static final int ERROR = Color.rgb(198, 40, 40);
    public static final int INFO = Color.rgb(21, 101, 192);
    public static final int BG = Color.rgb(247, 248, 250);
    public static final int LINE = Color.rgb(230, 233, 238);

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

    // ------------------------------------------------------------------ Cac thanh phan dung chung

    private static GradientDrawable nen(Context c, int mau, int vienMau, float bk) {
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(mau);
        bg.setCornerRadius(dp(c, bk));
        if (vienMau != 0) bg.setStroke(dp(c, 1), vienMau);
        return bg;
    }

    /** Nhan trang thai dang vien nho, vi du "Dang pha". */
    public static TextView badge(Context c, String text, int mau) {
        TextView t = text(c, text, 12, true, mau);
        t.setPadding(dp(c, 10), dp(c, 3), dp(c, 10), dp(c, 3));
        t.setBackground(nen(c, (mau & 0x00FFFFFF) | 0x22000000, 0, 12));
        return t;
    }

    public static final int NUT_CHINH = 0;
    public static final int NUT_NGUY_HIEM = 1;
    public static final int NUT_VIEN = 2;

    /** Nut nho gon kieu: NUT_CHINH (nen vang), NUT_NGUY_HIEM (nen do), NUT_VIEN (vien xam). */
    public static Button button(Context c, String label, int kieu) {
        Button b = new Button(c);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(13);
        b.setMinHeight(dp(c, 48));
        b.setMinimumHeight(dp(c, 48));
        b.setMinWidth(0);
        b.setMinimumWidth(0);
        b.setPadding(dp(c, 14), dp(c, 8), dp(c, 14), dp(c, 8));
        int fill = kieu == NUT_VIEN ? Color.WHITE : kieu == NUT_NGUY_HIEM ? ERROR : PRIMARY;
        int text = kieu == NUT_VIEN ? TEXT : Color.WHITE;
        int stroke = kieu == NUT_VIEN ? Color.rgb(205, 210, 218) : 0;
        int[] disabled = {-android.R.attr.state_enabled};
        StateListDrawable background = new StateListDrawable();
        background.addState(disabled, nen(c, BG, LINE, 10));
        background.addState(new int[0], nen(c, fill, stroke, 10));
        b.setTextColor(new ColorStateList(new int[][]{disabled, new int[0]}, new int[]{MUTED, text}));
        b.setBackground(background);
        return b;
    }

    /** Hang ngang (tu xuong dong khong can). */
    public static LinearLayout row(Context c) {
        LinearLayout r = new LinearLayout(c);
        r.setOrientation(LinearLayout.HORIZONTAL);
        r.setGravity(Gravity.CENTER_VERTICAL);
        return r;
    }

    /** LayoutParams chiem phan con lai cua hang ngang. */
    public static LinearLayout.LayoutParams chiaDeu() {
        return new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
    }

    public static LinearLayout.LayoutParams lechTrai(Context c, int dpValue) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        p.leftMargin = dp(c, dpValue);
        return p;
    }

    public static View duong(Context c) {
        View v = new View(c);
        v.setBackgroundColor(LINE);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(c, 1));
        p.topMargin = dp(c, 8);
        p.bottomMargin = dp(c, 8);
        v.setLayoutParams(p);
        return v;
    }

    /** O nhap lieu co vien bo goc. */
    public static EditText input(Context c, String hint, int inputType) {
        EditText e = new EditText(c);
        e.setHint(hint);
        e.setInputType(inputType);
        e.setSingleLine((inputType & InputType.TYPE_TEXT_FLAG_MULTI_LINE) == 0);
        e.setTextSize(15);
        e.setMinHeight(dp(c, 48));
        e.setTextColor(TEXT);
        e.setPadding(dp(c, 12), dp(c, 10), dp(c, 12), dp(c, 10));
        e.setBackground(nen(c, Color.WHITE, Color.rgb(205, 210, 218), 10));
        return e;
    }

    public static void toast(Context c, String msg) {
        if (c != null) Toast.makeText(c, msg, Toast.LENGTH_LONG).show();
    }

    /** Hoi xac nhan truoc khi lam thao tac nhay cam. */
    public static void confirm(Context c, String title, String message, String okLabel,
                               boolean nguyHiem, Runnable onOk) {
        AlertDialog d = new AlertDialog.Builder(c)
                .setTitle(title)
                .setMessage(message)
                .setNegativeButton("Hủy", null)
                .setPositiveButton(okLabel, (dlg, which) -> onOk.run())
                .create();
        d.show();
        if (nguyHiem) d.getButton(AlertDialog.BUTTON_POSITIVE).setTextColor(ERROR);
    }

    /** Hop thong tin chi co nut Dong. */
    public static void info(Context c, String title, View body) {
        new AlertDialog.Builder(c).setTitle(title).setView(body).setPositiveButton("Đóng", null).show();
    }
}
