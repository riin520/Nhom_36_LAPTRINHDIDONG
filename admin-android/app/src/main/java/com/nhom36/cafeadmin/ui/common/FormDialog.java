package com.nhom36.cafeadmin.ui.common;

import android.app.DatePickerDialog;
import android.content.Context;
import android.text.InputType;
import android.view.View;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import androidx.appcompat.app.AlertDialog;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.util.List;

/**
 * Hop thoai nhap lieu: them o nhap bang addXxx, bam nut OK thi goi onSubmit.
 * Hop thoai KHONG tu dong dong: ben goi tu kiem tra, bao loi (showError / loi tren o), goi API roi dismiss().
 * Trong luc cho server nen goi setBusy(true) de khoa nut, tranh gui hai lan.
 */
public final class FormDialog {

    public interface OnSubmit {
        void onSubmit(FormDialog dialog);
    }

    /** O chon ngay (hien dd/MM/yyyy, gia tri yyyy-MM-dd). */
    public static final class DateField {
        public final Button button;
        private String ymd;

        DateField(Button button) {
            this.button = button;
        }

        /** yyyy-MM-dd hoac null neu chua chon. */
        public String get() {
            return ymd;
        }

        public void set(String ymd) {
            this.ymd = ymd;
            button.setText(ymd == null ? "Chọn ngày" : Fmt.ngayThuan(ymd));
        }
    }

    private final Context ctx;
    private final String tieuDe;
    private final String nutOk;
    private final LinearLayout body;
    private final TextView loi;
    private AlertDialog dialog;

    public FormDialog(Context ctx, String tieuDe, String nutOk) {
        this.ctx = ctx;
        this.tieuDe = tieuDe;
        this.nutOk = nutOk;
        body = new LinearLayout(ctx);
        body.setOrientation(LinearLayout.VERTICAL);
        int pad = AdminUi.dp(ctx, 20);
        body.setPadding(pad, AdminUi.dp(ctx, 8), pad, 0);
        loi = AdminUi.text(ctx, "", 13, true, AdminUi.ERROR);
        loi.setVisibility(View.GONE);
        loi.setPadding(0, AdminUi.dp(ctx, 10), 0, 0);
    }

    public Context context() {
        return ctx;
    }

    private void nhan(String text) {
        if (text == null || text.isEmpty()) return;
        TextView t = AdminUi.muted(ctx, text);
        t.setPadding(0, AdminUi.dp(ctx, 12), 0, AdminUi.dp(ctx, 4));
        body.addView(t);
    }

    public EditText addText(String nhanO, String giaTriBanDau, int inputType, String hint) {
        nhan(nhanO);
        EditText e = AdminUi.input(ctx, hint, inputType);
        if (giaTriBanDau != null) e.setText(giaTriBanDau);
        body.addView(e, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return e;
    }

    public EditText addTextNhieuDong(String nhanO, String giaTriBanDau, String hint) {
        EditText e = addText(nhanO, giaTriBanDau,
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES,
                hint);
        e.setMinLines(2);
        e.setMaxLines(4);
        return e;
    }

    /** O nhap so tien (tu chen dau cham hang nghin). Doc gia tri bang Fmt.docTien(o.getText()). */
    public EditText addTien(String nhanO, Long giaTriBanDau, String hint) {
        EditText e = addText(nhanO, giaTriBanDau == null ? null : Fmt.so(giaTriBanDau),
                InputType.TYPE_CLASS_NUMBER, hint);
        MoneyWatcher.gan(e);
        return e;
    }

    public EditText addSo(String nhanO, String giaTriBanDau, String hint) {
        return addText(nhanO, giaTriBanDau, InputType.TYPE_CLASS_NUMBER, hint);
    }

    public Spinner addChon(String nhanO, List<String> muc, int chonBanDau) {
        nhan(nhanO);
        Spinner sp = new Spinner(ctx);
        ArrayAdapter<String> adapter = new ArrayAdapter<>(ctx, android.R.layout.simple_spinner_item, muc);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        sp.setAdapter(adapter);
        if (chonBanDau >= 0 && chonBanDau < muc.size()) sp.setSelection(chonBanDau);
        body.addView(sp, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return sp;
    }

    public CheckBox addCheck(String nhanO, boolean giaTriBanDau) {
        CheckBox cb = new CheckBox(ctx);
        cb.setText(nhanO);
        cb.setChecked(giaTriBanDau);
        cb.setTextColor(AdminUi.TEXT);
        body.addView(cb);
        return cb;
    }

    public DateField addNgay(String nhanO, String ymdBanDau) {
        nhan(nhanO);
        Button b = AdminUi.button(ctx, "Chọn ngày", AdminUi.NUT_VIEN);
        final DateField f = new DateField(b);
        f.set(ymdBanDau);
        b.setOnClickListener(v -> {
            int y;
            int m;
            int d;
            String hienTai = f.get() != null ? f.get() : Fmt.homNay();
            y = Integer.parseInt(hienTai.substring(0, 4));
            m = Integer.parseInt(hienTai.substring(5, 7)) - 1;
            d = Integer.parseInt(hienTai.substring(8, 10));
            new DatePickerDialog(ctx, (view, nam, thang, ngay) ->
                    f.set(String.format(java.util.Locale.US, "%04d-%02d-%02d", nam, thang + 1, ngay)),
                    y, m, d).show();
        });
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        body.addView(b, p);
        return f;
    }

    public void addGhiChu(String text) {
        TextView t = AdminUi.muted(ctx, text);
        t.setPadding(0, AdminUi.dp(ctx, 8), 0, 0);
        body.addView(t);
    }

    public void addView(View v) {
        body.addView(v);
    }

    public void show(OnSubmit onSubmit) {
        body.addView(loi);
        ScrollView cuon = new ScrollView(ctx);
        cuon.addView(body);
        dialog = new AlertDialog.Builder(ctx)
                .setTitle(tieuDe)
                .setView(cuon)
                .setPositiveButton(nutOk, null)
                .setNegativeButton("Hủy", null)
                .create();
        dialog.setCanceledOnTouchOutside(false);
        dialog.show();
        // Gan sau show() de bam OK khong tu dong dong hop thoai.
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            hienLoi(null);
            onSubmit.onSubmit(this);
        });
    }

    /** Hien loi chung o cuoi form; null/rong de an. */
    public void hienLoi(String msg) {
        if (msg == null || msg.isEmpty()) {
            loi.setVisibility(View.GONE);
        } else {
            loi.setText(msg);
            loi.setVisibility(View.VISIBLE);
        }
    }

    public void setBusy(boolean busy) {
        if (dialog == null) return;
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(!busy);
        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(!busy);
    }

    public void dismiss() {
        if (dialog != null && dialog.isShowing()) dialog.dismiss();
    }
}
