package com.nhom36.cafeadmin.ui;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.lifecycle.ViewModel;
import androidx.lifecycle.ViewModelProvider;
import java.io.OutputStream;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import com.nhom36.cafeadmin.Log;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.BanResponse;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.QrImage;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Man hinh Ban & ma QR: them / doi ten / bat-tat ban, xem - luu - doi ma QR de in dan len ban.
 * Luu y: "dang_dung" cua ban nghia la BAN DANG BAT (khach quet QR duoc), khong phai "co khach ngoi".
 */
public class BanQrFragment extends ScreenFragment {

    private static final String[] LOC_NHAN = {"Tất cả", "Đang bật", "Đã tắt"};
    private static final int CANH_QR_PX = 720;

    public static BanQrFragment newInstance(Integer chiNhanhId) {
        return voiChiNhanh(new BanQrFragment(), chiNhanhId);
    }

    private int loc = 0;
    private String tuKhoa = "";
    private final List<BanResponse> dsBan = new ArrayList<>();
    private final Set<Integer> dangLam = new HashSet<>();

    private TextView tvTongKet;
    private LinearLayout ds;
    private QrExport export;

    public static final class QrExport extends ViewModel {
        private Bitmap image;
    }

    private final ActivityResultLauncher<String> saveQr = registerForActivityResult(
            new ActivityResultContracts.CreateDocument("image/png"), uri -> {
                Bitmap image = export.image;
                export.image = null;
                if (uri == null || image == null) return;
                try (OutputStream out = requireContext().getContentResolver().openOutputStream(uri)) {
                    if (out == null || !image.compress(Bitmap.CompressFormat.PNG, 100, out)) {
                        toast("Không lưu được ảnh QR.");
                    } else toast("Đã lưu ảnh QR.");
                } catch (java.io.IOException error) { toast("Không lưu được ảnh QR."); }
            });

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        export = new ViewModelProvider(this).get(QrExport.class);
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

        LinearLayout nut = AdminUi.row(c);
        Button them = AdminUi.button(c, "+ Thêm bàn", AdminUi.NUT_CHINH);
        them.setOnClickListener(v -> hoiThemBan());
        nut.addView(them);
        Button nhieu = AdminUi.button(c, "Thêm nhiều", AdminUi.NUT_VIEN);
        nhieu.setOnClickListener(v -> hoiThemNhieu());
        nut.addView(nhieu, AdminUi.lechTrai(c, 8));
        Button luuHet = AdminUi.button(c, "Lưu tất cả QR", AdminUi.NUT_VIEN);
        luuHet.setOnClickListener(v -> luuTatCaQr());
        nut.addView(luuHet, AdminUi.lechTrai(c, 8));
        HorizontalWrap.them(goc, nut, c);
        AdminUi.gap(c, goc, 8);

        ChipBar locBar = new ChipBar(c, LOC_NHAN, loc, i -> {
            loc = i;
            veDanhSach();
        });
        goc.addView(locBar.view());
        AdminUi.gap(c, goc, 6);

