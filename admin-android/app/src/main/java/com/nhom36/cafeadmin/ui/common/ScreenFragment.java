package com.nhom36.cafeadmin.ui.common;

import android.content.Context;
import android.os.Bundle;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import com.nhom36.cafeadmin.Log;
import com.nhom36.cafeadmin.TokenStore;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.util.ArrayList;
import java.util.List;
import retrofit2.Call;

/**
 * Khung chung cho cac man hinh quan tri, co 3 trang thai bat buoc:
 *   DANG TAI (vong xoay)  /  THANH CONG (noi dung)  /  LOI (thong bao + nut "Thu lai").
 * Lop con chi can dung buildContent() va load(); goi showContent() / showError() khi co ket qua.
 * Moi request nen goi qua run(...) de tu huy khi roi man hinh.
 */
public abstract class ScreenFragment extends Fragment {

    public static final String ARG_CHI_NHANH = "chiNhanhId";

    /** Chi nhanh dang thao tac (QUAN_LY: chi nhanh cua minh; CHU_CHUOI: chi nhanh dang chon). */
    protected Integer chiNhanhId;

    private FrameLayout host;
    private View noiDung;
    private ProgressBar xoay;
    private LinearLayout hopLoi;
    private TextView chuLoi;
    private final List<Call<?>> dangChay = new ArrayList<>();

    protected static <F extends ScreenFragment> F voiChiNhanh(F f, Integer chiNhanhId) {
        Bundle b = new Bundle();
        if (chiNhanhId != null) b.putInt(ARG_CHI_NHANH, chiNhanhId);
        f.setArguments(b);
        return f;
    }

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        Bundle args = getArguments();
        if (args != null) {
            int id = args.getInt(ARG_CHI_NHANH, -1);
            if (id > 0) chiNhanhId = id;
        }
        if (chiNhanhId == null) chiNhanhId = TokenStore.getInstance().getChiNhanhId();
        if (chiNhanhId == null) chiNhanhId = TokenStore.getInstance().getSelectedChiNhanh();
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container,
                             @Nullable Bundle saved) {
        Context c = requireContext();
        host = new FrameLayout(c);
        host.setBackgroundColor(AdminUi.BG);

        noiDung = buildContent(c);
        host.addView(noiDung, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        xoay = new ProgressBar(c);
        host.addView(xoay, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        hopLoi = new LinearLayout(c);
        hopLoi.setOrientation(LinearLayout.VERTICAL);
        hopLoi.setGravity(Gravity.CENTER);
        int pad = AdminUi.dp(c, 28);
        hopLoi.setPadding(pad, pad, pad, pad);
        chuLoi = AdminUi.text(c, "", 15, false, AdminUi.TEXT);
        chuLoi.setGravity(Gravity.CENTER);
        hopLoi.addView(chuLoi);
        AdminUi.gap(c, hopLoi, 12);
        Button thuLai = AdminUi.button(c, "Thử lại", AdminUi.NUT_CHINH);
        thuLai.setOnClickListener(v -> {
            Log.d(getClass().getSimpleName(), "thu-lai");
            batDauTai();
        });
        hopLoi.addView(thuLai);
        host.addView(hopLoi, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));

        hienDangTai();
        return host;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle saved) {
        super.onViewCreated(view, saved);
        batDauTai();
    }

    @Override
    public void onDestroyView() {
        huyTatCa();
        host = null;
        noiDung = null;
        xoay = null;
        hopLoi = null;
        chuLoi = null;
        super.onDestroyView();
    }

    /** Dung giao dien noi dung (chay mot lan moi lan tao view). */
    protected abstract View buildContent(Context c);

    /** Goi API lay du lieu. Bat dau bang hienDangTai() neu can, ket thuc bang showContent()/showError(). */
    protected abstract void load();

    private void batDauTai() {
        hienDangTai();
        load();
    }

    /** Tai lai toan bo, co vong xoay. */
    protected final void taiLai() {
        if (host != null) batDauTai();
    }

    protected final void hienDangTai() {
        if (host == null) return;
        noiDung.setVisibility(View.GONE);
        hopLoi.setVisibility(View.GONE);
        xoay.setVisibility(View.VISIBLE);
    }

    protected final void showContent() {
        if (host == null) return;
        xoay.setVisibility(View.GONE);
        hopLoi.setVisibility(View.GONE);
        noiDung.setVisibility(View.VISIBLE);
    }

    protected final void showError(String message) {
        if (host == null) return;
        xoay.setVisibility(View.GONE);
        noiDung.setVisibility(View.GONE);
        chuLoi.setText(message);
        hopLoi.setVisibility(View.VISIBLE);
    }

    /** Goi request, tu dong huy khi man hinh bi huy; tra ve call de co the huy som. */
    protected final <T> Call<T> run(Call<T> call, Net<T> cb) {
        dangChay.add(call);
        call.enqueue(cb);
        return call;
    }

    protected final void huyTatCa() {
        for (Call<?> c : dangChay) c.cancel();
        dangChay.clear();
    }

    protected final void toast(String msg) {
        AdminUi.toast(getContext(), msg);
    }

    protected final boolean laChuChuoi() {
        return "CHU_CHUOI".equals(TokenStore.getInstance().getVaiTro());
    }

    protected final boolean laQuanLy() {
        return "QUAN_LY".equals(TokenStore.getInstance().getVaiTro());
    }

    protected final String vaiTro() {
        return TokenStore.getInstance().getVaiTro();
    }

    /** Tieu de nho ghi ten chi nhanh dang xem. */
    protected final String tenChiNhanh() {
        return BranchRepo.ten(chiNhanhId);
    }

    protected final String tag() {
        return getClass().getSimpleName();
    }
}
