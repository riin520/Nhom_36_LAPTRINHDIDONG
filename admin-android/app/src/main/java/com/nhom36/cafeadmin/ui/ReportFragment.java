package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.ApiService;
import com.nhom36.cafeadmin.api.DoanhThuResponse;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.List;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class ReportFragment extends BaseFragment {

    private View root;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        root = inflater.inflate(R.layout.fragment_placeholder, container, false);
        onTrangThaiDoi(root);
        goiDuLieu();
        return root;
    }

    @Override
    protected void goiDuLieu() {
        setTrangThai(TrangThai.DANG_TAI, "Đang tải báo cáo...", null);
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.DAY_OF_MONTH, -14);
        String tu = new SimpleDateFormat("yyyy-MM-dd").format(cal.getTime());
        String den = new SimpleDateFormat("yyyy-MM-dd").format(Calendar.getInstance().getTime());
        ApiClient.service().doanhThu(tu, den, null, "ngay").enqueue(new Callback<List<DoanhThuResponse>>() {
            @Override
            public void onResponse(@NonNull Call<List<DoanhThuResponse>> call, @NonNull Response<List<DoanhThuResponse>> response) {
                if (!isAdded()) return;
                if (response.isSuccessful() && response.body() != null) {
                    int n = 0;
                    long doanh = 0;
                    for (DoanhThuResponse r : response.body()) { n += r.soDon; doanh += r.doanhThu; }
                    setTrangThai(TrangThai.THANH_CONG, n + " đơn, doanh thu " + doanh + "d", null);
                } else {
                    setTrangThai(TrangThai.LOI, "", "HTTP " + response.code(), true, () -> goiDuLieu());
                }
            }
            @Override
            public void onFailure(@NonNull Call<List<DoanhThuResponse>> call, @NonNull Throwable t) {
                setTrangThai(TrangThai.LOI, "", t.getMessage() == null ? "Lỗi mạng" : t.getMessage(), true, () -> goiDuLieu());
            }
        });
    }

    @Override
    protected void onTrangThaiDoi(View root) {
        capNhatPlaceholderTrangThai(root, R.string.menu_bao_cao);
    }
}
