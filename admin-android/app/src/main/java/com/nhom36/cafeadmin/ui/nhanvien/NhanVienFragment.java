package com.nhom36.cafeadmin.ui.nhanvien;

import android.content.Context;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.AdminModels.NhanVien;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.JsonBodies;
import java.nio.charset.StandardCharsets;
import com.nhom36.cafeadmin.ui.AdminUi;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.BranchRepo;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Quản trị tài khoản quản lý chi nhánh. */
public class NhanVienFragment extends ScreenFragment {

    private static final String[] LOC_NHAN = {"Tất cả", "Đang hoạt động", "Đã khóa"};

    public static NhanVienFragment newInstance() {
        return voiChiNhanh(new NhanVienFragment(), null);
    }

    private final List<NhanVien> dsNv = new ArrayList<>();
    private final List<Long> dangLam = new ArrayList<>();
    private int loc = 0;
    private String tuKhoa = "";
    private TextView tvTongKet;
    private LinearLayout ds;
    private AlertDialog hopMatKhauTam;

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
        if (hopMatKhauTam != null) hopMatKhauTam.dismiss();
        dangLam.clear();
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
                String form = pendingForm();
                if ("employee-create".equals(form)) hoiThem();
                else if (form != null) for (NhanVien employee : dsNv) {
                    if (form.equals("employee-edit:" + employee.id)) { hoiSua(employee); break; }
                }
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
            if (loc == 1 && n.biKhoa) continue;
            if (loc == 2 && !n.biKhoa) continue;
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

    private View taoThe(final Context c, final NhanVien n) {
        LinearLayout the = AdminUi.card(c);
        boolean ban = dangLam.contains(n.id);

        LinearLayout h = AdminUi.row(c);
        h.addView(AdminUi.text(c, n.hoTen, 17, true, AdminUi.TEXT), AdminUi.chiaDeu());
        h.addView(AdminUi.badge(c, "Quản lý", AdminUi.INFO));
        the.addView(h);
        the.addView(AdminUi.muted(c, n.sdt + (n.email == null || n.email.isEmpty() ? "" : "  •  " + n.email)));
        the.addView(AdminUi.muted(c, n.chiNhanhTen != null ? n.chiNhanhTen : BranchRepo.ten(n.chiNhanhId)));
        if (n.soCaDaLam != null) the.addView(AdminUi.muted(c, n.soCaDaLam + " ca đã làm"));
        if (n.biKhoa) the.addView(AdminUi.badge(c, "Đã khóa", AdminUi.ERROR));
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
        if (laChuChuoi() && "QUAN_LY".equals(n.vaiTro)) {
            Button reset = AdminUi.button(c, "Đặt lại mật khẩu", AdminUi.NUT_VIEN);
            reset.setEnabled(!ban);
            reset.setOnClickListener(v -> AdminUi.confirm(c, "Đặt lại mật khẩu của " + n.hoTen + "?",
                    "Máy chủ sẽ tạo mật khẩu tạm. Mật khẩu hiện tại sẽ mất hiệu lực khi đăng nhập.",
                    "Đặt lại", false, () -> datLaiMatKhau(n)));
            a.addView(reset, AdminUi.lechTrai(c, 8));
        }
        android.widget.HorizontalScrollView hs = new android.widget.HorizontalScrollView(c);
        hs.setHorizontalScrollBarEnabled(false);
        hs.addView(a);
        the.addView(hs);
        return the;
    }

    // ------------------------------------------------------------------ Thao tac

    private void datLaiMatKhau(NhanVien nhanVien) {
        if (!isCurrentScreen() || !laChuChuoi() || !"QUAN_LY".equals(nhanVien.vaiTro)
                || dangLam.contains(nhanVien.id)) return;
        dangLam.add(nhanVien.id);
        ve();
        run(ApiClient.service().nhanVienDatLaiMatKhau(nhanVien.id, new AdminModels.DatLaiMatKhauRequest()),
                new Net<AdminModels.DatLaiMatKhauResponse>(this) {
            @Override protected void ok(AdminModels.DatLaiMatKhauResponse response) {
                dangLam.remove(Long.valueOf(nhanVien.id));
                ve();
                if (response != null && response.daDatLai && response.id == nhanVien.id
                        && response.matKhauTam != null && !response.matKhauTam.isEmpty()) {
                    hienMatKhauTam(response.matKhauTam);
                    response.matKhauTam = null;
                } else {
                    toast("Không nhận được mật khẩu tạm. Hãy kiểm tra trước khi đặt lại lần nữa.");
                }
            }

            @Override protected void loi(ApiErrors.Err e) {
                dangLam.remove(Long.valueOf(nhanVien.id));
                ve();
                toast(e.http == 0 || e.http >= 500
                        ? "Chưa xác định kết quả. Hãy kiểm tra trước khi đặt lại lần nữa." : e.message);
            }
        });
    }

