package com.nhom36.cafeadmin.ui.common;

import android.text.InputType;
import android.widget.EditText;
import androidx.appcompat.app.AppCompatActivity;
import androidx.lifecycle.DefaultLifecycleObserver;
import androidx.lifecycle.LifecycleOwner;
import com.nhom36.cafeadmin.TokenStore;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.AdminUi;
import java.nio.charset.StandardCharsets;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/** Mật khẩu nhập trong hộp thoại chỉ tồn tại trong vòng đời của Activity hiện tại. */
public final class DoiMatKhauDialog implements DefaultLifecycleObserver {
    private static final int PASSWORD = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;

    private final AppCompatActivity activity;
    private final FormDialog form;
    private final long generation;
    private Call<AdminModels.DoiMatKhauResponse> request;

    private DoiMatKhauDialog(AppCompatActivity activity) {
        this.activity = activity;
        form = new FormDialog(activity, "Đổi mật khẩu", "Đổi mật khẩu");
        generation = TokenStore.getInstance().session().generation;
    }

    public static void show(AppCompatActivity activity) {
        new DoiMatKhauDialog(activity).mo();
    }

    private void mo() {
        final EditText cu = form.addText("Mật khẩu hiện tại", null, PASSWORD, null);
        final EditText moi = form.addText("Mật khẩu mới (ít nhất 6 ký tự, tối đa 72 byte UTF-8)", null, PASSWORD, null);
        final EditText nhapLai = form.addText("Nhập lại mật khẩu mới", null, PASSWORD, null);
        cu.setSaveEnabled(false);
        moi.setSaveEnabled(false);
        nhapLai.setSaveEnabled(false);

        form.show(dlg -> {
            if (!conHieuLuc()) return;
            String hienTai = cu.getText().toString();
            String matKhauMoi = moi.getText().toString();
            if (hienTai.isEmpty()) {
                cu.setError("Nhập mật khẩu hiện tại");
                return;
            }
            if (matKhauMoi.codePointCount(0, matKhauMoi.length()) < 6
                    || matKhauMoi.getBytes(StandardCharsets.UTF_8).length > 72) {
                moi.setError("Mật khẩu mới cần ít nhất 6 ký tự và tối đa 72 byte UTF-8");
                return;
            }
            if (matKhauMoi.equals(hienTai)) {
                moi.setError("Hãy chọn mật khẩu khác mật khẩu hiện tại");
                return;
            }
            if (!matKhauMoi.contentEquals(nhapLai.getText())) {
                nhapLai.setError("Mật khẩu nhập lại chưa khớp");
                return;
            }
            gui(hienTai, matKhauMoi);
        });
        form.onDismiss(() -> {
            if (request != null) request.cancel();
            request = null;
            cu.getText().clear();
            moi.getText().clear();
            nhapLai.getText().clear();
            activity.getLifecycle().removeObserver(this);
        });
        activity.getLifecycle().addObserver(this);
    }

    private void gui(String cu, String moi) {
        form.setBusy(true);
        request = ApiClient.service().doiMatKhau(new AdminModels.DoiMatKhauRequest(cu, moi));
        request.enqueue(new Callback<AdminModels.DoiMatKhauResponse>() {
            @Override
            public void onResponse(Call<AdminModels.DoiMatKhauResponse> call,
                                   Response<AdminModels.DoiMatKhauResponse> response) {
                if (call.isCanceled() || !conHieuLuc()) return;
                request = null;
                if (response.isSuccessful() && response.body() != null && response.body().daDoi) {
                    form.dismiss();
                    AdminUi.toast(activity, "Đã đổi mật khẩu.");
                } else if (response.code() >= 500 || response.isSuccessful()) {
                    baoChuaXacDinh();
                } else {
                    form.setBusy(false);
                    form.hienLoi(ApiErrors.tuPhanHoi(response).message);
                }
            }

            @Override
            public void onFailure(Call<AdminModels.DoiMatKhauResponse> call, Throwable failure) {
                if (call.isCanceled() || !conHieuLuc()) return;
                request = null;
                baoChuaXacDinh();
            }
        });
    }

    private boolean conHieuLuc() {
        return !activity.isFinishing() && !activity.isDestroyed()
                && TokenStore.getInstance().isCurrent(generation);
    }

    private void baoChuaXacDinh() {
        form.dismiss();
        AdminUi.toast(activity, "Chưa xác định kết quả. Hãy xác minh mật khẩu trước khi đổi lại.");
    }

    @Override
    public void onDestroy(LifecycleOwner owner) {
        if (request != null) request.cancel();
        form.dismiss();
    }
}
