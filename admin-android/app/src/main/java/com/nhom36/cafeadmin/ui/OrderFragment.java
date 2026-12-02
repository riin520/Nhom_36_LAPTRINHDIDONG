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
import com.nhom36.cafeadmin.api.DonHangResponse;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class OrderFragment extends BaseFragment {

    private Integer chiNhanhId;
    private View root;

    public static OrderFragment newInstance(Integer chiNhanhId) {
        OrderFragment f = new OrderFragment();
        Bundle b = new Bundle();
        if (chiNhanhId != null) b.putInt("chiNhanhId", chiNhanhId);
        f.setArguments(b);
        return f;
    }

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        chiNhanhId = getArguments() == null ? null : getArguments().getInt("chiNhanhId");
    }

    @Override
    @Nullable
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        root = inflater.inflate(R.layout.fragment_placeholder, container, false);
        onTrangThaiDoi(root);
        goiDuLieu();
        return root;
    }

    @Override
    protected void goiDuLieu() {
        setTrangThai(TrangThai.DANG_TAI, "Đang tải đơn hàng...", null);
        onTrangThaiDoi(root);
        ApiClient.service().donHangs(chiNhanhId, null, 20).enqueue(new Callback<java.util.List<DonHangResponse>>() {
            @Override
            public void onResponse(@NonNull Call<java.util.List<DonHangResponse>> call, @NonNull Response<java.util.List<DonHangResponse>> response) {
                if (!isAdded()) return;
                if (response.isSuccessful() && response.body() != null) {
                    setTrangThai(TrangThai.THANH_CONG, "Tải " + response.body().size() + " đơn", null);
                } else {
                    setTrangThai(TrangThai.LOI, "", "HTTP " + response.code(), true, () -> goiDuLieu());
                }
            }
            @Override
            public void onFailure(@NonNull Call<java.util.List<DonHangResponse>> call, @NonNull Throwable t) {
                setTrangThai(TrangThai.LOI, "", t.getMessage() == null ? "Lỗi mạng" : t.getMessage(), true, () -> goiDuLieu());
            }
        });
    }

    @Override
    protected void onTrangThaiDoi(View root) {
        capNhatPlaceholderTrangThai(root, R.string.menu_orders);
    }
}
