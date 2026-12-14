package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.nhom36.cafeadmin.TokenStore;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.CaLamResponse;

import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Theo dõi ca làm từ API hiện có. API hiện tại chưa cung cấp schema yêu cầu mở/chốt ca
 * an toàn cho client nên màn hình không tự gửi dữ liệu chốt ca giả định.
 */
public class ShiftFragment extends BaseFragment {
    private Integer chiNhanhId;
    private LinearLayout list;
    private TextView status, summary;
    private android.widget.ProgressBar progress;
    private Call<List<CaLamResponse>> request;
    private final List<CaLamResponse> shifts = new ArrayList<>();
    private static final Locale VI = new Locale("vi", "VN");

    public static ShiftFragment newInstance(Integer id) {
        ShiftFragment f = new ShiftFragment();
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
        if (chiNhanhId == null) chiNhanhId = TokenStore.getInstance().getChiNhanhId();
        if (chiNhanhId == null) chiNhanhId = TokenStore.getInstance().getSelectedChiNhanh();
    }

    @Nullable @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        LinearLayout page = AdminUi.page(requireContext());
        page.addView(AdminUi.heading(requireContext(), "Quản lý ca làm"));
        page.addView(AdminUi.muted(requireContext(), "Theo dõi trạng thái và đối soát các ca đã ghi nhận."));
        AdminUi.gap(requireContext(), page, 8);
        summary = AdminUi.text(requireContext(), "Đang tải dữ liệu ca...", 15, true, 0xff263238);
        page.addView(summary);
        status = AdminUi.muted(requireContext(), "");
        page.addView(status);
        progress = new android.widget.ProgressBar(requireContext());
        page.addView(progress);
        android.widget.Button refresh = AdminUi.button(requireContext(), "Làm mới");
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
            status.setText("Chưa xác định chi nhánh. Hãy chọn chi nhánh trước khi xem ca làm.");
            summary.setText("Không có phạm vi chi nhánh");
            return;
        }
        if (request != null) request.cancel();
        progress.setVisibility(View.VISIBLE);
        status.setText("Đang đồng bộ ca làm...");
        request = ApiClient.service().shiftList(chiNhanhId, null);
        request.enqueue(new Callback<List<CaLamResponse>>() {
            @Override public void onResponse(@NonNull Call<List<CaLamResponse>> call, @NonNull Response<List<CaLamResponse>> response) {
                if (!isAdded() || call.isCanceled()) return;
                progress.setVisibility(View.GONE);
                if (response.isSuccessful() && response.body() != null) {
                    shifts.clear(); shifts.addAll(response.body());
                    status.setText("Đã tải dữ liệu từ máy chủ.");
                    render();
                } else status.setText("Không tải được ca làm (HTTP " + response.code() + ").");
            }
            @Override public void onFailure(@NonNull Call<List<CaLamResponse>> call, @NonNull Throwable t) {
                if (!isAdded() || call.isCanceled()) return;
                progress.setVisibility(View.GONE);
                status.setText("Lỗi kết nối: " + (t.getMessage() == null ? "không rõ nguyên nhân" : t.getMessage()));
            }
        });
    }

    private void render() {
        if (list == null || !isAdded()) return;
        list.removeAllViews();
        int open = 0;
        long revenue = 0;
        for (CaLamResponse s : shifts) {
            if ("DANG_MO".equalsIgnoreCase(s.trangThai) || "MO".equalsIgnoreCase(s.trangThai)) open++;
            if (s.doanhThuCa != null) revenue += s.doanhThuCa;
            LinearLayout card = AdminUi.card(requireContext());
            card.addView(AdminUi.text(requireContext(), "Ca #" + s.id, 17, true, 0xff263238));
            card.addView(AdminUi.text(requireContext(), "Trạng thái: " + safe(s.trangThai), 14, true,
                    "DANG_MO".equalsIgnoreCase(s.trangThai) ? 0xff16804a : 0xff6b7280));
            card.addView(AdminUi.text(requireContext(), "Doanh thu ca: " + tien(s.doanhThuCa), 14, false, 0xff263238));
            card.addView(AdminUi.text(requireContext(), "Tiền mặt kỳ vọng: " + tien(s.tienMatKyVong), 14, false, 0xff263238));
            card.addView(AdminUi.text(requireContext(), "Tiền chuyển khoản thực tế: " + tien(s.tienCkThucTe), 14, false, 0xff263238));
            card.addView(AdminUi.text(requireContext(), "Chênh lệch: " + tien(s.tienChenhLech), 14, false, 0xff263238));
            if (s.maDonChuaKetThuc != null && !s.maDonChuaKetThuc.isEmpty()) {
                card.addView(AdminUi.text(requireContext(), "Đơn chưa kết thúc: " + android.text.TextUtils.join(", ", s.maDonChuaKetThuc), 13, true, 0xffb45309));
            }
            list.addView(card);
        }
        summary.setText(shifts.size() + " ca  •  " + open + " ca đang mở  •  Doanh thu ghi nhận " + tien(revenue));
        if (shifts.isEmpty()) {
            TextView empty = AdminUi.text(requireContext(), "Chưa có dữ liệu ca làm cho chi nhánh này.", 14, false, 0xff6b7280);
            empty.setPadding(8, 28, 8, 28); list.addView(empty);
        }
    }

    private String safe(String s) { return s == null || s.trim().isEmpty() ? "Chưa xác định" : s; }
    private String tien(Number n) { return n == null ? "—" : NumberFormat.getNumberInstance(VI).format(n) + " đ"; }

    @Override public void onDestroyView() {
        if (request != null) request.cancel();
        list = null; status = null; summary = null; progress = null;
        super.onDestroyView();
    }
    @Override protected void onTrangThaiDoi(View root) {}
}
