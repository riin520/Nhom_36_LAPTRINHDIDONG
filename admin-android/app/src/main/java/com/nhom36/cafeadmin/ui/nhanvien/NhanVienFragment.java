package com.nhom36.cafeadmin.ui.nhanvien;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import com.nhom36.cafeadmin.VaiTro;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.AdminModels.NhanVien;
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
 * Quan ly nhan vien (chi CHU_CHUOI): them, sua, khoa / mo khoa, dat lai mat khau.
 * Vai tro: Quan ly, Phuc vu, Pha che (gan 1 chi nhanh) va Chu chuoi (toan chuoi).
 * Mat khau tam do server sinh ra chi hien MOT LAN sau khi dat lai.
 */
public class NhanVienFragment extends ScreenFragment {

    // Chi so chip: 0 tat ca, 1..4 theo vai tro (LOC_VAI_TRO[i-1]), 5 da khoa.
    private static final String[] LOC_NHAN = {"Tất cả", "Quản lý", "Phục vụ", "Pha chế", "Chủ chuỗi", "Đã khóa"};
    private static final String[] LOC_VAI_TRO = {VaiTro.QUAN_LY, VaiTro.PHUC_VU, VaiTro.PHA_CHE, VaiTro.CHU_CHUOI};
    private static final int LOC_DA_KHOA = 5;

    // Thu tu trong o chon vai tro o form them / sua.
    private static final String[] CHON_VAI_TRO = {VaiTro.QUAN_LY, VaiTro.PHUC_VU, VaiTro.PHA_CHE, VaiTro.CHU_CHUOI};
    private static final List<String> CHON_VAI_TRO_NHAN =
            Arrays.asList("Quản lý chi nhánh", "Phục vụ", "Pha chế", "Chủ chuỗi");

    public static NhanVienFragment newInstance() {
        return voiChiNhanh(new NhanVienFragment(), null);
    }

    private final List<NhanVien> dsNv = new ArrayList<>();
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

    @Override
    protected View buildContent(Context c) {
        LinearLayout goc = new LinearLayout(c);
        goc.setOrientation(LinearLayout.VERTICAL);
        goc.setPadding(AdminUi.dp(c, 12), AdminUi.dp(c, 10), AdminUi.dp(c, 12), 0);

        tvTongKet = AdminUi.text(c, "", 15, true, AdminUi.TEXT);
        goc.addView(tvTongKet);
        AdminUi.gap(c, goc, 6);

        Button them = AdminUi.button(c, "+ Thêm nhân viên", AdminUi.NUT_CHINH);
        them.setOnClickListener(v -> hoiThem());
        goc.addView(them);
        AdminUi.gap(c, goc, 8);

        goc.addView(new ChipBar(c, LOC_NHAN, loc, i -> {
            loc = i;
            ve();
        }).view());
        AdminUi.gap(c, goc, 6);

        EditText oTim = AdminUi.input(c, "Tìm theo tên hoặc số điện thoại...", InputType.TYPE_CLASS_TEXT);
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

    @Override
    protected void load() {
        if (!laChuChuoi()) {
            showError("Chỉ chủ chuỗi mới quản lý được nhân viên.");
            return;
        }
        BranchRepo.ensure(this, (list, err) -> { /* de san cho form */ });
        run(ApiClient.service().nhanVienList(), new Net<List<NhanVien>>(this) {
            @Override protected void ok(List<NhanVien> b) {
                dsNv.clear();
                if (b != null) dsNv.addAll(b);
                showContent();
                ve();
            }
            @Override protected void loi(ApiErrors.Err e) {
                showError(e.message);
            }
        });
    }

    private void taiLaiYenLang() {
        run(ApiClient.service().nhanVienList(), new Net<List<NhanVien>>(this) {
            @Override protected void ok(List<NhanVien> b) {
                dsNv.clear();
                if (b != null) dsNv.addAll(b);
                ve();
            }
            @Override protected void loi(ApiErrors.Err e) {
                toast(e.message);
            }
        });
    }

    // ------------------------------------------------------------------ Hien thi

    private void ve() {
        if (ds == null || !isAdded()) return;
        Context c = requireContext();
        ds.removeAllViews();
        int khoa = 0;
        for (NhanVien n : dsNv) if (n.biKhoa) khoa++;
        tvTongKet.setText("Tổng " + dsNv.size() + " nhân viên  •  Đã khóa " + khoa);

        String k = tuKhoa.toLowerCase(Locale.ROOT);
        int dem = 0;
        for (NhanVien n : dsNv) {
            if (loc >= 1 && loc <= LOC_VAI_TRO.length && !LOC_VAI_TRO[loc - 1].equals(n.vaiTro)) continue;
            if (loc == LOC_DA_KHOA && !n.biKhoa) continue;
            if (!k.isEmpty()) {
                String ten = n.hoTen == null ? "" : n.hoTen.toLowerCase(Locale.ROOT);
                String sdt = n.sdt == null ? "" : n.sdt;
                if (!ten.contains(k) && !sdt.contains(k)) continue;
            }
            ds.addView(taoThe(c, n));
            dem++;
        }
        if (dem == 0) {
            TextView t = AdminUi.muted(c, dsNv.isEmpty() ? "Chưa có nhân viên nào." : "Không có ai khớp bộ lọc.");
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, AdminUi.dp(c, 40), 0, 0);
            ds.addView(t);
        }
    }

