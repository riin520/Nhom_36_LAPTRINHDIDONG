
package com.nhom36.cafeadmin.ui.baocao;

import android.app.DatePickerDialog;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.RadioGroup;
import android.widget.Spinner;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;

import com.github.mikephil.charting.charts.BarChart;
import com.github.mikephil.charting.components.XAxis;
import com.github.mikephil.charting.data.BarData;
import com.github.mikephil.charting.data.BarDataSet;
import com.github.mikephil.charting.data.BarEntry;
import com.github.mikephil.charting.formatter.IndexAxisValueFormatter;
import com.github.mikephil.charting.formatter.ValueFormatter;

import com.nhom36.cafeadmin.Log;
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.TokenStore;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.DoanhThuResponse;
import com.nhom36.cafeadmin.api.GioCaoDiemResponse;
import com.nhom36.cafeadmin.api.TopMonResponse;
import com.nhom36.cafeadmin.ui.BaseFragment;
import com.nhom36.cafeadmin.ui.common.BranchRepo;

import java.io.IOException;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;

import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

public class BaoCaoFragment extends BaseFragment {

    private static final String TAG = "BaoCao";
    private static final String KHOA_SO_NGAY = "so_ngay";
    private static final String KHOA_KIEU = "kieu";
    private static final String KHOA_PHAM_VI = "pham_vi";
    private static final String KHOA_NGAY_CHON = "ngay_chon";

    private static final Locale VI = new Locale("vi", "VN");

    // Bộ lọc báo cáo
    private int soNgay = 14;
    private String kieu = "ngay";
    private int viTriPhamVi = -1; // -1: chưa khởi tạo
    private boolean laChuChuoi;

    // Ngày được chọn trên lịch
    private String ngayChon;

    // Khoảng ngày gửi lên backend
    private String tuNgay;
    private String denNgay;
    private String kieuDaTai = "ngay";

    // Dữ liệu API
    private final List<DoanhThuResponse> dsDoanhThu = new ArrayList<>();
    private final List<TopMonResponse> dsTopMon = new ArrayList<>();
    private final List<GioCaoDiemResponse> dsGio = new ArrayList<>();

    // Quản lý các request
    private final List<Call<?>> cacLoiGoi = new ArrayList<>();
    private int phienHienTai;
    private int soLoiGoiConLai;

    // View trạng thái
    private View dangTai;
    private View khungLoi;
    private View khungNoiDung;
    private View btnNgayTruoc;
    private View btnNgaySau;

    // TextView
    private TextView tvLoi;
    private TextView tvTrong;
    private TextView tvKhoangNgay;
    private TextView tvChonNgay;
    private TextView tvTongQuan;
    private TextView tvTieuDeDoanhThu;
    private TextView tvDoanhThu;
    private TextView tvSoDon;
    private TextView tvGiaTriTb;
    private TextView tvBangTop;

    // Biểu đồ
    private BarChart bieuDoDoanhThu;
    private BarChart bieuDoTopMon;
    private BarChart bieuDoGio;

    private Spinner spPhamVi;
    private RadioGroup rgKhoang;

    private interface NhanKetQua<T> {
        void nhan(T duLieu);
    }

    public static BaoCaoFragment newInstance() {
        return new BaoCaoFragment();
    }

    // =========================
    // KHỞI TẠO
    // =========================

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (savedInstanceState != null) {
            soNgay = savedInstanceState.getInt(KHOA_SO_NGAY, 14);
            kieu = savedInstanceState.getString(KHOA_KIEU, "ngay");
            viTriPhamVi = savedInstanceState.getInt(KHOA_PHAM_VI, -1);
            ngayChon = savedInstanceState.getString(KHOA_NGAY_CHON);
        }

