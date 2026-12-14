package com.nhom36.cafeadmin.ui;

import android.content.Context;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import com.nhom36.cafeadmin.api.AdminModels.ChiNhanh;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.common.Net;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.ScreenFragment;
import java.util.List;

/** Danh sách chi nhánh trong phạm vi của tài khoản đang đăng nhập. */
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
        run(ApiClient.service().chiNhanhList(), new Net<List<ChiNhanh>>(this) {
            @Override protected void ok(List<ChiNhanh> b) {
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
            ds.addView(the);
        }
    }

}
