package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.AdminModels.CaLam;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.ArrayList;
import java.util.List;

/**
 * Ca lam: xem ca dang mo, mo ca (nhap tien dau ca), chot ca (nhap tien mat / chuyen khoan thuc te,
 * he thong tinh chenh lech) va xem lich su cac ca da chot.
 * QUAN_LY duoc mo / chot ca cua chi nhanh minh; CHU_CHUOI chi xem.
 */
public class ShiftFragment extends ScreenFragment {

    private static final String[] LOC_NHAN = {"7 ngày", "30 ngày", "Tất cả"};
    private static final int TRANG = 30;

    public static ShiftFragment newInstance(Integer chiNhanhId) {
        return voiChiNhanh(new ShiftFragment(), chiNhanhId);
    }

    private CaLam hienTai;
    private final List<CaLam> lichSu = new ArrayList<>();
    private boolean conNua;
    private boolean dangTaiLichSu;
    private String loiLichSu;
    private int locNgay = 0;

    private LinearLayout khungHienTai;
    private LinearLayout dsLichSu;
    private Button nutThem;

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        if (saved != null) locNgay = saved.getInt("locNgay", 0);
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("locNgay", locNgay);
    }

    @Override
    public void onDestroyView() {
        khungHienTai = null;
        dsLichSu = null;
        nutThem = null;
        super.onDestroyView();
    }

    // ------------------------------------------------------------------ Giao dien

    @Override
    protected View buildContent(Context c) {
        ScrollView cuon = new ScrollView(c);
        LinearLayout goc = new LinearLayout(c);
        goc.setOrientation(LinearLayout.VERTICAL);
        goc.setPadding(AdminUi.dp(c, 12), AdminUi.dp(c, 10), AdminUi.dp(c, 12), AdminUi.dp(c, 24));
        cuon.addView(goc);

        goc.addView(AdminUi.text(c, "Ca đang mở", 16, true, AdminUi.TEXT));
        AdminUi.gap(c, goc, 6);
        khungHienTai = new LinearLayout(c);
        khungHienTai.setOrientation(LinearLayout.VERTICAL);
        goc.addView(khungHienTai);

        AdminUi.gap(c, goc, 10);
        goc.addView(AdminUi.text(c, "Lịch sử ca đã chốt", 16, true, AdminUi.TEXT));
        AdminUi.gap(c, goc, 6);
        ChipBar bar = new ChipBar(c, LOC_NHAN, locNgay, i -> {
            locNgay = i;
            taiLichSu(true);
        });
        goc.addView(bar.view());
        AdminUi.gap(c, goc, 8);

        dsLichSu = new LinearLayout(c);
        dsLichSu.setOrientation(LinearLayout.VERTICAL);
        goc.addView(dsLichSu);

        nutThem = AdminUi.button(c, "Tải thêm", AdminUi.NUT_VIEN);
        nutThem.setOnClickListener(v -> taiLichSu(false));
        nutThem.setVisibility(View.GONE);
        goc.addView(nutThem);
        return cuon;
    }

    // ------------------------------------------------------------------ Tai du lieu

    @Override
    protected void load() {
        if (chiNhanhId == null) {
            showError("Hãy chọn chi nhánh ở mục \"Chi nhánh\" trong menu trước khi xem ca làm.");
            return;
        }
        run(ApiClient.service().caHienTai(chiNhanhId), new Net<CaLam>(this) {
            @Override protected void ok(CaLam ca) {
                hienTai = ca;
                showContent();
                veHienTai();
                taiLichSu(true);
            }
            @Override protected void loi(ApiErrors.Err e) {
                if (e.laKhongTimThay()) {
                    hienTai = null;
                    showContent();
                    veHienTai();
                    taiLichSu(true);
                } else {
                    showError(e.message);
                }
            }
        });
    }

    /** Tai lai ca hien tai + lich su ma khong hien vong xoay toan man hinh. */
    private void lamMoi() {
        run(ApiClient.service().caHienTai(chiNhanhId), new Net<CaLam>(this) {
            @Override protected void ok(CaLam ca) {
                hienTai = ca;
                veHienTai();
                taiLichSu(true);
            }
            @Override protected void loi(ApiErrors.Err e) {
                if (e.laKhongTimThay()) {
                    hienTai = null;
                    veHienTai();
                    taiLichSu(true);
                } else {
                    toast(e.message);
                }
            }
        });
    }

    private void taiLichSu(final boolean tuDau) {
        if (dangTaiLichSu || chiNhanhId == null) return;
        dangTaiLichSu = true;
        loiLichSu = null;
        if (tuDau) {
            lichSu.clear();
            conNua = false;
        }
        veLichSu();
        String tu = locNgay == 0 ? Fmt.lui(6) : locNgay == 1 ? Fmt.lui(29) : null;
        String den = tu == null ? null : Fmt.homNay();
        run(ApiClient.service().caLichSu(chiNhanhId, tu, den, "DA_DONG", TRANG, lichSu.size()),
            new Net<List<CaLam>>(this) {
                @Override protected void ok(List<CaLam> ds) {
                    dangTaiLichSu = false;
                    if (ds != null) lichSu.addAll(ds);
                    conNua = ds != null && ds.size() >= TRANG;
                    veLichSu();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dangTaiLichSu = false;
                    loiLichSu = e.message;
                    veLichSu();
                }
            });
    }

    // ------------------------------------------------------------------ Ca hien tai

    private void veHienTai() {
        if (khungHienTai == null || !isAdded()) return;
        final Context c = requireContext();
        khungHienTai.removeAllViews();
        LinearLayout the = AdminUi.card(c);
        if (hienTai == null) {
            the.addView(AdminUi.text(c, "Chưa có ca nào đang mở", 15, true, AdminUi.TEXT));
            the.addView(AdminUi.muted(c, tenChiNhanh()));
            if (laQuanLy()) {
                AdminUi.gap(c, the, 8);
                Button mo = AdminUi.button(c, "Mở ca", AdminUi.NUT_CHINH);
                mo.setOnClickListener(v -> hoiMoCa());
                the.addView(mo);
            } else {
                the.addView(AdminUi.muted(c, "Chỉ quản lý chi nhánh mới mở được ca."));
            }
        } else {
            final CaLam ca = hienTai;
            LinearLayout h = AdminUi.row(c);
            h.addView(AdminUi.text(c, ca.nhanVienTen == null ? "Ca đang mở" : ca.nhanVienTen, 16, true, AdminUi.TEXT),
                    AdminUi.chiaDeu());
            h.addView(AdminUi.badge(c, "Đang mở", AdminUi.OK));
            the.addView(h);
            the.addView(AdminUi.muted(c, "Mở lúc " + Fmt.ngayGioDayDu(ca.moLuc)
                    + " • đã " + Fmt.thoiLuongDenNay(ca.moLuc)));
            AdminUi.gap(c, the, 6);
            dong(c, the, "Tiền đầu ca", Fmt.tien(ca.tienDauCa), AdminUi.TEXT);
            dong(c, the, "Doanh thu tạm tính", Fmt.tien(ca.doanhThuCa), AdminUi.TEXT);
            dong(c, the, "Đơn hoàn tất / hủy", ca.soDonHoanTat + " / " + ca.soDonHuy, AdminUi.TEXT);
            if (ca.soDonDangXuLy > 0) {
                dong(c, the, "Đơn chưa xong", String.valueOf(ca.soDonDangXuLy), AdminUi.WARN);
            }
            dong(c, the, "Tiền mặt kỳ vọng", Fmt.tien(ca.tienMatKyVong), AdminUi.TEXT);
            dong(c, the, "Chuyển khoản kỳ vọng", Fmt.tien(ca.tienCkKyVong), AdminUi.TEXT);
            if (ca.ghiChu != null && !ca.ghiChu.isEmpty()) {
                the.addView(AdminUi.muted(c, "Ghi chú: " + ca.ghiChu));
            }
            AdminUi.gap(c, the, 8);
            if (laQuanLy()) {
                if (ca.soDonDangXuLy > 0) {
                    the.addView(AdminUi.text(c, "Cần hoàn tất hoặc hủy hết đơn đang xử lý trước khi chốt ca.",
                            12, false, AdminUi.WARN));
                    AdminUi.gap(c, the, 6);
                }
                Button chot = AdminUi.button(c, "Chốt ca", AdminUi.NUT_CHINH);
                chot.setOnClickListener(v -> hoiChotCa(ca));
                the.addView(chot);
            }
        }
        khungHienTai.addView(the);
    }

    private void hoiMoCa() {
        final FormDialog f = new FormDialog(requireContext(), "Mở ca", "Mở ca");
        Long goiY = null;
        if (!lichSu.isEmpty() && lichSu.get(0).tienMatThucTe != null) goiY = lichSu.get(0).tienMatThucTe;
        final EditText tien = f.addTien("Tiền đầu ca (tiền mặt trong két)", goiY, "VD: 500.000");
        final EditText ghiChu = f.addTextNhieuDong("Ghi chú (không bắt buộc)", "", "");
        if (goiY != null) f.addGhiChu("Gợi ý: tiền thực tế lúc chốt ca trước.");
        f.show(dlg -> {
            Long v = Fmt.docTien(tien.getText());
            if (v == null) {
                tien.setError("Nhập số tiền (nhập 0 nếu không có)");
                return;
            }
            String gc = ghiChu.getText().toString().trim();
            dlg.setBusy(true);
            run(ApiClient.service().caMo(new AdminModels.MoCaRequest(v, gc.isEmpty() ? null : gc)),
                new Net<CaLam>(this) {
                    @Override protected void ok(CaLam ca) {
                        dlg.dismiss();
                        toast("Đã mở ca");
                        lamMoi();
                    }
                    @Override protected void loi(ApiErrors.Err e) {
                        dlg.setBusy(false);
                        dlg.hienLoi(e.message);
                    }
                });
        });
    }

    private void hoiChotCa(final CaLam ca) {
        final Context c = requireContext();
        final FormDialog f = new FormDialog(c, "Chốt ca", "Chốt ca");
        f.addGhiChu("Tiền mặt kỳ vọng = tiền đầu ca " + Fmt.tien(ca.tienDauCa) + " + tiền mặt từ đơn hoàn tất = "
                + Fmt.tien(ca.tienMatKyVong) + ".\nHãy đếm tiền trong két rồi nhập số thực tế.");
        final EditText mat = f.addTien("Tiền mặt thực tế trong két", ca.tienMatKyVong, "");
        final EditText ck = f.addTien("Tiền chuyển khoản thực nhận (đối chiếu)", ca.tienCkKyVong, "");
        final TextView chenh = AdminUi.text(c, "", 14, true, AdminUi.OK);
        chenh.setPadding(0, AdminUi.dp(c, 8), 0, 0);
        f.addView(chenh);
        final EditText ghiChu = f.addTextNhieuDong("Ghi chú (lý do chênh lệch nếu có)", "", "");

        final Runnable capNhat = () -> {
            Long m = Fmt.docTien(mat.getText());
            Long k = Fmt.docTien(ck.getText());
            StringBuilder sb = new StringBuilder();
            int mau = AdminUi.OK;
            if (m != null) {
                long cl = m - ca.tienMatKyVong;
                sb.append("Chênh lệch tiền mặt: ").append(cl == 0 ? "khớp" : Fmt.tienCoDau(cl)
                        + (cl < 0 ? " (thiếu)" : " (dư)"));
                if (cl != 0) mau = AdminUi.ERROR;
            }
            if (k != null) {
                long cl = k - ca.tienCkKyVong;
                if (sb.length() > 0) sb.append('\n');
                sb.append("Chênh lệch chuyển khoản: ").append(cl == 0 ? "khớp" : Fmt.tienCoDau(cl));
                if (cl != 0 && mau == AdminUi.OK) mau = AdminUi.WARN;
            }
            chenh.setText(sb.toString());
            chenh.setTextColor(mau);
        };
        TextWatcher tw = new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int d) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int d) { }
            @Override public void afterTextChanged(Editable e) { capNhat.run(); }
        };
        mat.addTextChangedListener(tw);
        ck.addTextChangedListener(tw);
        capNhat.run();

        f.show(dlg -> {
            final Long m = Fmt.docTien(mat.getText());
            final Long k = Fmt.docTien(ck.getText());
            if (m == null) {
                mat.setError("Nhập số tiền mặt thực tế");
                return;
            }
            if (k == null) {
                ck.setError("Nhập số tiền chuyển khoản (0 nếu không có)");
                return;
            }
            final String gc = ghiChu.getText().toString().trim();
            final Runnable gui = () -> {
                dlg.setBusy(true);
                run(ApiClient.service().caChot(ca.id, new AdminModels.ChotCaRequest(m, k, gc.isEmpty() ? null : gc)),
                    new Net<CaLam>(this) {
                        @Override protected void ok(CaLam daChot) {
                            dlg.dismiss();
                            toast("Đã chốt ca");
                            hienBienBan(daChot);
                            lamMoi();
                        }
                        @Override protected void loi(ApiErrors.Err e) {
                            dlg.setBusy(false);
                            dlg.hienLoi(e.message);
                        }
                    });
            };
            long cl = m - ca.tienMatKyVong;
            if (cl != 0 && gc.isEmpty()) {
                AdminUi.confirm(c, "Tiền mặt lệch " + Fmt.tienCoDau(cl) + "?",
                        "Số thực tế khác số kỳ vọng và bạn chưa ghi chú lý do. Vẫn chốt ca?", "Vẫn chốt", false, gui);
            } else {
                gui.run();
            }
        });
    }

    // ------------------------------------------------------------------ Lich su

    private void veLichSu() {
        if (dsLichSu == null || !isAdded()) return;
        Context c = requireContext();
        dsLichSu.removeAllViews();
        for (final CaLam ca : lichSu) {
            LinearLayout the = AdminUi.card(c);
            LinearLayout h = AdminUi.row(c);
            h.addView(AdminUi.text(c, Fmt.ngay(ca.moLuc) + "  " + Fmt.gio(ca.moLuc) + " - " + Fmt.gio(ca.dongLuc),
                    15, true, AdminUi.TEXT), AdminUi.chiaDeu());
            long cl = ca.tienChenhLech == null ? 0 : ca.tienChenhLech;
            h.addView(AdminUi.badge(c, cl == 0 ? "Khớp" : Fmt.tienCoDau(cl), cl == 0 ? AdminUi.OK : AdminUi.ERROR));
            the.addView(h);
            the.addView(AdminUi.muted(c, (ca.nhanVienTen == null ? "" : ca.nhanVienTen + " • ")
                    + ca.soDonHoanTat + " đơn • DT " + Fmt.tien(ca.doanhThuCa)));
            the.setOnClickListener(v -> hienBienBan(ca));
            dsLichSu.addView(the);
        }
        if (dangTaiLichSu) {
            dsLichSu.addView(AdminUi.muted(c, "Đang tải..."));
        } else if (loiLichSu != null) {
            dsLichSu.addView(AdminUi.text(c, loiLichSu, 13, false, AdminUi.ERROR));
        } else if (lichSu.isEmpty()) {
            TextView t = AdminUi.muted(c, "Không có ca nào đã chốt trong khoảng này.");
            t.setGravity(Gravity.CENTER);
            dsLichSu.addView(t);
        }
        nutThem.setVisibility(conNua && !dangTaiLichSu ? View.VISIBLE : View.GONE);
    }

    // ------------------------------------------------------------------ Bien ban

    private static void dong(Context c, LinearLayout cha, String nhan, String giaTri, int mau) {
        LinearLayout r = AdminUi.row(c);
        r.setPadding(0, AdminUi.dp(c, 2), 0, AdminUi.dp(c, 2));
        r.addView(AdminUi.muted(c, nhan), AdminUi.chiaDeu());
        r.addView(AdminUi.text(c, giaTri, 14, true, mau));
        cha.addView(r);
    }

    /** Bien ban chot ca day du: gio, doanh thu, ky vong, thuc te, chenh lech. */
    private void hienBienBan(CaLam ca) {
        Context c = requireContext();
        ScrollView cuon = new ScrollView(c);
        LinearLayout nd = new LinearLayout(c);
        nd.setOrientation(LinearLayout.VERTICAL);
        nd.setPadding(AdminUi.dp(c, 20), AdminUi.dp(c, 8), AdminUi.dp(c, 20), 0);
        cuon.addView(nd);
        nd.addView(AdminUi.muted(c, (ca.chiNhanhTen == null ? tenChiNhanh() : ca.chiNhanhTen)
                + (ca.nhanVienTen == null ? "" : " • " + ca.nhanVienTen)));
        dong(c, nd, "Mở ca", Fmt.ngayGioDayDu(ca.moLuc), AdminUi.TEXT);
        dong(c, nd, "Chốt ca", ca.dongLuc == null ? "Chưa chốt" : Fmt.ngayGioDayDu(ca.dongLuc), AdminUi.TEXT);
        if (ca.dongLuc != null) dong(c, nd, "Thời lượng", Fmt.thoiLuong(ca.moLuc, ca.dongLuc), AdminUi.TEXT);
        nd.addView(AdminUi.duong(c));
        dong(c, nd, "Đơn hoàn tất", String.valueOf(ca.soDonHoanTat), AdminUi.TEXT);
        dong(c, nd, "Đơn hủy", String.valueOf(ca.soDonHuy), AdminUi.TEXT);
        dong(c, nd, "Tổng tiền giảm", Fmt.tien(ca.tongTienGiam), AdminUi.TEXT);
        dong(c, nd, "Doanh thu ca", Fmt.tien(ca.doanhThuCa), AdminUi.TEXT);
        nd.addView(AdminUi.duong(c));
        dong(c, nd, "Tiền đầu ca", Fmt.tien(ca.tienDauCa), AdminUi.TEXT);
        dong(c, nd, "Tiền mặt từ đơn hàng", Fmt.tien(ca.tienMatHeThong), AdminUi.TEXT);
        dong(c, nd, "Tiền mặt kỳ vọng", Fmt.tien(ca.tienMatKyVong), AdminUi.TEXT);
        if (ca.tienMatThucTe != null) {
            dong(c, nd, "Tiền mặt thực tế", Fmt.tien(ca.tienMatThucTe), AdminUi.TEXT);
            long cl = ca.tienChenhLech == null ? 0 : ca.tienChenhLech;
            dong(c, nd, "Chênh lệch tiền mặt", cl == 0 ? "Khớp" : Fmt.tienCoDau(cl), cl == 0 ? AdminUi.OK : AdminUi.ERROR);
        }
        dong(c, nd, "Chuyển khoản kỳ vọng", Fmt.tien(ca.tienCkKyVong), AdminUi.TEXT);
        if (ca.tienCkThucTe != null) {
            dong(c, nd, "Chuyển khoản thực nhận", Fmt.tien(ca.tienCkThucTe), AdminUi.TEXT);
            long cl = ca.chenhLechCk == null ? 0 : ca.chenhLechCk;
            dong(c, nd, "Chênh lệch chuyển khoản", cl == 0 ? "Khớp" : Fmt.tienCoDau(cl), cl == 0 ? AdminUi.OK : AdminUi.WARN);
        }
        if (ca.ghiChu != null && !ca.ghiChu.isEmpty()) {
            nd.addView(AdminUi.duong(c));
            nd.addView(AdminUi.muted(c, "Ghi chú: " + ca.ghiChu));
        }
        AdminUi.info(c, ca.dangMo() ? "Ca đang mở" : "Biên bản chốt ca", cuon);
    }
}