    private static int mauVaiTro(String vaiTro) {
        if (VaiTro.CHU_CHUOI.equals(vaiTro)) return AdminUi.PRIMARY;
        if (VaiTro.PHUC_VU.equals(vaiTro)) return AdminUi.OK;
        if (VaiTro.PHA_CHE.equals(vaiTro)) return AdminUi.WARN;
        return AdminUi.INFO;
    }

    private static int viTriVaiTro(String vaiTro) {
        for (int i = 0; i < CHON_VAI_TRO.length; i++) if (CHON_VAI_TRO[i].equals(vaiTro)) return i;
        return 0;
    }

    private View taoThe(final Context c, final NhanVien n) {
        LinearLayout the = AdminUi.card(c);
        boolean ban = dangLam.contains(n.id);

        LinearLayout h = AdminUi.row(c);
        h.addView(AdminUi.text(c, n.hoTen, 17, true, AdminUi.TEXT), AdminUi.chiaDeu());
        boolean cc = VaiTro.CHU_CHUOI.equals(n.vaiTro);
        h.addView(AdminUi.badge(c, VaiTro.ten(n.vaiTro), mauVaiTro(n.vaiTro)));
        the.addView(h);
        the.addView(AdminUi.muted(c, n.sdt + (n.email == null || n.email.isEmpty() ? "" : "  •  " + n.email)));
        the.addView(AdminUi.muted(c, cc ? "Toàn chuỗi"
                : (n.chiNhanhTen != null ? n.chiNhanhTen : BranchRepo.ten(n.chiNhanhId))));
        String ca = n.soCaDaLam + " ca đã làm" + (n.caGanNhat == null ? "" : "  •  gần nhất " + Fmt.ngay(n.caGanNhat));
        the.addView(AdminUi.muted(c, ca));

        if (n.biKhoa || n.dangCoCaMo) {
            LinearLayout nhan = AdminUi.row(c);
            nhan.setPadding(0, AdminUi.dp(c, 6), 0, 0);
            if (n.biKhoa) nhan.addView(AdminUi.badge(c, "Đã khóa", AdminUi.ERROR));
            if (n.dangCoCaMo) nhan.addView(AdminUi.badge(c, "Đang có ca mở", AdminUi.OK), AdminUi.lechTrai(c, 8));
            the.addView(nhan);
        }
        AdminUi.gap(c, the, 8);

        LinearLayout a = AdminUi.row(c);
        Button sua = AdminUi.button(c, "Sửa", AdminUi.NUT_VIEN);
        sua.setOnClickListener(v -> hoiSua(n));
        sua.setEnabled(!ban);
        a.addView(sua);
        Button khoa = AdminUi.button(c, n.biKhoa ? "Mở khóa" : "Khóa", n.biKhoa ? AdminUi.NUT_VIEN : AdminUi.NUT_NGUY_HIEM);
        khoa.setOnClickListener(v -> {
            if (n.biKhoa) {
                datKhoa(n, false);
            } else {
                AdminUi.confirm(c, "Khóa " + n.hoTen + "?",
                        "Nhân viên sẽ bị đăng xuất và không đăng nhập được cho đến khi mở khóa.", "Khóa", true,
                        () -> datKhoa(n, true));
            }
        });
        khoa.setEnabled(!ban);
        a.addView(khoa, AdminUi.lechTrai(c, 8));
        Button mk = AdminUi.button(c, "Đặt lại mật khẩu", AdminUi.NUT_VIEN);
        mk.setOnClickListener(v -> AdminUi.confirm(c, "Đặt lại mật khẩu của " + n.hoTen + "?",
                "Hệ thống tạo mật khẩu tạm và chỉ hiện đúng một lần. Mật khẩu cũ không dùng được nữa.",
                "Đặt lại", false, () -> datLaiMatKhau(n)));
        mk.setEnabled(!ban);
        a.addView(mk, AdminUi.lechTrai(c, 8));
        android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(c);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(a);
        the.addView(hs);
        return the;
    }

