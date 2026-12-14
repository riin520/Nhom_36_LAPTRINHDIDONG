package com.nhom36.cafeadmin.ui.khuyenmai;

import android.content.Context;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.AdminModels.MaGiamGia;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.AdminUi;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.BranchRepo;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

/**
 * Khuyen mai (ma giam gia): xem / them / sua / bat-tat / xoa.
 * Chi CHU_CHUOI duoc sua; QUAN_LY chi xem cac ma ap dung cho chi nhanh minh.
 */
public class KhuyenMaiFragment extends ScreenFragment {

    private static final String[] LOC_NHAN = {"Tất cả", "Đang bật", "Sắp diễn ra", "Hết hạn / hết lượt", "Đã tắt"};

    public static KhuyenMaiFragment newInstance() {
        return voiChiNhanh(new KhuyenMaiFragment(), null);
    }

    private final List<MaGiamGia> dsMa = new ArrayList<>();
    private final List<Long> dangLam = new ArrayList<>();
    private int loc = 0;
    private String tuKhoa = "";
    private TextView tvTongKet;
    private LinearLayout ds;

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        if (saved != null) {
            loc = saved.getInt("loc", 0);
            tuKhoa = saved.getString("tuKhoa", "");
        }
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("loc", loc);
        out.putString("tuKhoa", tuKhoa);
    }

    @Override
    public void onDestroyView() {
        tvTongKet = null;
        ds = null;
        super.onDestroyView();
    }

    // ------------------------------------------------------------------ Giao dien

    @Override
    protected View buildContent(Context c) {
        LinearLayout goc = new LinearLayout(c);
        goc.setOrientation(LinearLayout.VERTICAL);
        goc.setPadding(AdminUi.dp(c, 12), AdminUi.dp(c, 10), AdminUi.dp(c, 12), 0);

        tvTongKet = AdminUi.text(c, "", 15, true, AdminUi.TEXT);
        goc.addView(tvTongKet);
        AdminUi.gap(c, goc, 6);

        if (laChuChuoi()) {
            Button them = AdminUi.button(c, "+ Thêm mã giảm giá", AdminUi.NUT_CHINH);
            them.setOnClickListener(v -> hoiForm(null));
            goc.addView(them);
            AdminUi.gap(c, goc, 8);
        } else {
            goc.addView(AdminUi.muted(c, "Bạn chỉ xem được mã áp dụng cho chi nhánh của mình. Chủ chuỗi mới tạo/sửa mã."));
            AdminUi.gap(c, goc, 8);
        }

        goc.addView(new ChipBar(c, LOC_NHAN, loc, i -> {
            loc = i;
            ve();
        }).view());
        AdminUi.gap(c, goc, 6);

        EditText oTim = AdminUi.input(c, "Tìm theo mã...", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
        oTim.setText(tuKhoa);
        oTim.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int d) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int d) { }
            @Override public void afterTextChanged(Editable e) {
                tuKhoa = e.toString().trim();
                ve();
            }
        });
        goc.addView(oTim);
        AdminUi.gap(c, goc, 8);

        ScrollView cuon = new ScrollView(c);
        ds = new LinearLayout(c);
        ds.setOrientation(LinearLayout.VERTICAL);
        ds.setPadding(0, 0, 0, AdminUi.dp(c, 24));
        cuon.addView(ds);
        goc.addView(cuon, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        return goc;
    }

    // ------------------------------------------------------------------ Tai du lieu

    @Override
    protected void load() {
        BranchRepo.ensure(this, (list, err) -> { /* chi de san danh sach chi nhanh cho form */ });
        run(ApiClient.service().maGiamGiaList(null), new Net<List<MaGiamGia>>(this) {
            @Override protected void ok(List<MaGiamGia> b) {
                dsMa.clear();
                if (b != null) dsMa.addAll(b);
                showContent();
                ve();
            }
            @Override protected void loi(ApiErrors.Err e) {
                showError(e.message);
            }
        });
    }

    private void taiLaiYenLang() {
        run(ApiClient.service().maGiamGiaList(null), new Net<List<MaGiamGia>>(this) {
            @Override protected void ok(List<MaGiamGia> b) {
                dsMa.clear();
                if (b != null) dsMa.addAll(b);
                ve();
            }
            @Override protected void loi(ApiErrors.Err e) {
                toast(e.message);
            }
        });
    }

    // ------------------------------------------------------------------ Hien thi

    private static String tt(MaGiamGia m) {
        return m.trangThaiHienThi == null ? (m.dangBat ? "DANG_BAT" : "TAT") : m.trangThaiHienThi;
    }

    private static boolean khop(int loc, MaGiamGia m) {
        String t = tt(m);
        switch (loc) {
            case 1: return "DANG_BAT".equals(t);
            case 2: return "CHUA_BAT_DAU".equals(t);
            case 3: return "HET_HAN".equals(t) || "HET_LUOT".equals(t);
            case 4: return "TAT".equals(t);
            default: return true;
        }
    }

    private static String ngay10(String s) {
        if (s == null) return "";
        return Fmt.ngayThuan(s.length() >= 10 ? s.substring(0, 10) : s);
    }

    private static String moTa(MaGiamGia m) {
        StringBuilder sb = new StringBuilder();
        if ("PHAN_TRAM".equals(m.loaiGiam)) {
            sb.append("Giảm ").append(m.giaTri).append("%");
            if (m.giamToiDa != null) sb.append(" (tối đa ").append(Fmt.tien(m.giamToiDa)).append(")");
        } else {
            sb.append("Giảm ").append(Fmt.tien(m.giaTri));
        }
        sb.append(m.donToiThieu > 0 ? " cho đơn từ " + Fmt.tien(m.donToiThieu) : " cho mọi đơn");
        return sb.toString();
    }

    private void ve() {
        if (ds == null || !isAdded()) return;
        Context c = requireContext();
        ds.removeAllViews();
        int bat = 0;
        for (MaGiamGia m : dsMa) if ("DANG_BAT".equals(tt(m))) bat++;
        tvTongKet.setText("Tổng " + dsMa.size() + " mã  •  Đang áp dụng " + bat);

        int n = 0;
        for (MaGiamGia m : dsMa) {
            if (!khop(loc, m)) continue;
            if (!tuKhoa.isEmpty() && (m.ma == null || !m.ma.toUpperCase(Locale.ROOT).contains(tuKhoa.toUpperCase(Locale.ROOT)))) continue;
            ds.addView(taoThe(c, m));
            n++;
        }
        if (n == 0) {
            TextView t = AdminUi.muted(c, dsMa.isEmpty() ? "Chưa có mã giảm giá nào." : "Không có mã nào khớp bộ lọc.");
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, AdminUi.dp(c, 40), 0, 0);
            ds.addView(t);
        }
    }

    private View taoThe(final Context c, final MaGiamGia m) {
        LinearLayout the = AdminUi.card(c);
        boolean ban = dangLam.contains(m.id);
        String t = tt(m);
        int mau = "DANG_BAT".equals(t) ? AdminUi.OK : "CHUA_BAT_DAU".equals(t) ? AdminUi.INFO
                : "TAT".equals(t) ? AdminUi.MUTED : AdminUi.ERROR;
        String nhan = "DANG_BAT".equals(t) ? "Đang bật" : "CHUA_BAT_DAU".equals(t) ? "Sắp diễn ra"
                : "TAT".equals(t) ? "Đã tắt" : "HET_HAN".equals(t) ? "Hết hạn" : "Hết lượt";

        LinearLayout h = AdminUi.row(c);
        h.addView(AdminUi.text(c, m.ma, 18, true, AdminUi.TEXT), AdminUi.chiaDeu());
        h.addView(AdminUi.badge(c, nhan, mau));
        the.addView(h);
        the.addView(AdminUi.text(c, moTa(m), 14, false, AdminUi.TEXT));
        the.addView(AdminUi.muted(c, "Hiệu lực " + ngay10(m.tuNgay) + " - " + ngay10(m.denNgay)));
        the.addView(AdminUi.muted(c, "Đã dùng " + m.daDung + "/" + m.soLuotToiDa + " lượt  •  "
                + (m.chiNhanhId == null ? "Toàn chuỗi" : (m.chiNhanhTen != null ? m.chiNhanhTen : BranchRepo.ten(m.chiNhanhId)))));

        if (laChuChuoi()) {
            AdminUi.gap(c, the, 8);
            LinearLayout a = AdminUi.row(c);
            Button batTat = AdminUi.button(c, m.dangBat ? "Tắt" : "Bật", AdminUi.NUT_VIEN);
            batTat.setOnClickListener(v -> doiBatTat(m));
            batTat.setEnabled(!ban);
            a.addView(batTat);
            Button sua = AdminUi.button(c, "Sửa", AdminUi.NUT_VIEN);
            sua.setOnClickListener(v -> hoiForm(m));
            sua.setEnabled(!ban);
            a.addView(sua, AdminUi.lechTrai(c, 8));
            Button xoa = AdminUi.button(c, "Xóa", AdminUi.NUT_NGUY_HIEM);
            xoa.setOnClickListener(v -> AdminUi.confirm(c, "Xóa mã " + m.ma + "?",
                    m.daDung > 0 ? "Mã đã được dùng nên server sẽ không cho xóa. Hãy dùng nút Tắt."
                                 : "Mã sẽ bị xóa vĩnh viễn.", "Xóa", true, () -> xoa(m)));
            xoa.setEnabled(!ban);
            a.addView(xoa, AdminUi.lechTrai(c, 8));
            the.addView(a);
        }
        return the;
    }

    // ------------------------------------------------------------------ Thao tac

    private void doiBatTat(final MaGiamGia m) {
        dangLam.add(m.id);
        ve();
        run(ApiClient.service().maGiamGiaBatTat(m.id, new AdminModels.BatTatRequest(!m.dangBat)),
            new Net<MaGiamGia>(this) {
                @Override protected void ok(MaGiamGia r) {
                    dangLam.remove(Long.valueOf(m.id));
                    toast(r.dangBat ? "Đã bật mã " + m.ma : "Đã tắt mã " + m.ma);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dangLam.remove(Long.valueOf(m.id));
                    toast(e.message);
                    ve();
                }
            });
    }

    private void xoa(final MaGiamGia m) {
        dangLam.add(m.id);
        ve();
        run(ApiClient.service().maGiamGiaDelete(m.id), new Net<Void>(this) {
            @Override protected void ok(Void v) {
                dangLam.remove(Long.valueOf(m.id));
                toast("Đã xóa mã " + m.ma);
                taiLaiYenLang();
            }
            @Override protected void loi(ApiErrors.Err e) {
                dangLam.remove(Long.valueOf(m.id));
                toast(e.message);
                ve();
            }
        });
    }

    /** Them moi (m == null) hoac sua (m != null). */
    private void hoiForm(@Nullable final MaGiamGia m) {
        final Context c = requireContext();
        final boolean sua = m != null;
        final boolean khoaLoiCot = sua && m.daDung > 0;
        final List<AdminModels.ChiNhanh> cn = BranchRepo.cached();

        final FormDialog f = new FormDialog(c, sua ? "Sửa mã " + m.ma : "Thêm mã giảm giá", "Lưu");
        final EditText ma = f.addText("Mã (3-20 ký tự: chữ, số, - hoặc _)", sua ? m.ma : "",
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS, "VD: GIAM10");
        final Spinner loai = f.addChon("Loại giảm", Arrays.asList("Theo phần trăm (%)", "Theo số tiền (đ)"),
                sua && "SO_TIEN".equals(m.loaiGiam) ? 1 : 0);
        final EditText giaTri = f.addTien("Giá trị giảm (% hoặc đồng)", sua ? m.giaTri : null, "VD: 10 hoặc 20.000");
        final EditText toiThieu = f.addTien("Đơn tối thiểu (đ, để trống = không yêu cầu)",
                sua && m.donToiThieu > 0 ? m.donToiThieu : null, "VD: 100.000");
        final EditText toiDa = f.addTien("Giảm tối đa (đ, chỉ cho loại %, để trống = không giới hạn)",
                sua ? m.giamToiDa : null, "VD: 30.000");
        final FormDialog.DateField tu = f.addNgay("Từ ngày", sua && m.tuNgay != null ? m.tuNgay.substring(0, 10) : Fmt.homNay());
        final FormDialog.DateField den = f.addNgay("Đến ngày (hết ngày này)", sua && m.denNgay != null ? m.denNgay.substring(0, 10) : Fmt.lui(-30));
        final EditText luot = f.addSo("Số lượt dùng tối đa", sua ? String.valueOf(m.soLuotToiDa) : "100", "");

        List<String> phamVi = new ArrayList<>();
        phamVi.add("Toàn chuỗi");
        int chon = 0;
        for (int i = 0; i < cn.size(); i++) {
            phamVi.add(cn.get(i).ten);
            if (sua && m.chiNhanhId != null && m.chiNhanhId == cn.get(i).id) chon = i + 1;
        }
        final Spinner pv = f.addChon("Phạm vi áp dụng", phamVi, chon);
        final CheckBox bat = f.addCheck("Đang bật", sua ? m.dangBat : true);

        if (khoaLoiCot) {
            ma.setEnabled(false);
            loai.setEnabled(false);
            giaTri.setEnabled(false);
            f.addGhiChu("Mã đã có " + m.daDung + " lượt dùng nên không đổi được mã, loại và giá trị giảm. Muốn đổi, hãy tắt mã và tạo mã mới.");
        }

        f.show(dlg -> {
            String maStr = ma.getText().toString().trim().toUpperCase(Locale.ROOT);
            if (!maStr.matches("[A-Z0-9_-]{3,20}")) {
                ma.setError("3-20 ký tự: chữ, số, - hoặc _");
                return;
            }
            boolean phanTram = loai.getSelectedItemPosition() == 0;
            Long gt = Fmt.docTien(giaTri.getText());
            if (gt == null || gt < 1 || (phanTram && gt > 100)) {
                giaTri.setError(phanTram ? "Phần trăm từ 1 đến 100" : "Nhập số tiền giảm > 0");
                return;
            }
            Long tt = Fmt.docTien(toiThieu.getText());
            Long td = phanTram ? Fmt.docTien(toiDa.getText()) : null;
            if (tu.get() == null || den.get() == null) {
                dlg.hienLoi("Hãy chọn đủ ngày bắt đầu và kết thúc.");
                return;
            }
            if (den.get().compareTo(tu.get()) < 0) {
                dlg.hienLoi("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
                return;
            }
            int sl;
            try {
                sl = Integer.parseInt(luot.getText().toString().trim());
            } catch (NumberFormatException e) {
                luot.setError("Nhập số lượt");
                return;
            }
            if (sl < 1 || sl > 1000000) {
                luot.setError("Từ 1 đến 1.000.000");
                return;
            }
            if (sua && sl < m.daDung) {
                luot.setError("Không nhỏ hơn số lượt đã dùng (" + m.daDung + ")");
                return;
            }
            AdminModels.MaGiamGiaRequest rq = new AdminModels.MaGiamGiaRequest();
            rq.ma = maStr;
            rq.loaiGiam = phanTram ? "PHAN_TRAM" : "SO_TIEN";
            rq.giaTri = gt;
            rq.donToiThieu = tt == null ? 0 : tt;
            rq.giamToiDa = td;
            rq.tuNgay = tu.get();
            rq.denNgay = den.get();
            rq.soLuotToiDa = sl;
            int p = pv.getSelectedItemPosition();
            rq.chiNhanhId = p <= 0 || p > cn.size() ? null : cn.get(p - 1).id;
            rq.dangBat = bat.isChecked();

            dlg.setBusy(true);
            Net<MaGiamGia> cb = new Net<MaGiamGia>(this) {
                @Override protected void ok(MaGiamGia r) {
                    dlg.dismiss();
                    toast(sua ? "Đã lưu mã " + r.ma : "Đã thêm mã " + r.ma);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.setBusy(false);
                    dlg.hienLoi(e.message);
                }
            };
            if (sua) run(ApiClient.service().maGiamGiaUpdate(m.id, rq), cb);
            else run(ApiClient.service().maGiamGiaCreate(rq), cb);
        });
    }
}