        EditText oTim = AdminUi.input(c, "Tìm tên bàn...", InputType.TYPE_CLASS_TEXT);
        oTim.setText(tuKhoa);
        oTim.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int a, int b, int d) { }
            @Override public void onTextChanged(CharSequence s, int a, int b, int d) { }
            @Override public void afterTextChanged(Editable e) {
                tuKhoa = e.toString().trim();
                veDanhSach();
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

    /** Bao hang nut trong HorizontalScrollView de khong tran man hinh nho. */
    private static final class HorizontalWrap {
        static void them(LinearLayout cha, View hang, Context c) {
            android.widget.HorizontalScrollView h = new android.widget.HorizontalScrollView(c);
            h.setHorizontalScrollBarEnabled(false);
            h.addView(hang);
            cha.addView(h);
        }
    }

    // ------------------------------------------------------------------ Tai du lieu

    @Override
    protected void load() {
        if (chiNhanhId == null) {
            showError("Hãy chọn chi nhánh ở mục \"Chi nhánh\" trong menu trước khi xem danh sách bàn.");
            return;
        }
        run(ApiClient.service().banList(chiNhanhId), new Net<List<BanResponse>>(this) {
            @Override protected void ok(List<BanResponse> b) {
                dsBan.clear();
                if (b != null) dsBan.addAll(b);
                showContent();
                veDanhSach();
                phucHoiFormBan();
            }
            @Override protected void loi(ApiErrors.Err e) {
                showError(e.message);
            }
        });
    }

    /** Tai lai am tham sau khi them/sua/xoa (khong nhay vong xoay). */
    private void taiLaiYenLang() {
        if (chiNhanhId == null) return;
        run(ApiClient.service().banList(chiNhanhId), new Net<List<BanResponse>>(this) {
            @Override protected void ok(List<BanResponse> b) {
                dsBan.clear();
                if (b != null) dsBan.addAll(b);
                veDanhSach();
            }
            @Override protected void loi(ApiErrors.Err e) {
                toast(e.message);
            }
        });
    }

    // ------------------------------------------------------------------ Hien thi

    private static boolean bat(BanResponse b) {
        return Boolean.TRUE.equals(b.dangDung);
    }

    private static String ten(BanResponse b) {
        return b.tenBan == null || b.tenBan.trim().isEmpty() ? "Bàn #" + b.id : b.tenBan;
    }

    private void veDanhSach() {
        if (ds == null || !isAdded()) return;
        Context c = requireContext();
        ds.removeAllViews();
        int dangBat = 0;
        for (BanResponse b : dsBan) if (bat(b)) dangBat++;
        tvTongKet.setText("Tổng " + dsBan.size() + " bàn  •  Đang bật " + dangBat
                + "  •  Đã tắt " + (dsBan.size() - dangBat));

        int hienThi = 0;
        for (BanResponse b : dsBan) {
            if (loc == 1 && !bat(b)) continue;
            if (loc == 2 && bat(b)) continue;
            if (!tuKhoa.isEmpty() && !ten(b).toLowerCase(Locale.ROOT).contains(tuKhoa.toLowerCase(Locale.ROOT))) {
                continue;
            }
            ds.addView(taoThe(c, b));
            hienThi++;
        }
        if (hienThi == 0) {
            TextView trong = AdminUi.text(c,
                    dsBan.isEmpty() ? "Chi nhánh chưa có bàn nào. Bấm \"+ Thêm bàn\" để tạo."
                                    : "Không có bàn nào khớp bộ lọc.",
                    14, false, AdminUi.MUTED);
            trong.setGravity(Gravity.CENTER);
            trong.setPadding(0, AdminUi.dp(c, 40), 0, 0);
            ds.addView(trong);
        }
    }

    private View taoThe(final Context c, final BanResponse b) {
        LinearLayout the = AdminUi.card(c);
        final boolean ban = dangLam.contains(b.id);

        LinearLayout h1 = AdminUi.row(c);
        h1.addView(AdminUi.text(c, ten(b), 17, true, AdminUi.TEXT), AdminUi.chiaDeu());
        h1.addView(AdminUi.badge(c, bat(b) ? "Đang bật" : "Đã tắt", bat(b) ? AdminUi.OK : AdminUi.MUTED));
        the.addView(h1);
        String ma = b.maQr == null ? "" : b.maQr;
        the.addView(AdminUi.muted(c, "Mã QR: " + (ma.length() > 8 ? ma.substring(0, 8) + "…" : ma)));
        if (!bat(b)) {
            the.addView(AdminUi.text(c, "Bàn đang tắt: khách quét QR sẽ không đặt món được.", 12, false, AdminUi.WARN));
        }
        AdminUi.gap(c, the, 8);

        LinearLayout a = AdminUi.row(c);
        Button xem = AdminUi.button(c, "Xem QR", AdminUi.NUT_CHINH);
        xem.setOnClickListener(v -> hienQr(b));
        xem.setEnabled(!ban && ma.matches("[0-9a-f]{32}"));
        a.addView(xem);
        Button sua = AdminUi.button(c, "Đổi tên", AdminUi.NUT_VIEN);
        sua.setOnClickListener(v -> hoiDoiTen(b));
        sua.setEnabled(!ban);
        a.addView(sua, AdminUi.lechTrai(c, 8));
        Button batTat = AdminUi.button(c, bat(b) ? "Tắt bàn" : "Bật bàn", AdminUi.NUT_VIEN);
        batTat.setOnClickListener(v -> doiBatTat(b));
        batTat.setEnabled(!ban);
        a.addView(batTat, AdminUi.lechTrai(c, 8));
        the.addView(a);
        AdminUi.gap(c, the, 6);

        LinearLayout h2 = AdminUi.row(c);
        Button doiQr = AdminUi.button(c, "Đổi mã QR", AdminUi.NUT_VIEN);
        doiQr.setOnClickListener(v -> AdminUi.confirm(c, "Đổi mã QR của " + ten(b) + "?",
                "Mã QR cũ sẽ hết hiệu lực ngay. Bạn phải in mã mới và dán lại lên bàn.",
                "Đổi mã", true, () -> doiQrBan(b)));
        doiQr.setEnabled(!ban);
        h2.addView(doiQr);
        the.addView(h2);
        return the;
    }

    // ------------------------------------------------------------------ QR

    private void hienQr(final BanResponse b) {
        Context c = requireContext();
        final Bitmap bmp;
        try {
            bmp = QrImage.tao(b.maQr, ten(b), CANH_QR_PX);
        } catch (Exception e) {
            toast("Không tạo được mã QR của bàn.");
            return;
        }
        LinearLayout nd = new LinearLayout(c);
        nd.setOrientation(LinearLayout.VERTICAL);
        nd.setGravity(Gravity.CENTER_HORIZONTAL);
        int pad = AdminUi.dp(c, 16);
        nd.setPadding(pad, pad, pad, 0);
        ImageView anh = new ImageView(c);
        anh.setImageBitmap(bmp);
        anh.setAdjustViewBounds(true);
        nd.addView(anh, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        TextView ma = AdminUi.muted(c, "Mã: " + b.maQr);
        ma.setGravity(Gravity.CENTER);
        ma.setTextIsSelectable(true);
        nd.addView(ma);
        ScrollView cuon = new ScrollView(c);
        cuon.addView(nd);

        new AlertDialog.Builder(c)
                .setTitle("QR - " + ten(b))
                .setView(cuon)
                .setPositiveButton("Lưu ảnh", (d, w) -> luuMotQr(b, bmp))
                .setNeutralButton("Sao chép mã", (d, w) -> {
                    ClipboardManager cm = (ClipboardManager) requireContext().getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null) {
                        cm.setPrimaryClip(ClipData.newPlainText("ma_qr", b.maQr));
                        toast("Đã sao chép mã QR");
                    }
                })
                .setNegativeButton("Đóng", null)
                .show();
    }

    private void luuMotQr(BanResponse b, Bitmap bmp) {
        String name = "QR_" + QrImage.tenFile(ten(b)) + "_" + b.id;
        if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.Q) {
            export.image = bmp;
            saveQr.launch(name + ".png");
            return;
        }
        boolean ok = QrImage.luuVaoThuVien(requireContext(), bmp, name);
        toast(ok ? "Đã lưu ảnh vào Thư viện (Pictures/CafeAdmin)"
                 : "Máy Android cũ không lưu tự động được. Hãy chụp màn hình mã QR.");
    }

    private void luuTatCaQr() {
        if (dsBan.isEmpty()) {
            toast("Chưa có bàn nào.");
            return;
        }
        if (android.os.Build.VERSION.SDK_INT < android.os.Build.VERSION_CODES.Q) {
            toast("Máy Android cũ không lưu tự động được. Hãy mở từng bàn và chụp màn hình.");
            return;
        }
        final Context app = requireContext().getApplicationContext();
        final List<BanResponse> copy = new ArrayList<>(dsBan);
        toast("Đang lưu " + copy.size() + " mã QR...");
        new Thread(() -> {
            int ok = 0;
            for (BanResponse b : copy) {
                try {
                    Bitmap bmp = QrImage.tao(b.maQr, ten(b), CANH_QR_PX);
                    if (QrImage.luuVaoThuVien(app, bmp, "QR_" + QrImage.tenFile(ten(b)) + "_" + b.id)) ok++;
                    bmp.recycle();
                } catch (Exception e) {
                }
            }
            final int xong = ok;
            if (getActivity() != null) {
                getActivity().runOnUiThread(() -> {
                    if (isAdded()) toast("Đã lưu " + xong + "/" + copy.size() + " ảnh QR vào Pictures/CafeAdmin");
                });
            }
        }).start();
    }

    // ------------------------------------------------------------------ Thao tac

    private static final Pattern SO_CUOI = Pattern.compile("(\\d+)\\s*$");

    /** So ban lon nhat dang co + 1 (Ban 07 -> 8). */
    private int soBanTiepTheo() {
        int max = 0;
        for (BanResponse b : dsBan) {
            Matcher m = SO_CUOI.matcher(ten(b));
            if (m.find()) {
                try {
                    max = Math.max(max, Integer.parseInt(m.group(1)));
                } catch (NumberFormatException ignored) {
                    // so qua lon, bo qua
                }
            }
        }
        return max + 1;
    }

    private void phucHoiFormBan() {
        String key = pendingForm();
        if ("table-create".equals(key)) hoiThemBan();
        else if ("table-bulk".equals(key)) hoiThemNhieu();
        else if (key != null) for (BanResponse board : dsBan) {
            if (key.equals("table-edit:" + board.id)) { hoiDoiTen(board); break; }
        }
    }

    private void hoiThemBan() {
        final FormDialog f = new FormDialog(requireContext(), "Thêm bàn", "Thêm");
        final EditText o = f.addText("Tên bàn", String.format(Locale.US, "Bàn %02d", soBanTiepTheo()),
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "VD: Bàn 05");
        showDraftForm("table-create", f, dlg -> {
            String ten = o.getText().toString().trim();
            if (ten.isEmpty()) {
                o.setError("Nhập tên bàn");
                return;
            }
            if (ten.length() > 30) {
                o.setError("Tối đa 30 ký tự");
                return;
            }
            dlg.setBusy(true);
            run(ApiClient.service().banCreate(chiNhanhId, new AdminModels.BanRequest(ten, true)),
                new Net<BanResponse>(this) {
                    @Override protected void ok(BanResponse b) {
                        dlg.dismiss();
                        toast("Đã thêm " + ten);
                        taiLaiYenLang();
                    }
                    @Override protected void loi(ApiErrors.Err e) {
                        dlg.mutationError(e, BanQrFragment.this::taiLai);
                    }
                });
        });
    }

    private void hoiThemNhieu() {
        final FormDialog f = new FormDialog(requireContext(), "Thêm nhiều bàn", "Tạo");
        final EditText tienTo = f.addText("Tiền tố tên", "Bàn ", InputType.TYPE_CLASS_TEXT, "VD: Bàn ");
        final EditText bd = f.addSo("Bắt đầu từ số", String.valueOf(soBanTiepTheo()), "");
        final EditText sl = f.addSo("Số lượng bàn (tối đa 50)", "5", "");
        f.addGhiChu("Tên bàn sẽ là: tiền tố + số 2 chữ số, ví dụ \"Bàn 08\", \"Bàn 09\".");
        showDraftForm("table-bulk", f, dlg -> {
            String tt = tienTo.getText().toString();
            int dau;
            int soLuong;
            try {
                dau = Integer.parseInt(bd.getText().toString().trim());
                soLuong = Integer.parseInt(sl.getText().toString().trim());
            } catch (NumberFormatException e) {
                dlg.hienLoi("Hãy nhập số hợp lệ.");
                return;
            }
            if (tt.trim().isEmpty() || soLuong < 1 || soLuong > 50 || dau < 0) {
                dlg.hienLoi("Tiền tố không được trống, số lượng từ 1 đến 50.");
                return;
            }
            dlg.setBusy(true);
            taoTuan(dlg, tt, dau, soLuong, 0);
        });
    }

    /** Tao lan luot tung ban de neu loi (trung ten...) thi dung va bao ro da tao duoc bao nhieu. */
    private void taoTuan(final FormDialog dlg, final String tienTo, final int dau, final int tong, final int daTao) {
        if (daTao >= tong) {
            dlg.dismiss();
            toast("Đã tạo " + tong + " bàn");
            taiLaiYenLang();
            return;
        }
        final String ten = tienTo + String.format(Locale.US, "%02d", dau + daTao);
        run(ApiClient.service().banCreate(chiNhanhId, new AdminModels.BanRequest(ten, true)),
            new Net<BanResponse>(this) {
                @Override protected void ok(BanResponse b) {
                    taoTuan(dlg, tienTo, dau, tong, daTao + 1);
                }
                @Override protected void loi(ApiErrors.Err e) {
                    if (e.http == 0 || e.http >= 500) {
                        dlg.mutationError(e, BanQrFragment.this::taiLai);
                    } else {
                        dlg.setBusy(false);
                        dlg.hienLoi("Đã tạo " + daTao + "/" + tong + " bàn. Dừng ở \"" + ten + "\": " + e.message);
                        taiLaiYenLang();
                    }
                }
            });
    }

    private void hoiDoiTen(final BanResponse b) {
        final FormDialog f = new FormDialog(requireContext(), "Đổi tên bàn", "Lưu");
        final EditText o = f.addText("Tên bàn", ten(b), InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_WORDS, "");
        showDraftForm("table-edit:" + b.id, f, dlg -> {
            String tenMoi = o.getText().toString().trim();
            if (tenMoi.isEmpty() || tenMoi.length() > 30) {
                o.setError("Tên bàn từ 1 đến 30 ký tự");
                return;
            }
            dlg.setBusy(true);
            run(ApiClient.service().banUpdate(b.id, new AdminModels.BanRequest(tenMoi, null)),
                new Net<BanResponse>(this) {
                    @Override protected void ok(BanResponse r) {
                        dlg.dismiss();
                        taiLaiYenLang();
                    }
                    @Override protected void loi(ApiErrors.Err e) {
                        dlg.mutationError(e, BanQrFragment.this::taiLai);
                    }
                });
        });
    }

    private void doiBatTat(final BanResponse b) {
        final boolean batMoi = !bat(b);
        Runnable lam = () -> capNhatBan(b, new AdminModels.BanRequest(null, batMoi),
                batMoi ? "Đã bật " + ten(b) : "Đã tắt " + ten(b));
        AdminUi.confirm(requireContext(), (batMoi ? "Bật " : "Tắt ") + ten(b) + "?",
                batMoi ? "Khách có thể dùng QR của bàn này khi chi nhánh mở ca."
                        : "Khách quét QR của bàn này sẽ không đặt món được cho đến khi bật lại.",
                batMoi ? "Bật bàn" : "Tắt bàn", false, lam);
    }

    private void capNhatBan(final BanResponse b, AdminModels.BanRequest req, final String thanhCong) {
        if (!isCurrentScreen() || !dangLam.add(b.id)) return;
        veDanhSach();
        run(ApiClient.service().banUpdate(b.id, req), new Net<BanResponse>(this) {
            @Override protected void ok(BanResponse r) {
                dangLam.remove(b.id);
                toast(thanhCong);
                taiLaiYenLang();
            }
            @Override protected void loi(ApiErrors.Err e) {
                dangLam.remove(b.id);
                toast(e.http == 0 || e.http >= 500
                        ? "Chưa xác định kết quả. Đang tải lại danh sách bàn." : e.message);
                taiLai();
            }
        });
    }

    private void doiQrBan(final BanResponse b) {
        if (!isCurrentScreen() || !dangLam.add(b.id)) return;
        veDanhSach();
        run(ApiClient.service().banDoiQr(b.id), new Net<BanResponse>(this) {
            @Override protected void ok(BanResponse r) {
                dangLam.remove(b.id);
                toast("Đã đổi mã QR. Hãy in và dán mã mới.");
                for (int i = 0; i < dsBan.size(); i++) if (dsBan.get(i).id == b.id) dsBan.set(i, r);
                veDanhSach();
                hienQr(r);
            }
            @Override protected void loi(ApiErrors.Err e) {
                dangLam.remove(b.id);
                toast(e.http == 0 || e.http >= 500
                        ? "Chưa xác định kết quả. Đang tải lại danh sách bàn." : e.message);
                taiLai();
            }
        });
    }

}
