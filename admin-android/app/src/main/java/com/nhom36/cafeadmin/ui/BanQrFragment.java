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
import com.nhom36.cafeadmin.api.BanResponse;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class BanQrFragment extends BaseFragment {

    private Integer chiNhanhId;
    private View root;

    public static BanQrFragment newInstance(Integer chiNhanhId) {
        BanQrFragment f = new BanQrFragment();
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
        setTrangThai(TrangThai.DANG_TAI, "Đang tải bàn & QR...", null);
        onTrangThaiDoi(root);
        ApiClient.service().banList((int) (chiNhanhId == null ? 1 : chiNhanhId)).enqueue(new Callback<java.util.List<BanResponse>>() {
            @Override
            public void onResponse(@NonNull Call<java.util.List<BanResponse>> call, @NonNull Response<java.util.List<BanResponse>> response) {
                if (!isAdded()) return;
                if (response.isSuccessful() && response.body() != null) {
                    StringBuilder sb = new StringBuilder("Tìm thấy ").append(response.body().size()).append(" bàn");
                    setTrangThai(TrangThai.THANH_CONG, sb.toString(), null);
                } else {
                    setTrangThai(TrangThai.LOI, "", "HTTP " + response.code(), true, () -> goiDuLieu());
                }
            }
            @Override
            public void onFailure(@NonNull Call<java.util.List<BanResponse>> call, @NonNull Throwable t) {
                setTrangThai(TrangThai.LOI, "", t.getMessage() == null ? "Lỗi mạng" : t.getMessage(), true, () -> goiDuLieu());
            }
        });
    }

    @Override
    protected void onTrangThaiDoi(View root) {
        capNhatPlaceholderTrangThai(root, R.string.menu_ban_qr);
    }
}
