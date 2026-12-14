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
import androidx.lifecycle.ViewModel;
import androidx.lifecycle.ViewModelProvider;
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
    private Draft draft;
    private FormDialog openForm;
    private String formKey;
    private boolean branchScoped;
    private long sessionGeneration;

    public static final class Draft extends ViewModel {
        private String key;
        private List<String> values;
        private boolean busy;
    }

    protected static <F extends ScreenFragment> F voiChiNhanh(F f, Integer chiNhanhId) {
        Bundle b = new Bundle();
        if (chiNhanhId != null) b.putInt(ARG_CHI_NHANH, chiNhanhId);
        f.setArguments(b);
        return f;
    }

    @Override
    public void onCreate(@Nullable Bundle saved) {
        super.onCreate(saved);
        draft = new ViewModelProvider(this).get(Draft.class);
        sessionGeneration = TokenStore.getInstance().session().generation;
        Bundle args = getArguments();
        branchScoped = args != null && args.containsKey(ARG_CHI_NHANH);
        if (args != null) {
            int id = args.getInt(ARG_CHI_NHANH, -1);
            if (id > 0) chiNhanhId = id;
        }
        if (chiNhanhId == null) chiNhanhId = TokenStore.getInstance().getChiNhanhId();
        if (chiNhanhId == null && laChuChuoi()) chiNhanhId = TokenStore.getInstance().getSelectedChiNhanh();
        if (laQuanLy()) chiNhanhId = TokenStore.getInstance().getChiNhanhId();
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
        if (openForm != null) {
            if (getActivity() != null && getActivity().isChangingConfigurations()) {
                draft.key = formKey;
                draft.values = openForm.capture();
                draft.busy = openForm.isBusy();
            } else draft.key = null;
            openForm.onDismiss(null);
            openForm.dismiss();
            openForm = null;
        }
        huyTatCa();
        host = null;
        noiDung = null;
        xoay = null;
        hopLoi = null;
        chuLoi = null;
        super.onDestroyView();
    }

    protected final String pendingForm() { return draft.key; }

    protected final void showDraftForm(String key, FormDialog form, FormDialog.OnSubmit submit) {
        if (openForm != null) return;
        boolean restoring = key.equals(draft.key) && draft.values != null;
        boolean previousRequest = restoring && draft.busy;
        if (restoring) form.restore(draft.values);
        draft.key = null;
        draft.values = null;
        draft.busy = false;
        openForm = form;
        formKey = key;
        form.show(dlg -> {
            if (isCurrentScreen()) submit.onSubmit(dlg);
        });
        form.onDismiss(() -> {
            if (openForm == form) openForm = null;
        });
        if (previousRequest) form.requireReadback();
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

    protected final boolean isCurrentScreen() {
        return isAdded() && getView() != null && TokenStore.getInstance().isCurrent(sessionGeneration)
                && (!branchScoped || Net.isForBranch(chiNhanhId));
    }

    /** Goi request, tu dong huy khi man hinh bi huy; tra ve call de co the huy som. */
    protected final <T> Call<T> run(Call<T> call, Net<T> cb) {
        if (!isCurrentScreen()) {
            call.cancel();
            return call;
        }
        dangChay.add(call);
        call.enqueue(new retrofit2.Callback<T>() {
            @Override public void onResponse(Call<T> c, retrofit2.Response<T> response) {
                dangChay.remove(c);
                cb.onResponse(c, response);
            }
            @Override public void onFailure(Call<T> c, Throwable failure) {
                dangChay.remove(c);
                cb.onFailure(c, failure);
            }
        });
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

    /** Tieu de nho ghi ten chi nhanh dang xem. */
    protected final String tenChiNhanh() {
        return BranchRepo.ten(chiNhanhId);
    }

    protected final String tag() {
        return getClass().getSimpleName();
    }
}
