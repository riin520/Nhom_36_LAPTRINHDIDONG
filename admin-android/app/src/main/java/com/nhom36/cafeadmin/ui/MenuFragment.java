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
import android.widget.ScrollView;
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
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.MenuModels;
import com.nhom36.cafeadmin.api.MenuResponse;
import com.nhom36.cafeadmin.ui.menu.BranchPriceFields;
import com.nhom36.cafeadmin.ui.menu.MenuManageViewModel;
import com.nhom36.cafeadmin.ui.menu.MenuPhotoView;
import com.nhom36.cafeadmin.ui.menu.MonManageAdapter;
import com.nhom36.cafeadmin.ui.menu.SimpleManageAdapter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicInteger;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;
import com.nhom36.cafeadmin.api.JsonBodies;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import com.nhom36.cafeadmin.ui.common.Fmt;
import com.nhom36.cafeadmin.ui.common.Net;
import com.google.gson.Gson;
import com.google.gson.JsonObject;
import java.util.HashSet;
import java.util.Set;
import okhttp3.RequestBody;

/**
 * Quan ly nhom mon, mon, nhom tuy chon, tuy chon, topping va gan cho mon.
 */
public class MenuFragment extends BaseFragment {

    private static final String TAG = "MenuFragment";

    private MenuManageViewModel vm;
    private boolean isChuChuoi;
    private long sessionGeneration;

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
    private final Set<Call<?>> calls = new HashSet<>();
    private Call<?> assignmentRead;
    private boolean loadingPriceBranches;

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
        sessionGeneration = TokenStore.getInstance().session().generation;
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View root = inflater.inflate(R.layout.fragment_menu_manage, container, false);
        bindViews(root);
        setupAdapters();
        setupTabs();
        root.findViewById(R.id.btn_them_nhom_tc).setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        root.findViewById(R.id.btn_them_tc).setVisibility(isChuChuoi ? View.VISIBLE : View.GONE);
        return root;
    }

    @Override public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        goiDuLieu();
    }

    @Override
    public void onDestroyView() {
        for (Call<?> call : calls) call.cancel();
        calls.clear();
        assignmentRead = null;
        loadingPriceBranches = false;
        if (activeDialog != null && activeDialog.isShowing()) {
            activeDialog.setOnDismissListener(null);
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
            @Override public void onGia(MenuModels.MonItem item) { moFormGia(item); }
        });

        nhomMonAdapter = new SimpleManageAdapter<>(isChuChuoi, isChuChuoi,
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

        nhomTuyChonAdapter = new SimpleManageAdapter<>(isChuChuoi, false,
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

        tuyChonAdapter = new SimpleManageAdapter<>(isChuChuoi, false,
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

        toppingAdapter = new SimpleManageAdapter<>(isChuChuoi, false,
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
        btnThem.setVisibility(isChuChuoi && !isTuyChonTab ? View.VISIBLE : View.GONE);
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
        if (vm.activeTab == MenuManageViewModel.TAB_MON) taiChiNhanhGia(null);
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

        send(ApiClient.service().nhomMonList(), new SimpleListCb<>(vm.nhomMonList, firstError, checkDone));
        send(ApiClient.service().monList(vm.chiNhanhId), new SimpleListCb<>(vm.monList, firstError, checkDone));
        send(ApiClient.service().nhomTuyChonList(), new SimpleListCb<>(vm.nhomTuyChonList, firstError, checkDone));
        send(ApiClient.service().tuyChonList(), new SimpleListCb<>(vm.tuyChonList, firstError, checkDone));
        send(ApiClient.service().toppingList(), new SimpleListCb<>(vm.toppingList, firstError, checkDone));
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
                firstError[0] = docLoiHttp(res);
            }
            done.run();
        }

        @Override
        public void onFailure(@NonNull Call<List<T>> call, @NonNull Throwable t) {
            if (firstError[0] == null) {
                firstError[0] = ApiErrors.tuNgoaiLe(t).message;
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
            case GIA: hienDialogGia(); break;
            case GIA_HANG_LOAT: hienDialogGiaHangLoat(); break;
            case NHOM_TUY_CHON: hienDialogNhomTuyChon(); break;
            case TUY_CHON: hienDialogTuyChon(); break;
            case TOPPING: hienDialogTopping(); break;
            case GAN_MON: hienDialogGanMon(); break;
            default: break;
        }
        if (activeDialog != null && vm.formNeedsReadback) blockFormForReadback(activeDialog);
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
            if (ten.isEmpty() || ten.length() > 60) {
                etTen.setError("Tên nhóm món phải có từ 1 đến 60 ký tự");
                return;
            }
            Integer thuTu = parseIntField(etThuTu, "Thứ tự phải là số nguyên", 0);
            if (thuTu == null) return;

            MenuModels.NhomMonRequest req = new MenuModels.NhomMonRequest(ten, thuTu, cbDangHien.isChecked());
            Call<MenuModels.NhomMonItem> call = isEdit
                    ? ApiClient.service().nhomMonUpdate(vm.editingId, req)
                    : ApiClient.service().nhomMonCreate(req);
            guiForm(call, "Lưu nhóm món thành công", dlg);
        });
    }

    // ==================== FORM MON ====================

    private void moFormMon(MenuModels.MonItem item) {
        moFormMon(item, java.util.Collections.emptyList());
    }

    private void moFormMon(@Nullable MenuModels.MonItem item, List<AdminModels.ChiNhanh> branches) {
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
        } else {
            vm.nhomMonId = vm.nhomMonList.get(0).id;
            vm.priceBranches = branches;
        }
        hienDialogMon();
    }

    private void hienDialogMon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_form_mon, null);
        Spinner spNhom = v.findViewById(R.id.sp_nhom_mon);
        EditText etTen = v.findViewById(R.id.et_ten);
        EditText etMoTa = v.findViewById(R.id.et_mo_ta);
        EditText etAnhUrl = v.findViewById(R.id.et_anh_url);
        MenuPhotoView preview = v.findViewById(R.id.anh_mon_preview);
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
        cbDangBan.setChecked(vm.dangBan);

        bindText(etTen, s -> vm.ten = s);
        bindText(etMoTa, s -> vm.moTa = s);
        preview.showUrl(vm.anhUrl, true);
        bindText(etAnhUrl, s -> {
            vm.anhUrl = s;
            preview.showUrl(s, true);
        });
        cbDangBan.setOnCheckedChangeListener((b, checked) -> vm.dangBan = checked);

        boolean isEdit = vm.editingId != null;
        BranchPriceFields prices = isEdit ? null : new BranchPriceFields(requireContext(), vm);
        if (prices != null) {
            LinearLayout container = v.findViewById(R.id.container_gia);
            container.addView(prices);
        }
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
            if (ten.isEmpty() || ten.length() > 120) {
                etTen.setError("Tên món phải có từ 1 đến 120 ký tự");
                return;
            }
            String anh = etAnhUrl.getText().toString().trim();
            if (!anh.isEmpty() && !anh.toLowerCase(Locale.ROOT).matches("^https?://.+")) {
                etAnhUrl.setError("Ảnh URL phải bắt đầu bằng http:// hoặc https://");
                return;
            }
            int pos = spNhom.getSelectedItemPosition();
            if (pos < 0 || pos >= vm.nhomMonList.size()) {
                thongBao("Vui lòng chọn nhóm món");
                return;
            }
            int nhomId = vm.nhomMonList.get(pos).id;
            String moTa = etMoTa.getText().toString().trim();
            String anhGui = anh.isEmpty() ? null : anh;

            JsonObject body = new Gson().toJsonTree(new MenuModels.MonRequest(
                    nhomId, ten, moTa.isEmpty() ? null : moTa, anhGui, cbDangBan.isChecked())).getAsJsonObject();
            body.addProperty("mo_ta", moTa.isEmpty() ? null : moTa);
            body.addProperty("anh_url", anhGui);
            if (prices != null) {
                JsonObject configuration = prices.payload();
                if (configuration == null) return;
                body.add("cau_hinh_gia", configuration);
            }
            RequestBody request = JsonBodies.encode(body);
            Call<MenuModels.MonItem> call = isEdit
                    ? ApiClient.service().monUpdate(vm.editingId, request)
                    : ApiClient.service().monCreate(request);
            guiForm(call, isEdit ? "Đã lưu thông tin món" : "Đã thêm món và lưu giá chi nhánh", dlg);
        });
    }

    private void taiChiNhanhGia(@Nullable MenuModels.MonItem item) {
        if (!isChuChuoi || loadingPriceBranches || (activeDialog != null && activeDialog.isShowing())) return;
        loadingPriceBranches = true;
        send(ApiClient.service().chiNhanhList(), new Callback<List<AdminModels.ChiNhanh>>() {
            @Override public void onResponse(Call<List<AdminModels.ChiNhanh>> call,
                                             Response<List<AdminModels.ChiNhanh>> response) {
                loadingPriceBranches = false;
                if (!response.isSuccessful()) {
                    thongBao(docLoiHttp(response));
                    return;
                }
                List<AdminModels.ChiNhanh> branches = response.body();
                if (branches == null || branches.isEmpty()) {
                    thongBao("Cần có chi nhánh để cấu hình giá.");
                    return;
                }
                if (vm.activeTab != MenuManageViewModel.TAB_MON
                        || (activeDialog != null && activeDialog.isShowing())) return;
                if (item == null) {
                    moFormMon(null, branches);
                } else {
                    vm.resetForm();
                    vm.activeForm = MenuManageViewModel.FormType.GIA_HANG_LOAT;
                    vm.editingId = item.id;
                    vm.ten = item.ten;
                    vm.priceBranches = branches;
                    if (vm.chiNhanhId != null && item.giaCoBan != null) {
                        vm.branchPrices.put(vm.chiNhanhId, Long.toString(item.giaCoBan));
                    }
                    hienDialogGiaHangLoat();
                }
            }

            @Override public void onFailure(Call<List<AdminModels.ChiNhanh>> call, Throwable error) {
                loadingPriceBranches = false;
                thongBao(ApiErrors.tuNgoaiLe(error).message);
            }
        });
    }

    private void hienDialogGiaHangLoat() {
        BranchPriceFields prices = new BranchPriceFields(requireContext(), vm);
        int pad = AdminUi.dp(requireContext(), 16);
        prices.setPadding(pad, pad, pad, pad);
        ScrollView scroll = new ScrollView(requireContext());
        scroll.addView(prices);
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle("Giá hàng loạt · " + vm.ten)
                .setView(scroll)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();
        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
            JsonObject payload = prices.payload();
            if (payload == null || vm.editingId == null) return;
            guiForm(ApiClient.service().monUpdateGiaHangLoat(vm.editingId, JsonBodies.encode(payload)),
                    "Đã lưu giá cho các chi nhánh được chọn", dlg);
        });
    }

    private void moFormGia(MenuModels.MonItem item) {
        if (!isChuChuoi || vm.chiNhanhId == null) return;
        new AlertDialog.Builder(requireContext())
                .setTitle("Giá · " + item.ten)
                .setItems(new String[]{"Giá tại chi nhánh đang xem", "Cấu hình giá hàng loạt"},
                        (dialog, choice) -> {
                            if (choice == 0) moFormGiaRieng(item);
                            else taiChiNhanhGia(item);
                        })
                .setNegativeButton(R.string.huy, null)
                .show();
    }

    private void moFormGiaRieng(MenuModels.MonItem item) {
        vm.resetForm();
        vm.activeForm = MenuManageViewModel.FormType.GIA;
        vm.editingId = item.id;
        vm.ten = item.ten;
        vm.giaCoBan = item.giaCoBan == null ? "" : Long.toString(item.giaCoBan);
        hienDialogGia();
    }

    private void hienDialogGia() {
        EditText input = new EditText(requireContext());
        input.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
        input.setHint("Giá từ 0 đến 10.000.000 đồng");
        input.setText(vm.giaCoBan);
        bindText(input, value -> vm.giaCoBan = value);
        AlertDialog dlg = new AlertDialog.Builder(requireContext())
                .setTitle("Giá chi nhánh · " + vm.ten)
                .setView(input)
                .setPositiveButton("Lưu", null)
                .setNegativeButton(R.string.huy, (d, which) -> vm.resetForm()).create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();
        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(button -> {
            Long price = parseRangeLong(input, 0, 10_000_000, "Giá phải từ 0 đến 10.000.000 đồng");
            if (price == null || vm.editingId == null || vm.chiNhanhId == null) return;
            guiForm(ApiClient.service().monUpdateChiNhanh(vm.editingId, vm.chiNhanhId,
                    new MenuModels.MonChiNhanhRequest(price)), "Đã lưu giá chi nhánh", dlg);
        });
    }

    private void doiHetHang(MenuModels.MonItem item) {
        if (vm.chiNhanhId == null || item.giaCoBan == null) return;
        boolean next = !Boolean.TRUE.equals(item.hetHang);
        setTrangThai(TrangThai.DANG_TAI, "Đang cập nhật tình trạng món...", null);
        send(ApiClient.service().monHetHang(item.id, vm.chiNhanhId, new MenuModels.HetHangRequest(next)),
                new Callback<MenuModels.MonChiNhanhItem>() {
                    @Override public void onResponse(Call<MenuModels.MonChiNhanhItem> call,
                                                     Response<MenuModels.MonChiNhanhItem> response) {
                        if (!response.isSuccessful()) thongBao(docLoiHttp(response));
                        goiDuLieu();
                    }
                    @Override public void onFailure(Call<MenuModels.MonChiNhanhItem> call, Throwable error) {
                        thongBao("Chưa xác định kết quả. Đang tải lại trạng thái món.");
                        goiDuLieu();
                    }
                });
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
            if (ten.isEmpty() || ten.length() > 50) {
                etTen.setError("Tên nhóm tuỳ chọn phải có từ 1 đến 50 ký tự");
                return;
            }
            Integer thuTu = parseIntField(etThuTu, "Thứ tự phải là số nguyên", 0);
            if (thuTu == null) return;

            MenuModels.NhomTuyChonRequest req = new MenuModels.NhomTuyChonRequest(
                    ten, cbBatBuoc.isChecked(), cbChonNhieu.isChecked(), thuTu);
            Call<MenuModels.NhomTuyChonItem> call = isEdit
                    ? ApiClient.service().nhomTuyChonUpdate(vm.editingId, req)
                    : ApiClient.service().nhomTuyChonCreate(req);
            guiForm(call, "Lưu nhóm tuỳ chọn thành công", dlg);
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
            if (ten.isEmpty() || ten.length() > 50) {
                etTen.setError("Tên tuỳ chọn phải có từ 1 đến 50 ký tự");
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
            guiForm(call, "Lưu tuỳ chọn thành công", dlg);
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
            if (ten.isEmpty() || ten.length() > 60) {
                etTen.setError("Tên topping phải có từ 1 đến 60 ký tự");
                return;
            }
            Long gia = parseRangeLong(etGia, 0, 1000000L, "Giá topping phải từ 0 đến 1.000.000");
            if (gia == null) return;

            MenuModels.ToppingRequest req = new MenuModels.ToppingRequest(ten, gia, cbDangDung.isChecked());
            Call<MenuModels.ToppingItem> call = isEdit
                    ? ApiClient.service().toppingUpdate(vm.editingId, req)
                    : ApiClient.service().toppingCreate(req);
            guiForm(call, "Lưu topping thành công", dlg);
        });
    }

    // ==================== GAN TUY CHON & TOPPING CHO MON ====================

    private void moFormGanMon(MenuModels.MonItem mon) {
        if (!isChuChuoi || vm.chiNhanhId == null || assignmentRead != null) return;
        Call<MenuResponse> lookup = ApiClient.service().menu(vm.chiNhanhId);
        assignmentRead = lookup;
        send(lookup, new Callback<MenuResponse>() {
            @Override public void onResponse(Call<MenuResponse> call, Response<MenuResponse> response) {
                assignmentRead = null;
                if (!response.isSuccessful() || response.body() == null || response.body().nhom == null) {
                    thongBao(response.isSuccessful() ? "Thực đơn trả về không hợp lệ." : docLoiHttp(response));
                    return;
                }
                vm.resetForm();
                vm.activeForm = MenuManageViewModel.FormType.GAN_MON;
                vm.editingId = mon.id;
                vm.ganMonTen = mon.ten;
                for (MenuResponse.NhomMon group : response.body().nhom) {
                    if (group.mon == null) continue;
                    for (MenuResponse.NhomMon.Mon item : group.mon) {
                        if (item.id != mon.id) continue;
                        vm.assignmentVisibleInMenu = true;
                        if (item.nhomTuyChon != null) for (MenuResponse.NhomTuyChon option : item.nhomTuyChon) {
                            vm.selectedNhomTuyChonIds.add(option.id);
                        }
                        if (item.topping != null) for (MenuResponse.Topping topping : item.topping) {
                            vm.selectedToppingIds.add(topping.id);
                        }
                    }
                }
                hienDialogGanMon();
            }
            @Override public void onFailure(Call<MenuResponse> call, Throwable error) {
                assignmentRead = null;
                thongBao(ApiErrors.tuNgoaiLe(error).message);
            }
        });
    }

    private void hienDialogGanMon() {
        View v = LayoutInflater.from(requireContext()).inflate(R.layout.dialog_gan_mon, null);
        TextView tvMonTen = v.findViewById(R.id.tv_mon_ten);
        LinearLayout llNhom = v.findViewById(R.id.ll_nhom_tuy_chon);
        LinearLayout llTopping = v.findViewById(R.id.ll_topping);

        tvMonTen.setText("Món: " + vm.ganMonTen + (vm.assignmentVisibleInMenu
                ? "\nDấu chọn chỉ gợi ý theo thực đơn công khai. Có thể còn liên kết ẩn hoặc ngừng dùng."
                : "\nKhông đọc được liên kết của món từ thực đơn công khai. Các ô chưa chọn không thể hiện dữ liệu đã lưu."));

        CheckBox replaceOptions = new CheckBox(requireContext());
        replaceOptions.setText("Tôi muốn thay toàn bộ liên kết nhóm tùy chọn");
        llNhom.addView(replaceOptions);
        CheckBox replaceToppings = new CheckBox(requireContext());
        replaceToppings.setText("Tôi muốn thay toàn bộ liên kết topping");
        llTopping.addView(replaceToppings);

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
            cb.setText(t.ten + " (+" + t.gia + "đ)" + (t.dangDung ? "" : " · Ngừng dùng"));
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
                .setPositiveButton("Lưu tùy chọn", null)
                .setNeutralButton("Lưu topping", null)
                .setNegativeButton(R.string.huy, (d, w) -> vm.resetForm())
                .create();
        dlg.setOnCancelListener(d -> vm.resetForm());
        activeDialog = dlg;
        dlg.show();

        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(btn -> {
            if (vm.editingId == null || !confirmReplacement(replaceOptions)) return;
            AdminUi.confirm(requireContext(), "Thay toàn bộ tùy chọn?",
                    replacementMessage(vm.selectedNhomTuyChonIds.size()), "Lưu tùy chọn", false,
                    () -> guiForm(ApiClient.service().monGanTuyChon(vm.editingId,
                            new MenuModels.GanTuyChonRequest(new ArrayList<>(vm.selectedNhomTuyChonIds))),
                            "Đã lưu nhóm tùy chọn", dlg));
        });
        dlg.getButton(AlertDialog.BUTTON_NEUTRAL).setOnClickListener(btn -> {
            if (vm.editingId == null || !confirmReplacement(replaceToppings)) return;
            AdminUi.confirm(requireContext(), "Thay toàn bộ topping?",
                    replacementMessage(vm.selectedToppingIds.size()), "Lưu topping", false,
                    () -> guiForm(ApiClient.service().monGanTopping(vm.editingId,
                            new MenuModels.GanToppingRequest(new ArrayList<>(vm.selectedToppingIds))),
                            "Đã lưu topping", dlg));
        });
    }

    private boolean confirmReplacement(CheckBox consent) {
        if (consent.isChecked()) return true;
        thongBao("Hãy chọn xác nhận thay toàn bộ trước khi lưu.");
        return false;
    }

    private String replacementMessage(int count) {
        String replacement = count == 0 ? "Danh sách thay thế đang rỗng."
                : "Chỉ " + count + " liên kết đã chọn sẽ được giữ.";
        return replacement + " Thao tác sẽ xóa mọi liên kết không chọn, kể cả liên kết ẩn hoặc ngừng dùng.";
    }

    // ==================== XOA CO XAC NHAN & XU LY 409 ====================

    private void xacNhanXoaMon(MenuModels.MonItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle("Xác nhận xoá món")
                .setMessage("Bạn có chắc muốn xoá \"" + item.ten + "\"?")
                .setPositiveButton("Xoá", (d, w) -> send(ApiClient.service().monDelete(item.id), new DeleteCallback("Đã xoá món \"" + item.ten + "\"")))
                .setNegativeButton(R.string.huy, null)
                .show();
    }

    private void xacNhanXoaNhomMon(MenuModels.NhomMonItem item) {
        new AlertDialog.Builder(requireContext())
                .setTitle("Xác nhận xoá nhóm món")
                .setMessage("Bạn có chắc muốn xoá nhóm \"" + item.ten + "\"?")
                .setPositiveButton("Xoá", (d, w) -> send(ApiClient.service().nhomMonDelete(item.id), new DeleteCallback("Đã xoá nhóm \"" + item.ten + "\"")))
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
            if (isAdded()) thongBao(ApiErrors.tuNgoaiLe(t).message);
        }
    }

    private <T> void send(Call<T> call, Callback<T> callback) {
        View view = getView();
        if (!isAdded() || view == null || !TokenStore.getInstance().isCurrent(sessionGeneration)
                || !Net.isForBranch(vm.chiNhanhId)) return;
        calls.add(call);
        call.enqueue(new Callback<T>() {
            @Override public void onResponse(Call<T> c, Response<T> response) {
                calls.remove(c);
                if (current(c)) callback.onResponse(c, response);
            }
            @Override public void onFailure(Call<T> c, Throwable failure) {
                calls.remove(c);
                if (current(c)) callback.onFailure(c, failure);
            }
            private boolean current(Call<T> c) {
                return !c.isCanceled() && isAdded() && view != null && view == getView()
                        && TokenStore.getInstance().isCurrent(sessionGeneration) && Net.isForBranch(vm.chiNhanhId);
            }
        });
    }

    private <T> void guiForm(Call<T> call, String message, AlertDialog dlg) {
        if (vm.formNeedsReadback || !dlg.isShowing() || !Net.isForBranch(vm.chiNhanhId)) return;
        vm.formNeedsReadback = true;
        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
        dlg.setCancelable(false);
        dlg.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(false);
        if (dlg.getButton(AlertDialog.BUTTON_NEUTRAL) != null) dlg.getButton(AlertDialog.BUTTON_NEUTRAL).setEnabled(false);
        send(call, new CrudCallback<>(message, dlg));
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
            if (res.code() >= 500) {
                blockFormForReadback(dlg);
                return;
            }
            vm.formNeedsReadback = false;
            dlg.setCancelable(true);
            dlg.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true);
            dlg.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(true);
            if (dlg.getButton(AlertDialog.BUTTON_NEUTRAL) != null) dlg.getButton(AlertDialog.BUTTON_NEUTRAL).setEnabled(true);
            if (res.isSuccessful()) {
                capNhatGiaDaLuu(res.body());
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
            blockFormForReadback(dlg);
        }
    }

    private void capNhatGiaDaLuu(Object response) {
        if (response instanceof MenuModels.MonItem) {
            MenuModels.MonItem mon = (MenuModels.MonItem) response;
            if (mon.giaChiNhanh == null) return;
            ganGiaHienTai(mon, mon.giaChiNhanh);
            vm.monList.add(mon);
        } else if (response instanceof MenuModels.GiaChiNhanhResponse) {
            MenuModels.GiaChiNhanhResponse result = (MenuModels.GiaChiNhanhResponse) response;
            if (result.giaChiNhanh == null) return;
            for (MenuModels.MonItem mon : vm.monList) {
                if (mon.id == result.monId) {
                    ganGiaHienTai(mon, result.giaChiNhanh);
                    break;
                }
            }
        }
    }

    private void ganGiaHienTai(MenuModels.MonItem mon, List<MenuModels.MonChiNhanhItem> bangGia) {
        for (MenuModels.MonChiNhanhItem price : bangGia) {
            if (Integer.valueOf(price.chiNhanhId).equals(vm.chiNhanhId)) {
                mon.chiNhanhId = price.chiNhanhId;
                mon.giaCoBan = price.giaCoBan;
                mon.hetHang = price.hetHang;
                return;
            }
        }
    }

    private void blockFormForReadback(AlertDialog dlg) {
        dlg.setCancelable(true);
        dlg.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
        dlg.getButton(AlertDialog.BUTTON_NEGATIVE).setEnabled(true);
        Button otherSave = dlg.getButton(AlertDialog.BUTTON_NEUTRAL);
        if (otherSave != null) otherSave.setEnabled(false);
        dlg.setOnDismissListener(d -> {
            if (getView() != null && isAdded()) {
                vm.resetForm();
                goiDuLieu();
            }
        });
        thongBao("Yêu cầu trước có thể đã đến máy chủ. Đóng biểu mẫu để tải lại trước khi thao tác.");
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
        return ApiErrors.tuPhanHoi(res).message;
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
