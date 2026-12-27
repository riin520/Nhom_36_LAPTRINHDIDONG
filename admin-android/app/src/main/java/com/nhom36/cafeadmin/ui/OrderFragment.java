package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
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
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import retrofit2.Call;
import com.nhom36.cafeadmin.MainActivity;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.FormDialog;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Man hinh Don hang (pha che): xem don theo trang thai, bat dau pha / hoan tat / huy (bat buoc ly do),
 * tu cap nhat moi 3 giay va keu "bip" khi co don CHO_PHA moi.
 */
public class OrderFragment extends ScreenFragment {

    private static final long CHU_KY_POLL_MS = 3000L;
    private static final int LIMIT = 50;
    private static final int SERVER_LIMIT = 200;
    private static final long EMPTY_SCOPE_CHECK_MS = 15_000L;
    private static final String[] LOC_NHAN = {"Cần xử lý", "Hoàn tất", "Đã hủy", "Tất cả"};
    private static final String[] NGAY_NHAN = {"Hôm nay", "7 ngày", "Tất cả"};
    private static final String[] LY_DO_MAU = {
        "Khách đổi ý", "Hết nguyên liệu", "Nhập nhầm đơn", "Khác (ghi rõ bên dưới)"
    };

    public static OrderFragment newInstance(Integer chiNhanhId) {
        return voiChiNhanh(new OrderFragment(), chiNhanhId);
    }

    // ---- trang thai man hinh (luu khi xoay)
    private int loc = 0;
    private int ngay = 0;
    private String tuKhoa = "";

    // ---- du lieu
    private final List<AdminModels.DonHang> dsDon = new ArrayList<>();
    private int tong;
    private final Set<Long> dangXuLy = new HashSet<>();
    private final PendingOrderAlerts alerts = new PendingOrderAlerts();
    private final List<Call<?>> listCalls = new ArrayList<>();
    private Call<AdminModels.DonHangList> alertCall;
    private Call<AdminModels.DonHang> detailCall;
    private androidx.appcompat.app.AlertDialog detailLoading;
    private boolean listLoading;
    private boolean hasContent;
    private boolean readbackRequired;
    private boolean backlogTruncated;
    private long nextEmptyScopeCheck;
    private ToneGenerator tone;
    private final Runnable releaseTone = this::huyAmBao;
    private int pageOffset;
    private int lanTai; // tang moi lan tai, bo qua ket qua cu

