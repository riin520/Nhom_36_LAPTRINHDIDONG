package com.nhom36.cafeadmin;

import android.content.Intent;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import com.google.android.material.textfield.TextInputLayout;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.ApiService;
import com.nhom36.cafeadmin.api.DangNhapRequest;
import com.nhom36.cafeadmin.api.DangNhapResponse;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.HttpException;
import retrofit2.Response;

public class LoginActivity extends AppCompatActivity {

    private static final String VALID_SDT = "0[0-9]{9,10}";

    private TextInputLayout tillSdt;
    private TextInputLayout tillMatKhau;
    private EditText edSdt;
    private EditText edMatKhau;
    private Button btnLogin;
    private ProgressBar progress;
    private TextView tvError;
    private boolean dangGoi;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_login);
        setTitle(R.string.app_name);
        App.getInstance().setContext(this);

        tillSdt = findViewById(R.id.till_sdt);
        tillSdt.setErrorEnabled(true);
        tillMatKhau = findViewById(R.id.till_mat_khau);
        tillMatKhau.setErrorEnabled(true);
        edSdt = findViewById(R.id.ed_sdt);
        edMatKhau = findViewById(R.id.ed_mat_khau);
        btnLogin = findViewById(R.id.btn_login);
        progress = findViewById(R.id.progress);
        tvError = findViewById(R.id.tv_error);

        // Xoay màn hình không mất nội dung: Android tự lưu/khôi phục EditText,
        // nhưng đặt lại trạng thái nút sau khi khôi phục để không bị kẹt disabled.
        dangGoi = false;
        setUiDangDung();

        // Tự thêm/xóa lỗi validate trong khi nhập (validate đúng ô).
        edSdt.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override public void afterTextChanged(Editable s) {
                if (s != null && !s.toString().matches(VALID_SDT)) tillSdt.setError(getString(R.string.loi_sdt));
                else tillSdt.setError(null);
            }
        });

        edMatKhau.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override public void afterTextChanged(Editable s) {
                if (s == null || s.toString().length() < 6) tillMatKhau.setError(getString(R.string.loi_mat_khau));
                else tillMatKhau.setError(null);
            }
        });

        btnLogin.setOnClickListener(v -> onDangNhapClick());
    }

    private void onDangNhapClick() {
        String sdt = edSdt.getText() == null ? "" : edSdt.getText().toString().trim();
        String matKhau = edMatKhau.getText() == null ? "" : edMatKhau.getText().toString();
        tillSdt.setError(null);
        tillMatKhau.setError(null);
        tvError.setVisibility(View.GONE);

        if (!sdt.matches(VALID_SDT)) {
            tillSdt.setError(getString(R.string.loi_sdt));
            edSdt.requestFocus();
            return;
        }
        if (matKhau.length() < 6) {
            tillMatKhau.setError(getString(R.string.loi_mat_khau));
            edMatKhau.requestFocus();
            return;
        }

        dangGoi = true;
        setUiDangDangNhap();
        ApiClient.service().login(new DangNhapRequest(sdt, matKhau)).enqueue(new Callback<DangNhapResponse>() {
            @Override
            public void onResponse(@NonNull Call<DangNhapResponse> call, @NonNull Response<DangNhapResponse> response) {
                if (!isFinishing() && !isDestroyed()) {
                    dangGoi = false;
                    setUiDangDung();
                    if (response.isSuccessful() && response.body() != null && response.body().token != null) {
                        DangNhapResponse body = response.body();
                        TokenStore.getInstance().saveToken(body.token, body.vai_tro, body.chi_nhanh_id, body.ho_ten);
                        Log.d("LoginActivity", "dang-nhap thành công: role=" + body.vai_tro);
                        if (!"QUAN_LY".equals(body.vai_tro) && !"CHU_CHUOI".equals(body.vai_tro)) {
                            String msg = getString(R.string.loi_truy_cap_admin);
                            // Tài khoản khách không được giữ token trong app quản trị.
                            TokenStore.getInstance().clear();
                            setError(msg);
                            Toast.makeText(LoginActivity.this, msg, Toast.LENGTH_LONG).show();
                            return;
                        }
                        startActivity(new Intent(LoginActivity.this, MainActivity.class));
                        Toast.makeText(LoginActivity.this, R.string.dang_nhap_thanh_cong, Toast.LENGTH_SHORT).show();
                        finish();
                        return;
                    }
                    setError(describeDangNhapError(response.code(), response.body(), null));
                }
            }

            @Override
            public void onFailure(@NonNull Call<DangNhapResponse> call, @NonNull Throwable t) {
                if (!isFinishing() && !isDestroyed()) {
                    dangGoi = false;
                    setUiDangDung();
                    setError(describeDangNhapError(-1, null, t));
                }
            }
        });
    }

    private void setUiDangDung() {
        btnLogin.setEnabled(!dangGoi);
        progress.setVisibility(dangGoi ? View.VISIBLE : View.GONE);
    }

    private void setUiDangDangNhap() {
        btnLogin.setEnabled(false);
        progress.setVisibility(View.VISIBLE);
    }

    private void setError(String text) {
        if (!TextUtils.isEmpty(text)) {
            tvError.setVisibility(View.VISIBLE);
            tvError.setText(text);
        } else {
            tvError.setVisibility(View.GONE);
        }
    }

    private String describeDangNhapError(int status, DangNhapResponse body, Throwable error) {
        if (error instanceof HttpException) status = ((HttpException) error).code();
        if (status == 401) return getString(R.string.loi_sai_thong_tin);
        if (status == 403) return getString(R.string.loi_truy_cap_admin);
        if (status == 400) return getString(R.string.loi_du_lieu_khong_hop_le);
        if (status == 404) return getString(R.string.loi_khong_ton_tai);
        if (status >= 500) return getString(R.string.loi_server_erreur);
        if (status == -1 && error != null) return describeThrowable(error);
        return getString(R.string.loi_http) + " " + status;
    }

    private String describeThrowable(Throwable t) {
        if (t instanceof java.net.SocketTimeoutException) return getString(R.string.loi_timeout);
        if (t instanceof java.net.ConnectException
                || t instanceof java.net.UnknownHostException
                || t instanceof java.net.NoRouteToHostException) {
            return getString(R.string.loi_mat_ket_noi);
        }
        if (t instanceof javax.net.ssl.SSLException) return getString(R.string.loi_ssl);
        if (t instanceof com.google.gson.JsonParseException) return getString(R.string.loi_du_lieu_tra_ve);
        return getString(R.string.loi_mat_ket_noi);
    }
}
