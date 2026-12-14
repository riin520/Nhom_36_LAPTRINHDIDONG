package com.nhom36.cafeadmin.ui;

import android.app.AlertDialog;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.MultiFormatWriter;
import com.google.zxing.common.BitMatrix;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.BanResponse;

import java.util.ArrayList;
import java.util.List;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class BanQrFragment extends BaseFragment {
    private Integer chiNhanhId;
    private LinearLayout list;
    private TextView status, summary;
    private android.widget.ProgressBar progress;
    private Call<List<BanResponse>> request;
    private final List<BanResponse> tables = new ArrayList<>();

    public static BanQrFragment newInstance(Integer id) {
        BanQrFragment f = new BanQrFragment();
        Bundle b = new Bundle();
        if (id != null) b.putInt("chiNhanhId", id);
        f.setArguments(b);
        return f;
    }

    @Override public void onCreate(@Nullable Bundle state) {
        super.onCreate(state);
        if (getArguments() != null && getArguments().containsKey("chiNhanhId")) {
            int id = getArguments().getInt("chiNhanhId", -1);
            chiNhanhId = id > 0 ? id : null;
        }
        if (chiNhanhId == null) chiNhanhId = com.nhom36.cafeadmin.TokenStore.getInstance().getChiNhanhId();
        if (chiNhanhId == null) chiNhanhId = com.nhom36.cafeadmin.TokenStore.getInstance().getSelectedChiNhanh();
    }

    @Nullable @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        LinearLayout page = AdminUi.page(requireContext());
        page.addView(AdminUi.heading(requireContext(), "Bàn & mã QR"));
        page.addView(AdminUi.muted(requireContext(), "Danh sách bàn được cấu hình tại chi nhánh."));
        AdminUi.gap(requireContext(), page, 8);
        summary = AdminUi.text(requireContext(), "Đang tải...", 15, true, 0xff263238);
        page.addView(summary);
        status = AdminUi.muted(requireContext(), "");
        page.addView(status);
        progress = new android.widget.ProgressBar(requireContext());
        page.addView(progress);
        android.widget.Button refresh = AdminUi.button(requireContext(), "Làm mới danh sách");
        page.addView(refresh);
        refresh.setOnClickListener(v -> goiDuLieu());
        ScrollView scroll = new ScrollView(requireContext());
        list = new LinearLayout(requireContext()); list.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(list);
        page.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        goiDuLieu();
        return page;
    }

    @Override protected void goiDuLieu() {
        if (!isAdded()) return;
        if (chiNhanhId == null || chiNhanhId <= 0) {
            progress.setVisibility(View.GONE);
            summary.setText("Chưa chọn chi nhánh");
            status.setText("Hãy chọn một chi nhánh trước khi xem danh sách bàn.");
            list.removeAllViews();
            return;
        }
        if (request != null) request.cancel();
        progress.setVisibility(View.VISIBLE);
        status.setText("Đang đồng bộ danh sách bàn...");
        request = ApiClient.service().banList(chiNhanhId);
        request.enqueue(new Callback<List<BanResponse>>() {
            @Override public void onResponse(@NonNull Call<List<BanResponse>> call, @NonNull Response<List<BanResponse>> response) {
                if (!isAdded() || call.isCanceled()) return;
                progress.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null) {
                    tables.clear(); tables.addAll(response.body());
                    status.setText("Cập nhật thành công.");
                    render();
                } else status.setText("Không tải được danh sách bàn (HTTP " + response.code() + ").");
            }
            @Override public void onFailure(@NonNull Call<List<BanResponse>> call, @NonNull Throwable t) {
                if (!isAdded() || call.isCanceled()) return;
                progress.setVisibility(View.GONE);
                status.setText("Lỗi kết nối: " + (t.getMessage() == null ? "không rõ nguyên nhân" : t.getMessage()));
            }
        });
    }

    private void render() {
        if (list == null || !isAdded()) return;
        list.removeAllViews();
        int busy = 0;
        for (BanResponse table : tables) if (Boolean.TRUE.equals(table.dangDung)) busy++;
        summary.setText("Tổng " + tables.size() + " bàn  •  Đang sử dụng " + busy + "  •  Trống " + (tables.size() - busy));
        if (tables.isEmpty()) {
            TextView empty = AdminUi.text(requireContext(), "Chi nhánh chưa có bàn nào được khai báo.", 14, false, 0xff6b7280);
            empty.setPadding(8, 28, 8, 28); list.addView(empty); return;
        }
        for (BanResponse table : tables) {
            LinearLayout card = AdminUi.card(requireContext());
            String name = table.tenBan == null || table.tenBan.trim().isEmpty() ? "Bàn #" + table.id : table.tenBan;
            card.addView(AdminUi.text(requireContext(), name, 17, true, 0xff263238));
            boolean used = Boolean.TRUE.equals(table.dangDung);
            card.addView(AdminUi.text(requireContext(), used ? "ĐANG SỬ DỤNG" : "ĐANG TRỐNG", 13, true,
                    used ? 0xffb45309 : 0xff16804a));
            card.addView(AdminUi.muted(requireContext(), "Mã bàn: " + table.id));
            android.widget.Button qr = AdminUi.button(requireContext(), "Xem mã QR");
            qr.setEnabled(table.maQr != null && !table.maQr.trim().isEmpty());
            qr.setOnClickListener(v -> showQr(name, table.maQr));
            card.addView(qr);
            list.addView(card);
        }
    }

    private void showQr(String title, String payload) {
        try {
            BitMatrix matrix = new MultiFormatWriter().encode(payload, BarcodeFormat.QR_CODE, 720, 720);
            Bitmap bitmap = Bitmap.createBitmap(720, 720, Bitmap.Config.RGB_565);
            for (int x = 0; x < 720; x++) for (int y = 0; y < 720; y++) bitmap.setPixel(x, y, matrix.get(x, y) ? Color.BLACK : Color.WHITE);
            ImageView image = new ImageView(requireContext());
            image.setImageBitmap(bitmap);
            image.setAdjustViewBounds(true);
            int pad = AdminUi.dp(requireContext(), 20);
            image.setPadding(pad, pad, pad, pad);
            new AlertDialog.Builder(requireContext()).setTitle("QR - " + title)
                    .setView(image).setPositiveButton("Đóng", null).show();
        } catch (Exception e) {
            Toast.makeText(requireContext(), "Không tạo được mã QR: " + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    @Override public void onDestroyView() {
        if (request != null) request.cancel();
        list = null; status = null; summary = null; progress = null;
        super.onDestroyView();
    }
    @Override protected void onTrangThaiDoi(View root) {}
}