    // ------------------------------------------------------------------ Thao tac

    private void datKhoa(final NhanVien n, final boolean khoa) {
        dangLam.add(n.id);
        ve();
        run(ApiClient.service().nhanVienKhoa(n.id, new AdminModels.KhoaRequest(khoa)), new Net<NhanVien>(this) {
            @Override protected void ok(NhanVien r) {
                dangLam.remove(Long.valueOf(n.id));
                toast(khoa ? "Đã khóa " + n.hoTen : "Đã mở khóa " + n.hoTen);
                taiLaiYenLang();
            }
            @Override protected void loi(ApiErrors.Err e) {
                dangLam.remove(Long.valueOf(n.id));
                toast(e.message);
                ve();
            }
        });
    }

    private void datLaiMatKhau(final NhanVien n) {
        dangLam.add(n.id);
        ve();
        run(ApiClient.service().nhanVienDatLaiMatKhau(n.id, new AdminModels.DatLaiMatKhauRequest()),
            new Net<AdminModels.DatLaiMatKhauResponse>(this) {
                @Override protected void ok(AdminModels.DatLaiMatKhauResponse r) {
                    dangLam.remove(Long.valueOf(n.id));
                    ve();
                    hienMatKhauTam(n, r == null ? null : r.matKhauTam);
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dangLam.remove(Long.valueOf(n.id));
                    toast(e.message);
                    ve();
                }
            });
    }

