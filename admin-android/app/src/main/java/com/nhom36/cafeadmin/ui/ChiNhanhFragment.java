package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.AdminModels.ChiNhanh;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.BranchRepo;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.List;

/**
 * Quan ly chi nhanh (chi CHU_CHUOI): xem va sua ten, dia chi, quan, so dien thoai, gio mo/dong cua,
 * tam ngung / hoat dong lai. Khong them / xoa chi nhanh vi API khong ho tro.
 */
public class ChiNhanhFragment extends ScreenFragment {

    public static ChiNhanhFragment newInstance() {
        return voiChiNhanh(new ChiNhanhFragment(), null);
    }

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
        if (!laChuChuoi()) {
            showError("Chỉ chủ chuỗi mới quản lý được chi nhánh.");
            return;
        }
        run(ApiClient.service().chiNhanhList(), new Net<List<ChiNhanh>>(this) {
            @Override protected void ok(List<ChiNhanh> b) {
                BranchRepo.set(b);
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
            AdminUi.gap(c, the, 8);
            Button sua = AdminUi.button(c, "Sửa thông tin", AdminUi.NUT_VIEN);
            sua.setOnClickListener(v -> hoiSua(cn));
            the.addView(sua);
            ds.addView(the);
        }
    }

    private static boolean gioHopLe(String s) {
        return s.matches("([01][0-9]|2[0-3]):[0-5][0-9]");
    }

    private void hoiSua(final ChiNhanh cn) {
        final FormDialog f = new FormDialog(requireContext(), "Sửa " + cn.ten, "Lưu");
        final EditText ten = f.addText("Tên chi nhánh", cn.ten, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "");
        final EditText diaChi = f.addText("Địa chỉ", cn.diaChi, InputType.TYPE_CLASS_TEXT, "");
        final EditText quan = f.addText("Quận / huyện", cn.quan, InputType.TYPE_CLASS_TEXT, "");
        final EditText sdt = f.addText("Số điện thoại (không bắt buộc)", cn.sdt == null ? "" : cn.sdt, InputType.TYPE_CLASS_PHONE, "");
        final EditText gioMo = f.addText("Giờ mở cửa (HH:MM)", cn.gioMo, InputType.TYPE_CLASS_DATETIME | InputType.TYPE_DATETIME_VARIATION_TIME, "07:00");
        final EditText gioDong = f.addText("Giờ đóng cửa (HH:MM)", cn.gioDong, InputType.TYPE_CLASS_DATETIME | InputType.TYPE_DATETIME_VARIATION_TIME, "22:00");
        final CheckBox hoatDong = f.addCheck("Đang hoạt động", cn.dangHoatDong);
        f.addGhiChu("Muốn tạm ngưng chi nhánh thì phải chốt hết ca đang mở trước.");
        f.show(dlg -> {
            String t = ten.getText().toString().trim();
            String dc = diaChi.getText().toString().trim();
            String q = quan.getText().toString().trim();
            String so = sdt.getText().toString().trim();
            String mo = gioMo.getText().toString().trim();
            String dong = gioDong.getText().toString().trim();
            if (t.isEmpty() || t.length() > 100) {
                ten.setError("Tên từ 1 đến 100 ký tự");
                return;
            }
            if (dc.isEmpty() || dc.length() > 255) {
                diaChi.setError("Địa chỉ từ 1 đến 255 ký tự");
                return;
            }
            if (q.isEmpty() || q.length() > 50) {
                quan.setError("Quận từ 1 đến 50 ký tự");
                return;
            }
            if (!so.isEmpty() && !so.matches("0[0-9]{9,10}")) {
                sdt.setError("Số điện thoại gồm 10-11 chữ số, bắt đầu bằng 0");
                return;
            }
            if (!gioHopLe(mo)) {
                gioMo.setError("Nhập dạng HH:MM, ví dụ 07:00");
                return;
            }
            if (!gioHopLe(dong)) {
                gioDong.setError("Nhập dạng HH:MM, ví dụ 22:00");
                return;
            }
            if (dong.compareTo(mo) <= 0) {
                dlg.hienLoi("Giờ đóng cửa phải sau giờ mở cửa.");
                return;
            }
            AdminModels.ChiNhanhRequest rq = new AdminModels.ChiNhanhRequest();
            rq.ten = t;
            rq.diaChi = dc;
            rq.quan = q;
            rq.sdt = so.isEmpty() ? null : so;
            rq.gioMo = mo;
            rq.gioDong = dong;
            rq.dangHoatDong = hoatDong.isChecked();
            dlg.setBusy(true);
            run(ApiClient.service().chiNhanhUpdate(cn.id, rq), new Net<ChiNhanh>(this) {
                @Override protected void ok(ChiNhanh r) {
                    dlg.dismiss();
                    toast("Đã lưu " + r.ten);
                    taiLai();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.setBusy(false);
                    dlg.hienLoi(e.message);
                }
            });
        });
    }
}
