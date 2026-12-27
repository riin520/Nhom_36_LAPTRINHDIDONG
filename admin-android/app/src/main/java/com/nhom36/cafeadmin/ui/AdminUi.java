package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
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
import com.nhom36.cafeadmin.R;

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
        card.setBackground(panel(c, Color.WHITE));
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
        styleBadge(t, mau);
        return t;
    }

    public static void styleBadge(TextView label, int color) {
        Context c = label.getContext();
        label.setTextColor(color);
        label.setPadding(dp(c, 10), dp(c, 3), dp(c, 10), dp(c, 3));
        label.setBackground(nen(c, soft(color), 0, 12));
    }

    public static GradientDrawable panel(Context c, int color) {
        return nen(c, color, LINE, 14);
    }

    private static int soft(int color) {
        return (color & 0x00FFFFFF) | 0x22000000;
    }

    public static final int NUT_CHINH = 0;
    public static final int NUT_NGUY_HIEM = 1;
    public static final int NUT_VIEN = 2;
    public static final int NUT_CANH_BAO = 3;
    public static final int NUT_TICH_CUC = 4;
    private static final int BORDER = Color.rgb(205, 210, 218);

    public static Button button(Context c, String label, int kieu) {
        Button button = new Button(c);
        button.setText(label);
        styleButton(button, kieu);
        return button;
    }

    public static void styleButton(Button b, int kieu) {
        Context c = b.getContext();
        b.setAllCaps(false);
        b.setTextSize(13);
        b.setMinHeight(dp(c, 48));
        b.setMinimumHeight(dp(c, 48));
        b.setMinWidth(0);
        b.setMinimumWidth(0);
        b.setPadding(dp(c, 10), dp(c, 8), dp(c, 10), dp(c, 8));
        int fill = Color.WHITE;
        int text = TEXT;
        int stroke = BORDER;
        if (kieu == NUT_CHINH || kieu == NUT_NGUY_HIEM) {
            fill = kieu == NUT_CHINH ? c.getColor(R.color.colorPrimaryDark) : ERROR;
            text = Color.WHITE;
            stroke = 0;
        } else if (kieu == NUT_CANH_BAO || kieu == NUT_TICH_CUC) {
            text = kieu == NUT_CANH_BAO ? ERROR : OK;
            fill = soft(text);
            stroke = 0;
        }
        int[] disabled = {-android.R.attr.state_enabled};
        StateListDrawable background = new StateListDrawable();
        background.addState(disabled, nen(c, BG, LINE, 10));
        background.addState(new int[0], nen(c, fill, stroke, 10));
        b.setTextColor(new ColorStateList(new int[][]{disabled, new int[0]}, new int[]{MUTED, text}));
        b.setBackgroundTintList(null);
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(soft(text)), background,
                nen(c, Color.WHITE, 0, 10)));
    }

    public static void styleChip(TextView chip, boolean selected) {
        Context c = chip.getContext();
        int fill = selected ? c.getColor(R.color.colorPrimaryDark) : Color.WHITE;
        int text = selected ? Color.WHITE : TEXT;
        chip.setMinHeight(dp(c, 48));
        chip.setGravity(Gravity.CENTER);
        chip.setSelected(selected);
        chip.setTextColor(text);
        chip.setBackground(new RippleDrawable(ColorStateList.valueOf(soft(text)),
                nen(c, fill, selected ? fill : BORDER, 18), null));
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
        e.setBackgroundResource(R.drawable.admin_input_background);
        return e;
    }

    public static void toast(Context c, String msg) {
        if (c != null) Toast.makeText(c, msg, Toast.LENGTH_LONG).show();
    }

    /** Hoi xac nhan truoc khi lam thao tac nhay cam. */
    public static void confirm(Context c, String title, String message, String okLabel,
                               boolean nguyHiem, Runnable onOk) {
        dialog(c, nguyHiem)
                .setTitle(title)
                .setMessage(message)
                .setNegativeButton("Hủy", null)
                .setPositiveButton(okLabel, (dlg, which) -> onOk.run())
                .show();
    }

    /** Hop thong tin chi co nut Dong. */
    public static AlertDialog.Builder dialog(Context c, boolean danger) {
        return danger ? new AlertDialog.Builder(c, R.style.ThemeOverlay_CafeAdmin_Alert_Danger)
                : new AlertDialog.Builder(c);
    }

    public static void info(Context c, String title, View body) {
        new AlertDialog.Builder(c).setTitle(title).setView(body).setNegativeButton("Đóng", null).show();
    }
}