    // ---- view
    private TextView tvTongKet;
    private TextView tvCanhBao;
    private ChipBar locBar;
    private ChipBar ngayBar;
    private RecyclerView ds;
    private OrderAdapter adapter;
    private TextView empty;
    private Button nutTaiThem;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable poll = new Runnable() {
        @Override
        public void run() {
            if (!isResumed() || !isCurrentScreen()) return;
            if (!listLoading && alertCall == null && dangXuLy.isEmpty()) {
                if (loc == 0 || dsDon.size() <= SERVER_LIMIT || readbackRequired) taiDanhSach(true, !hasContent);
                else kiemTraDonMoiRieng();
            }
            handler.postDelayed(this, CHU_KY_POLL_MS);
        }
    };

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        if (saved != null) {
            loc = saved.getInt("loc", 0);
            ngay = saved.getInt("ngay", 0);
            tuKhoa = saved.getString("tuKhoa", "");
            if (chiNhanhId != null && saved.getInt("seenBranch", -1) == chiNhanhId) {
                alerts.restore(saved.getLongArray("seenOrders"));
            }
        }
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt("loc", loc);
        out.putInt("ngay", ngay);
        out.putString("tuKhoa", tuKhoa);
        if (chiNhanhId != null) out.putInt("seenBranch", chiNhanhId);
        out.putLongArray("seenOrders", alerts.snapshot());
    }

    @Override
    public void onResume() {
        super.onResume();
        handler.removeCallbacks(poll);
        handler.post(poll);
    }

    @Override
    public void onPause() {
        handler.removeCallbacks(poll);
        huyTaiDanhSach();
        huyChiTiet();
        huyAmBao();
        super.onPause();
    }

    @Override
    public void onDestroyView() {
        handler.removeCallbacksAndMessages(null);
        huyAmBao();
        hasContent = false;
        tvTongKet = null;
        tvCanhBao = null;
        locBar = null;
        ngayBar = null;
        ds = null;
        adapter = null;
        empty = null;
        nutTaiThem = null;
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

        locBar = new ChipBar(c, LOC_NHAN, loc, i -> {
            loc = i;
            capNhatHienNgay();
            taiLai();
        });
        goc.addView(locBar.view());
        AdminUi.gap(c, goc, 6);

        ngayBar = new ChipBar(c, NGAY_NHAN, ngay, i -> {
            ngay = i;
            taiLai();
        });
        goc.addView(ngayBar.view());
        capNhatHienNgay();
        AdminUi.gap(c, goc, 6);

        EditText oTim = AdminUi.input(c, "Tìm mã đơn, bàn, tên món, ghi chú...", InputType.TYPE_CLASS_TEXT);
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

        tvCanhBao = AdminUi.text(c, "", 12, true, AdminUi.WARN);
        tvCanhBao.setVisibility(View.GONE);
        tvCanhBao.setPadding(0, AdminUi.dp(c, 6), 0, 0);
        goc.addView(tvCanhBao);
        AdminUi.gap(c, goc, 6);

        empty = AdminUi.muted(c, "");
        empty.setGravity(android.view.Gravity.CENTER);
        goc.addView(empty);
        ds = new RecyclerView(c);
        ds.setLayoutManager(new LinearLayoutManager(c));
        adapter = new OrderAdapter(this::taoThe);
        ds.setAdapter(adapter);
        goc.addView(ds, new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));
        nutTaiThem = AdminUi.button(c, "Tải thêm", AdminUi.NUT_VIEN);
        nutTaiThem.setOnClickListener(v -> taiThem());
        nutTaiThem.setVisibility(View.GONE);
        goc.addView(nutTaiThem);
        return goc;
    }

    private void capNhatHienNgay() {
        if (ngayBar != null) ngayBar.view().setVisibility(loc == 0 ? View.GONE : View.VISIBLE);
    }

    // ------------------------------------------------------------------ Tai du lieu

    @Override
    protected void load() {
        huyTaiDanhSach();
        huyChiTiet();
        dsDon.clear();
        pageOffset = 0;
        tong = 0;
        hasContent = false;
        taiDanhSach(false, true);
    }

    private void huyTaiDanhSach() {
        ++lanTai;
        for (Call<?> call : listCalls) call.cancel();
        listCalls.clear();
        listLoading = false;
        huyKiemTraDonMoi();
    }

    private void huyKiemTraDonMoi() {
        if (alertCall != null) alertCall.cancel();
        alertCall = null;
    }

    private <T> void tai(Call<T> call, Net<T> callback) {
        listCalls.add(run(call, callback));
    }

    private void xongDanhSach() {
        listCalls.clear();
        listLoading = false;
    }

    /**
     * @param yenLang  true = poll nen: khong hien loi bang toast
     * @param lanDau   true = lan tai dau/thu lai: dong vong xoay toan man hinh khi xong
     */
    private void taiDanhSach(final boolean yenLang, final boolean lanDau) {
        if (listLoading || alertCall != null || chiNhanhId == null || !isCurrentScreen()) return;
        listLoading = true;
        final int lan = ++lanTai;
        final Integer cn = chiNhanhId;
        if (loc == 0) {
            // Don can xu ly = CHO_PHA + DANG_PHA, gop lai, don cu nhat len dau.
            final List<AdminModels.DonHang> gop = new ArrayList<>();
            final int[] conLai = {2};
            final boolean[] loi = {false};
            final ApiErrors.Err[] loiDau = {null};
            final List<AdminModels.DonHang> cho = new ArrayList<>();
            final boolean[] truncated = {false};
            for (final String tt : new String[] {"CHO_PHA", "DANG_PHA"}) {
                tai(ApiClient.service().donHangs(cn, tt, null, null, SERVER_LIMIT, 0),
                    new Net<AdminModels.DonHangList>(this) {
                        @Override protected void ok(AdminModels.DonHangList b) {
                            if (lan != lanTai || !nhanDanhSach(b)) return;
                            gop.addAll(b.donHang);
                            truncated[0] |= b.tong > b.donHang.size();
                            if ("CHO_PHA".equals(tt)) cho.addAll(b.donHang);
                            xongMot();
                        }
                        @Override protected void loi(ApiErrors.Err e) {
                            loi[0] = true;
                            if (loiDau[0] == null) loiDau[0] = e;
                            xongMot();
                        }
                        private void xongMot() {
                            if (--conLai[0] > 0) return;
                            if (lan != lanTai) return;
                            xongDanhSach();
                            if (loi[0]) {
                                baoLoiTai(loiDau[0], yenLang, lanDau);
                                return;
                            }
                            Collections.sort(gop, new Comparator<AdminModels.DonHang>() {
                                @Override public int compare(AdminModels.DonHang a, AdminModels.DonHang b) {
                                    String x = a.taoLuc == null ? "" : a.taoLuc;
                                    String y = b.taoLuc == null ? "" : b.taoLuc;
                                    return x.compareTo(y);
                                }
                            });
                            dsDon.clear();
                            Set<Long> ids = new HashSet<>();
                            for (AdminModels.DonHang d : gop) if (ids.add(d.id)) dsDon.add(d);
                            tong = dsDon.size();
                            backlogTruncated = truncated[0];
                            kiemTraDonMoi(cho);
                            tai_xong();
                        }
                    });
            }
            return;
        }

        String tt = loc == 1 ? "HOAN_TAT" : loc == 2 ? "HUY" : null;
        String tu = null;
        String den = null;
        if (ngay == 0) {
            tu = Fmt.homNay();
            den = tu;
        } else if (ngay == 1) {
            tu = Fmt.lui(6);
            den = Fmt.homNay();
        }
        int requestedLimit = yenLang ? Math.min(SERVER_LIMIT, Math.max(LIMIT, dsDon.size())) : LIMIT;
        tai(ApiClient.service().donHangs(cn, tt, tu, den, requestedLimit, 0),
            new Net<AdminModels.DonHangList>(this) {
                @Override protected void ok(AdminModels.DonHangList b) {
                    if (lan != lanTai || !nhanDanhSach(b)) return;
                    xongDanhSach();
                    dsDon.clear();
                    dsDon.addAll(b.donHang);
                    pageOffset = dsDon.size();
                    tong = b.tong;
                    tai_xong();
                    kiemTraDonMoiRieng();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    if (lan != lanTai) return;
                    xongDanhSach();
                    baoLoiTai(e, yenLang, lanDau);
                    kiemTraDonMoiRieng();
                }
            });
    }

    private boolean nhanDanhSach(AdminModels.DonHangList page) {
        if (page == null || page.donHang == null) {
            huyTaiDanhSach();
            hasContent = false;
            showError("Danh sách đơn trả về không hợp lệ.");
            return false;
        }
        if (!page.matchesBranch(chiNhanhId)) {
            doiChieuLaiPhamVi();
            return false;
        }
        // Một trang rỗng không mang ID chi nhánh. Làm mới ngữ cảnh định kỳ khi không có hàng.
        if (laQuanLy() && page.donHang.isEmpty() && SystemClock.elapsedRealtime() >= nextEmptyScopeCheck) {
            nextEmptyScopeCheck = SystemClock.elapsedRealtime() + EMPTY_SCOPE_CHECK_MS;
            taiPhamVi();
        }
        return true;
    }

    private void doiChieuLaiPhamVi() {
        huyTaiDanhSach();
        huyChiTiet();
        huyAmBao();
        dsDon.clear();
        hasContent = false;
        showError("Phạm vi danh sách đơn không còn khớp. Đang xác minh chi nhánh.");
        taiPhamVi();
    }

    private void taiPhamVi() {
        if (getActivity() instanceof MainActivity) ((MainActivity) getActivity()).taiPhamVi();
    }

    private void taiThem() {
        if (!isCurrentScreen() || listLoading || pageOffset >= tong) return;
        huyKiemTraDonMoi();
        listLoading = true;
        nutTaiThem.setEnabled(false);
        final int lan = ++lanTai;
        String tt = loc == 1 ? "HOAN_TAT" : loc == 2 ? "HUY" : null;
        String tu = null;
        String den = null;
        if (ngay == 0) {
            tu = Fmt.homNay();
            den = tu;
        } else if (ngay == 1) {
            tu = Fmt.lui(6);
            den = Fmt.homNay();
        }
        tai(ApiClient.service().donHangs(chiNhanhId, tt, tu, den, LIMIT, pageOffset),
            new Net<AdminModels.DonHangList>(this) {
                @Override protected void ok(AdminModels.DonHangList b) {
                    if (lan != lanTai || !nhanDanhSach(b)) return;
                    xongDanhSach();
                    Set<Long> ids = new HashSet<>();
                    for (AdminModels.DonHang item : dsDon) ids.add(item.id);
                    for (AdminModels.DonHang item : b.donHang) if (ids.add(item.id)) dsDon.add(item);
                    pageOffset += b.donHang.size();
                    tong = b.tong;
                    veDanhSach();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    if (lan != lanTai) return;
                    xongDanhSach();
                    veDanhSach();
                    toast(e.message);
                }
            });
    }

    /** Poll rieng de phat hien don moi khi dang xem tab khac "Can xu ly". */
    private void kiemTraDonMoiRieng() {
        if (!isResumed() || !isCurrentScreen() || listLoading || alertCall != null || chiNhanhId == null) return;
        alertCall = run(ApiClient.service().donHangs(chiNhanhId, "CHO_PHA", null, null, SERVER_LIMIT, 0),
            new Net<AdminModels.DonHangList>(this) {
                @Override protected void ok(AdminModels.DonHangList b) {
                    alertCall = null;
                    if (nhanDanhSach(b)) kiemTraDonMoi(b.donHang);
                }
                @Override protected void loi(ApiErrors.Err e) {
                    alertCall = null;
                    if (laQuanLy() && e.http == 403) taiPhamVi();
                }
            });
    }

    private void baoLoiTai(ApiErrors.Err e, boolean yenLang, boolean lanDau) {
        if (laQuanLy() && e.http == 403) taiPhamVi();
        if (lanDau || !hasContent) {
            showError(e.message);
            return;
        }
        if (tvCanhBao != null) {
            tvCanhBao.setText("⚠ " + e.message + " Đang thử lại...");
            tvCanhBao.setVisibility(View.VISIBLE);
        }
        if (!yenLang) toast(e.message);
    }

    private void tai_xong() {
        if (tvCanhBao != null) tvCanhBao.setVisibility(View.GONE);
        hasContent = true;
        readbackRequired = false;
        showContent();
        veDanhSach();
        String key = pendingForm();
        if (key != null) for (AdminModels.DonHang item : dsDon) {
            if (key.equals("cancel-order:" + item.id)
                    && ("CHO_PHA".equals(item.trangThai) || "DANG_PHA".equals(item.trangThai))) {
                hoiLyDoHuy(item);
                break;
            }
        }
    }

    private void kiemTraDonMoi(List<AdminModels.DonHang> dsCho) {
        if (!isResumed()) return;
        List<Long> ids = new ArrayList<>();
        for (AdminModels.DonHang d : dsCho) ids.add(d.id);
        int moi = alerts.observe(ids);
        if (moi > 0) {
            toast("Có " + moi + " đơn mới cần pha");
            keuBip();
        }
    }

    private void keuBip() {
        huyAmBao();
        try {
            tone = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, 80);
            tone.startTone(ToneGenerator.TONE_PROP_BEEP2, 400);
            handler.postDelayed(releaseTone, 800L);
        } catch (RuntimeException e) {
            huyAmBao();
        }
    }

    private void huyAmBao() {
        handler.removeCallbacks(releaseTone);
        if (tone != null) {
            tone.release();
            tone = null;
        }
    }

    // ------------------------------------------------------------------ Hien thi

    private boolean khop(AdminModels.DonHang d, String tk) {
        if (tk.isEmpty()) return true;
        String k = tk.toLowerCase(Locale.ROOT);
        if (d.maDon != null && d.maDon.toLowerCase(Locale.ROOT).contains(k)) return true;
        if (d.tenBan != null && d.tenBan.toLowerCase(Locale.ROOT).contains(k)) return true;
        if (d.ghiChu != null && d.ghiChu.toLowerCase(Locale.ROOT).contains(k)) return true;
        if (d.mon != null) {
            for (AdminModels.MonRutGon m : d.mon) {
                if (m.tenMon != null && m.tenMon.toLowerCase(Locale.ROOT).contains(k)) return true;
            }
        }
        return false;
    }

    private void veDanhSach() {
        if (ds == null || !isAdded()) return;


        List<AdminModels.DonHang> hien = new ArrayList<>();
        for (AdminModels.DonHang d : dsDon) if (khop(d, tuKhoa)) hien.add(d);

        // Dong tong ket
        int cho = 0;
        int dang = 0;
        long doanhThu = 0;
        for (AdminModels.DonHang d : dsDon) {
            if ("CHO_PHA".equals(d.trangThai)) cho++;
            if ("DANG_PHA".equals(d.trangThai)) dang++;
            if ("HOAN_TAT".equals(d.trangThai)) doanhThu += d.thanhTien;
        }
        if (loc == 0) {
            tvTongKet.setText(cho + " chờ pha  •  " + dang + " đang pha"
                    + (backlogTruncated ? "\nDanh sách chỉ tải 200 đơn đầu mỗi trạng thái." : ""));
        } else if (loc == 1) {
            tvTongKet.setText(dsDon.size() + "/" + tong + " đơn hoàn tất  •  " + Fmt.tien(doanhThu));
        } else {
            tvTongKet.setText(dsDon.size() + "/" + tong + " đơn");
        }

        empty.setVisibility(hien.isEmpty() ? View.VISIBLE : View.GONE);
        empty.setText(dsDon.isEmpty() ? "Không có đơn nào." : "Không có đơn khớp bộ lọc.");
        adapter.submit(hien);
        nutTaiThem.setVisibility(loc != 0 && pageOffset < tong ? View.VISIBLE : View.GONE);
        nutTaiThem.setText("Tải thêm (" + Math.max(0, tong - pageOffset) + " đơn)");
        nutTaiThem.setEnabled(!listLoading);
    }

    private static String tenTrangThai(String tt) {
        if ("CHO_PHA".equals(tt)) return "Chờ pha";
        if ("DANG_PHA".equals(tt)) return "Đang pha";
        if ("HOAN_TAT".equals(tt)) return "Hoàn tất";
        if ("HUY".equals(tt)) return "Đã hủy";
        return tt == null ? "" : tt;
    }

    private static int mauTrangThai(String tt) {
        if ("CHO_PHA".equals(tt)) return AdminUi.WARN;
        if ("DANG_PHA".equals(tt)) return AdminUi.INFO;
        if ("HOAN_TAT".equals(tt)) return AdminUi.OK;
        return AdminUi.ERROR;
    }

    private static String tenThanhToan(String pt) {
        if ("TIEN_MAT".equals(pt)) return "Tiền mặt";
        if ("CHUYEN_KHOAN".equals(pt)) return "Chuyển khoản";
        return pt == null ? "" : pt;
    }

    /** "M · 50% đường · Ít đá  + Kem phô mai" */
    private static String moTaTuyChon(AdminModels.DongMon m) {
        StringBuilder sb = new StringBuilder();
        if (m.tuyChon != null) {
            for (AdminModels.TenGia t : m.tuyChon) {
                if (sb.length() > 0) sb.append(" · ");
                sb.append(t.ten);
            }
        }
        if (m.topping != null && !m.topping.isEmpty()) {
            if (sb.length() > 0) sb.append("  ");
            sb.append("+ ");
            for (int i = 0; i < m.topping.size(); i++) {
                if (i > 0) sb.append(", ");
                sb.append(m.topping.get(i).tenKemSoLuong());
            }
        }
        return sb.toString();
    }

    private View taoThe(final Context c, final AdminModels.DonHang d) {
        LinearLayout the = AdminUi.card(c);
        final long bayGio = System.currentTimeMillis();

        // Dong 1: trang thai + ma don + thoi gian
        LinearLayout h1 = AdminUi.row(c);
        h1.addView(AdminUi.badge(c, tenTrangThai(d.trangThai), mauTrangThai(d.trangThai)));
        TextView ma = AdminUi.text(c, d.maDon, 15, true, AdminUi.TEXT);
        h1.addView(ma, AdminUi.lechTrai(c, 10));
        View dem = new View(c);
        h1.addView(dem, AdminUi.chiaDeu());
        h1.addView(AdminUi.text(c, Fmt.gio(d.taoLuc), 14, true, AdminUi.TEXT));
        the.addView(h1);

        // Dong 2: ban / chi nhanh / cho bao lau
        StringBuilder dong2 = new StringBuilder();
        dong2.append(d.tenBan == null ? "Bàn ?" : d.tenBan);
        if (laChuChuoi() && d.chiNhanhTen != null) dong2.append(" · ").append(d.chiNhanhTen);
        dong2.append(" · ").append(Fmt.truocDay(d.taoLuc, bayGio));
        TextView t2 = AdminUi.muted(c, dong2.toString());
        t2.setPadding(0, AdminUi.dp(c, 4), 0, 0);
        the.addView(t2);
        if ("CHO_PHA".equals(d.trangThai)) {
            java.util.Date t = Fmt.docIso(d.taoLuc);
            long phut = t == null ? 0 : (bayGio - t.getTime()) / 60000L;
            if (phut >= 10) {
                the.addView(AdminUi.text(c, "⏱ Đã chờ " + phut + " phút", 12, true, AdminUi.ERROR));
            }
        }
        the.addView(AdminUi.duong(c));

        // Cac mon
        if (d.chiTiet != null && !d.chiTiet.isEmpty()) {
            for (AdminModels.DongMon m : d.chiTiet) {
                the.addView(AdminUi.text(c, m.soLuong + "× " + m.tenMon, 15, true, AdminUi.TEXT));
                String tc = moTaTuyChon(m);
                if (!tc.isEmpty()) the.addView(AdminUi.muted(c, tc));
                if (m.ghiChu != null && !m.ghiChu.isEmpty()) {
                    the.addView(AdminUi.text(c, "Ghi chú món: " + m.ghiChu, 12, true, AdminUi.WARN));
                }
                AdminUi.gap(c, the, 4);
            }
        } else if (d.mon != null) {
            for (AdminModels.MonRutGon m : d.mon) {
                the.addView(AdminUi.text(c, m.soLuong + "× " + m.tenMon, 15, true, AdminUi.TEXT));
            }
        }
        if (d.ghiChu != null && !d.ghiChu.isEmpty()) {
            the.addView(AdminUi.text(c, "📝 " + d.ghiChu, 13, true, AdminUi.WARN));
        }
        if ("HUY".equals(d.trangThai) && d.lyDoHuy != null) {
            the.addView(AdminUi.text(c, "Lý do hủy: " + d.lyDoHuy, 13, true, AdminUi.ERROR));
        }
        the.addView(AdminUi.duong(c));

        // Tong tien
        LinearLayout h3 = AdminUi.row(c);
        String phu = tenThanhToan(d.phuongThucTt);
        if (d.tienGiam > 0) phu += "  ·  giảm " + Fmt.tien(d.tienGiam);
        h3.addView(AdminUi.muted(c, phu), AdminUi.chiaDeu());
        h3.addView(AdminUi.text(c, Fmt.tien(d.thanhTien), 17, true, AdminUi.TEXT));
        the.addView(h3);

        // Nut thao tac theo trang thai
        final boolean ban = readbackRequired || dangXuLy.contains(d.id);
        if ("CHO_PHA".equals(d.trangThai) || "DANG_PHA".equals(d.trangThai)) {
            LinearLayout h4 = AdminUi.row(c);
            h4.setPadding(0, AdminUi.dp(c, 10), 0, 0);
            h4.setGravity(android.view.Gravity.END);
            Button huy = AdminUi.button(c, "Hủy đơn", AdminUi.NUT_VIEN);
            huy.setEnabled(!ban);
            huy.setOnClickListener(v -> hoiLyDoHuy(d));
            h4.addView(huy);
            boolean choPha = "CHO_PHA".equals(d.trangThai);
            Button chinh = AdminUi.button(c, choPha ? "Bắt đầu pha" : "Hoàn tất", AdminUi.NUT_CHINH);
            chinh.setEnabled(!ban);
            chinh.setOnClickListener(v -> {
                if (choPha) {
                    doiTrangThai(d, "DANG_PHA", null);
                } else {
                    AdminUi.confirm(c, "Hoàn tất đơn " + d.maDon + "?",
                            "Đã thu " + Fmt.tien(d.thanhTien) + " (" + tenThanhToan(d.phuongThucTt)
                                    + "). Đơn hoàn tất sẽ được tính vào doanh thu.",
                            "Hoàn tất", false, () -> doiTrangThai(d, "HOAN_TAT", null));
                }
            });
            h4.addView(chinh, AdminUi.lechTrai(c, 8));
            the.addView(h4);
        }
        the.setOnClickListener(v -> taiChiTiet(d.id));
        return the;
    }

    private void huyChiTiet() {
        if (detailCall != null) detailCall.cancel();
        detailCall = null;
        if (detailLoading != null) {
            detailLoading.setOnDismissListener(null);
            detailLoading.dismiss();
        }
        detailLoading = null;
    }

    private void taiChiTiet(long id) {
        huyChiTiet();
        detailLoading = new androidx.appcompat.app.AlertDialog.Builder(requireContext())
                .setMessage("Đang tải chi tiết đơn…").setNegativeButton("Hủy", null).create();
        detailLoading.setOnDismissListener(dialog -> {
            if (detailCall != null) detailCall.cancel();
            detailCall = null;
        });
        detailLoading.show();
        detailCall = run(ApiClient.service().donHang(id), new Net<AdminModels.DonHang>(this) {
            @Override protected void ok(AdminModels.DonHang body) {
                huyChiTiet();
                if (body != null && body.chiNhanhId == chiNhanhId) hienChiTiet(body);
                else if (body != null) doiChieuLaiPhamVi();
            }
            @Override protected void loi(ApiErrors.Err e) {
                huyChiTiet();
                toast(e.message);
            }
        });
    }

    private void hienChiTiet(AdminModels.DonHang d) {
        Context c = requireContext();
        LinearLayout nd = new LinearLayout(c);
        nd.setOrientation(LinearLayout.VERTICAL);
        int pad = AdminUi.dp(c, 20);
        nd.setPadding(pad, AdminUi.dp(c, 8), pad, 0);
        String[][] dong = {
            {"Trạng thái", tenTrangThai(d.trangThai)},
            {"Bàn", d.tenBan == null ? "" : d.tenBan},
            {"Chi nhánh", d.chiNhanhTen == null ? "" : d.chiNhanhTen},
            {"Tạo lúc", Fmt.ngayGioDayDu(d.taoLuc)},
            {"Hoàn tất lúc", Fmt.ngayGioDayDu(d.hoanTatLuc)},
            {"Hủy lúc", Fmt.ngayGioDayDu(d.huyLuc)},
            {"Thanh toán", tenThanhToan(d.phuongThucTt)},
            {"Tiền hàng", Fmt.tien(d.tongTienHang)},
            {"Giảm giá", d.tienGiam > 0 ? "-" + Fmt.tien(d.tienGiam) : "Không"},
            {"Thành tiền", Fmt.tien(d.thanhTien)},
            {"Ghi chú", d.ghiChu == null ? "" : d.ghiChu},
            {"Lý do hủy", d.lyDoHuy == null ? "" : d.lyDoHuy},
        };
        for (String[] r : dong) {
            if (r[1].isEmpty()) continue;
            LinearLayout h = AdminUi.row(c);
            h.addView(AdminUi.muted(c, r[0]), AdminUi.chiaDeu());
            h.addView(AdminUi.text(c, r[1], 14, true, AdminUi.TEXT));
            h.setPadding(0, AdminUi.dp(c, 4), 0, AdminUi.dp(c, 4));
            nd.addView(h);
        }
        if (d.chiTiet != null) for (AdminModels.DongMon m : d.chiTiet) {
            nd.addView(AdminUi.duong(c));
            nd.addView(AdminUi.text(c, m.soLuong + "× " + m.tenMon + " · " + Fmt.tien(m.thanhTien),
                    15, true, AdminUi.TEXT));
            String options = moTaTuyChon(m);
            if (!options.isEmpty()) nd.addView(AdminUi.muted(c, options));
            if (m.ghiChu != null && !m.ghiChu.isEmpty()) nd.addView(AdminUi.muted(c, "Ghi chú món: " + m.ghiChu));
        }
        ScrollView scroll = new ScrollView(c);
        scroll.addView(nd);
        AdminUi.info(c, "Đơn " + d.maDon, scroll);
    }

    // ------------------------------------------------------------------ Thao tac

    private void hoiLyDoHuy(final AdminModels.DonHang d) {
        final FormDialog f = new FormDialog(requireContext(), "Hủy đơn " + d.maDon, "Hủy đơn", true);
        final Spinner mau = f.addChon("Lý do", Arrays.asList(LY_DO_MAU), 0);
        final EditText ghiRo = f.addText("Ghi rõ (bắt buộc nếu chọn \"Khác\")", "",
                InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_SENTENCES, "VD: Khách đã về");
        showDraftForm("cancel-order:" + d.id, f, dlg -> {
            String ghi = ghiRo.getText().toString().trim();
            int vt = mau.getSelectedItemPosition();
            boolean khac = vt == LY_DO_MAU.length - 1;
            if (khac && ghi.isEmpty()) {
                ghiRo.setError("Hãy nhập lý do hủy");
                return;
            }
            String lyDo = khac ? ghi : (ghi.isEmpty() ? LY_DO_MAU[vt] : LY_DO_MAU[vt] + ": " + ghi);
            if (lyDo.indexOf(0) >= 0 || lyDo.codePointCount(0, lyDo.length()) > 255) {
                ghiRo.setError("Lý do tối đa 255 ký tự");
                return;
            }
            doiTrangThai(d, "HUY", lyDo, dlg);
        });
    }

    private void doiTrangThai(final AdminModels.DonHang d, final String trangThaiMoi, String lyDo) {
        doiTrangThai(d, trangThaiMoi, lyDo, null);
    }

    private void doiTrangThai(AdminModels.DonHang d, String trangThaiMoi, String lyDo, @Nullable FormDialog form) {
        if (!isCurrentScreen() || !hasContent || readbackRequired || d.chiNhanhId != chiNhanhId
                || !dangXuLy.add(d.id)) return;
        if (form != null) form.setBusy(true);
        huyTaiDanhSach();
        veDanhSach();
        run(ApiClient.service().donHangDoiTrangThai(d.id, new AdminModels.TrangThaiRequest(trangThaiMoi, lyDo)),
            new Net<AdminModels.DonHang>(this) {
                @Override protected void ok(AdminModels.DonHang b) {
                    dangXuLy.remove(d.id);
                    if (form != null) form.dismiss();
                    toast("Đơn " + d.maDon + " → " + tenTrangThai(trangThaiMoi));
                    docLaiSauKhiGhi();
                }
                @Override protected void loi(ApiErrors.Err e) {
                    dangXuLy.remove(d.id);
                    if (form != null) form.dismiss();
                    toast(e.http == 0 || e.http >= 500
                            ? "Chưa xác định kết quả. Đang đọc lại đơn trước khi cho phép thao tác."
                            : e.message);
                    if (laQuanLy() && e.http == 403) taiPhamVi();
                    docLaiSauKhiGhi();
                }
            });
    }

    private void docLaiSauKhiGhi() {
        readbackRequired = true;
        huyTaiDanhSach();
        veDanhSach();
        if (isResumed()) taiDanhSach(true, false);
    }
}