    private void hienMatKhauTam(final NhanVien n, final String mk) {
        Context c = requireContext();
        LinearLayout nd = new LinearLayout(c);
        nd.setOrientation(LinearLayout.VERTICAL);
        nd.setPadding(AdminUi.dp(c, 20), AdminUi.dp(c, 12), AdminUi.dp(c, 20), 0);
        nd.addView(AdminUi.muted(c, "Mật khẩu tạm của " + n.hoTen + " (SĐT " + n.sdt + "):"));
        TextView v = AdminUi.text(c, mk == null ? "(không có)" : mk, 26, true, AdminUi.TEXT);
        v.setTextIsSelectable(true);
        v.setPadding(0, AdminUi.dp(c, 8), 0, AdminUi.dp(c, 8));
        nd.addView(v);
        nd.addView(AdminUi.text(c, "Mật khẩu chỉ hiện MỘT LẦN. Hãy gửi cho nhân viên qua kênh riêng và nhắc đổi sau khi đăng nhập.",
                13, false, AdminUi.WARN));
        new AlertDialog.Builder(c)
                .setTitle("Đã đặt lại mật khẩu")
                .setView(nd)
                .setCancelable(false)
                .setNeutralButton("Sao chép", null)
                .setPositiveButton("Đã ghi lại", null)
                .show()
                .getButton(AlertDialog.BUTTON_NEUTRAL)
                .setOnClickListener(x -> {
                    ClipboardManager cm = (ClipboardManager) requireContext().getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null && mk != null) {
                        cm.setPrimaryClip(ClipData.newPlainText("mat_khau_tam", mk));
                        toast("Đã sao chép mật khẩu tạm");
                    }
                });
    }

    private static int viTriChiNhanh(List<AdminModels.ChiNhanh> cn, Integer id) {
        for (int i = 0; i < cn.size(); i++) if (id != null && cn.get(i).id == id) return i;
        return 0;
    }

    private static List<String> tenChiNhanh(List<AdminModels.ChiNhanh> cn) {
        List<String> r = new ArrayList<>();
        for (AdminModels.ChiNhanh c : cn) r.add(c.ten);
        if (r.isEmpty()) r.add("(chưa tải được danh sách chi nhánh)");
        return r;
    }

    private void hoiThem() {
        final Context c = requireContext();
        final List<AdminModels.ChiNhanh> cn = BranchRepo.cached();
        final FormDialog f = new FormDialog(c, "Thêm nhân viên", "Thêm");
        final EditText ten = f.addText("Họ tên", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "");
        final EditText sdt = f.addText("Số điện thoại (dùng để đăng nhập)", "", InputType.TYPE_CLASS_PHONE, "09xxxxxxxx");
        final EditText mk = f.addText("Mật khẩu (6-72 ký tự)", "", InputType.TYPE_CLASS_TEXT, "");
        final EditText email = f.addText("Email (không bắt buộc)", "", InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS | InputType.TYPE_CLASS_TEXT, "");
        final Spinner vt = f.addChon("Vai trò", CHON_VAI_TRO_NHAN, 0);
        final Spinner chiNhanh = f.addChon("Chi nhánh (bắt buộc với Quản lý, Phục vụ, Pha chế)", tenChiNhanh(cn), 0);
        f.show(dlg -> {
            String hoTen = ten.getText().toString().trim();
            String so = sdt.getText().toString().trim();
            String pass = mk.getText().toString();
            String mail = email.getText().toString().trim();
            String vaiTroChon = CHON_VAI_TRO[vt.getSelectedItemPosition()];
            boolean theoChiNhanh = VaiTro.thuocMotChiNhanh(vaiTroChon);
            if (hoTen.isEmpty()) {
                ten.setError("Nhập họ tên");
                return;
            }
            if (!so.matches("0[0-9]{9,10}")) {
                sdt.setError("Số điện thoại gồm 10-11 chữ số, bắt đầu bằng 0");
                return;
            }
            if (pass.length() < 6 || pass.length() > 72) {
                mk.setError("Mật khẩu từ 6 đến 72 ký tự");
                return;
            }
            if (!mail.isEmpty() && !android.util.Patterns.EMAIL_ADDRESS.matcher(mail).matches()) {
                email.setError("Email không hợp lệ");
                return;
            }
            if (theoChiNhanh && cn.isEmpty()) {
                dlg.hienLoi("Chưa tải được danh sách chi nhánh. Đóng form và thử lại.");
                return;
            }
            AdminModels.NhanVienTaoRequest rq = new AdminModels.NhanVienTaoRequest();
            rq.hoTen = hoTen;
            rq.sdt = so;
            rq.matKhau = pass;
            rq.email = mail.isEmpty() ? null : mail;
            rq.vaiTro = vaiTroChon;
            rq.chiNhanhId = theoChiNhanh ? cn.get(chiNhanh.getSelectedItemPosition()).id : null;
            dlg.setBusy(true);
            run(ApiClient.service().nhanVienCreate(rq), new Net<NhanVien>(this) {
                @Override protected void ok(NhanVien r) {
                    dlg.dismiss();
                    toast("Đã thêm " + r.hoTen);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.setBusy(false);
                    dlg.hienLoi(e.message);
                }
            });
        });
    }

    private void hoiSua(final NhanVien n) {
        final Context c = requireContext();
        final List<AdminModels.ChiNhanh> cn = BranchRepo.cached();
        final FormDialog f = new FormDialog(c, "Sửa " + n.hoTen, "Lưu");
        final EditText ten = f.addText("Họ tên", n.hoTen, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "");
        final EditText email = f.addText("Email (để trống = xóa email)", n.email == null ? "" : n.email,
                InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS | InputType.TYPE_CLASS_TEXT, "");
        final Spinner vt = f.addChon("Vai trò", CHON_VAI_TRO_NHAN, viTriVaiTro(n.vaiTro));
        final Spinner chiNhanh = f.addChon("Chi nhánh (bắt buộc với Quản lý, Phục vụ, Pha chế)", tenChiNhanh(cn), viTriChiNhanh(cn, n.chiNhanhId));
        f.addGhiChu("Không đổi được vai trò/chi nhánh khi nhân viên đang có ca mở. Số điện thoại không đổi được.");
        f.show(dlg -> {
            String hoTen = ten.getText().toString().trim();
            String mail = email.getText().toString().trim();
            String vaiTroChon = CHON_VAI_TRO[vt.getSelectedItemPosition()];
            boolean theoChiNhanh = VaiTro.thuocMotChiNhanh(vaiTroChon);
            if (hoTen.isEmpty()) {
                ten.setError("Nhập họ tên");
                return;
            }
            if (!mail.isEmpty() && !android.util.Patterns.EMAIL_ADDRESS.matcher(mail).matches()) {
                email.setError("Email không hợp lệ");
                return;
            }
            if (theoChiNhanh && cn.isEmpty()) {
                dlg.hienLoi("Chưa tải được danh sách chi nhánh. Đóng form và thử lại.");
                return;
            }
            AdminModels.NhanVienSuaRequest rq = new AdminModels.NhanVienSuaRequest();
            rq.hoTen = hoTen;
            rq.email = mail; // chuoi rong = xoa email
            rq.vaiTro = vaiTroChon;
            rq.chiNhanhId = theoChiNhanh ? cn.get(chiNhanh.getSelectedItemPosition()).id : null;
            dlg.setBusy(true);
            run(ApiClient.service().nhanVienUpdate(n.id, rq), new Net<NhanVien>(this) {
                @Override protected void ok(NhanVien r) {
                    dlg.dismiss();
                    toast("Đã lưu " + r.hoTen);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.setBusy(false);
                    dlg.hienLoi(e.message);
                }
            });
        });
    }
}
