package com.nhom36.cafeadmin.ui.khuyenmai;

import android.app.AlertDialog;
import android.os.Bundle;
import android.text.InputType;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;

import com.nhom36.cafeadmin.R;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class KhuyenMaiFragment extends Fragment {

    private LinearLayout danhSachKhuyenMai;
    private TextView tvTongSo;

    private final List<KhuyenMai> danhSach = new ArrayList<>();

    public static KhuyenMaiFragment newInstance() {
        return new KhuyenMaiFragment();
    }

    @Nullable
    @Override
    public View onCreateView(
            @NonNull LayoutInflater inflater,
            @Nullable ViewGroup container,
            @Nullable Bundle savedInstanceState) {

        View root = inflater.inflate(
                R.layout.fragment_khuyen_mai,
                container,
                false
        );

        danhSachKhuyenMai =
                root.findViewById(R.id.danhSachKhuyenMai);
        tvTongSo =
                root.findViewById(R.id.tvTongSo);

        root.findViewById(R.id.btnThemKhuyenMai)
                .setOnClickListener(v -> hienDialogThem());

        taoDuLieuMau();

        hienThiDanhSach();

        return root;
    }

    private void taoDuLieuMau() {

        if (!danhSach.isEmpty()) {
            return;
        }

        /*
         * Dữ liệu mẫu chỉ dùng để kiểm tra giao diện.
         * Sau khi backend CRUD voucher hoàn chỉnh,
         * phần này sẽ được thay bằng API.
         */

        danhSach.add(
                new KhuyenMai(
                        1,
                        "GIAM20",
                        "Giảm 20%",
                        "Phần trăm",
                        20,
                        100000,
                        "01/12/2026",
                        "31/12/2026",
                        100,
                        true
                )
        );

        danhSach.add(
                new KhuyenMai(
                        2,
                        "CAFE50K",
                        "Giảm 50.000đ",
                        "Tiền",
                        50000,
                        200000,
                        "05/12/2026",
                        "15/12/2026",
                        50,
                        false
                )
        );
    }

    private void hienThiDanhSach() {

        danhSachKhuyenMai.removeAllViews();

        tvTongSo.setText(
                "Tổng số: " + danhSach.size() + " khuyến mãi"
        );

        if (danhSach.isEmpty()) {

            TextView empty = new TextView(requireContext());

            empty.setText(
                    "Chưa có chương trình khuyến mãi"
            );

            empty.setTextSize(16);

            empty.setPadding(
                    20,
                    40,
                    20,
                    40
            );

            danhSachKhuyenMai.addView(empty);

            return;
        }

        for (KhuyenMai km : danhSach) {
            danhSachKhuyenMai.addView(
                    taoCardKhuyenMai(km)
            );
        }
    }

    private View taoCardKhuyenMai(KhuyenMai km) {

        LinearLayout card =
                new LinearLayout(requireContext());

        card.setOrientation(
                LinearLayout.VERTICAL
        );

        int padding = dp(16);

        card.setPadding(
                padding,
                padding,
                padding,
                padding
        );

        LinearLayout.LayoutParams cardParams =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT
                );

        cardParams.setMargins(
                0,
                0,
                0,
                dp(12)
        );

        card.setLayoutParams(cardParams);

        TextView ma =
                taoText(
                        km.ma,
                        20,
                        true
                );

        TextView ten =
                taoText(
                        km.ten,
                        16,
                        true
                );

        TextView giaTri =
                taoText(
                        "Giá trị: " + km.hienThiGiaTri(),
                        15,
                        false
                );

        TextView donToiThieu =
                taoText(
                        "Đơn tối thiểu: "
                                + formatTien(km.donToiThieu),
                        14,
                        false
                );

        TextView thoiGian =
                taoText(
                        "Thời gian: "
                                + km.tuNgay
                                + " - "
                                + km.denNgay,
                        14,
                        false
                );

        TextView luot =
                taoText(
                        "Số lượt: "
                                + km.soLuot,
                        14,
                        false
                );

        TextView trangThai =
                taoText(
                        km.dangBat
                                ? "ĐANG BẬT"
                                : "ĐANG TẮT",
                        14,
                        true
                );

        card.addView(ma);
        card.addView(ten);
        card.addView(giaTri);
        card.addView(donToiThieu);
        card.addView(thoiGian);
        card.addView(luot);
        card.addView(trangThai);

        LinearLayout buttons =
                new LinearLayout(requireContext());

        buttons.setOrientation(
                LinearLayout.HORIZONTAL
        );

        buttons.setPadding(
                0,
                dp(12),
                0,
                0
        );

        android.widget.Button btnSua =
                new android.widget.Button(
                        requireContext()
                );

        btnSua.setText("Sửa");

        btnSua.setOnClickListener(
                v -> hienDialogSua(km)
        );

        android.widget.Button btnTrangThai =
                new android.widget.Button(
                        requireContext()
                );

        btnTrangThai.setText(
                km.dangBat
                        ? "Tắt"
                        : "Bật"
        );

        btnTrangThai.setOnClickListener(
                v -> {

                    km.dangBat =
                            !km.dangBat;

                    hienThiDanhSach();

                    Toast.makeText(
                            requireContext(),
                            km.dangBat
                                    ? "Đã bật khuyến mãi"
                                    : "Đã tắt khuyến mãi",
                            Toast.LENGTH_SHORT
                    );
                }
        );

        android.widget.Button btnXoa =
                new android.widget.Button(
                        requireContext()
                );

        btnXoa.setText("Xóa");

        btnXoa.setOnClickListener(
                v -> xacNhanXoa(km)
        );

        buttons.addView(
                btnSua,
                new LinearLayout.LayoutParams(
                        0,
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        1
                )
        );

        buttons.addView(
                btnTrangThai,
                new LinearLayout.LayoutParams(
                        0,
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        1
                )
        );

        buttons.addView(
                btnXoa,
                new LinearLayout.LayoutParams(
                        0,
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        1
                )
        );

        card.addView(buttons);

        return card;
    }

    private void hienDialogThem() {

        View view =
                taoFormKhuyenMai(null);

        new AlertDialog.Builder(requireContext())
                .setTitle("Thêm khuyến mãi")
                .setView(view)
                .setNegativeButton(
                        "Hủy",
                        null
                )
                .setPositiveButton(
                        "Lưu",
                        (dialog, which) -> {

                            KhuyenMai km =
                                    docForm(view, null);

                            if (km == null) {
                                return;
                            }

                            km.id =
                                    danhSach.size() + 1;

                            danhSach.add(km);

                            hienThiDanhSach();

                            Toast.makeText(
                                    requireContext(),
                                    "Đã thêm khuyến mãi",
                                    Toast.LENGTH_SHORT
                            ).show();
                        }
                )
                .show();
    }

    private void hienDialogSua(
            KhuyenMai km) {

        View view =
                taoFormKhuyenMai(km);

        new AlertDialog.Builder(requireContext())
                .setTitle("Sửa khuyến mãi")
                .setView(view)
                .setNegativeButton(
                        "Hủy",
                        null
                )
                .setPositiveButton(
                        "Lưu",
                        (dialog, which) -> {

                            if (docForm(view, km) != null) {

                                hienThiDanhSach();

                                Toast.makeText(
                                        requireContext(),
                                        "Đã cập nhật khuyến mãi",
                                        Toast.LENGTH_SHORT
                                ).show();
                            }
                        }
                )
                .show();
    }

    private View taoFormKhuyenMai(
            KhuyenMai km) {

        LinearLayout form =
                new LinearLayout(requireContext());

        form.setOrientation(
                LinearLayout.VERTICAL
        );

        int p = dp(16);

        form.setPadding(
                p,
                0,
                p,
                0
        );

        EditText edtMa =
                taoEditText(
                        "Mã khuyến mãi",
                        km == null
                                ? ""
                                : km.ma
                );

        EditText edtTen =
                taoEditText(
                        "Tên khuyến mãi",
                        km == null
                                ? ""
                                : km.ten
                );

        Spinner spLoai =
                new Spinner(requireContext());

        String[] loai = {
                "Phần trăm",
                "Tiền"
        };

        ArrayAdapter<String> adapter =
                new ArrayAdapter<>(
                        requireContext(),
                        android.R.layout.simple_spinner_item,
                        loai
                );

        adapter.setDropDownViewResource(
                android.R.layout.simple_spinner_dropdown_item
        );

        spLoai.setAdapter(adapter);

        if (km != null
                && "Tiền".equals(km.loai)) {

            spLoai.setSelection(1);
        }

        EditText edtGiaTri =
                taoEditText(
                        "Giá trị giảm",
                        km == null
                                ? ""
                                : String.valueOf(
                                km.giaTri
                        )
                );

        edtGiaTri.setInputType(
                InputType.TYPE_CLASS_NUMBER
        );

        EditText edtDonToiThieu =
                taoEditText(
                        "Đơn tối thiểu",
                        km == null
                                ? ""
                                : String.valueOf(
                                km.donToiThieu
                        )
                );

        edtDonToiThieu.setInputType(
                InputType.TYPE_CLASS_NUMBER
        );

        EditText edtTuNgay =
                taoEditText(
                        "Ngày bắt đầu - VD: 01/12/2026",
                        km == null
                                ? ""
                                : km.tuNgay
                );

        EditText edtDenNgay =
                taoEditText(
                        "Ngày kết thúc - VD: 31/12/2026",
                        km == null
                                ? ""
                                : km.denNgay
                );

        EditText edtSoLuot =
                taoEditText(
                        "Số lượt sử dụng",
                        km == null
                                ? ""
                                : String.valueOf(
                                km.soLuot
                        )
                );

        edtSoLuot.setInputType(
                InputType.TYPE_CLASS_NUMBER
        );

        form.addView(edtMa);
        form.addView(edtTen);
        form.addView(spLoai);
        form.addView(edtGiaTri);
        form.addView(edtDonToiThieu);
        form.addView(edtTuNgay);
        form.addView(edtDenNgay);
        form.addView(edtSoLuot);

        form.setTag(
                new FormData(
                        edtMa,
                        edtTen,
                        spLoai,
                        edtGiaTri,
                        edtDonToiThieu,
                        edtTuNgay,
                        edtDenNgay,
                        edtSoLuot
                )
        );

        return form;
    }

    private KhuyenMai docForm(
            View view,
            KhuyenMai kmCu) {

        FormData f =
                (FormData) view.getTag();

        String ma =
                f.ma.getText()
                        .toString()
                        .trim()
                        .toUpperCase(Locale.ROOT);

        String ten =
                f.ten.getText()
                        .toString()
                        .trim();

        if (ma.isEmpty()
                || ten.isEmpty()) {

            Toast.makeText(
                    requireContext(),
                    "Vui lòng nhập mã và tên khuyến mãi",
                    Toast.LENGTH_SHORT
            ).show();

            return null;
        }

        long giaTri =
                parseLong(
                        f.giaTri.getText().toString()
                );

        long donToiThieu =
                parseLong(
                        f.donToiThieu.getText().toString()
                );

        int soLuot =
                (int) parseLong(
                        f.soLuot.getText().toString()
                );

        String loai =
                f.loai.getSelectedItem()
                        .toString();

        if (kmCu == null) {

            return new KhuyenMai(
                    0,
                    ma,
                    ten,
                    loai,
                    giaTri,
                    donToiThieu,
                    f.tuNgay.getText().toString(),
                    f.denNgay.getText().toString(),
                    soLuot,
                    true
            );
        }

        kmCu.ma = ma;
        kmCu.ten = ten;
        kmCu.loai = loai;
        kmCu.giaTri = giaTri;
        kmCu.donToiThieu = donToiThieu;
        kmCu.tuNgay =
                f.tuNgay.getText().toString();
        kmCu.denNgay =
                f.denNgay.getText().toString();
        kmCu.soLuot = soLuot;

        return kmCu;
    }

    private void xacNhanXoa(
            KhuyenMai km) {

        new AlertDialog.Builder(
                requireContext()
        )
                .setTitle("Xóa khuyến mãi")
                .setMessage(
                        "Bạn có chắc muốn xóa "
                                + km.ma
                                + " không?"
                )
                .setNegativeButton(
                        "Hủy",
                        null
                )
                .setPositiveButton(
                        "Xóa",
                        (dialog, which) -> {

                            danhSach.remove(km);

                            hienThiDanhSach();

                            Toast.makeText(
                                    requireContext(),
                                    "Đã xóa khuyến mãi",
                                    Toast.LENGTH_SHORT
                            ).show();
                        }
                )
                .show();
    }

    private EditText taoEditText(
            String hint,
            String value) {

        EditText edit =
                new EditText(
                        requireContext()
                );

        edit.setHint(hint);
        edit.setText(value);

        edit.setSingleLine(true);

        edit.setPadding(
                dp(8),
                dp(8),
                dp(8),
                dp(8)
        );

        LinearLayout.LayoutParams params =
                new LinearLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT
                );

        params.setMargins(
                0,
                dp(4),
                0,
                dp(4)
        );

        edit.setLayoutParams(params);

        return edit;
    }

    private TextView taoText(
            String text,
            float size,
            boolean bold) {

        TextView tv =
                new TextView(requireContext());

        tv.setText(text);
        tv.setTextSize(size);

        if (bold) {
            tv.setTypeface(
                    android.graphics.Typeface.DEFAULT,
                    android.graphics.Typeface.BOLD
            );
        }

        tv.setPadding(
                0,
                dp(3),
                0,
                dp(3)
        );

        return tv;
    }

    private String formatTien(long tien) {

        return String.format(
                Locale.US,
                "%,d đ",
                tien
        );
    }

    private long parseLong(String value) {

        try {

            return Long.parseLong(
                    value.trim()
            );

        } catch (Exception e) {

            return 0;
        }
    }

    private int dp(int value) {

        float density =
                getResources()
                        .getDisplayMetrics()
                        .density;

        return Math.round(
                value * density
        );
    }

    private static class FormData {

        EditText ma;
        EditText ten;
        Spinner loai;
        EditText giaTri;
        EditText donToiThieu;
        EditText tuNgay;
        EditText denNgay;
        EditText soLuot;

        FormData(
                EditText ma,
                EditText ten,
                Spinner loai,
                EditText giaTri,
                EditText donToiThieu,
                EditText tuNgay,
                EditText denNgay,
                EditText soLuot) {

            this.ma = ma;
            this.ten = ten;
            this.loai = loai;
            this.giaTri = giaTri;
            this.donToiThieu = donToiThieu;
            this.tuNgay = tuNgay;
            this.denNgay = denNgay;
            this.soLuot = soLuot;
        }
    }

    private static class KhuyenMai {

        int id;
        String ma;
        String ten;
        String loai;
        long giaTri;
        long donToiThieu;
        String tuNgay;
        String denNgay;
        int soLuot;
        boolean dangBat;

        KhuyenMai(
                int id,
                String ma,
                String ten,
                String loai,
                long giaTri,
                long donToiThieu,
                String tuNgay,
                String denNgay,
                int soLuot,
                boolean dangBat) {

            this.id = id;
            this.ma = ma;
            this.ten = ten;
            this.loai = loai;
            this.giaTri = giaTri;
            this.donToiThieu = donToiThieu;
            this.tuNgay = tuNgay;
            this.denNgay = denNgay;
            this.soLuot = soLuot;
            this.dangBat = dangBat;
        }

        String hienThiGiaTri() {

            if ("Phần trăm".equals(loai)) {

                return giaTri + "%";
            }

            return String.format(
                    Locale.US,
                    "%,d đ",
                    giaTri
            );
        }
    }
}