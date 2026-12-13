package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AdapterView;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import androidx.lifecycle.ViewModelProvider;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;
import com.google.android.material.snackbar.Snackbar;
import com.nhom36.cafeadmin.Log;
import com.nhom36.cafeadmin.R;
import com.nhom36.cafeadmin.TokenStore;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.MenuModels;
import com.nhom36.cafeadmin.api.MenuResponse;
import com.nhom36.cafeadmin.ui.menu.MenuManageViewModel;
import com.nhom36.cafeadmin.ui.menu.MonManageAdapter;
import com.nhom36.cafeadmin.ui.menu.SimpleManageAdapter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Quan ly nhom mon, mon, nhom tuy chon, tuy chon, topping va gan cho mon.
 */
public class MenuFragment extends BaseFragment {

    private static final String TAG = "MenuFragment";

    private MenuManageViewModel vm;
    private boolean isChuChuoi;

    private View layoutLoading;
    private View layoutError;
    private TextView tvError;
    private View layoutContent;
    private RecyclerView rvMain;
    private View layoutTuyChon;
    private RecyclerView rvNhomTuyChon;
    private RecyclerView rvTuyChon;

    private Button tabMon;
    private Button tabNhomMon;
    private Button tabTuyChon;
    private Button tabTopping;
    private Button btnThem;

    private MonManageAdapter monAdapter;
    private SimpleManageAdapter<MenuModels.NhomMonItem> nhomMonAdapter;
    private SimpleManageAdapter<MenuModels.NhomTuyChonItem> nhomTuyChonAdapter;
    private SimpleManageAdapter<MenuModels.TuyChonItem> tuyChonAdapter;
    private SimpleManageAdapter<MenuModels.ToppingItem> toppingAdapter;

    private AlertDialog activeDialog;

    public static MenuFragment newInstance(Integer chiNhanhId) {
        MenuFragment f = new MenuFragment();
        Bundle b = new Bundle();
        if (chiNhanhId != null) b.putInt("chiNhanhId", chiNhanhId);
        f.setArguments(b);
        return f;
    }

    @Override
    public void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        vm = new ViewModelProvider(this).get(MenuManageViewModel.class);
        if (getArguments() != null && getArguments().containsKey("chiNhanhId")) {
            int cn = getArguments().getInt("chiNhanhId", -1);
            vm.chiNhanhId = cn > 0 ? cn : null;
        }
        if (vm.chiNhanhId == null) {
            vm.chiNhanhId = TokenStore.getInstance().getChiNhanhId();
        }
        if (vm.chiNhanhId == null) {
            vm.chiNhanhId = TokenStore.getInstance().getSelectedChiNhanh();
        }
        isChuChuoi = "CHU_CHUOI".equals(TokenStore.getInstance().getVaiTro());
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View root = inflater.inflate(R.layout.fragment_menu_manage, container, false);
        bindViews(root);
        setupAdapters();
        setupTabs();

