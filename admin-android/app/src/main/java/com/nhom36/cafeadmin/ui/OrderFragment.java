package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.DonHangResponse;

import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class OrderFragment extends BaseFragment {
    private Integer chiNhanhId;
    private LinearLayout danhSach;
    private TextView tvTong, tvDoanhThu, tvTrangThai;
    private EditText edtTim;
    private Spinner spTrangThai;
    private View loading;
    private Call<List<DonHangResponse>> request;
    private final List<DonHangResponse> all = new ArrayList<>();
    private static final Locale VI = new Locale("vi", "VN");

    public static OrderFragment newInstance(Integer id) {
        OrderFragment f = new OrderFragment();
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
    }

    @Nullable @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        LinearLayout page = AdminUi.page(requireContext());
        page.addView(AdminUi.heading(requireContext(), "Quản lý đơn hàng"));
        page.addView(AdminUi.muted(requireContext(), "Theo dõi đơn hàng từ hệ thống bán hàng."));
        AdminUi.gap(requireContext(), page, 12);

        LinearLayout summary = new LinearLayout(requireContext());
        summary.setOrientation(LinearLayout.HORIZONTAL);
        LinearLayout c1 = AdminUi.card(requireContext());
        LinearLayout c2 = AdminUi.card(requireContext());
        tvTong = AdminUi.text(requireContext(), "0 đơn", 18, true, 0xff263238);
        tvDoanhThu = AdminUi.text(requireContext(), "0 đ", 18, true, 0xff176b45);
        c1.addView(AdminUi.muted(requireContext(), "Tổng đơn tải về")); c1.addView(tvTong);
        c2.addView(AdminUi.muted(requireContext(), "Tổng thành tiền")); c2.addView(tvDoanhThu);
        summary.addView(c1, new LinearLayout.LayoutParams(0, -2, 1));
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(0, -2, 1); cp.leftMargin = AdminUi.dp(requireContext(), 8);
        summary.addView(c2, cp);
        page.addView(summary);

        LinearLayout actions = new LinearLayout(requireContext());
        actions.setOrientation(LinearLayout.HORIZONTAL);
        spTrangThai = new Spinner(requireContext());
        String[] states = {"Tất cả trạng thái", "CHO_XAC_NHAN", "DANG_PHA_CHE", "SAN_SANG", "HOAN_THANH", "DA_HUY"};
        spTrangThai.setAdapter(new ArrayAdapter<>(requireContext(), android.R.layout.simple_spinner_dropdown_item, states));
        actions.addView(spTrangThai, new LinearLayout.LayoutParams(0, -2, 1));
        android.widget.Button refresh = AdminUi.button(requireContext(), "Làm mới");
        actions.addView(refresh);
        page.addView(actions);

        edtTim = new EditText(requireContext());
        edtTim.setSingleLine(true);
        edtTim.setHint("Tìm theo mã đơn...");
        page.addView(edtTim);
        tvTrangThai = AdminUi.muted(requireContext(), "Đang tải đơn hàng...");
        page.addView(tvTrangThai);
        loading = new android.widget.ProgressBar(requireContext());
        page.addView(loading);

        ScrollView scroll = new ScrollView(requireContext());
        danhSach = new LinearLayout(requireContext());
        danhSach.setOrientation(LinearLayout.VERTICAL);
        scroll.addView(danhSach);
        page.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));

        refresh.setOnClickListener(v -> goiDuLieu());
        spTrangThai.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(android.widget.AdapterView<?> p, View v, int pos, long id) { hienThi(); }
            @Override public void onNothingSelected(android.widget.AdapterView<?> p) {}
        });
        edtTim.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s,int st,int c,int a) {}
            @Override public void onTextChanged(CharSequence s,int st,int before,int count) { hienThi(); }
            @Override public void afterTextChanged(Editable e) {}
        });
        goiDuLieu();
        return page;
    }

    @Override protected void goiDuLieu() {
        if (!isAdded()) return;
        if (request != null) request.cancel();
        loading.setVisibility(View.VISIBLE);
        tvTrangThai.setText("Đang tải dữ liệu...");
        request = ApiClient.service().donHangs(chiNhanhId, null, 100);
        request.enqueue(new Callback<List<DonHangResponse>>() {
            @Override public void onResponse(@NonNull Call<List<DonHangResponse>> call, @NonNull Response<List<DonHangResponse>> res) {
                if (!isAdded() || call.isCanceled()) return;
                loading.setVisibility(View.GONE);
                if (res.isSuccessful() && res.body() != null) {
                    all.clear(); all.addAll(res.body());
                    tvTrangThai.setText("Đã đồng bộ " + all.size() + " đơn hàng.");
                    hienThi();
                } else {
                    tvTrangThai.setText("Không tải được đơn hàng (HTTP " + res.code() + ").");
                    Toast.makeText(requireContext(), "Tải đơn hàng thất bại.", Toast.LENGTH_SHORT).show();
                }
            }
            @Override public void onFailure(@NonNull Call<List<DonHangResponse>> call, @NonNull Throwable t) {
                if (!isAdded() || call.isCanceled()) return;
                loading.setVisibility(View.GONE);
                tvTrangThai.setText("Lỗi kết nối: " + (t.getMessage() == null ? "không rõ nguyên nhân" : t.getMessage()));
            }
        });
    }

    private void hienThi() {
        if (danhSach == null || !isAdded()) return;
        danhSach.removeAllViews();
        String q = edtTim == null ? "" : edtTim.getText().toString().trim().toLowerCase(VI);
        String state = spTrangThai == null || spTrangThai.getSelectedItemPosition() == 0 ? "" : String.valueOf(spTrangThai.getSelectedItem());
        int count = 0; long total = 0;
        for (DonHangResponse item : all) {
            String ma = item.ma_don == null ? ("#" + item.id) : item.ma_don;
            String st = item.trang_thai == null ? "KHÔNG RÕ" : item.trang_thai;
            if (!ma.toLowerCase(VI).contains(q)) continue;
            if (!state.isEmpty() && !state.equalsIgnoreCase(st)) continue;
            count++; total += item.thanh_tien;
            LinearLayout card = AdminUi.card(requireContext());
            TextView title = AdminUi.text(requireContext(), ma, 17, true, 0xff263238);
            TextView status = AdminUi.text(requireContext(), "Trạng thái: " + st, 13, true, 0xff176b45);
            TextView amount = AdminUi.text(requireContext(), tien(item.thanh_tien), 16, true, 0xff202a35);
            TextView date = AdminUi.muted(requireContext(), item.tao_luc == null ? "Thời gian: chưa có" : "Thời gian: " + item.tao_luc.replace('T',' '));
            card.addView(title); card.addView(status); card.addView(amount); card.addView(date);
            danhSach.addView(card);
        }
        tvTong.setText(count + " đơn");
        tvDoanhThu.setText(tien(total));
        if (count == 0) {
            TextView empty = AdminUi.text(requireContext(), all.isEmpty() ? "Chưa có dữ liệu đơn hàng." : "Không có đơn phù hợp bộ lọc.", 14, false, 0xff6b7280);
            empty.setPadding(12, 28, 12, 28); danhSach.addView(empty);
        }
    }

    private String tien(long v) { return NumberFormat.getNumberInstance(VI).format(v) + " đ"; }

    @Override public void onDestroyView() {
        if (request != null) request.cancel();
        danhSach = null; tvTong = null; tvDoanhThu = null; tvTrangThai = null; edtTim = null; spTrangThai = null; loading = null;
        super.onDestroyView();
    }
    @Override protected void onTrangThaiDoi(View root) {}
}
