package com.nhom36.cafeadmin.ui.common;

import android.app.DatePickerDialog;
import android.content.Context;
import android.text.InputType;
import android.text.method.DigitsKeyListener;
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
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.ui.AdminUi;
import com.nhom36.cafeadmin.api.AdminModels;
import java.util.List;
import java.util.ArrayList;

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

    /** Lựa chọn giữ theo ID để thứ tự hoặc thành phần danh sách có thể đổi khi tạo lại form. */
    public static final class IdChoice {
        private final Spinner spinner;
        private final List<Integer> ids;

        private IdChoice(Spinner spinner, List<Integer> ids) {
            this.spinner = spinner;
            this.ids = new ArrayList<>(ids);
        }

        public Integer get() {
            int position = spinner.getSelectedItemPosition();
            return position < 0 ? null : ids.get(position);
        }

        private boolean restore(String value) {
            int position = ids.indexOf(value == null ? null : Integer.valueOf(value));
            spinner.setSelection(position < 0 ? 0 : position);
            return position >= 0;
        }
    }

    private final Context ctx;
    private final String tieuDe;
    private final String nutOk;
    private final boolean danger;
    private final LinearLayout body;
    private final TextView loi;
    private AlertDialog dialog;
    private boolean busy;
    private boolean needsReadback;
    private boolean missingChoice;
    private final List<Object> fields = new ArrayList<>();

    public FormDialog(Context ctx, String tieuDe, String nutOk) {
        this(ctx, tieuDe, nutOk, false);
    }

    public FormDialog(Context ctx, String tieuDe, String nutOk, boolean danger) {
        this.ctx = ctx;
        this.danger = danger;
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
        fields.add(e);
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
        e.setKeyListener(DigitsKeyListener.getInstance("0123456789. -"));
        MoneyWatcher.gan(e);
        return e;
    }

    public EditText addSo(String nhanO, String giaTriBanDau, String hint) {
        return addText(nhanO, giaTriBanDau, InputType.TYPE_CLASS_NUMBER, hint);
    }

    public Spinner addChon(String nhanO, List<String> muc, int chonBanDau) {
        nhan(nhanO);
        Spinner sp = new Spinner(ctx);
        sp.setBackgroundResource(R.drawable.admin_dropdown_background);
        sp.setMinimumHeight(AdminUi.dp(ctx, 48));
        sp.setPaddingRelative(AdminUi.dp(ctx, 10), 0, AdminUi.dp(ctx, 38), 0);
        ArrayAdapter<String> adapter = new ArrayAdapter<>(ctx, android.R.layout.simple_spinner_item, muc);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        sp.setAdapter(adapter);
        if (chonBanDau >= 0 && chonBanDau < muc.size()) sp.setSelection(chonBanDau);
        body.addView(sp, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        fields.add(sp);
        return sp;
    }

    public IdChoice addIdChoice(String label, List<String> labels, List<Integer> ids) {
        Spinner spinner = addChon(label, labels, 0);
        IdChoice field = new IdChoice(spinner, ids);
        fields.set(fields.size() - 1, field);
        return field;
    }

    public BranchScopePicker addBranchScope(List<AdminModels.ChiNhanh> branches,
                                            boolean all, List<Integer> ids) {
        nhan("Phạm vi áp dụng");
        BranchScopePicker picker = new BranchScopePicker(ctx, branches, all, ids);
        body.addView(picker);
        fields.add(picker);
        return picker;
    }

    public CheckBox addCheck(String nhanO, boolean giaTriBanDau) {
        CheckBox cb = new CheckBox(ctx);
        cb.setText(nhanO);
        cb.setChecked(giaTriBanDau);
        cb.setTextColor(AdminUi.TEXT);
        body.addView(cb);
        fields.add(cb);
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
        fields.add(f);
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
        dialog = AdminUi.dialog(ctx, danger)
                .setTitle(tieuDe)
                .setView(cuon)
                .setPositiveButton(nutOk, null)
                .setNegativeButton("Hủy", null)
                .create();
        dialog.setCanceledOnTouchOutside(false);
        dialog.show();
        if (missingChoice) hienLoi("Lựa chọn trước không còn khả dụng. Hãy kiểm tra lại biểu mẫu.");
        // Gan sau show() de bam OK khong tu dong dong hop thoai.
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            if (busy || needsReadback) return;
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
        this.busy = busy;
        if (dialog == null) return;
        dialog.setCancelable(!busy);
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(!busy);
        dialog.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(!busy);
    }

    public void mutationError(ApiErrors.Err error, Runnable refresh) {
        setBusy(false);
        if (error.http == 0 || error.http >= 500) {
            requireReadback();
            refresh.run();
        } else {
            hienLoi(error.message);
        }
    }

    List<String> capture() {
        List<String> values = new ArrayList<>();
        for (Object field : fields) {
            if (field instanceof EditText) values.add(((EditText) field).getText().toString());
            else if (field instanceof IdChoice) {
                Integer id = ((IdChoice) field).get();
                values.add(id == null ? null : id.toString());
            } else if (field instanceof BranchScopePicker) values.add(((BranchScopePicker) field).capture());
            else if (field instanceof Spinner) values.add(String.valueOf(((Spinner) field).getSelectedItemPosition()));
            else if (field instanceof CheckBox) values.add(String.valueOf(((CheckBox) field).isChecked()));
            else values.add(((DateField) field).get());
        }
        return values;
    }

    void restore(List<String> values) {
        if (fields.size() != values.size()) return;
        for (int i = 0; i < fields.size(); i++) {
            Object field = fields.get(i);
            String value = values.get(i);
            if (field instanceof EditText) ((EditText) field).setText(value);
            else if (field instanceof IdChoice) {
                if (!((IdChoice) field).restore(value)) missingChoice = true;
            } else if (field instanceof BranchScopePicker) {
                BranchScopePicker picker = (BranchScopePicker) field;
                picker.restore(value);
                if (!picker.valid()) missingChoice = true;
            } else if (field instanceof Spinner) {
                Spinner spinner = (Spinner) field;
                int position = Integer.parseInt(value);
                if (position >= 0 && position < spinner.getCount()) spinner.setSelection(position);
            } else if (field instanceof CheckBox) ((CheckBox) field).setChecked(Boolean.parseBoolean(value));
            else ((DateField) field).set(value);
        }
    }

    public boolean isBusy() { return busy || needsReadback; }

    void requireReadback() {
        needsReadback = true;
        hienLoi("Yêu cầu trước có thể đã đến máy chủ. Đóng biểu mẫu và kiểm tra danh sách trước khi thử lại.");
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
    }

    void onDismiss(Runnable callback) {
        dialog.setOnDismissListener(callback == null ? null : dismissed -> callback.run());
    }

    public void dismiss() {
        if (dialog != null && dialog.isShowing()) dialog.dismiss();
    }
}
