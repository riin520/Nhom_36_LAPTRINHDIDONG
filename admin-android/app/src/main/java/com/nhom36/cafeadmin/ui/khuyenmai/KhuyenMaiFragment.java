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
import com.nhom36.cafeadmin.api.JsonBodies;
import com.nhom36.cafeadmin.api.MenuResponse;
import java.util.Date;
import com.nhom36.cafeadmin.ui.AdminUi;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.BranchRepo;
import com.nhom36.cafeadmin.ui.common.BranchScopePicker;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Chủ chuỗi quản trị mã, quản lý đọc danh sách do máy chủ giới hạn. */
public class KhuyenMaiFragment extends ScreenFragment {

    private static final String[] LOC_NHAN = {"Tất cả", "Đang áp dụng", "Sắp diễn ra", "Hết hạn / hết lượt", "Đã tắt"};

    public static KhuyenMaiFragment newInstance() {
        return voiChiNhanh(new KhuyenMaiFragment(), null);
    }

    private final List<MaGiamGia> dsMa = new ArrayList<>();
    private final List<Long> dangLam = new ArrayList<>();
    private final Map<Integer, String> tenChiNhanhCongKhai = new HashMap<>();
    private final Set<Integer> daTraCuu = new HashSet<>();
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
        tenChiNhanhCongKhai.clear();
        daTraCuu.clear();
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
        if (!laChuChuoi() && !laQuanLy()) { showError("Bạn không có quyền xem mã giảm giá."); return; }
        BranchRepo.ensure(this, (list, err) -> {
            ve();
            boSungTenChiNhanh();
        });
        run(ApiClient.service().maGiamGiaList(), new Net<List<MaGiamGia>>(this) {
            @Override protected void ok(List<MaGiamGia> b) {
                dsMa.clear();
                if (b != null) dsMa.addAll(b);
                showContent();
                ve();
                boSungTenChiNhanh();
                String form = pendingForm();
                if ("voucher-create".equals(form)) hoiForm(null);
                else if (form != null) for (MaGiamGia item : dsMa) {
                    if (form.equals("voucher-edit:" + item.id)) { hoiForm(item); break; }
                }
            }
            @Override protected void loi(ApiErrors.Err e) {
                showError(e.message);
            }
        });
    }

    private void taiLaiYenLang() {
        run(ApiClient.service().maGiamGiaList(), new Net<List<MaGiamGia>>(this) {
            @Override protected void ok(List<MaGiamGia> b) {
                dsMa.clear();
                if (b != null) dsMa.addAll(b);
                ve();
                boSungTenChiNhanh();
            }
            @Override protected void loi(ApiErrors.Err e) {
                toast(e.message);
            }
        });
    }

    private void boSungTenChiNhanh() {
        if (!laQuanLy() || !isCurrentScreen()) return;
        Set<Integer> known = new HashSet<>();
        for (AdminModels.ChiNhanh branch : BranchRepo.cached()) known.add(branch.id);
        for (MaGiamGia voucher : dsMa) {
            for (int id : voucher.chiNhanhApDung()) {
                if (known.contains(id) || !daTraCuu.add(id)) continue;
                // Only resolve names for IDs already returned by the authenticated voucher list.
                run(ApiClient.service().menu(id), new Net<MenuResponse>(this) {
                    @Override protected void ok(MenuResponse menu) {
                        if (menu.chiNhanh != null && menu.chiNhanh.id == id && menu.chiNhanh.ten != null) {
                            tenChiNhanhCongKhai.put(id, menu.chiNhanh.ten);
                            ve();
                        }
                    }

                    @Override protected void loi(ApiErrors.Err e) {
                        // Keep a readable branch ID when the public name cannot be loaded.
                    }
                });
            }
        }
    }

    // ------------------------------------------------------------------ Hien thi

    private static String tt(MaGiamGia m) {
        if (!m.dangBat) return "TAT";
        Date from = Fmt.docIso(m.tuLuc), until = Fmt.docIso(m.denLuc);
        long now = System.currentTimeMillis();
        if (from == null || until == null) return "KHONG_RO";
        if (now < from.getTime()) return "CHUA_BAT_DAU";
        if (now > until.getTime()) return "HET_HAN";
        return m.daDung >= m.soLuotToiDa ? "HET_LUOT" : "DANG_BAT";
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
        String quyen = laQuanLy() ? "Chỉ xem · " : "";
        tvTongKet.setText(quyen + "Tổng " + dsMa.size() + " mã  •  Đang áp dụng " + bat);

        int n = 0;
        for (MaGiamGia m : dsMa) {
            if (!khop(loc, m)) continue;
            if (!tuKhoa.isEmpty() && (m.ma == null || !m.ma.toLowerCase(Locale.ROOT).contains(tuKhoa.toLowerCase(Locale.ROOT)))) continue;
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
        String nhan = "DANG_BAT".equals(t) ? "Đang áp dụng" : "CHUA_BAT_DAU".equals(t) ? "Sắp diễn ra"
                : "TAT".equals(t) ? "Đã tắt" : "HET_HAN".equals(t) ? "Hết hạn" : "HET_LUOT".equals(t) ? "Hết lượt" : "Chưa rõ";

        LinearLayout h = AdminUi.row(c);
        h.addView(AdminUi.text(c, m.ma, 18, true, AdminUi.TEXT), AdminUi.chiaDeu());
        h.addView(AdminUi.badge(c, nhan, mau));
        the.addView(h);
        the.addView(AdminUi.text(c, moTa(m), 14, false, AdminUi.TEXT));
        the.addView(AdminUi.muted(c, "Hiệu lực " + Fmt.ngayGioDayDu(m.tuLuc) + " - " + Fmt.ngayGioDayDu(m.denLuc)));
        the.addView(AdminUi.muted(c, "Đã dùng " + m.daDung + "/" + m.soLuotToiDa + " lượt"));
        List<String> names = new ArrayList<>();
        for (int id : m.chiNhanhApDung()) {
            String publicName = tenChiNhanhCongKhai.get(id);
            String name = publicName == null ? BranchRepo.ten(id) : publicName;
            names.add(m.chiNhanhTen != null && Integer.valueOf(id).equals(m.chiNhanhId)
                    ? m.chiNhanhTen : name);
        }
        String scope = m.toanChuoi() ? "Toàn chuỗi" : names.isEmpty()
                ? "Chưa xác định" : android.text.TextUtils.join(", ", names);
        the.addView(AdminUi.muted(c, "Áp dụng: " + scope));

        if (laChuChuoi()) {
            AdminUi.gap(c, the, 8);
            LinearLayout a = AdminUi.row(c);
            Button batTat = AdminUi.button(c, m.dangBat ? "Tắt" : "Bật", AdminUi.NUT_VIEN);
            batTat.setOnClickListener(v -> doiBatTat(m));
            batTat.setEnabled(!ban);
            a.addView(batTat);
            Button sua = AdminUi.button(c, "Sửa", AdminUi.NUT_VIEN);
            sua.setOnClickListener(v -> hoiForm(m));
            sua.setEnabled(!ban && !m.dangBat);
            a.addView(sua, AdminUi.lechTrai(c, 8));
            the.addView(a);
            if (m.dangBat) the.addView(AdminUi.muted(c, "Tắt mã để sửa cấu hình."));
        }
        return the;
    }

    // ------------------------------------------------------------------ Thao tac

    private void doiBatTat(final MaGiamGia m) {
        if (!isCurrentScreen() || !laChuChuoi() || dangLam.contains(m.id)) return;
        dangLam.add(m.id);
        ve();
        run(ApiClient.service().maGiamGiaBatTat(m.id, new AdminModels.BatTatRequest(!m.dangBat)),
            new Net<MaGiamGia>(this) {
                @Override protected void ok(MaGiamGia r) {
                    dangLam.remove(Long.valueOf(m.id));
                    int index = dsMa.indexOf(m);
                    if (index >= 0) dsMa.set(index, r);
                    ve();
                    toast(r.dangBat ? "Đã bật mã " + m.ma : "Đã tắt mã " + m.ma);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dangLam.remove(Long.valueOf(m.id));
                    toast(e.http == 0 || e.http >= 500
                            ? "Chưa xác định kết quả. Đang tải lại danh sách khuyến mãi." : e.message);
                    taiLai();
                }
            });
    }

    /** Them moi (m == null) hoac sua (m != null). */
    private void hoiForm(@Nullable final MaGiamGia m) {
        if (!laChuChuoi() || !isCurrentScreen() || (m != null && (m.dangBat || dangLam.contains(m.id)))) return;
        BranchRepo.refresh(this, (cn, err) -> {
            if (err != null) toast(err.message);
            else if (laChuChuoi() && isCurrentScreen()) moForm(m, cn);
        });
    }

    private void moForm(@Nullable MaGiamGia m, List<AdminModels.ChiNhanh> cn) {
        final Context c = requireContext();
        final boolean sua = m != null;

        final FormDialog f = new FormDialog(c, sua ? "Sửa mã " + m.ma : "Thêm mã giảm giá", "Lưu");
        final EditText ma = f.addText("Mã (1–20 ký tự, phân biệt hoa/thường)", sua ? m.ma : "",
                InputType.TYPE_CLASS_TEXT, "VD: Giam10");
        final Spinner loai = f.addChon("Loại giảm", Arrays.asList("Theo phần trăm (%)", "Theo số tiền (đ)"),
                sua && "SO_TIEN".equals(m.loaiGiam) ? 1 : 0);
        final EditText giaTri = f.addTien("Giá trị giảm (% hoặc đồng)", sua ? m.giaTri : null, "VD: 10 hoặc 20.000");
        final EditText toiThieu = f.addTien("Đơn tối thiểu (đ, để trống = không yêu cầu)",
                sua && m.donToiThieu > 0 ? m.donToiThieu : null, "VD: 100.000");
        final EditText toiDa = f.addTien("Giảm tối đa (đ, chỉ cho loại %, để trống = không giới hạn)",
                sua ? m.giamToiDa : null, "VD: 30.000");
        final FormDialog.DateField tu = f.addNgay("Từ ngày", sua ? Fmt.ngayVN(m.tuLuc) : Fmt.homNay());
        final FormDialog.DateField den = f.addNgay("Đến ngày (hết ngày này)", sua ? Fmt.ngayVN(m.denLuc) : Fmt.lui(-30));
        final EditText luot = f.addSo("Số lượt dùng tối đa", sua ? String.valueOf(m.soLuotToiDa) : "100", "");

        final BranchScopePicker pv = f.addBranchScope(cn, !sua || m.toanChuoi(),
                sua ? m.chiNhanhApDung() : java.util.Collections.emptyList());
        final CheckBox bat = sua ? null : f.addCheck("Đang bật", true);

        if (sua) {
            ma.setEnabled(false);
            f.addGhiChu("Mã đã tạo không thể đổi. Dùng nút Bật/Tắt để đổi trạng thái.");
        }

        showDraftForm(sua ? "voucher-edit:" + m.id : "voucher-create", f, dlg -> {
            if (!laChuChuoi()) return;
            if (!pv.valid()) {
                dlg.hienLoi("Hãy chọn các chi nhánh còn khả dụng.");
                return;
            }
            String maStr = ma.getText().toString().trim();
            if (!sua && (maStr.isEmpty() || maStr.codePointCount(0, maStr.length()) > 20)) {
                ma.setError("Nhập mã từ 1 đến 20 ký tự");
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
            if (tt == null && toiThieu.length() > 0) { toiThieu.setError("Nhập số nguyên đồng không âm"); return; }
            if (phanTram && toiDa.length() > 0 && (td == null || td <= 0)) {
                toiDa.setError("Nhập số tiền lớn hơn 0 hoặc để trống");
                return;
            }
            if (tu.get() == null || den.get() == null) {
                dlg.hienLoi("Hãy chọn đủ ngày bắt đầu và kết thúc.");
                return;
            }
            boolean keepStart = sua && tu.get().equals(Fmt.ngayVN(m.tuLuc));
            boolean keepEnd = sua && den.get().equals(Fmt.ngayVN(m.denLuc));
            String from = keepStart ? m.tuLuc : Fmt.mocNgayVN(tu.get(), false);
            String until = keepEnd ? m.denLuc : Fmt.mocNgayVN(den.get(), true);
            Date first = Fmt.docIso(from);
            Date last = Fmt.docIso(until);
            if (first == null || last == null || !last.after(first)) {
                dlg.hienLoi("Thời điểm kết thúc phải sau thời điểm bắt đầu.");
                return;
            }
            int sl;
            try {
                sl = Integer.parseInt(luot.getText().toString().trim());
            } catch (NumberFormatException e) {
                luot.setError("Nhập số lượt");
                return;
            }
            if (sl < 1) {
                luot.setError("Từ 1 đến 2.147.483.647");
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
            rq.tuLuc = from;
            rq.denLuc = until;
            rq.soLuotToiDa = sl;
            rq.phamVi = pv.isAll() ? "TOAN_CHUOI" : "CHI_NHANH";
            rq.chiNhanhIds = pv.isAll() ? null : pv.branchIds();
            rq.dangBat = bat != null && bat.isChecked();

            dlg.setBusy(true);
            Net<MaGiamGia> cb = new Net<MaGiamGia>(this) {
                @Override protected void ok(MaGiamGia r) {
                    dlg.dismiss();
                    toast(sua ? "Đã lưu mã " + r.ma : "Đã thêm mã " + r.ma);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.mutationError(e, KhuyenMaiFragment.this::taiLai);
                    if (e.http == 409 && "MA_DANG_AP_DUNG".equals(e.code)) taiLaiYenLang();
                }
            };
            if (sua) run(ApiClient.service().maGiamGiaUpdate(m.id, JsonBodies.voucherUpdate(rq)), cb);
            else run(ApiClient.service().maGiamGiaCreate(rq), cb);
        });
    }
}
