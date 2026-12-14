package com.nhom36.cafeadmin.ui.nhanvien;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;

import com.nhom36.cafeadmin.TokenStore;
import com.nhom36.cafeadmin.ui.AdminUi;

/**
 * Màn hình nhân viên. Không có API nhân viên trong ApiService của source được giao,
 * vì vậy không hiển thị dữ liệu mẫu hoặc giả lập thao tác ghi.
 */
public class NhanVienFragment extends Fragment {
    public static NhanVienFragment newInstance() { return new NhanVienFragment(); }

    @Nullable @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle state) {
        LinearLayout page = AdminUi.page(requireContext());
        page.addView(AdminUi.heading(requireContext(), "Quản lý nhân viên"));
        page.addView(AdminUi.muted(requireContext(), "Quản lý tài khoản, vai trò và phân công chi nhánh."));
        AdminUi.gap(requireContext(), page, 12);

        LinearLayout alert = AdminUi.card(requireContext());
        alert.addView(AdminUi.text(requireContext(), "Chưa kết nối API nhân viên", 17, true, 0xff9a3412));
        alert.addView(AdminUi.text(requireContext(),
                "Source backend/API hiện tại chưa khai báo endpoint danh sách, tạo, cập nhật hoặc khóa nhân viên. Màn hình không dùng dữ liệu mẫu để tránh nhầm lẫn với dữ liệu thật.",
                14, false, 0xff374151));
        page.addView(alert);

        page.addView(AdminUi.text(requireContext(), "Các nghiệp vụ cần kết nối", 17, true, 0xff263238));
        String[] features = {
                "Danh sách nhân viên theo chi nhánh",
                "Tạo tài khoản và đặt lại mật khẩu",
                "Cập nhật họ tên, số điện thoại và trạng thái",
                "Gán vai trò: CHU_CHUOI / QUAN_LY / NHAN_VIEN",
                "Phân công chi nhánh và ca làm",
                "Khóa hoặc mở khóa tài khoản"
        };
        for (String feature : features) {
            LinearLayout card = AdminUi.card(requireContext());
            card.addView(AdminUi.text(requireContext(), "•  " + feature, 14, false, 0xff263238));
            page.addView(card);
        }

        LinearLayout info = AdminUi.card(requireContext());
        String role = TokenStore.getInstance().getVaiTro();
        info.addView(AdminUi.muted(requireContext(), "Tài khoản hiện tại"));
        info.addView(AdminUi.text(requireContext(), role == null || role.isEmpty() ? "Chưa xác định vai trò" : role, 16, true, 0xff176b45));
        page.addView(info);

        ScrollView scroll = new ScrollView(requireContext());
        scroll.addView(page);
        return scroll;
    }
}