    private void hienMatKhauTam(String matKhau) {
        if (hopMatKhauTam != null) hopMatKhauTam.dismiss();
        Context c = requireContext();
        LinearLayout noiDung = new LinearLayout(c);
        noiDung.setOrientation(LinearLayout.VERTICAL);
        int pad = AdminUi.dp(c, 20);
        noiDung.setPadding(pad, pad, pad, 0);
        TextView giaTri = AdminUi.text(c, matKhau, 22, true, AdminUi.TEXT);
        giaTri.setSaveEnabled(false);
        noiDung.addView(giaTri);
        AdminUi.gap(c, noiDung, 12);
        noiDung.addView(AdminUi.muted(c, "Mật khẩu chỉ hiển thị ở đây. Gửi riêng cho nhân viên và nhắc họ đổi sau khi đăng nhập."));

        AlertDialog dlg = new AlertDialog.Builder(c)
                .setTitle("Mật khẩu tạm")
                .setView(noiDung)
                .setPositiveButton("Đóng", null)
                .create();
        Window window = dlg.getWindow();
        if (window == null) {
            giaTri.setText("");
            toast("Không mở được hộp thoại bảo mật để hiển thị mật khẩu tạm.");
            return;
        }
        window.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        dlg.setOnDismissListener(dismissed -> {
            giaTri.setText("");
            if (hopMatKhauTam == dlg) hopMatKhauTam = null;
        });
        hopMatKhauTam = dlg;
        dlg.show();
    }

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
                toast(e.http == 0 || e.http >= 500
                        ? "Chưa xác định kết quả. Đang tải lại danh sách nhân viên." : e.message);
                taiLai();
            }
        });
    }

    static List<AdminModels.ChiNhanh> activeBranches(List<AdminModels.ChiNhanh> scope) {
        List<AdminModels.ChiNhanh> branches = new ArrayList<>();
        for (AdminModels.ChiNhanh branch : scope) {
            if (branch.dangHoatDong) branches.add(branch);
        }
        return branches;
    }

    private static FormDialog.IdChoice branchChoice(FormDialog form, List<AdminModels.ChiNhanh> branches,
                                                     String noChangeLabel) {
        List<String> names = new ArrayList<>();
        List<Integer> ids = new ArrayList<>();
        names.add(noChangeLabel);
        ids.add(null);
        for (AdminModels.ChiNhanh branch : branches) {
            names.add(branch.ten);
            ids.add(branch.id);
        }
        return form.addIdChoice("Chi nhánh", names, ids);
    }

    private void hoiThem() {
        BranchRepo.refresh(this, (branches, err) -> {
            if (err != null) toast(err.message);
            else moThem(activeBranches(branches));
        });
    }

    private void moThem(List<AdminModels.ChiNhanh> cn) {
        final Context c = requireContext();
        final FormDialog f = new FormDialog(c, "Thêm nhân viên", "Thêm");
        final EditText ten = f.addText("Họ tên", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "");
        final EditText sdt = f.addText("Số điện thoại (dùng để đăng nhập)", "", InputType.TYPE_CLASS_PHONE, "09xxxxxxxx");
        final EditText mk = f.addText("Mật khẩu (ít nhất 6 ký tự, tối đa 72 byte)", "", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD, "");
        final EditText email = f.addText("Email (không bắt buộc)", "", InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS | InputType.TYPE_CLASS_TEXT, "");
        final FormDialog.IdChoice chiNhanh = branchChoice(f, cn, "Chọn chi nhánh đang hoạt động");
        showDraftForm("employee-create", f, dlg -> {
            String hoTen = ten.getText().toString().trim();
            String so = sdt.getText().toString().trim();
            String pass = mk.getText().toString();
            String mail = email.getText().toString().trim();
            if (hoTen.isEmpty() || hoTen.length() > 100) {
                ten.setError("Nhập họ tên từ 1 đến 100 ký tự");
                return;
            }
            if (!so.matches("0[0-9]{9,10}")) {
                sdt.setError("Số điện thoại gồm 10-11 chữ số, bắt đầu bằng 0");
                return;
            }
            if (pass.length() < 6 || pass.getBytes(StandardCharsets.UTF_8).length > 72) {
                mk.setError("Mật khẩu ít nhất 6 ký tự và tối đa 72 byte UTF-8");
                return;
            }
            if (!mail.isEmpty() && (mail.length() > 120 || !android.util.Patterns.EMAIL_ADDRESS.matcher(mail).matches())) {
                email.setError("Email không hợp lệ");
                return;
            }
            Integer selected = chiNhanh.get();
            if (selected == null) {
                dlg.hienLoi("Cần chọn chi nhánh đang hoạt động.");
                return;
            }
            AdminModels.NhanVienTaoRequest rq = new AdminModels.NhanVienTaoRequest();
            rq.hoTen = hoTen;
            rq.sdt = so;
            rq.matKhau = pass;
            rq.email = mail.isEmpty() ? null : mail;
            rq.chiNhanhId = selected;
            dlg.setBusy(true);
            run(ApiClient.service().nhanVienCreate(rq), new Net<NhanVien>(this) {
                @Override protected void ok(NhanVien r) {
                    dlg.dismiss();
                    toast("Đã thêm " + r.hoTen);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.mutationError(e, NhanVienFragment.this::taiLai);
                }
            });
        });
    }

    private void hoiSua(final NhanVien n) {
        BranchRepo.refresh(this, (branches, err) -> {
            if (err != null) toast(err.message);
            else moSua(n, branches);
        });
    }

    private void moSua(final NhanVien n, List<AdminModels.ChiNhanh> branches) {
        final Context c = requireContext();
        final FormDialog f = new FormDialog(c, "Sửa " + n.hoTen, "Lưu");
        final EditText ten = f.addText("Họ tên", n.hoTen, InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "");
        final EditText sdt = f.addText("Số điện thoại", n.sdt, InputType.TYPE_CLASS_PHONE, "09xxxxxxxx");
        final EditText email = f.addText("Email (để trống = xóa email)", n.email == null ? "" : n.email,
                InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS | InputType.TYPE_CLASS_TEXT, "");
        List<AdminModels.ChiNhanh> destinations = activeBranches(branches);
        destinations.removeIf(branch -> n.chiNhanhId != null && branch.id == n.chiNhanhId);
        String current = "Giữ nguyên chi nhánh" + (n.chiNhanhId == null ? "" : " #" + n.chiNhanhId);
        for (AdminModels.ChiNhanh branch : branches) {
            if (n.chiNhanhId != null && branch.id == n.chiNhanhId) {
                current = "Giữ nguyên " + branch.ten + (branch.dangHoatDong ? "" : " (tạm nghỉ)");
                break;
            }
        }
        final FormDialog.IdChoice chiNhanh = branchChoice(f, destinations, current);
        f.addGhiChu("Chọn chi nhánh khác để điều chuyển. Cần chốt ca đang mở trước khi điều chuyển.");
        showDraftForm("employee-edit:" + n.id, f, dlg -> {
            String hoTen = ten.getText().toString().trim();
            String mail = email.getText().toString().trim();
            if (hoTen.isEmpty() || hoTen.length() > 100) {
                ten.setError("Nhập họ tên từ 1 đến 100 ký tự");
                return;
            }
            if (!mail.isEmpty() && (mail.length() > 120 || !android.util.Patterns.EMAIL_ADDRESS.matcher(mail).matches())) {
                email.setError("Email không hợp lệ");
                return;
            }
            String so = sdt.getText().toString().trim();
            if (!so.matches("0[0-9]{9,10}")) { sdt.setError("Số điện thoại không hợp lệ"); return; }
            dlg.setBusy(true);
            run(ApiClient.service().nhanVienUpdate(n.id,
                    JsonBodies.employeeUpdate(hoTen, so, mail.isEmpty() ? null : mail, chiNhanh.get())),
                    new Net<NhanVien>(this) {
                @Override protected void ok(NhanVien r) {
                    dlg.dismiss();
                    toast("Đã lưu " + r.hoTen);
                    taiLaiYenLang();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dlg.mutationError(e, NhanVienFragment.this::taiLai);
                }
            });
        });
    }
}