        if (ngayChon == null || ngayChon.isEmpty()) {
            ngayChon = ngayHienTai();
        }
    }

    @Override
    public void onSaveInstanceState(@NonNull Bundle outState) {
        super.onSaveInstanceState(outState);

        outState.putInt(KHOA_SO_NGAY, soNgay);
        outState.putString(KHOA_KIEU, kieu);
        outState.putInt(KHOA_PHAM_VI, viTriPhamVi);
        outState.putString(KHOA_NGAY_CHON, ngayChon);
    }

    @Nullable
    @Override
    public View onCreateView(
            @NonNull LayoutInflater inflater,
            @Nullable ViewGroup container,
            @Nullable Bundle savedInstanceState
    ) {

        View root = inflater.inflate(
                R.layout.fragment_bao_cao,
                container,
                false
        );

        // Đọc phiên đăng nhập ở đây: khi hệ thống khôi phục tiến trình,
        // onCreate của fragment chạy trước lúc MainActivity gán context cho TokenStore.
        laChuChuoi = "CHU_CHUOI".equals(
                TokenStore.getInstance().getVaiTro()
        );

        if (viTriPhamVi < 0) {
            viTriPhamVi = laChuChuoi
                    ? viTriCuaChiNhanh(TokenStore.getInstance().getSelectedChiNhanh())
                    : 0;
        }

        // Trạng thái
        dangTai = root.findViewById(R.id.pb_bao_cao);
        khungLoi = root.findViewById(R.id.khung_loi);
        khungNoiDung = root.findViewById(R.id.khung_noi_dung);

        // Thông báo
        tvLoi = root.findViewById(R.id.tv_loi_bao_cao);
        tvTrong = root.findViewById(R.id.tv_trong);
        tvKhoangNgay = root.findViewById(R.id.tv_khoang_ngay);

        // Ngày chọn
        tvChonNgay = root.findViewById(R.id.tv_chon_ngay);
        btnNgayTruoc = root.findViewById(R.id.btn_ngay_truoc);
        btnNgaySau = root.findViewById(R.id.btn_ngay_sau);

        // Tổng quan
        tvTongQuan = root.findViewById(R.id.tv_tong_quan);
        tvDoanhThu = root.findViewById(R.id.tv_doanh_thu);
        tvSoDon = root.findViewById(R.id.tv_so_don);
        tvGiaTriTb = root.findViewById(R.id.tv_gia_tri_tb);

        // Biểu đồ
        tvTieuDeDoanhThu = root.findViewById(R.id.tv_tieu_de_doanh_thu);
        tvBangTop = root.findViewById(R.id.tv_bang_top);

        bieuDoDoanhThu = root.findViewById(R.id.bieu_do_doanh_thu);
        bieuDoTopMon = root.findViewById(R.id.bieu_do_top_mon);
        bieuDoGio = root.findViewById(R.id.bieu_do_gio);

        // Bộ lọc
        if (!laChuChuoi) {
            ((TextView) root.findViewById(R.id.tv_nhan_pham_vi))
                    .setText("Phạm vi: chi nhánh bạn được phân công");
        }

        spPhamVi = root.findViewById(R.id.sp_pham_vi);
        rgKhoang = root.findViewById(R.id.rg_khoang);

        // Nút thử lại
        root.findViewById(R.id.btn_thu_lai_bao_cao)
                .setOnClickListener(v -> chayThuLai());

        // Chọn ngày
        tvChonNgay.setOnClickListener(v -> moChonNgay());

        btnNgayTruoc.setOnClickListener(v -> dichNgay(-1));
        btnNgaySau.setOnClickListener(v -> dichNgay(1));

        // Cài đặt bộ lọc
        caiDatKhoangNgay(rgKhoang);

        caiDatKieu(
                root.findViewById(R.id.rg_kieu),
                root.findViewById(R.id.rb_chi_nhanh)
        );

        caiDatPhamVi();
        // Danh sach chi nhanh that tu server; chua co thi tai roi ve lai o chon pham vi.
        if (laChuChuoi && BranchRepo.cached().isEmpty()) {
            BranchRepo.ensure(this, (list, err) -> {
                if (list != null && !list.isEmpty() && spPhamVi != null) caiDatPhamVi();
            });
        }

        capNhatBoLocNgay();

        // Tải báo cáo
        goiDuLieu();

        return root;
    }

    @Override
    public void onDestroyView() {
        huyCacLoiGoi();

        dangTai = null;
        khungLoi = null;
        khungNoiDung = null;
        btnNgayTruoc = null;
        btnNgaySau = null;

        tvLoi = null;
        tvTrong = null;
        tvKhoangNgay = null;
        tvChonNgay = null;
        tvTongQuan = null;
        tvTieuDeDoanhThu = null;
        tvDoanhThu = null;
        tvSoDon = null;
        tvGiaTriTb = null;
        tvBangTop = null;

        bieuDoDoanhThu = null;
        bieuDoTopMon = null;
        bieuDoGio = null;

        spPhamVi = null;
        rgKhoang = null;

        super.onDestroyView();
    }

    // =========================
    // CHỌN NGÀY
    // =========================

    private void moChonNgay() {

        String[] parts = ngayChon.split("-");

        Calendar daChon = Calendar.getInstance(
                TimeZone.getTimeZone("Asia/Ho_Chi_Minh"),
                Locale.US
        );

        try {
            daChon.clear();
            daChon.set(
                    Integer.parseInt(parts[0]),
                    Integer.parseInt(parts[1]) - 1,
                    Integer.parseInt(parts[2])
            );
        } catch (Exception e) {
            daChon = Calendar.getInstance(
                    TimeZone.getTimeZone("Asia/Ho_Chi_Minh"),
                    Locale.US
            );
        }

        Calendar homNay = Calendar.getInstance(
                TimeZone.getTimeZone("Asia/Ho_Chi_Minh"),
                Locale.US
        );

        DatePickerDialog dialog = new DatePickerDialog(
                requireContext(),
                (datePicker, year, month, day) -> {

                    Calendar ngay = Calendar.getInstance(
                            TimeZone.getTimeZone("Asia/Ho_Chi_Minh"),
                            Locale.US
                    );

                    ngay.clear();
                    ngay.set(year, month, day);

                    ngayChon = dinhDangNgay().format(
                            ngay.getTime()
                    );

                    capNhatBoLocNgay();

                    // Tải lại dữ liệu của ngày vừa chọn
                    goiDuLieu();
                },
                daChon.get(Calendar.YEAR),
                daChon.get(Calendar.MONTH),
                daChon.get(Calendar.DAY_OF_MONTH)
        );

        dialog.setTitle("Chọn ngày báo cáo");

        // Không cho chọn ngày tương lai. DatePicker hiểu mốc này theo múi giờ
        // của máy, nên dựng lại "hôm nay ở Việt Nam" trong múi giờ đó.
        Calendar toiDa = Calendar.getInstance();
        toiDa.clear();
        toiDa.set(
                homNay.get(Calendar.YEAR),
                homNay.get(Calendar.MONTH),
                homNay.get(Calendar.DAY_OF_MONTH),
                23, 59, 59
        );

        dialog.getDatePicker().setMaxDate(
                toiDa.getTimeInMillis()
        );

        dialog.show();
    }

    private void dichNgay(int soNgayDich) {

        if (ngayChon == null) return;

        String[] parts = ngayChon.split("-");

        Calendar lich = Calendar.getInstance(
                TimeZone.getTimeZone("Asia/Ho_Chi_Minh"),
                Locale.US
        );

        try {
            lich.clear();
            lich.set(
                    Integer.parseInt(parts[0]),
                    Integer.parseInt(parts[1]) - 1,
                    Integer.parseInt(parts[2])
            );
        } catch (Exception e) {
            return;
        }

        lich.add(Calendar.DAY_OF_MONTH, soNgayDich);

        String ngayMoi = dinhDangNgay().format(
                lich.getTime()
        );

        // Không cho chuyển tới ngày tương lai
        if (ngayMoi.compareTo(ngayHienTai()) > 0) {
            return;
        }

        ngayChon = ngayMoi;

        capNhatBoLocNgay();
        goiDuLieu();
    }

    private void capNhatBoLocNgay() {

        boolean theoNgay = "ngay".equals(kieu);

        if (tvChonNgay != null) {
            tvChonNgay.setVisibility(
                    theoNgay ? View.VISIBLE : View.GONE
            );

            tvChonNgay.setText(
                    "📅  " + ngayDayDu(ngayChon)
            );
        }

        if (btnNgayTruoc != null) {
            btnNgayTruoc.setVisibility(
                    theoNgay ? View.VISIBLE : View.GONE
            );
        }

        if (btnNgaySau != null) {
            btnNgaySau.setVisibility(
                    theoNgay ? View.VISIBLE : View.GONE
            );

            boolean choPhepNgaySau =
                    ngayChon != null &&
                            ngayChon.compareTo(ngayHienTai()) < 0;

            btnNgaySau.setEnabled(choPhepNgaySau);
            btnNgaySau.setAlpha(choPhepNgaySau ? 1f : 0.35f);
        }

        if (rgKhoang != null) {
            rgKhoang.setVisibility(
                    theoNgay ? View.GONE : View.VISIBLE
            );
        }

        if (tvKhoangNgay != null) {
            tvKhoangNgay.setVisibility(
                    theoNgay ? View.GONE : View.VISIBLE
            );
        }
    }

    // =========================
    // BỘ LỌC
    // =========================

    private void caiDatKhoangNgay(RadioGroup nhom) {

        nhom.check(
                soNgay == 7 ? R.id.rb_7 :
                        soNgay == 30 ? R.id.rb_30 :
                        R.id.rb_14
        );

        nhom.setOnCheckedChangeListener((group, id) -> {

            soNgay = id == R.id.rb_7 ? 7 :
                    id == R.id.rb_30 ? 30 : 14;

            goiDuLieu();
        });
    }

    private void caiDatKieu(RadioGroup nhom, View nutChiNhanh) {

        nutChiNhanh.setVisibility(
                laChuChuoi ? View.VISIBLE : View.GONE
        );

        nhom.check(
                "tuan".equals(kieu) ? R.id.rb_tuan :
                        "chi_nhanh".equals(kieu) ? R.id.rb_chi_nhanh :
                        R.id.rb_ngay
        );

        nhom.setOnCheckedChangeListener((group, id) -> {

            kieu = id == R.id.rb_tuan ? "tuan" :
                    id == R.id.rb_chi_nhanh ? "chi_nhanh" :
                    "ngay";

            spPhamVi.setEnabled(
                    !"chi_nhanh".equals(kieu)
            );

            capNhatBoLocNgay();
            goiDuLieu();
        });
    }

    private void caiDatPhamVi() {

        if (!laChuChuoi) {
            spPhamVi.setVisibility(View.GONE);
            return;
        }

        List<String> ten = new ArrayList<>();
        ten.add("Toàn chuỗi");

        for (String t : tenChiNhanhPhamVi()) {
            ten.add(t);
        }

        viTriPhamVi = Math.max(
                0,
                Math.min(viTriPhamVi, ten.size() - 1)
        );

        ArrayAdapter<String> adapter = new ArrayAdapter<>(
                requireContext(),
                android.R.layout.simple_spinner_item,
                ten
        );

        adapter.setDropDownViewResource(
                android.R.layout.simple_spinner_dropdown_item
        );

        spPhamVi.setAdapter(adapter);
        spPhamVi.setSelection(viTriPhamVi);

        spPhamVi.setEnabled(
                !"chi_nhanh".equals(kieu)
        );

        spPhamVi.setOnItemSelectedListener(
                new AdapterView.OnItemSelectedListener() {

                    @Override
                    public void onItemSelected(
                            AdapterView<?> parent,
                            View view,
                            int position,
                            long id
                    ) {
                        if (position == viTriPhamVi) return;

                        viTriPhamVi = position;
                        goiDuLieu();
                    }

                    @Override
                    public void onNothingSelected(AdapterView<?> parent) {
                    }
                }
        );
    }

    /** Ten chi nhanh cho o chon pham vi: lay tu server, chua co thi dung danh sach san trong arrays.xml. */
    private String[] tenChiNhanhPhamVi() {
        List<com.nhom36.cafeadmin.api.AdminModels.ChiNhanh> ds = BranchRepo.cached();
        if (ds != null && !ds.isEmpty()) {
            String[] r = new String[ds.size()];
            for (int i = 0; i < r.length; i++) r[i] = ds.get(i).ten;
            return r;
        }
        return getResources().getStringArray(R.array.branch_names);
    }

    /** Id chi nhanh tuong ung (cung thu tu voi tenChiNhanhPhamVi). */
    private int[] idChiNhanhPhamVi() {
        List<com.nhom36.cafeadmin.api.AdminModels.ChiNhanh> ds = BranchRepo.cached();
        if (ds != null && !ds.isEmpty()) {
            int[] r = new int[ds.size()];
            for (int i = 0; i < r.length; i++) r[i] = ds.get(i).id;
            return r;
        }
        return getResources().getIntArray(R.array.branch_ids);
    }

    private int viTriCuaChiNhanh(Integer chiNhanhId) {

        if (chiNhanhId == null) return 0;

        int[] ids = idChiNhanhPhamVi();

        for (int i = 0; i < ids.length; i++) {
            if (ids[i] == chiNhanhId) {
                return i + 1;
            }
        }

        return 0;
    }

    private Integer chiNhanhDangChon() {

        if (!laChuChuoi ||
                viTriPhamVi == 0 ||
                "chi_nhanh".equals(kieu)) {
            return null;
        }

        int[] ids = idChiNhanhPhamVi();

        int index = viTriPhamVi - 1;

        if (index < 0 || index >= ids.length) {
            return null;
        }

        return ids[index];
    }

    // =========================
    // GỌI API BÁO CÁO
    // =========================

    @Override
    protected void goiDuLieu() {

        huyCacLoiGoi();

        int phien = phienHienTai;

        SimpleDateFormat dinhDang = dinhDangNgay();

        if ("ngay".equals(kieu)) {

            // Chỉ lấy dữ liệu đúng ngày được chọn
            tuNgay = ngayChon;
            denNgay = ngayChon;

        } else {

            // Chế độ tuần / chi nhánh
            Calendar lich = Calendar.getInstance(
                    dinhDang.getTimeZone(),
                    Locale.US
            );

            denNgay = dinhDang.format(lich.getTime());

            lich.add(
                    Calendar.DAY_OF_MONTH,
                    -(soNgay - 1)
            );

            tuNgay = dinhDang.format(lich.getTime());
        }

        kieuDaTai = kieu;

        Integer chiNhanhId = chiNhanhDangChon();

        if ("ngay".equals(kieuDaTai)) {

            tvKhoangNgay.setText(
                    "Ngày báo cáo: " + ngayDayDu(ngayChon)
            );

        } else {

            tvKhoangNgay.setText(
                    "Từ " + ngayThang(tuNgay) +
                            " đến " + ngayThang(denNgay) +
                            ("chi_nhanh".equals(kieuDaTai)
                                    ? " · so sánh toàn chuỗi"
                                    : "")
            );
        }

        soLoiGoiConLai = 3;

        setTrangThai(
                TrangThai.DANG_TAI,
                "",
                null
        );

        Log.d(
                TAG,
                "Tai bao cao " + tuNgay +
                        " -> " + denNgay +
                        ", theo=" + kieuDaTai
        );

        // API 1: Doanh thu
        goiApi(
                ApiClient.service().doanhThu(
                        tuNgay,
                        denNgay,
                        chiNhanhId,
                        kieuDaTai
                ),
                phien,
                kq -> thayThe(dsDoanhThu, kq)
        );

        // API 2: Top món bán chạy
        goiApi(
                ApiClient.service().topMon(
                        tuNgay,
                        denNgay,
                        chiNhanhId
                ),
                phien,
                kq -> thayThe(dsTopMon, kq)
        );

        // API 3: Giờ cao điểm
        goiApi(
                ApiClient.service().gioCaoDiem(
                        tuNgay,
                        denNgay,
                        chiNhanhId
                ),
                phien,
                kq -> thayThe(dsGio, kq)
        );
    }

    private <T> void goiApi(
            Call<T> loiGoi,
            int phien,
            NhanKetQua<T> luu
    ) {

        cacLoiGoi.add(loiGoi);

        loiGoi.enqueue(new Callback<T>() {

            @Override
            public void onResponse(
                    @NonNull Call<T> call,
                    @NonNull Response<T> response
            ) {

                if (phien != phienHienTai || !isAdded()) {
                    return;
                }

                T duLieu = response.body();

                if (!response.isSuccessful() || duLieu == null) {
                    baoLoi(moTaLoiHttp(response.code()));
                    return;
                }

                luu.nhan(duLieu);

                soLoiGoiConLai--;

                if (soLoiGoiConLai == 0) {
                    setTrangThai(
                            TrangThai.THANH_CONG,
                            "",
                            null
                    );
                }
            }

            @Override
            public void onFailure(
                    @NonNull Call<T> call,
                    @NonNull Throwable t
            ) {

                if (phien != phienHienTai || !isAdded()) {
                    return;
                }

                Log.e(TAG, "Loi tai bao cao: " + t);

                baoLoi(
                        getString(
                                t instanceof IOException
                                        ? R.string.loi_mat_ket_noi
                                        : R.string.loi_du_lieu_tra_ve
                        )
                );
            }
        });
    }

    private void baoLoi(String thongBao) {

        huyCacLoiGoi();

        setTrangThai(
                TrangThai.LOI,
                "",
                thongBao,
                true,
                this::goiDuLieu
        );
    }

    private String moTaLoiHttp(int ma) {

        if (ma == 403) {
            return "Bạn không có quyền xem báo cáo này";
        }

        if (ma >= 500) {
            return getString(R.string.loi_server_erreur);
        }

        return "Không tải được báo cáo (HTTP " + ma + ")";
    }

    private void huyCacLoiGoi() {

        phienHienTai++;

        for (Call<?> c : cacLoiGoi) {
            c.cancel();
        }

        cacLoiGoi.clear();
    }

    private static <T> void thayThe(
            List<T> dich,
            List<T> nguon
    ) {
        dich.clear();
        dich.addAll(nguon);
    }

    // =========================
    // TRẠNG THÁI GIAO DIỆN
    // =========================

    @Override
    protected void onTrangThaiDoi(View root) {

        if (dangTai == null) return;

        dangTai.setVisibility(
                trangThai == TrangThai.DANG_TAI
                        ? View.VISIBLE
                        : View.GONE
        );

        khungLoi.setVisibility(
                trangThai == TrangThai.LOI
                        ? View.VISIBLE
                        : View.GONE
        );

        khungNoiDung.setVisibility(View.GONE);
        tvTrong.setVisibility(View.GONE);

        if (trangThai == TrangThai.LOI) {
            tvLoi.setText(loiText);
        }

        if (trangThai == TrangThai.THANH_CONG) {
            hienThiBaoCao();
        }
    }

    // =========================
    // HIỂN THỊ TỔNG QUAN
    // =========================

    private void hienThiBaoCao() {

        long tongDoanhThu = 0;
        int tongSoDon = 0;

        for (DoanhThuResponse d : dsDoanhThu) {

            tongDoanhThu += d.doanhThu;
            tongSoDon += d.soDon;
        }

        if (tongSoDon == 0) {

            tvTrong.setText(
                    "Không có đơn hàng hoàn tất " +
                            ("ngay".equals(kieuDaTai)
                                    ? "ngày " + ngayDayDu(ngayChon)
                                    : "trong khoảng thời gian đã chọn")
            );

            tvTrong.setVisibility(View.VISIBLE);

            khungNoiDung.setVisibility(View.GONE);

            return;
        }

        khungNoiDung.setVisibility(View.VISIBLE);
        tvTrong.setVisibility(View.GONE);

        // Tiêu đề
        tvTongQuan.setText("TỔNG KẾT DOANH THU");

        // Tổng doanh thu thực tế từ API
        tvDoanhThu.setText(tien(tongDoanhThu));

        // Số đơn hoàn tất
        tvSoDon.setText(
                NumberFormat.getIntegerInstance(VI)
                        .format(tongSoDon)
        );

        // Giá trị trung bình mỗi đơn
        // Làm tròn nửa lên bằng số nguyên, giống Math.round ở backend
        long trungBinh =
                (2 * tongDoanhThu + tongSoDon) / (2L * tongSoDon);

        tvGiaTriTb.setText(tien(trungBinh));

        // Biểu đồ
        veDoanhThu();
        veTopMon();
        veGioCaoDiem();
    }

    // =========================
    // BIỂU ĐỒ DOANH THU
    // =========================

    private void veDoanhThu() {

        List<String> nhan = new ArrayList<>();
        List<Float> giaTri = new ArrayList<>();

        if ("chi_nhanh".equals(kieuDaTai)) {

            tvTieuDeDoanhThu.setText(
                    "Doanh thu theo chi nhánh (nghìn đồng)"
            );

            for (DoanhThuResponse d : dsDoanhThu) {

                nhan.add(
                        d.chiNhanhTen == null
                                ? ""
                                : d.chiNhanhTen
                );

                giaTri.add(d.doanhThu / 1000f);
            }

        } else if ("tuan".equals(kieuDaTai)) {

            tvTieuDeDoanhThu.setText(
                    "Doanh thu theo tuần (nghìn đồng)"
            );

            for (DoanhThuResponse d : dsDoanhThu) {

                nhan.add(ngayThang(d.tuan));
                giaTri.add(d.doanhThu / 1000f);
            }

        } else {

            // Một ngày đã chọn
            tvTieuDeDoanhThu.setText(
                    "Doanh thu ngày " +
                            ngayDayDu(ngayChon) +
                            " (nghìn đồng)"
            );

            Map<String, Long> theoNgay = new HashMap<>();

            for (DoanhThuResponse d : dsDoanhThu) {

                if (d.ngay != null && d.ngay.length() >= 10) {

                    theoNgay.put(
                            d.ngay.substring(0, 10),
                            d.doanhThu
                    );
                }
            }

            Long doanhThu = theoNgay.get(ngayChon);

            nhan.add(ngayThang(ngayChon));

            giaTri.add(
                    doanhThu == null
                            ? 0f
                            : doanhThu / 1000f
            );
        }

        veCot(
                bieuDoDoanhThu,
                giaTri,
                nhan,
                true,
                7,
                "chi_nhanh".equals(kieuDaTai) ? 0f : 0f
        );
    }

    // =========================
    // TOP MÓN BÁN CHẠY
    // =========================

    private void veTopMon() {

        List<String> nhan = new ArrayList<>();
        List<Float> giaTri = new ArrayList<>();

        // Đảo ngược để món đứng đầu nằm phía trên
        for (int i = dsTopMon.size() - 1; i >= 0; i--) {

            TopMonResponse m = dsTopMon.get(i);

            nhan.add(rutGon(m.tenMon));

            giaTri.add(
                    (float) m.soLuongBan
            );
        }

        veCot(
                bieuDoTopMon,
                giaTri,
                nhan,
                true,
                10,
                0f
        );

        StringBuilder bang = new StringBuilder();

        for (int i = 0; i < dsTopMon.size(); i++) {

            TopMonResponse m = dsTopMon.get(i);

            if (i > 0) {
                bang.append("\n\n");
            }

            bang.append(i + 1)
                    .append(". ")
                    .append(m.tenMon)
                    .append("\n   Đã bán: ")
                    .append(m.soLuongBan)
                    .append(" phần")
                    .append("\n   Doanh thu: ")
                    .append(tien(m.doanhThu));
        }

        if (dsTopMon.isEmpty()) {
            bang.append("Chưa có dữ liệu sản phẩm.");
        }

        tvBangTop.setText(bang.toString());
    }

    // =========================
    // BIỂU ĐỒ GIỜ CAO ĐIỂM
    // =========================

    private void veGioCaoDiem() {

        int gioDau = 7;
        int gioCuoi = 22;

        Map<Integer, Integer> theoGio = new HashMap<>();

        for (GioCaoDiemResponse g : dsGio) {

            theoGio.put(g.gio, g.soDon);

            gioDau = Math.min(gioDau, g.gio);
            gioCuoi = Math.max(gioCuoi, g.gio);
        }

        List<String> nhan = new ArrayList<>();
        List<Float> giaTri = new ArrayList<>();

        for (int gio = gioDau; gio <= gioCuoi; gio++) {

            Integer soDon = theoGio.get(gio);

            nhan.add(gio + "h");

            giaTri.add(
                    soDon == null
                            ? 0f
                            : (float) soDon
            );
        }

        veCot(
                bieuDoGio,
                giaTri,
                nhan,
                false,
                8,
                0f
        );
    }

    // =========================
    // VẼ BIỂU ĐỒ
    // =========================

    private void veCot(
            BarChart bieuDo,
            List<Float> giaTri,
            List<String> nhan,
            boolean hienSo,
            int soNhanToiDa,
            float gocXoay
    ) {

        if (giaTri.isEmpty()) {
            bieuDo.setNoDataText("Không có dữ liệu");
            bieuDo.clear();
            return;
        }

        List<BarEntry> cot = new ArrayList<>();

        for (int i = 0; i < giaTri.size(); i++) {
            cot.add(
                    new BarEntry(i, giaTri.get(i))
            );
        }

        BarDataSet boDuLieu = new BarDataSet(cot, "");

        boDuLieu.setColor(
                ContextCompat.getColor(
                        requireContext(),
                        R.color.colorPrimaryDark
                )
        );

        boDuLieu.setDrawValues(hienSo);
        boDuLieu.setValueTextSize(10f);

        boDuLieu.setValueFormatter(new ValueFormatter() {

            @Override
            public String getFormattedValue(float value) {

                return NumberFormat
                        .getIntegerInstance(VI)
                        .format(Math.round(value));
            }
        });

        BarData duLieu = new BarData(boDuLieu);
        duLieu.setBarWidth(0.7f);

        XAxis trucX = bieuDo.getXAxis();

        trucX.setPosition(XAxis.XAxisPosition.BOTTOM);
        trucX.setDrawGridLines(false);
        trucX.setGranularity(1f);

        trucX.setLabelCount(
                Math.max(
                        1,
                        Math.min(nhan.size(), soNhanToiDa)
                )
        );

        trucX.setValueFormatter(
                new IndexAxisValueFormatter(nhan)
        );

        trucX.setLabelRotationAngle(gocXoay);

        bieuDo.getAxisLeft().setAxisMinimum(0f);
        bieuDo.getAxisRight().setEnabled(false);

        bieuDo.getDescription().setEnabled(false);
        bieuDo.getLegend().setEnabled(false);

        bieuDo.setScaleEnabled(false);
        bieuDo.setNoDataText("Không có dữ liệu");
        bieuDo.setFitBars(true);

        bieuDo.highlightValues(null);
        bieuDo.setData(duLieu);
        bieuDo.invalidate();
    }

    // =========================
    // ĐỊNH DẠNG NGÀY VÀ TIỀN
    // =========================

    private static SimpleDateFormat dinhDangNgay() {

        SimpleDateFormat dinhDang =
                new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        dinhDang.setTimeZone(
                TimeZone.getTimeZone("Asia/Ho_Chi_Minh")
        );

        return dinhDang;
    }

    private static String ngayHienTai() {

        Calendar lich = Calendar.getInstance(
                TimeZone.getTimeZone("Asia/Ho_Chi_Minh"),
                Locale.US
        );

        return dinhDangNgay().format(
                lich.getTime()
        );
    }

    private static String ngayDayDu(String ngayIso) {

        if (ngayIso == null || ngayIso.length() < 10) {
            return "";
        }

        return ngayIso.substring(8, 10)
                + "/"
                + ngayIso.substring(5, 7)
                + "/"
                + ngayIso.substring(0, 4);
    }

    private static String ngayThang(String ngayIso) {

        if (ngayIso == null || ngayIso.length() < 10) {
            return "";
        }

        return ngayIso.substring(8, 10)
                + "/"
                + ngayIso.substring(5, 7);
    }

    private static String tien(long soTien) {

        return NumberFormat
                .getIntegerInstance(VI)
                .format(soTien) + " đ";
    }

    private static String rutGon(String ten) {

        if (ten == null) {
            return "";
        }

        return ten.length() <= 16
                ? ten
                : ten.substring(0, 15) + "…";
    }
}