        if (vm.nhomMonList.isEmpty() && vm.monList.isEmpty()) {
            goiDuLieu();
        } else {
            setTrangThai(TrangThai.THANH_CONG, "", null);
            capNhatDanhSach();
            khoiPhucDialogNeuCo();
        }
        return root;
    }

    @Override
    public void onDestroyView() {
        if (activeDialog != null && activeDialog.isShowing()) {
            activeDialog.dismiss();
            activeDialog = null;
        }
        super.onDestroyView();
    }

    private void bindViews(View root) {
        layoutLoading = root.findViewById(R.id.layout_loading);
        layoutError = root.findViewById(R.id.layout_error);
        tvError = root.findViewById(R.id.tv_error);
        layoutContent = root.findViewById(R.id.layout_content);
        rvMain = root.findViewById(R.id.rv_main);
        layoutTuyChon = root.findViewById(R.id.layout_tuy_chon);
        rvNhomTuyChon = root.findViewById(R.id.rv_nhom_tuy_chon);
        rvTuyChon = root.findViewById(R.id.rv_tuy_chon);

        tabMon = root.findViewById(R.id.tab_mon);
        tabNhomMon = root.findViewById(R.id.tab_nhom_mon);
        tabTuyChon = root.findViewById(R.id.tab_tuy_chon);
        tabTopping = root.findViewById(R.id.tab_topping);
        btnThem = root.findViewById(R.id.btn_them);

        root.findViewById(R.id.btn_retry).setOnClickListener(v -> goiDuLieu());
        root.findViewById(R.id.btn_them_nhom_tc).setOnClickListener(v -> moFormNhomTuyChon(null));
        root.findViewById(R.id.btn_them_tc).setOnClickListener(v -> moFormTuyChon(null));
        btnThem.setOnClickListener(v -> onThemClick());

        rvMain.setLayoutManager(new LinearLayoutManager(requireContext()));
        rvNhomTuyChon.setLayoutManager(new LinearLayoutManager(requireContext()));
        rvTuyChon.setLayoutManager(new LinearLayoutManager(requireContext()));
    }

    private void setupAdapters() {
        monAdapter = new MonManageAdapter(isChuChuoi, new MonManageAdapter.Listener() {
            @Override public void onGan(MenuModels.MonItem item) { moFormGanMon(item); }
            @Override public void onSua(MenuModels.MonItem item) { moFormMon(item); }
            @Override public void onXoa(MenuModels.MonItem item) { xacNhanXoaMon(item); }
            @Override public void onHetHang(MenuModels.MonItem item) { doiHetHang(item); }
        });

        nhomMonAdapter = new SimpleManageAdapter<>(isChuChuoi,
                new SimpleManageAdapter.Binder<MenuModels.NhomMonItem>() {
                    @Override public String getTitle(MenuModels.NhomMonItem item) { return item.ten; }
                    @Override public String getSubtitle(MenuModels.NhomMonItem item) {
                        return "Thứ tự: " + item.thuTu + " · " + (item.dangHien ? "Đang hiện" : "Đang ẩn");
                    }
                },
                new SimpleManageAdapter.Listener<MenuModels.NhomMonItem>() {
                    @Override public void onSua(MenuModels.NhomMonItem item) { moFormNhomMon(item); }
                    @Override public void onXoa(MenuModels.NhomMonItem item) { xacNhanXoaNhomMon(item); }
                });

        nhomTuyChonAdapter = new SimpleManageAdapter<>(false,
                new SimpleManageAdapter.Binder<MenuModels.NhomTuyChonItem>() {
                    @Override public String getTitle(MenuModels.NhomTuyChonItem item) { return item.ten; }
                    @Override public String getSubtitle(MenuModels.NhomTuyChonItem item) {
                        return (item.batBuoc ? "Bắt buộc" : "Tuỳ chọn")
                                + " · " + (item.chonNhieu ? "Chọn nhiều" : "Chọn 1")
                                + " · Thứ tự: " + item.thuTu;
                    }
                },
                new SimpleManageAdapter.Listener<MenuModels.NhomTuyChonItem>() {
                    @Override public void onSua(MenuModels.NhomTuyChonItem item) { moFormNhomTuyChon(item); }
                    @Override public void onXoa(MenuModels.NhomTuyChonItem item) {}
                });

        tuyChonAdapter = new SimpleManageAdapter<>(false,
                new SimpleManageAdapter.Binder<MenuModels.TuyChonItem>() {
                    @Override public String getTitle(MenuModels.TuyChonItem item) { return item.ten; }
                    @Override public String getSubtitle(MenuModels.TuyChonItem item) {
                        String nhom = timTenNhomTuyChon(item.nhomTuyChonId);
                        return "Nhóm: " + nhom + " · Phụ thu: " + item.phuThu + "đ"
                                + (item.macDinh ? " · Mặc định" : "")
                                + (item.dangDung ? "" : " · Ngừng dùng");
                    }
                },
                new SimpleManageAdapter.Listener<MenuModels.TuyChonItem>() {
                    @Override public void onSua(MenuModels.TuyChonItem item) { moFormTuyChon(item); }
                    @Override public void onXoa(MenuModels.TuyChonItem item) {}
                });

        toppingAdapter = new SimpleManageAdapter<>(false,
                new SimpleManageAdapter.Binder<MenuModels.ToppingItem>() {
                    @Override public String getTitle(MenuModels.ToppingItem item) { return item.ten; }
                    @Override public String getSubtitle(MenuModels.ToppingItem item) {
                        return "Giá: " + item.gia + "đ · " + (item.dangDung ? "Đang dùng" : "Ngừng dùng");
                    }
                },
                new SimpleManageAdapter.Listener<MenuModels.ToppingItem>() {
                    @Override public void onSua(MenuModels.ToppingItem item) { moFormTopping(item); }
                    @Override public void onXoa(MenuModels.ToppingItem item) {}
                });

        rvNhomTuyChon.setAdapter(nhomTuyChonAdapter);
        rvTuyChon.setAdapter(tuyChonAdapter);
    }

    private void setupTabs() {
        tabMon.setOnClickListener(v -> chonTab(MenuManageViewModel.TAB_MON));
        tabNhomMon.setOnClickListener(v -> chonTab(MenuManageViewModel.TAB_NHOM_MON));
        tabTuyChon.setOnClickListener(v -> chonTab(MenuManageViewModel.TAB_TUY_CHON));
        tabTopping.setOnClickListener(v -> chonTab(MenuManageViewModel.TAB_TOPPING));
        capNhatTabUI();
    }

    private void chonTab(int tab) {
        vm.activeTab = tab;
        capNhatTabUI();
        capNhatDanhSach();
    }

    private void capNhatTabUI() {
        int activeBg = getResources().getColor(R.color.colorPrimary);
        int inactiveBg = 0xFFE5D8BE;
        int activeText = 0xFFFFFFFF;
        int inactiveText = 0xFF3A2D18;

        Button[] tabs = { tabMon, tabNhomMon, tabTuyChon, tabTopping };
        for (int i = 0; i < tabs.length; i++) {
            boolean active = (i == vm.activeTab);
            tabs[i].setBackgroundColor(active ? activeBg : inactiveBg);
            tabs[i].setTextColor(active ? activeText : inactiveText);
        }

        boolean isTuyChonTab = vm.activeTab == MenuManageViewModel.TAB_TUY_CHON;
        btnThem.setVisibility(isTuyChonTab ? View.GONE : View.VISIBLE);
        rvMain.setVisibility(isTuyChonTab ? View.GONE : View.VISIBLE);
        layoutTuyChon.setVisibility(isTuyChonTab ? View.VISIBLE : View.GONE);
    }

    private void capNhatDanhSach() {
        capNhatTabUI();
        if (vm.activeTab == MenuManageViewModel.TAB_MON) {
            monAdapter.submit(vm.monList, vm.nhomMonList);
            if (rvMain.getAdapter() != monAdapter) rvMain.setAdapter(monAdapter);
        } else if (vm.activeTab == MenuManageViewModel.TAB_NHOM_MON) {
            nhomMonAdapter.submit(vm.nhomMonList);
            if (rvMain.getAdapter() != nhomMonAdapter) rvMain.setAdapter(nhomMonAdapter);
        } else if (vm.activeTab == MenuManageViewModel.TAB_TUY_CHON) {
            nhomTuyChonAdapter.submit(vm.nhomTuyChonList);
            tuyChonAdapter.submit(vm.tuyChonList);
        } else if (vm.activeTab == MenuManageViewModel.TAB_TOPPING) {
            toppingAdapter.submit(vm.toppingList);
            if (rvMain.getAdapter() != toppingAdapter) rvMain.setAdapter(toppingAdapter);
        }
    }

    private void onThemClick() {
        if (vm.activeTab == MenuManageViewModel.TAB_MON) moFormMon(null);
        else if (vm.activeTab == MenuManageViewModel.TAB_NHOM_MON) moFormNhomMon(null);
        else if (vm.activeTab == MenuManageViewModel.TAB_TOPPING) moFormTopping(null);
    }

    @Override
    protected void goiDuLieu() {
        setTrangThai(TrangThai.DANG_TAI, "Đang tải dữ liệu...", null);
        final AtomicInteger pending = new AtomicInteger(5);
        final String[] firstError = { null };

        Runnable checkDone = () -> {
            if (!isAdded()) return;
            if (pending.decrementAndGet() == 0) {
                if (firstError[0] != null) {
                    setTrangThai(TrangThai.LOI, "", firstError[0], true, this::goiDuLieu);
                } else {
                    setTrangThai(TrangThai.THANH_CONG, "", null);
                    capNhatDanhSach();
                    khoiPhucDialogNeuCo();
                }
            }
        };

        ApiClient.service().nhomMonList().enqueue(new SimpleListCb<>(vm.nhomMonList, firstError, checkDone));
        ApiClient.service().monList(vm.chiNhanhId).enqueue(new SimpleListCb<>(vm.monList, firstError, checkDone));
        ApiClient.service().nhomTuyChonList().enqueue(new SimpleListCb<>(vm.nhomTuyChonList, firstError, checkDone));
        ApiClient.service().tuyChonList().enqueue(new SimpleListCb<>(vm.tuyChonList, firstError, checkDone));
        ApiClient.service().toppingList().enqueue(new SimpleListCb<>(vm.toppingList, firstError, checkDone));
    }

    private class SimpleListCb<T> implements Callback<List<T>> {
        private final List<T> target;
        private final String[] firstError;
        private final Runnable done;

        SimpleListCb(List<T> target, String[] firstError, Runnable done) {
            this.target = target;
            this.firstError = firstError;
            this.done = done;
        }

        @Override
        public void onResponse(@NonNull Call<List<T>> call, @NonNull Response<List<T>> res) {
            if (res.isSuccessful() && res.body() != null) {
                target.clear();
                target.addAll(res.body());
            } else if (firstError[0] == null) {
                firstError[0] = "Lỗi tải dữ liệu (HTTP " + res.code() + ")";
            }
            done.run();
        }

        @Override
        public void onFailure(@NonNull Call<List<T>> call, @NonNull Throwable t) {
            if (firstError[0] == null) {
                firstError[0] = t.getMessage() == null ? "Lỗi kết nối mạng" : t.getMessage();
            }
            done.run();
        }
    }

    @Override
    protected void onTrangThaiDoi(View root) {
        if (layoutLoading == null) return;
        layoutLoading.setVisibility(trangThai == TrangThai.DANG_TAI ? View.VISIBLE : View.GONE);
        layoutError.setVisibility(trangThai == TrangThai.LOI ? View.VISIBLE : View.GONE);
        layoutContent.setVisibility(trangThai == TrangThai.THANH_CONG ? View.VISIBLE : View.GONE);
        if (trangThai == TrangThai.LOI && tvError != null) {
            tvError.setText(loiText);
        }
    }

    // ==================== KHOI PHUC FORM KHI XOAY MAN HINH ====================

    private void khoiPhucDialogNeuCo() {
        if (vm.activeForm == MenuManageViewModel.FormType.NONE) return;
        if (activeDialog != null && activeDialog.isShowing()) return;
        switch (vm.activeForm) {
            case NHOM_MON: hienDialogNhomMon(); break;
            case MON: hienDialogMon(); break;
            case NHOM_TUY_CHON: hienDialogNhomTuyChon(); break;
            case TUY_CHON: hienDialogTuyChon(); break;
            case TOPPING: hienDialogTopping(); break;
            case GAN_MON: hienDialogGanMon(); break;
            default: break;
        }
    }

    // ==================== FORM NHOM MON ====================

    private void moFormNhomMon(@Nullable MenuModels.NhomMonItem item) {
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.NHOM_MON;
        if (item != null) {
            vm.editingId = item.id;
            vm.ten = item.ten == null ? "" : item.ten;
            vm.thuTu = String.valueOf(item.thuTu);
            vm.dangHien = item.dangHien;
        }
        hienDialogNhomMon();
    }

    private void hienDialogNhomMon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_form_nhom_mon, null);
        EditText etTen = v.findViewById(R.id.et_ten);
        EditText etThuTu = v.findViewById(R.id.et_thu_tu);
        CheckBox cbDangHien = v.findViewById(R.id.cb_dang_hien);

        etTen.setText(vm.ten);
        etThuTu.setText(vm.thuTu);
        cbDangHien.setChecked(vm.dangHien);

        bindText(etTen, s -> vm.ten = s);
        bindText(etThuTu, s -> vm.thuTu = s);
        cbDangHien.setOnCheckedChangeListener((b, checked) -> vm.dangHien = checked);

        boolean isEdit = vm.editingId != null;
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle(isEdit ? "Sửa nhóm món" : "Thêm nhóm món")
                .setView(v)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            String ten = etTen.getText().toString().trim();
            if (ten.isEmpty()) {
                etTen.setError("Tên nhóm món không được để trống");
                return;
            }
            Integer thuTu = parseIntField(etThuTu, "Thứ tự phải là số nguyên", 0);
            if (thuTu == null) return;

            MenuModels.NhomMonRequest req = new MenuModels.NhomMonRequest(ten, thuTu, cbDangHien.isChecked());
            Call<MenuModels.NhomMonItem> call = isEdit
                    ? ApiClient.service().nhomMonUpdate(vm.editingId, req)
                    : ApiClient.service().nhomMonCreate(req);
            call.enqueue(new CrudCallback<>("Lưu nhóm món thành công", dlg));
        });
    }

    // ==================== FORM MON ====================

    private void moFormMon(@Nullable MenuModels.MonItem item) {
        if (vm.nhomMonList.isEmpty()) {
            thongBao("Cần tạo nhóm món trước khi thêm món");
            return;
        }
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.MON;
        if (item != null) {
            vm.editingId = item.id;
            vm.nhomMonId = item.nhomMonId;
            vm.ten = item.ten == null ? "" : item.ten;
            vm.moTa = item.moTa == null ? "" : item.moTa;
            vm.anhUrl = item.anhUrl == null ? "" : item.anhUrl;
            vm.dangBan = item.dangBan;
            vm.giaCoBan = item.giaCoBan == null ? "" : String.valueOf(item.giaCoBan);
        } else {
            vm.nhomMonId = vm.nhomMonList.get(0).id;
        }
        hienDialogMon();
    }

    private void hienDialogMon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_form_mon, null);
        Spinner spNhom = v.findViewById(R.id.sp_nhom_mon);
        EditText etTen = v.findViewById(R.id.et_ten);
        EditText etMoTa = v.findViewById(R.id.et_mo_ta);
        EditText etAnhUrl = v.findViewById(R.id.et_anh_url);
        EditText etGiaCoBan = v.findViewById(R.id.et_gia_co_ban);
        CheckBox cbDangBan = v.findViewById(R.id.cb_dang_ban);

        List<String> nhomLabels = new ArrayList<>();
        int selectedIdx = 0;
        for (int i = 0; i < vm.nhomMonList.size(); i++) {
            MenuModels.NhomMonItem n = vm.nhomMonList.get(i);
            nhomLabels.add(n.ten);
            if (n.id == vm.nhomMonId) selectedIdx = i;
        }
        ArrayAdapter<String> spAdapter = new ArrayAdapter<>(requireContext(), android.R.layout.simple_spinner_item, nhomLabels);
        spAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spNhom.setAdapter(spAdapter);
        spNhom.setSelection(selectedIdx);
        spNhom.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(AdapterView<?> parent, View view, int pos, long id) {
                if (pos >= 0 && pos < vm.nhomMonList.size()) vm.nhomMonId = vm.nhomMonList.get(pos).id;
            }
            @Override public void onNothingSelected(AdapterView<?> parent) {}
        });

        etTen.setText(vm.ten);
        etMoTa.setText(vm.moTa);
        etAnhUrl.setText(vm.anhUrl);
        etGiaCoBan.setText(vm.giaCoBan);
        cbDangBan.setChecked(vm.dangBan);

        bindText(etTen, s -> vm.ten = s);
        bindText(etMoTa, s -> vm.moTa = s);
        bindText(etAnhUrl, s -> vm.anhUrl = s);
        bindText(etGiaCoBan, s -> vm.giaCoBan = s);
        cbDangBan.setOnCheckedChangeListener((b, checked) -> vm.dangBan = checked);

        boolean isEdit = vm.editingId != null;
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle(isEdit ? "Sửa món" : "Thêm món mới")
                .setView(v)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            String ten = etTen.getText().toString().trim();
            if (ten.isEmpty()) {
                etTen.setError("Tên món không được để trống");
                return;
            }
            String anh = etAnhUrl.getText().toString().trim();
            if (!anh.isEmpty() && !anh.toLowerCase(Locale.ROOT).matches("^https?://.+")) {
                etAnhUrl.setError("Ảnh URL phải bắt đầu bằng http:// hoặc https://");
                return;
            }
            String giaStr = etGiaCoBan.getText().toString().trim();
            Long giaCoBan = null;
            if (!giaStr.isEmpty()) {
                try {
                    giaCoBan = Long.parseLong(giaStr);
                    if (giaCoBan < 0 || giaCoBan > 10000000L) {
                        etGiaCoBan.setError("Giá phải từ 0 đến 10.000.000");
                        return;
                    }
                } catch (NumberFormatException e) {
                    etGiaCoBan.setError("Giá phải là số nguyên");
                    return;
                }
            }

            int pos = spNhom.getSelectedItemPosition();
            if (pos < 0 || pos >= vm.nhomMonList.size()) {
                thongBao("Vui lòng chọn nhóm món");
                return;
            }
            int nhomId = vm.nhomMonList.get(pos).id;
            String moTa = etMoTa.getText().toString().trim();
            String anhGui = anh.isEmpty() ? null : anh;

            MenuModels.MonRequest req = new MenuModels.MonRequest(
                    nhomId, ten, moTa, anhGui, cbDangBan.isChecked(), giaCoBan);
            final Long giaChiNhanh = giaCoBan;

            Call<MenuModels.MonItem> call = isEdit
                    ? ApiClient.service().monUpdate(vm.editingId, req)
                    : ApiClient.service().monCreate(req);

            call.enqueue(new Callback<MenuModels.MonItem>() {
                @Override
                public void onResponse(@NonNull Call<MenuModels.MonItem> c, @NonNull Response<MenuModels.MonItem> res) {
                    if (!isAdded()) return;
                    if (res.isSuccessful() && res.body() != null) {
                        int savedId = res.body().id;
                        Integer cn = vm.chiNhanhId;
                        // Giu nguyen trang thai het hang hien tai, khong tu bat lai "con hang".
                        boolean hetHangHienTai = false;
                        for (MenuModels.MonItem mi : vm.monList) {
                            if (mi.id == savedId && Boolean.TRUE.equals(mi.hetHang)) hetHangHienTai = true;
                        }
                        if (giaChiNhanh != null && cn == null) {
                            thongBao("Đã lưu món. Chưa chọn chi nhánh nên chưa lưu giá của chi nhánh.");
                            hoanTatLuuMon(dlg);
                        } else if (giaChiNhanh != null) {
                            ApiClient.service().monUpdateChiNhanh(savedId, cn,
                                    new MenuModels.MonChiNhanhRequest(giaChiNhanh, hetHangHienTai))
                                    .enqueue(new Callback<Object>() {
                                        @Override public void onResponse(@NonNull Call<Object> c2, @NonNull Response<Object> r2) {
                                            hoanTatLuuMon(dlg);
                                        }
                                        @Override public void onFailure(@NonNull Call<Object> c2, @NonNull Throwable t2) {
                                            hoanTatLuuMon(dlg);
                                        }
                                    });
                        } else {
                            hoanTatLuuMon(dlg);
                        }
                    } else {
                        thongBao(docLoiHttp(res));
                    }
                }

                @Override
                public void onFailure(@NonNull Call<MenuModels.MonItem> c, @NonNull Throwable t) {
                    if (isAdded()) thongBao(t.getMessage() == null ? "Lỗi mạng" : t.getMessage());
                }
            });
        });
    }

    /** Bao het hang / co hang lai cho mon tai chi nhanh dang chon (giu nguyen gia chi nhanh). */
    private void doiHetHang(final MenuModels.MonItem item) {
        if (vm.chiNhanhId == null) {
            thongBao("Hãy chọn chi nhánh (menu Chi nhánh) trước.");
            return;
        }
        if (item.giaCoBan == null) {
            thongBao("Món chưa có giá ở chi nhánh này. Hãy bấm Sửa và nhập giá trước.");
            return;
        }
        final boolean hetMoi = !Boolean.TRUE.equals(item.hetHang);
        ApiClient.service().monUpdateChiNhanh(item.id, vm.chiNhanhId,
                new MenuModels.MonChiNhanhRequest(item.giaCoBan, hetMoi))
                .enqueue(new Callback<Object>() {
                    @Override public void onResponse(@NonNull Call<Object> c, @NonNull Response<Object> r) {
                        if (!isAdded()) return;
                        if (r.isSuccessful()) {
                            thongBao(hetMoi ? "Đã báo hết: " + item.ten : "Đã có hàng lại: " + item.ten);
                            goiDuLieu();
                        } else {
                            thongBao(docLoiHttp(r));
                        }
                    }
                    @Override public void onFailure(@NonNull Call<Object> c, @NonNull Throwable t) {
                        if (isAdded()) thongBao(t.getMessage() == null ? "Lỗi mạng" : t.getMessage());
                    }
                });
    }

    private void hoanTatLuuMon(AlertDialog dlg) {
        if (!isAdded()) return;
        vm.resetForm();
        dlg.dismiss();
        thongBao("Lưu món thành công");
        goiDuLieu();
    }

    // ==================== FORM NHOM TUY CHON ====================

    private void moFormNhomTuyChon(@Nullable MenuModels.NhomTuyChonItem item) {
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.NHOM_TUY_CHON;
        if (item != null) {
            vm.editingId = item.id;
            vm.ten = item.ten == null ? "" : item.ten;
            vm.thuTu = String.valueOf(item.thuTu);
            vm.batBuoc = item.batBuoc;
            vm.chonNhieu = item.chonNhieu;
        }
        hienDialogNhomTuyChon();
    }

    private void hienDialogNhomTuyChon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_form_nhom_tuy_chon, null);
        EditText etTen = v.findViewById(R.id.et_ten);
        EditText etThuTu = v.findViewById(R.id.et_thu_tu);
        CheckBox cbBatBuoc = v.findViewById(R.id.cb_bat_buoc);
        CheckBox cbChonNhieu = v.findViewById(R.id.cb_chon_nhieu);

        etTen.setText(vm.ten);
        etThuTu.setText(vm.thuTu);
        cbBatBuoc.setChecked(vm.batBuoc);
        cbChonNhieu.setChecked(vm.chonNhieu);

        bindText(etTen, s -> vm.ten = s);
        bindText(etThuTu, s -> vm.thuTu = s);
        cbBatBuoc.setOnCheckedChangeListener((b, c) -> vm.batBuoc = c);
        cbChonNhieu.setOnCheckedChangeListener((b, c) -> vm.chonNhieu = c);

        boolean isEdit = vm.editingId != null;
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle(isEdit ? "Sửa nhóm tuỳ chọn" : "Thêm nhóm tuỳ chọn")
                .setView(v)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            String ten = etTen.getText().toString().trim();
            if (ten.isEmpty()) {
                etTen.setError("Tên nhóm tuỳ chọn không được để trống");
                return;
            }
            Integer thuTu = parseIntField(etThuTu, "Thứ tự phải là số nguyên", 0);
            if (thuTu == null) return;

            MenuModels.NhomTuyChonRequest req = new MenuModels.NhomTuyChonRequest(
                    ten, cbBatBuoc.isChecked(), cbChonNhieu.isChecked(), thuTu);
            Call<MenuModels.NhomTuyChonItem> call = isEdit
                    ? ApiClient.service().nhomTuyChonUpdate(vm.editingId, req)
                    : ApiClient.service().nhomTuyChonCreate(req);
            call.enqueue(new CrudCallback<>("Lưu nhóm tuỳ chọn thành công", dlg));
        });
    }

    // ==================== FORM TUY CHON ====================

    private void moFormTuyChon(@Nullable MenuModels.TuyChonItem item) {
        if (vm.nhomTuyChonList.isEmpty()) {
            thongBao("Cần tạo nhóm tuỳ chọn trước");
            return;
        }
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.TUY_CHON;
        if (item != null) {
            vm.editingId = item.id;
            vm.nhomTuyChonId = item.nhomTuyChonId;
            vm.ten = item.ten == null ? "" : item.ten;
            vm.phuThu = String.valueOf(item.phuThu);
            vm.macDinh = item.macDinh;
            vm.dangDung = item.dangDung;
        } else {
            vm.nhomTuyChonId = vm.nhomTuyChonList.get(0).id;
        }
        hienDialogTuyChon();
    }

    private void hienDialogTuyChon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_form_tuy_chon, null);
        Spinner spNhom = v.findViewById(R.id.sp_nhom_tuy_chon);
        EditText etTen = v.findViewById(R.id.et_ten);
        EditText etPhuThu = v.findViewById(R.id.et_phu_thu);
        CheckBox cbMacDinh = v.findViewById(R.id.cb_mac_dinh);
        CheckBox cbDangDung = v.findViewById(R.id.cb_dang_dung);

        List<String> labels = new ArrayList<>();
        int selectedIdx = 0;
        for (int i = 0; i < vm.nhomTuyChonList.size(); i++) {
            MenuModels.NhomTuyChonItem n = vm.nhomTuyChonList.get(i);
            labels.add(n.ten);
            if (n.id == vm.nhomTuyChonId) selectedIdx = i;
        }
        ArrayAdapter<String> spAdapter = new ArrayAdapter<>(requireContext(), android.R.layout.simple_spinner_item, labels);
        spAdapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        spNhom.setAdapter(spAdapter);
        spNhom.setSelection(selectedIdx);
        spNhom.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(AdapterView<?> parent, View view, int pos, long id) {
                if (pos >= 0 && pos < vm.nhomTuyChonList.size()) vm.nhomTuyChonId = vm.nhomTuyChonList.get(pos).id;
            }
            @Override public void onNothingSelected(AdapterView<?> parent) {}
        });

        etTen.setText(vm.ten);
        etPhuThu.setText(vm.phuThu);
        cbMacDinh.setChecked(vm.macDinh);
        cbDangDung.setChecked(vm.dangDung);

        bindText(etTen, s -> vm.ten = s);
        bindText(etPhuThu, s -> vm.phuThu = s);
        cbMacDinh.setOnCheckedChangeListener((b, c) -> vm.macDinh = c);
        cbDangDung.setOnCheckedChangeListener((b, c) -> vm.dangDung = c);

        boolean isEdit = vm.editingId != null;
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle(isEdit ? "Sửa tuỳ chọn" : "Thêm tuỳ chọn")
                .setView(v)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            String ten = etTen.getText().toString().trim();
            if (ten.isEmpty()) {
                etTen.setError("Tên tuỳ chọn không được để trống");
                return;
            }
            Long phuThu = parseRangeLong(etPhuThu, 0, 1000000L, "Phụ thu phải từ 0 đến 1.000.000");
            if (phuThu == null) return;

            int pos = spNhom.getSelectedItemPosition();
            if (pos < 0 || pos >= vm.nhomTuyChonList.size()) return;
            int nhomId = vm.nhomTuyChonList.get(pos).id;

            MenuModels.TuyChonRequest req = new MenuModels.TuyChonRequest(
                    nhomId, ten, phuThu, cbMacDinh.isChecked(), cbDangDung.isChecked());
            Call<MenuModels.TuyChonItem> call = isEdit
                    ? ApiClient.service().tuyChonUpdate(vm.editingId, req)
                    : ApiClient.service().tuyChonCreate(req);
            call.enqueue(new CrudCallback<>("Lưu tuỳ chọn thành công", dlg));
        });
    }

    // ==================== FORM TOPPING ====================

    private void moFormTopping(@Nullable MenuModels.ToppingItem item) {
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.TOPPING;
        if (item != null) {
            vm.editingId = item.id;
            vm.ten = item.ten == null ? "" : item.ten;
            vm.gia = String.valueOf(item.gia);
            vm.dangDung = item.dangDung;
        }
        hienDialogTopping();
    }

    private void hienDialogTopping() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_form_topping, null);
        EditText etTen = v.findViewById(R.id.et_ten);
        EditText etGia = v.findViewById(R.id.et_gia);
        CheckBox cbDangDung = v.findViewById(R.id.cb_dang_dung);

        etTen.setText(vm.ten);
        etGia.setText(vm.gia);
        cbDangDung.setChecked(vm.dangDung);

        bindText(etTen, s -> vm.ten = s);
        bindText(etGia, s -> vm.gia = s);
        cbDangDung.setOnCheckedChangeListener((b, c) -> vm.dangDung = c);

        boolean isEdit = vm.editingId != null;
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle(isEdit ? "Sửa topping" : "Thêm topping")
                .setView(v)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            String ten = etTen.getText().toString().trim();
            if (ten.isEmpty()) {
                etTen.setError("Tên topping không được để trống");
                return;
            }
            Long gia = parseRangeLong(etGia, 0, 1000000L, "Giá topping phải từ 0 đến 1.000.000");
            if (gia == null) return;

            MenuModels.ToppingRequest req = new MenuModels.ToppingRequest(ten, gia, cbDangDung.isChecked());
            Call<MenuModels.ToppingItem> call = isEdit
                    ? ApiClient.service().toppingUpdate(vm.editingId, req)
                    : ApiClient.service().toppingCreate(req);
            call.enqueue(new CrudCallback<>("Lưu topping thành công", dlg));
        });
    }

    // ==================== GAN TUY CHON & TOPPING CHO MON ====================

    private void moFormGanMon(MenuModels.MonItem mon) {
        if (vm.chiNhanhId == null) {
            thongBao("Hãy chọn chi nhánh (menu Chi nhánh) trước khi gán tùy chọn/topping.");
            return;
        }
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.GAN_MON;
        vm.editingId = mon.id;
        vm.ganMonTen = mon.ten;

        Integer cn = vm.chiNhanhId;
        ApiClient.service().menu(cn).enqueue(new Callback<MenuResponse>() {
            @Override
            public void onResponse(@NonNull Call<MenuResponse> call, @NonNull Response<MenuResponse> res) {
                if (!isAdded()) return;
                if (res.isSuccessful() && res.body() != null) {
                    for (MenuResponse.NhomMon nm : res.body().nhom) {
                        for (MenuResponse.NhomMon.Mon m : nm.mon) {
                            if (m.id == mon.id) {
                                if (m.nhomTuyChon != null) {
                                    for (MenuResponse.NhomTuyChon ntc : m.nhomTuyChon) {
                                        vm.selectedNhomTuyChonIds.add(ntc.id);
                                    }
                                }
                                if (m.topping != null) {
                                    for (MenuResponse.Topping t : m.topping) {
                                        vm.selectedToppingIds.add(t.id);
                                    }
                                }
                            }
                        }
                    }
                }
                hienDialogGanMon();
            }

            @Override
            public void onFailure(@NonNull Call<MenuResponse> call, @NonNull Throwable t) {
                if (isAdded()) hienDialogGanMon();
            }
        });
    }

    private void hienDialogGanMon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_gan_mon, null);
        TextView tvMonTen = v.findViewById(R.id.tv_mon_ten);
        LinearLayout llNhom = v.findViewById(R.id.ll_nhom_tuy_chon);
        LinearLayout llTopping = v.findViewById(R.id.ll_topping);

        tvMonTen.setText("Món: " + vm.ganMonTen);

        for (MenuModels.NhomTuyChonItem n : vm.nhomTuyChonList) {
            CheckBox cb = new CheckBox(requireContext());
            cb.setText(n.ten + (n.batBuoc ? " (bắt buộc)" : ""));
            cb.setChecked(vm.selectedNhomTuyChonIds.contains(n.id));
            cb.setOnCheckedChangeListener((btn, checked) -> {
                if (checked) vm.selectedNhomTuyChonIds.add(n.id);
                else vm.selectedNhomTuyChonIds.remove(n.id);
            });
            llNhom.addView(cb);
        }

        for (MenuModels.ToppingItem t : vm.toppingList) {
            CheckBox cb = new CheckBox(requireContext());
            cb.setText(t.ten + " (+" + t.gia + "đ)");
            cb.setChecked(vm.selectedToppingIds.contains(t.id));
            cb.setOnCheckedChangeListener((btn, checked) -> {
                if (checked) vm.selectedToppingIds.add(t.id);
                else vm.selectedToppingIds.remove(t.id);
            });
            llTopping.addView(cb);
        }

        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle("Gán tuỳ chọn & topping")
                .setView(v)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            int monId = vm.editingId == null ? 0 : vm.editingId;
            List<Integer> tcIds = new ArrayList<>(vm.selectedNhomTuyChonIds);
            List<Integer> topIds = new ArrayList<>(vm.selectedToppingIds);

            ApiClient.service().monGanTuyChon(monId, new MenuModels.GanTuyChonRequest(tcIds))
                    .enqueue(new Callback<MenuModels.GanResponse>() {
                        @Override
                        public void onResponse(@NonNull Call<MenuModels.GanResponse> c1, @NonNull Response<MenuModels.GanResponse> r1) {
                            if (!isAdded()) return;
                            if (!r1.isSuccessful()) {
                                thongBao(docLoiHttp(r1));
                                return;
                            }
                            ApiClient.service().monGanTopping(monId, new MenuModels.GanToppingRequest(topIds))
                                    .enqueue(new Callback<MenuModels.GanResponse>() {
                                        @Override
                                        public void onResponse(@NonNull Call<MenuModels.GanResponse> c2, @NonNull Response<MenuModels.GanResponse> r2) {
                                            if (!isAdded()) return;
                                            if (r2.isSuccessful()) {
                                                vm.resetForm();
                                                dlg.dismiss();
                                                thongBao("Đã gán tuỳ chọn và topping cho món");
                                            } else {
                                                thongBao(docLoiHttp(r2));
                                            }
                                        }

                                        @Override
                                        public void onFailure(@NonNull Call<MenuModels.GanResponse> c2, @NonNull Throwable t2) {
                                            if (isAdded()) thongBao(t2.getMessage() == null ? "Lỗi mạng" : t2.getMessage());
                                        }
                                    });
                        }

                        @Override
                        public void onFailure(@NonNull Call<MenuModels.GanResponse> c1, @NonNull Throwable t1) {
                            if (isAdded()) thongBao(t1.getMessage() == null ? "Lỗi mạng" : t1.getMessage());
                        }
                    });
        });
    }

    // ==================== XOA CO XAC NHAN & XU LY 409 ====================

    private void xacNhanXoaMon(MenuModels.MonItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle("Xác nhận xoá món")
                .setMessage("Bạn có chắc muốn xoá \"" + item.ten + "\"?")
                .setPositiveButton("Xoá", (d, w) -> ApiClient.service().monDelete(item.id)
                        .enqueue(new DeleteCallback("Đã xoá món \"" + item.ten + "\"")))
                .setNegativeButton(R.string.huy, null)
                .show();
    }

    private void xacNhanXoaNhomMon(MenuModels.NhomMonItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle("Xác nhận xoá nhóm món")
                .setMessage("Bạn có chắc muốn xoá nhóm \"" + item.ten + "\"?")
                .setPositiveButton("Xoá", (d, w) -> ApiClient.service().nhomMonDelete(item.id)
                        .enqueue(new DeleteCallback("Đã xoá nhóm \"" + item.ten + "\"")))
                .setNegativeButton(R.string.huy, null)
                .show();
    }

    private class DeleteCallback implements Callback<MenuModels.DeleteResponse> {
        private final String successMsg;

        DeleteCallback(String successMsg) {
            this.successMsg = successMsg;
        }

        @Override
        public void onResponse(@NonNull Call<MenuModels.DeleteResponse> call, @NonNull Response<MenuModels.DeleteResponse> res) {
            if (!isAdded()) return;
            if (res.isSuccessful()) {
                thongBao(successMsg);
                goiDuLieu();
            } else if (res.code() == 409) {
                thongBao("Mục này đang được dùng, hãy ngừng bán thay vì xoá");
            } else {
                thongBao(docLoiHttp(res));
            }
        }

        @Override
        public void onFailure(@NonNull Call<MenuModels.DeleteResponse> call, @NonNull Throwable t) {
            if (isAdded()) thongBao(t.getMessage() == null ? "Lỗi mạng" : t.getMessage());
        }
    }

    private class CrudCallback<T> implements Callback<T> {
        private final String successMsg;
        private final AlertDialog dlg;

        CrudCallback(String successMsg, AlertDialog dlg) {
            this.successMsg = successMsg;
            this.dlg = dlg;
        }

        @Override
        public void onResponse(@NonNull Call<T> call, @NonNull Response<T> res) {
            if (!isAdded()) return;
            if (res.isSuccessful()) {
                vm.resetForm();
                dlg.dismiss();
                thongBao(successMsg);
                goiDuLieu();
            } else {
                thongBao(docLoiHttp(res));
            }
        }

        @Override
        public void onFailure(@NonNull Call<T> call, @NonNull Throwable t) {
            if (isAdded()) thongBao(t.getMessage() == null ? "Lỗi mạng" : t.getMessage());
        }
    }

    // ==================== HELPERS ====================

    private interface StringConsumer { void accept(String s); }

    private void bindText(EditText et, StringConsumer consumer) {
        et.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {}
            @Override public void afterTextChanged(Editable s) { consumer.accept(s.toString()); }
        });
    }

    @Nullable
    private Integer parseIntField(EditText et, String errMsg, int defaultVal) {
        String s = et.getText().toString().trim();
        if (s.isEmpty()) return defaultVal;
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            et.setError(errMsg);
            return null;
        }
    }

    @Nullable
    private Long parseRangeLong(EditText et, long min, long max, String errMsg) {
        String s = et.getText().toString().trim();
        if (s.isEmpty()) {
            et.setError(errMsg);
            return null;
        }
        try {
            long val = Long.parseLong(s);
            if (val < min || val > max) {
                et.setError(errMsg);
                return null;
            }
            return val;
        } catch (NumberFormatException e) {
            et.setError(errMsg);
            return null;
        }
    }

    private String timTenNhomTuyChon(int nhomId) {
        for (MenuModels.NhomTuyChonItem n : vm.nhomTuyChonList) {
            if (n.id == nhomId) return n.ten;
        }
        return "#" + nhomId;
    }

    private String docLoiHttp(Response<?> res) {
        try {
            if (res.errorBody() != null) {
                String raw = res.errorBody().string();
                JSONObject obj = new JSONObject(raw);
                JSONObject err = obj.optJSONObject("error");
                if (err != null && !err.optString("message").isEmpty()) {
                    return err.optString("message");
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "docLoiHttp error: " + e.getMessage());
        }
        return "Lỗi máy chủ (HTTP " + res.code() + ")";
    }

    private void thongBao(String msg) {
        View v = getView();
        if (v != null) {
            Snackbar.make(v, msg, Snackbar.LENGTH_LONG).show();
        } else if (getContext() != null) {
            Toast.makeText(getContext(), msg, Toast.LENGTH_LONG).show();
        }
    }
}
