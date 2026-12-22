package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.os.Bundle;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.nhom36.cafeadmin.MainActivity;
import com.nhom36.cafeadmin.api.AdminModels.TongQuan;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.Objects;
import retrofit2.Call;

/**
 * Tong quan: doanh thu hom nay so voi hom qua, don dang xu ly, ca dang mo, mon het hang,
 * ma dang ap dung, ban dang bat va tong thang nay. CHU_CHUOI chuyen "Ca chuoi" / chi nhanh dang chon.
 */
public class TongQuanFragment extends ScreenFragment {

    public static TongQuanFragment newInstance(Integer chiNhanhId) {
        return voiChiNhanh(new TongQuanFragment(), chiNhanhId);
    }

    private boolean caChuoi;
    private LinearLayout khung;
    private Call<TongQuan> dangTai;

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        caChuoi = laChuChuoi() && (chiNhanhId == null || (saved != null && saved.getBoolean("caChuoi")));
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle out) {
        super.onSaveInstanceState(out);
        out.putBoolean("caChuoi", caChuoi);
    }

    @Override
    public void onDestroyView() {
        khung = null;
        dangTai = null;
        super.onDestroyView();
    }


    @Override
    protected View buildContent(Context c) {
        ScrollView cuon = new ScrollView(c);
        khung = new LinearLayout(c);
        khung.setOrientation(LinearLayout.VERTICAL);
        khung.setPadding(AdminUi.dp(c, 12), AdminUi.dp(c, 10), AdminUi.dp(c, 12), AdminUi.dp(c, 24));
        cuon.addView(khung);
        return cuon;
    }

    @Override
    protected void load() {
        if (!laChuChuoi() && chiNhanhId == null) {
            showError("Chưa xác định được chi nhánh của quản lý.");
            return;
        }

        final Integer scope = caChuoi ? null : chiNhanhId;
        if (dangTai != null) dangTai.cancel();
        dangTai = run(ApiClient.service().tongQuan(scope), new Net<TongQuan>(this) {
            @Override protected void ok(TongQuan t) {
                dangTai = null;
                if (t == null || t.homNay == null || !Objects.equals(t.chiNhanhId, scope)) {
                    showError("Không xác minh được phạm vi dữ liệu tổng quan.");
                    return;
                }
                ve(t);
                showContent();
            }

            @Override protected void loi(ApiErrors.Err e) {
                dangTai = null;
                showError(e.message);
                if (e.http == 403 && laQuanLy() && getActivity() instanceof MainActivity) {
                    ((MainActivity) getActivity()).taiPhamVi();
                }
            }
        });
    }

    private static String chenh(long nay, long qua) {
        if (qua == 0) return nay == 0 ? "bằng hôm qua" : "hôm qua chưa có doanh thu";
        double pt = (nay - qua) * 100.0 / qua;
        return String.format(java.util.Locale.US, "%s%.0f%% so với hôm qua (%s)", pt >= 0 ? "+" : "", pt, Fmt.tien(qua));
    }

    private void o(Context c, LinearLayout hang, String nhan, String giaTri, int mau) {
        LinearLayout the = AdminUi.card(c);
        the.addView(AdminUi.muted(c, nhan));
        the.addView(AdminUi.text(c, giaTri, 20, true, mau));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        p.rightMargin = AdminUi.dp(c, 8);
        hang.addView(the, p);
    }

    private LinearLayout hang(Context c) {
        LinearLayout h = new LinearLayout(c);
        h.setOrientation(LinearLayout.HORIZONTAL);
        khung.addView(h, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return h;
    }

    private void ve(TongQuan t) {
        if (khung == null || !isAdded() || t == null || t.homNay == null) return;
        Context c = requireContext();
        khung.removeAllViews();

        LinearLayout dau = AdminUi.row(c);
        String pv = caChuoi ? "Cả chuỗi" : tenChiNhanh();
        dau.addView(AdminUi.text(c, pv, 18, true, AdminUi.TEXT), AdminUi.chiaDeu());
        if (laChuChuoi() && chiNhanhId != null) {
            Button doi = AdminUi.button(c, caChuoi ? "Xem chi nhánh đang chọn" : "Xem cả chuỗi", AdminUi.NUT_VIEN);
            doi.setOnClickListener(v -> {
                caChuoi = !caChuoi;
                taiLai();
            });
            dau.addView(doi);
        }
        khung.addView(dau);
        AdminUi.gap(c, khung, 8);

        LinearLayout dt = AdminUi.card(c);
        dt.addView(AdminUi.muted(c, "Doanh thu hôm nay"));
        dt.addView(AdminUi.text(c, Fmt.tien(t.homNay.doanhThu), 28, true, AdminUi.PRIMARY));
        long qua = t.homQua == null ? 0 : t.homQua.doanhThu;
        dt.addView(AdminUi.text(c, chenh(t.homNay.doanhThu, qua), 13, false,
                t.homNay.doanhThu >= qua ? AdminUi.OK : AdminUi.WARN));
        khung.addView(dt);

        LinearLayout h1 = hang(c);
        o(c, h1, "Số đơn", String.valueOf(t.homNay.soDon), AdminUi.TEXT);
        o(c, h1, "Giá trị TB/đơn", Fmt.tien(t.homNay.giaTriTb), AdminUi.TEXT);
        LinearLayout h2 = hang(c);
        o(c, h2, "Tiền mặt", Fmt.tien(t.homNay.tienMat), AdminUi.TEXT);
        o(c, h2, "Chuyển khoản", Fmt.tien(t.homNay.chuyenKhoan), AdminUi.TEXT);
        LinearLayout h3 = hang(c);
        long cho = t.dangXuLy == null ? 0 : t.dangXuLy.choPha;
        long pha = t.dangXuLy == null ? 0 : t.dangXuLy.dangPha;
        o(c, h3, "Đơn chờ pha", String.valueOf(cho), cho > 0 ? AdminUi.WARN : AdminUi.TEXT);
        o(c, h3, "Đang pha", String.valueOf(pha), pha > 0 ? AdminUi.INFO : AdminUi.TEXT);
        LinearLayout h4 = hang(c);
        o(c, h4, "Đơn đã hủy", String.valueOf(t.homNay.soDonHuy), t.homNay.soDonHuy > 0 ? AdminUi.ERROR : AdminUi.TEXT);
        o(c, h4, "Ca đang mở", String.valueOf(t.soCaDangMo), t.soCaDangMo > 0 ? AdminUi.OK : AdminUi.MUTED);
        LinearLayout h5 = hang(c);
        o(c, h5, "Món hết hàng", String.valueOf(t.soMonHetHang), t.soMonHetHang > 0 ? AdminUi.ERROR : AdminUi.TEXT);
        o(c, h5, "Mã đang áp dụng", String.valueOf(t.soMaDangApDung), AdminUi.TEXT);
        LinearLayout h6 = hang(c);
        o(c, h6, "Bàn đang bật", t.soBanDangDung + "/" + t.soBan, AdminUi.TEXT);
        o(c, h6, "Tháng này", t.thangNay == null ? "-" : Fmt.tien(t.thangNay.doanhThu), AdminUi.TEXT);
        if (t.thangNay != null) {
            TextView tn = AdminUi.muted(c, "Tháng này: " + t.thangNay.soDon + " đơn hoàn tất");
            tn.setPadding(0, AdminUi.dp(c, 4), 0, 0);
            khung.addView(tn);
        }

        AdminUi.gap(c, khung, 10);
        Button lamMoi = AdminUi.button(c, "Làm mới", AdminUi.NUT_VIEN);
        lamMoi.setOnClickListener(v -> taiLai());
        khung.addView(lamMoi);
    }
}
