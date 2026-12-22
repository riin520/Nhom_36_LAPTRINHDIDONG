package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import com.nhom36.cafeadmin.MainActivity;
import com.nhom36.cafeadmin.api.AdminModels.CapNhatChiNhanhRequest;
import com.nhom36.cafeadmin.api.AdminModels.ChiNhanh;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.List;

/** Danh sách chi nhánh theo phạm vi và chỉnh sửa thông tin dành cho chủ chuỗi. */
public class ChiNhanhFragment extends ScreenFragment {

    public static ChiNhanhFragment newInstance() {
        return voiChiNhanh(new ChiNhanhFragment(), null);
    }

    private static final String GIO = "(?:[01]\\d|2[0-3]):[0-5]\\d(?::[0-5]\\d)?";
    private LinearLayout ds;

    @Override
    public void onDestroyView() {
        ds = null;
        super.onDestroyView();
    }

    @Override
    protected View buildContent(Context c) {
        ScrollView cuon = new ScrollView(c);
        ds = new LinearLayout(c);
        ds.setOrientation(LinearLayout.VERTICAL);
        ds.setPadding(AdminUi.dp(c, 12), AdminUi.dp(c, 10), AdminUi.dp(c, 12), AdminUi.dp(c, 24));
        cuon.addView(ds);
        return cuon;
    }

    @Override
    protected void load() {
        run(ApiClient.service().chiNhanhList(), new Net<List<ChiNhanh>>(this) {
            @Override protected void ok(List<ChiNhanh> b) {
                showContent();
                ve(b);
            }
            @Override protected void loi(ApiErrors.Err e) {
                showError(e.message);
            }
        });
    }

    private void ve(List<ChiNhanh> dsCn) {
        if (ds == null || !isAdded()) return;
        Context c = requireContext();
        ds.removeAllViews();
        ds.addView(AdminUi.text(c, "Có " + (dsCn == null ? 0 : dsCn.size()) + " chi nhánh", 15, true, AdminUi.TEXT));
        AdminUi.gap(c, ds, 6);
        if (dsCn == null) return;
        for (final ChiNhanh cn : dsCn) {
            LinearLayout the = AdminUi.card(c);
            LinearLayout h = AdminUi.row(c);
            h.addView(AdminUi.text(c, cn.ten, 17, true, AdminUi.TEXT), AdminUi.chiaDeu());
            h.addView(AdminUi.badge(c, cn.dangHoatDong ? "Đang hoạt động" : "Tạm ngưng",
                    cn.dangHoatDong ? AdminUi.OK : AdminUi.WARN));
            the.addView(h);
            the.addView(AdminUi.muted(c, cn.diaChi + (cn.quan == null || cn.quan.isEmpty() ? "" : ", " + cn.quan)));
            the.addView(AdminUi.muted(c, "SĐT: " + (cn.sdt == null || cn.sdt.isEmpty() ? "chưa có" : cn.sdt)
                    + "  •  Giờ mở cửa " + cn.gioMo + " - " + cn.gioDong));
            if (laChuChuoi()) {
                Button sua = AdminUi.button(c, "Sửa chi nhánh", AdminUi.NUT_VIEN);
                sua.setOnClickListener(v -> hoiSua(cn));
                the.addView(sua);
            }
            ds.addView(the);
        }
        String pending = pendingForm();
        if (laChuChuoi() && pending != null) {
            for (ChiNhanh cn : dsCn) {
                if (pending.equals("edit-branch:" + cn.id)) {
                    hoiSua(cn);
                    break;
                }
            }
        }
    }

    private void hoiSua(ChiNhanh cn) {
        if (!laChuChuoi() || !isCurrentScreen()) return;
        FormDialog form = new FormDialog(requireContext(), "Sửa chi nhánh", "Lưu");
        EditText ten = form.addText("Tên", cn.ten, InputType.TYPE_CLASS_TEXT, null);
        EditText diaChi = form.addText("Địa chỉ", cn.diaChi, InputType.TYPE_CLASS_TEXT, null);
        EditText quan = form.addText("Quận", cn.quan, InputType.TYPE_CLASS_TEXT, null);
        EditText sdt = form.addText("Số điện thoại (tùy chọn)", cn.sdt, InputType.TYPE_CLASS_PHONE, null);
        EditText mo = form.addText("Giờ mở", cn.gioMo, InputType.TYPE_CLASS_DATETIME, "07:00");
        EditText dong = form.addText("Giờ đóng", cn.gioDong, InputType.TYPE_CLASS_DATETIME, "22:00");
        CheckBox hoatDong = form.addCheck("Đang hoạt động", cn.dangHoatDong);
        form.addGhiChu("Cần chốt ca đang mở trước khi tạm ngưng chi nhánh.");

        showDraftForm("edit-branch:" + cn.id, form, dlg -> {
            String tenMoi = docChuoi(ten, 100);
            String diaChiMoi = docChuoi(diaChi, 255);
            String quanMoi = docChuoi(quan, 50);
            if (tenMoi == null || diaChiMoi == null || quanMoi == null) return;

            String so = sdt.getText().toString().trim();
            if (!so.isEmpty() && !so.matches("0[0-9]{9,10}")) {
                sdt.setError("Số điện thoại phải có 10 hoặc 11 chữ số, bắt đầu bằng 0");
                return;
            }
            String gioMo = docGio(mo);
            String gioDong = docGio(dong);
            if (gioMo == null || gioDong == null) return;
            if (gioDong.compareTo(gioMo) <= 0) {
                dong.setError("Giờ đóng phải sau giờ mở");
                return;
            }

            Boolean trangThai = hoatDong.isChecked() == cn.dangHoatDong ? null : hoatDong.isChecked();
            CapNhatChiNhanhRequest body = new CapNhatChiNhanhRequest(
                    tenMoi, diaChiMoi, quanMoi, so.isEmpty() ? null : so, gioMo, gioDong, trangThai);
            dlg.setBusy(true);
            run(ApiClient.service().chiNhanhUpdate(cn.id, body), new Net<ChiNhanh>(this) {
                @Override protected void ok(ChiNhanh updated) {
                    dlg.dismiss();
                    toast("Đã lưu chi nhánh");
                    taiLaiChiNhanh();
                }

                @Override protected void loi(ApiErrors.Err e) {
                    dlg.mutationError(e, ChiNhanhFragment.this::taiLaiChiNhanh);
                }
            });
        });
    }

    private static String docChuoi(EditText input, int toiDa) {
        String value = input.getText().toString().trim();
        if (value.isEmpty() || value.codePointCount(0, value.length()) > toiDa) {
            input.setError("Nhập từ 1 đến " + toiDa + " ký tự");
            return null;
        }
        return value;
    }

    private static String docGio(EditText input) {
        String value = input.getText().toString().trim();
        if (!value.matches(GIO)) {
            input.setError("Nhập giờ theo dạng HH:MM hoặc HH:MM:SS");
            return null;
        }
        return value.length() == 5 ? value + ":00" : value;
    }

    private void taiLaiChiNhanh() {
        if (getActivity() instanceof MainActivity) {
            ((MainActivity) getActivity()).lamMoiThongTinChiNhanh();
        }
        taiLai();
    }
}
