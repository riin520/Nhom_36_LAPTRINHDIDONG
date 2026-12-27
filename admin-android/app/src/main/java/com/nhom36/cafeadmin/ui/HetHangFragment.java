package com.nhom36.cafeadmin.ui;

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
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.nhom36.cafeadmin.MainActivity;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.MenuModels;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.ChipBar;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.text.Collator;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import retrofit2.Call;

/** Báo còn/hết hàng cho món đã cấu hình tại chi nhánh đang thao tác. */
public class HetHangFragment extends ScreenFragment {

    private static final String[] LOC_NHAN = {"Tất cả", "Đang hết hàng"};

    public static HetHangFragment newInstance(Integer chiNhanhId) {
        return voiChiNhanh(new HetHangFragment(), chiNhanhId);
    }

    private final List<MenuModels.MonItem> dsMon = new ArrayList<>();
    private final Set<Integer> dangLam = new HashSet<>();
    private Call<List<MenuModels.MonItem>> dangDoc;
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
        dangDoc = null;
        dangLam.clear();
        super.onDestroyView();
    }

    @Override
    protected View buildContent(Context c) {
        LinearLayout goc = new LinearLayout(c);
        goc.setOrientation(LinearLayout.VERTICAL);
        goc.setPadding(AdminUi.dp(c, 12), AdminUi.dp(c, 10), AdminUi.dp(c, 12), 0);

        LinearLayout dau = AdminUi.row(c);
        tvTongKet = AdminUi.text(c, "", 15, true, AdminUi.TEXT);
        dau.addView(tvTongKet, AdminUi.chiaDeu());
        Button lamMoi = AdminUi.button(c, "Làm mới", AdminUi.NUT_VIEN);
        lamMoi.setOnClickListener(v -> taiLaiYenLang());
        dau.addView(lamMoi);
        goc.addView(dau);
        AdminUi.gap(c, goc, 8);

        goc.addView(new ChipBar(c, LOC_NHAN, loc, i -> {
            loc = i;
            ve();
        }).view());
        AdminUi.gap(c, goc, 6);

        EditText oTim = AdminUi.input(c, "Tìm món...", InputType.TYPE_CLASS_TEXT);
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
        if (chiNhanhId == null) {
            showError("Chưa xác định được chi nhánh của bạn. Hãy đăng nhập lại.");
            return;
        }
        goiDanhSach(false);
    }

    private void taiLaiYenLang() {
        if (chiNhanhId != null) goiDanhSach(true);
    }

    private void goiDanhSach(final boolean yenLang) {
        if (dangDoc != null) dangDoc.cancel();
        dangDoc = run(ApiClient.service().monList(chiNhanhId), new Net<List<MenuModels.MonItem>>(this) {
            @Override protected void ok(List<MenuModels.MonItem> b) {
                dangDoc = null;
                dsMon.clear();
                if (b != null) {
                    for (MenuModels.MonItem m : b) {
                        // Chi nhung mon dang ban va da co gia o chi nhanh nay moi bao het duoc.
                        if (m.dangBan && m.giaCoBan != null) dsMon.add(m);
                    }
                }
                final Collator vi = Collator.getInstance(new Locale("vi"));
                Collections.sort(dsMon, (x, y) -> vi.compare(x.ten == null ? "" : x.ten, y.ten == null ? "" : y.ten));
                showContent();
                ve();
            }
            @Override protected void loi(ApiErrors.Err e) {
                dangDoc = null;
                if (e.http == 403 && laQuanLy() && getActivity() instanceof MainActivity) {
                    ((MainActivity) getActivity()).taiPhamVi();
                }
                if (yenLang && e.http != 403) toast(e.message);
                else showError(e.message);
            }
        });
    }

    private void ve() {
        if (ds == null || !isAdded()) return;
        Context c = requireContext();
        ds.removeAllViews();
        int het = 0;
        for (MenuModels.MonItem m : dsMon) if (Boolean.TRUE.equals(m.hetHang)) het++;
        tvTongKet.setText("Đang hết " + het + " / " + dsMon.size() + " món");

        String k = tuKhoa.toLowerCase(Locale.ROOT);
        int dem = 0;
        for (MenuModels.MonItem m : dsMon) {
            if (loc == 1 && !Boolean.TRUE.equals(m.hetHang)) continue;
            if (!k.isEmpty() && (m.ten == null || !m.ten.toLowerCase(Locale.ROOT).contains(k))) continue;
            ds.addView(taoThe(c, m));
            dem++;
        }
        if (dem == 0) {
            TextView t = AdminUi.muted(c, dsMon.isEmpty() ? "Chi nhánh chưa có món nào đang bán."
                    : (loc == 1 && k.isEmpty() ? "Hiện không có món nào hết hàng." : "Không có món nào khớp."));
            t.setGravity(Gravity.CENTER);
            t.setPadding(0, AdminUi.dp(c, 40), 0, 0);
            ds.addView(t);
        }
    }

    private View taoThe(final Context c, final MenuModels.MonItem m) {
        final boolean het = Boolean.TRUE.equals(m.hetHang);
        final boolean ban = dangLam.contains(m.id);
        LinearLayout the = AdminUi.card(c);

        LinearLayout h = AdminUi.row(c);
        h.addView(AdminUi.text(c, m.ten, 16, true, AdminUi.TEXT), AdminUi.chiaDeu());
        h.addView(AdminUi.badge(c, het ? "Hết hàng" : "Còn hàng", het ? AdminUi.ERROR : AdminUi.OK));
        the.addView(h);
        the.addView(AdminUi.muted(c, Fmt.tien(m.giaCoBan)));
        AdminUi.gap(c, the, 8);

        Button nut = AdminUi.button(c, het ? "Mở bán lại" : "Báo hết hàng",
                het ? AdminUi.NUT_TICH_CUC : AdminUi.NUT_CANH_BAO);
        nut.setEnabled(!ban);
        nut.setOnClickListener(v -> doiHetHang(m, !het));
        LinearLayout.LayoutParams action = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        action.gravity = Gravity.END;
        the.addView(nut, action);
        return the;
    }

    private void doiHetHang(MenuModels.MonItem mon, boolean hetMoi) {
        if (!isCurrentScreen() || chiNhanhId == null || !dangLam.add(mon.id)) return;
        ve();
        run(ApiClient.service().monHetHang(mon.id, chiNhanhId, new MenuModels.HetHangRequest(hetMoi)),
                new Net<MenuModels.MonChiNhanhItem>(this) {
            @Override protected void ok(MenuModels.MonChiNhanhItem b) {
                dangLam.remove(mon.id);
                taiLai();
            }

            @Override protected void loi(ApiErrors.Err e) {
                dangLam.remove(mon.id);
                if (e.http == 0 || e.http >= 500) {
                    toast("Chưa xác định kết quả. Đang tải lại thực đơn.");
                    taiLai();
                } else if (e.http == 403 && laQuanLy() && getActivity() instanceof MainActivity) {
                    showError(e.message);
                    ((MainActivity) getActivity()).taiPhamVi();
                } else {
                    toast(e.message);
                    ve();
                }
            }
        });
    }
}
