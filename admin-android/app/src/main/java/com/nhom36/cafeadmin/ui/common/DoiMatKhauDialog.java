package com.nhom36.cafeadmin.ui.common;

import android.content.Context;
import android.text.InputType;
import android.widget.EditText;
import androidx.annotation.NonNull;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.AdminUi;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Hop thoai doi mat khau cua chinh nguoi dang dang nhap (moi vai tro).
 * Server kiem tra mat khau hien tai; phien dang nhap van giu nguyen sau khi doi.
 */
public final class DoiMatKhauDialog {

    private static final int PASSWORD = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD;

    private DoiMatKhauDialog() { }

    public static void show(final Context ctx) {
        final FormDialog f = new FormDialog(ctx, "Đổi mật khẩu", "Đổi mật khẩu");
        final EditText cu = f.addText("Mật khẩu hiện tại", null, PASSWORD, null);
        final EditText moi = f.addText("Mật khẩu mới (6 đến 72 ký tự)", null, PASSWORD, null);
        final EditText lai = f.addText("Nhập lại mật khẩu mới", null, PASSWORD, null);
        f.show(dlg -> {
            String sCu = cu.getText().toString();
            String sMoi = moi.getText().toString();
            String sLai = lai.getText().toString();
            if (sCu.isEmpty()) {
                cu.setError("Nhập mật khẩu hiện tại");
                return;
            }
            if (sMoi.length() < 6 || sMoi.length() > 72) {
                moi.setError("Mật khẩu mới phải từ 6 đến 72 ký tự");
                return;
            }
            if (sMoi.equals(sCu)) {
                moi.setError("Mật khẩu mới phải khác mật khẩu hiện tại");
                return;
            }
            if (!sMoi.equals(sLai)) {
                lai.setError("Nhập lại chưa khớp");
                return;
            }
            dlg.setBusy(true);
            ApiClient.service().doiMatKhau(new AdminModels.DoiMatKhauRequest(sCu, sMoi))
                    .enqueue(new Callback<Object>() {
                        @Override
                        public void onResponse(@NonNull Call<Object> call, @NonNull Response<Object> r) {
                            if (r.isSuccessful()) {
                                dlg.dismiss();
                                AdminUi.toast(ctx, "Đã đổi mật khẩu.");
                            } else {
                                dlg.setBusy(false);
                                dlg.hienLoi(ApiErrors.tuPhanHoi(r).message);
                            }
                        }

                        @Override
                        public void onFailure(@NonNull Call<Object> call, @NonNull Throwable t) {
                            dlg.setBusy(false);
                            dlg.hienLoi(ApiErrors.tuNgoaiLe(t).message);
                        }
                    });
        });
    }
}
