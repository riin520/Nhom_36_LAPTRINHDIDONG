package com.nhom36.cafeadmin;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.MenuItem;
import android.view.View;
import android.widget.TextView;
import android.widget.Toast;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.GravityCompat;
import androidx.drawerlayout.widget.DrawerLayout;
import androidx.fragment.app.Fragment;
import androidx.fragment.app.FragmentManager;
import com.nhom36.cafeadmin.api.AdminModels;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.ui.BanQrFragment;
import com.nhom36.cafeadmin.ui.ChiNhanhFragment;
import com.nhom36.cafeadmin.ui.HetHangFragment;
import com.nhom36.cafeadmin.ui.MenuFragment;
import com.nhom36.cafeadmin.ui.OrderFragment;
import com.nhom36.cafeadmin.ui.ShiftFragment;
import com.nhom36.cafeadmin.ui.TongQuanFragment;
import com.nhom36.cafeadmin.ui.baocao.BaoCaoFragment;
import com.nhom36.cafeadmin.ui.common.BranchRepo;
import com.nhom36.cafeadmin.ui.common.DoiMatKhauDialog;
import com.nhom36.cafeadmin.ui.khuyenmai.KhuyenMaiFragment;
import com.nhom36.cafeadmin.ui.nhanvien.NhanVienFragment;
import com.google.android.material.navigation.NavigationView;
import java.util.List;
import java.util.Objects;
import java.util.function.LongConsumer;
import retrofit2.Call;

/**
 * Khung dieu huong: NavigationView + menu theo vai tro. Man hinh mac dinh la Don hang.
 * Thanh tieu de hien ten man hinh, tieu de phu la chi nhanh dang thao tac.
 */
public class MainActivity extends AppCompatActivity {

    private static final String KEY_NAV = "nav_hien_tai";

    private DrawerLayout drawerLayout;
    private NavigationView navView;
    private int navHienTai = R.id.nav_orders;
    private long generation;
    private boolean branchReady;
    private boolean hasScreen;
    private Call<?> branchRequest;
    private final Handler authHandler = new Handler(Looper.getMainLooper());
    private final Runnable expiryCheck = this::scheduleExpiry;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        App.getInstance().setContext(getApplicationContext());

        drawerLayout = findViewById(R.id.drawer_layout);
        navView = findViewById(R.id.nav_view);

        androidx.appcompat.widget.Toolbar toolbar = findViewById(R.id.toolbar);
        setSupportActionBar(toolbar);

        // Nut menu tren thanh tieu de de mo lai menu sau khi da dong.
        androidx.appcompat.app.ActionBarDrawerToggle nutMenu =
                new androidx.appcompat.app.ActionBarDrawerToggle(
                        this, drawerLayout, toolbar, R.string.mo_menu, R.string.dong_menu);
        drawerLayout.addDrawerListener(nutMenu);
        nutMenu.syncState();

        // Kiem tra phien truoc khi dung menu: token sai/het han phai quay ve dang nhap.
        if (!phienHopLe()) {
            TokenStore.getInstance().clear();
            startLogin();
            return;
        }

        generation = TokenStore.getInstance().session().generation;
        ApiClient.setOnUnauthorized(onUnauthorized);
        setupMenu();
        setupNav();
        capNhatHeader();

        if (savedInstanceState != null) {
            navHienTai = savedInstanceState.getInt(KEY_NAV, R.id.nav_orders);
            hasScreen = getSupportFragmentManager().findFragmentById(R.id.fragment_container) != null;
        }
        navView.setCheckedItem(navHienTai);
        capNhatTieuDe();
        taiPhamVi();
    }

    private boolean phienHopLe() {
        TokenStore store = TokenStore.getInstance();
        return store.hasValidToken() && TokenStore.isAdminRole(store.getVaiTro());
    }

    private boolean manHinhConHieuLuc() {
        return !isFinishing() && !isDestroyed() && TokenStore.getInstance().isCurrent(generation);
    }

    public void lamMoiThongTinChiNhanh() {
        if (!manHinhConHieuLuc()) return;
        if (branchRequest != null) branchRequest.cancel();
        branchRequest = null;
        BranchRepo.clear();
        taiPhamVi();
    }

    public void taiPhamVi() {
        if (!manHinhConHieuLuc() || branchRequest != null) return;
        branchRequest = BranchRepo.refresh((list, err) -> {
            branchRequest = null;
            if (!manHinhConHieuLuc() || getSupportFragmentManager().isStateSaved()) return;
            if (err != null) {
                if (!hasScreen) new AlertDialog.Builder(this).setMessage(err.message)
                        .setPositiveButton("Thử lại", (dlg, which) -> taiPhamVi())
                        .setNegativeButton(R.string.huy, null).show();
                return;
            }
            Integer before = chanhId();
            if (laChuChuoi()) {
                if (before != null && list.stream().noneMatch(branch -> branch.id == before)) {
                    TokenStore.getInstance().saveSelectedChiNhanh(null);
                }
            } else {
                TokenStore.getInstance().updateManagerBranch(generation, list.size() == 1 ? list.get(0).id : null);
            }
            branchReady = true;
            capNhatTieuDe();
            if (!hasScreen || !Objects.equals(before, chanhId())) {
                if (canChiNhanh(navHienTai) && chanhId() == null) {
                    if (laChuChuoi()) hienChonChiNhanh(list, () -> moManHinh(navHienTai));
                    else {
                        Fragment current = getSupportFragmentManager().findFragmentById(R.id.fragment_container);
                        if (current != null) getSupportFragmentManager().beginTransaction().remove(current).commit();
                        hasScreen = false;
                        Toast.makeText(this, "Chưa xác định được chi nhánh được phân công.", Toast.LENGTH_LONG).show();
                    }
                } else moManHinh(navHienTai);
            }
        });
    }

    @Override
    protected void onSaveInstanceState(@NonNull Bundle out) {
        super.onSaveInstanceState(out);
        out.putInt(KEY_NAV, navHienTai);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Token co the het han trong luc app o background.
        scheduleExpiry();
        if (!branchReady && manHinhConHieuLuc()) taiPhamVi();
    }

    private void scheduleExpiry() {
        authHandler.removeCallbacks(expiryCheck);
        if (isFinishing() || isDestroyed()) return;
        TokenStore store = TokenStore.getInstance();
        if (!store.isCurrent(generation) || !phienHopLe()) {
            if (store.isCurrent(generation)) store.clear();
            startLogin();
            return;
        }
        Long expires = TokenStore.getExp(store.getToken());
        long wait = expires == null ? 1 : Math.max(1,
                Math.min(43_200, expires - System.currentTimeMillis() / 1000L));
        authHandler.postDelayed(expiryCheck, wait * 1000L);
    }

    @Override protected void onPause() {
        authHandler.removeCallbacks(expiryCheck);
        super.onPause();
    }

    @Override protected void onRestart() {
        super.onRestart();
        if (manHinhConHieuLuc() && phienHopLe()) taiPhamVi();
    }

    @Override protected void onDestroy() {
        if (branchRequest != null) branchRequest.cancel();
        ApiClient.clearOnUnauthorized(onUnauthorized);
        super.onDestroy();
    }

    private final LongConsumer onUnauthorized = ended -> runOnUiThread(() -> {
        if (!isFinishing() && !isDestroyed() && ended == generation + 1
                && TokenStore.getInstance().isCurrent(ended)) startLogin();
    });


    private void capNhatHeader() {
        View header = navView.getHeaderView(0);
        TextView tv = header.findViewById(R.id.tv_account);
        if (tv != null) {
            String ten = TokenStore.getInstance().getHoTen();
            String vaiTro = TokenStore.getInstance().getVaiTro();
            if (ten.isEmpty()) ten = getString(R.string.ten_app);
            tv.setText(ten + "\n" + ("CHU_CHUOI".equals(vaiTro) ? "Chủ chuỗi" : "Quản lý"));
        }
    }

    private boolean laChuChuoi() {
        return "CHU_CHUOI".equals(TokenStore.getInstance().getVaiTro());
    }

    private boolean laQuanLy() {
        return "QUAN_LY".equals(TokenStore.getInstance().getVaiTro());
    }

    private void setupMenu() {
        boolean isChuChuoi = laChuChuoi();
        android.view.Menu m = navView.getMenu();
        // Khuyen mai chi chu chuoi tao/sua; nhan vien & chon chi nhanh chi chu chuoi.
        m.findItem(R.id.nav_vouchers).setVisible(isChuChuoi || laQuanLy());
        m.findItem(R.id.nav_staff).setVisible(isChuChuoi);
        m.findItem(R.id.nav_select_branch).setVisible(isChuChuoi);
    }

    private void setupNav() {
        navView.setNavigationItemSelectedListener((MenuItem item) -> {
            int id = item.getItemId();
            if (id == R.id.nav_select_branch) {
                chonChiNhanhDialog(() -> moManHinh(navHienTai));
                drawerLayout.closeDrawer(GravityCompat.START);
                return true;
            }
            if (id == R.id.nav_doi_mat_khau) {
                drawerLayout.closeDrawer(GravityCompat.START);
                if (manHinhConHieuLuc()) DoiMatKhauDialog.show(this);
                return true;
            }
            if (id == R.id.nav_logout) {
                drawerLayout.closeDrawer(GravityCompat.START);
                xacNhanDangXuat();
                return true;
            }
            drawerLayout.closeDrawer(GravityCompat.START);
            if (canChiNhanh(id) && (!branchReady || (!laChuChuoi() && chanhId() == null))) {
                navHienTai = id;
                taiPhamVi();
                return false;
            }
            // Cac man hinh theo chi nhanh: chu chuoi chua chon chi nhanh thi hoi truoc.
            if (laChuChuoi() && chanhId() == null && canChiNhanh(id)) {
                final int dich = id;
                chonChiNhanhDialog(() -> moManHinh(dich));
                return false;
            }
            return moManHinh(id);
        });


    }

    private boolean canChiNhanh(int id) {
        return id == R.id.nav_menu || id == R.id.nav_het_hang || id == R.id.nav_orders
                || id == R.id.nav_ban_qr || id == R.id.nav_shift
                || (id == R.id.nav_tong_quan && !laChuChuoi());
    }

    /** Chi nhanh dang thao tac: QUAN_LY = chi nhanh cua minh, CHU_CHUOI = chi nhanh da chon (co the null). */
    private Integer chanhId() {
        if (laChuChuoi()) return TokenStore.getInstance().getSelectedChiNhanh();
        return TokenStore.getInstance().getChiNhanhId();
    }

    /** Mo man hinh theo muc menu; tra ve false neu id khong biet. */
    private boolean moManHinh(int id) {
        Integer cn = chanhId();
        Fragment f;
        if (!manHinhConHieuLuc() || getSupportFragmentManager().isStateSaved()
                || (canChiNhanh(id) && cn == null)) return false;
        if (id == R.id.nav_staff && !laChuChuoi()) return false;
        if (id == R.id.nav_vouchers && !laChuChuoi() && !laQuanLy()) return false;
        if (id == R.id.nav_tong_quan) f = TongQuanFragment.newInstance(cn);
        else if (id == R.id.nav_menu) f = MenuFragment.newInstance(cn);
        else if (id == R.id.nav_het_hang) f = HetHangFragment.newInstance(cn);
        else if (id == R.id.nav_orders) f = OrderFragment.newInstance(cn);
        else if (id == R.id.nav_ban_qr) f = BanQrFragment.newInstance(cn);
        else if (id == R.id.nav_shift) f = ShiftFragment.newInstance(cn);
        else if (id == R.id.nav_report) f = BaoCaoFragment.newInstance();
        else if (id == R.id.nav_vouchers) f = KhuyenMaiFragment.newInstance();
        else if (id == R.id.nav_staff) f = NhanVienFragment.newInstance();
        else if (id == R.id.nav_branches) f = ChiNhanhFragment.newInstance();
        else return false;
        navHienTai = id;
        navView.setCheckedItem(id);
        showFragment(f);
        hasScreen = true;
        capNhatTieuDe();
        return true;
    }

    private String tenManHinh() {
        if (navHienTai == R.id.nav_tong_quan) return getString(R.string.menu_tong_quan);
        if (navHienTai == R.id.nav_menu) return getString(R.string.menu_thuc_don);
        if (navHienTai == R.id.nav_het_hang) return getString(R.string.menu_het_hang);
        if (navHienTai == R.id.nav_orders) return getString(R.string.menu_orders);
        if (navHienTai == R.id.nav_ban_qr) return getString(R.string.menu_ban_qr);
        if (navHienTai == R.id.nav_shift) return getString(R.string.menu_ca_lam);
        if (navHienTai == R.id.nav_report) return getString(R.string.menu_bao_cao);
        if (navHienTai == R.id.nav_vouchers) return getString(R.string.menu_vouchers);
        if (navHienTai == R.id.nav_staff) return getString(R.string.menu_nhanvien);
        if (navHienTai == R.id.nav_branches) return getString(R.string.menu_chi_nhanh);
        return getString(R.string.app_name);
    }

    private void capNhatTieuDe() {
        if (getSupportActionBar() == null) return;
        getSupportActionBar().setTitle(tenManHinh());
        Integer cn = chanhId();
        String phu;
        if (cn != null) phu = BranchRepo.ten(cn);
        else phu = laChuChuoi() ? "Chưa chọn chi nhánh" : null;
        // Tổng quan của chủ chuỗi hiển thị phạm vi ở đầu màn hình.
        if (navHienTai == R.id.nav_staff
                || navHienTai == R.id.nav_branches || (navHienTai == R.id.nav_tong_quan && laChuChuoi())) phu = null;
        if (navHienTai == R.id.nav_vouchers) {
            phu = laChuChuoi() ? "Tất cả chi nhánh" : "Chỉ xem · Theo chi nhánh được phân công";
        }
        getSupportActionBar().setSubtitle(phu);
    }

    private void startLogin() {
        if (isFinishing()) return;
        Log.d("MainActivity", "startLogin (no token, token het han hoac 401)");
        Intent intent = new Intent(MainActivity.this, LoginActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        startActivity(intent);
        finish();
    }

    private void xacNhanDangXuat() {
        new AlertDialog.Builder(this)
                .setTitle(R.string.dang_xuat)
                .setMessage(R.string.xac_nhan_dang_xuat)
                .setNegativeButton(R.string.huy, null)
                .setPositiveButton(R.string.dang_xuat, (dlg, which) -> {
                    TokenStore.getInstance().clear();
                    BranchRepo.clear();
                    Toast.makeText(this, R.string.dang_xuat, Toast.LENGTH_SHORT).show();
                    startLogin();
                })
                .show();
    }

    private void showFragment(Fragment f) {
        FragmentManager fm = getSupportFragmentManager();
        androidx.fragment.app.FragmentTransaction tx = fm.beginTransaction();
        for (Fragment frag : fm.getFragments()) tx.remove(frag);
        tx.add(R.id.fragment_container, f);
        tx.commit();
    }

    /** Hop chon chi nhanh (chu chuoi). Lay danh sach that tu server, dung scope tu server. */
    private void chonChiNhanhDialog(final Runnable sauKhiChon) {
        BranchRepo.ensure((list, err) -> runOnUiThread(() -> {
            if (!manHinhConHieuLuc()) return;
            hienChonChiNhanh(list, sauKhiChon);
        }));
    }

    private void hienChonChiNhanh(@Nullable List<AdminModels.ChiNhanh> list, final Runnable sauKhiChon) {
        final String[] ten;
        final int[] ids;
        if (list != null && !list.isEmpty()) {
            ten = new String[list.size()];
            ids = new int[list.size()];
            for (int i = 0; i < list.size(); i++) {
                ten[i] = list.get(i).ten + (list.get(i).dangHoatDong ? "" : " (tạm ngưng)");
                ids[i] = list.get(i).id;
            }
        } else {
            Toast.makeText(this, "Không tải được chi nhánh. Vui lòng thử lại.", Toast.LENGTH_SHORT).show();
            return;
        }
        Integer dangChon = TokenStore.getInstance().getSelectedChiNhanh();
        int vitri = -1;
        for (int i = 0; i < ids.length; i++) if (dangChon != null && ids[i] == dangChon) vitri = i;
        new AlertDialog.Builder(this)
                .setTitle(R.string.menu_chon_chi_nhanh)
                .setSingleChoiceItems(ten, vitri, (dlg, which) -> {
                    if (!manHinhConHieuLuc() || getSupportFragmentManager().isStateSaved()) return;
                    TokenStore.getInstance().saveSelectedChiNhanh(ids[which]);
                    dlg.dismiss();
                    capNhatTieuDe();
                    if (sauKhiChon != null) sauKhiChon.run();
                })
                .setNegativeButton(R.string.huy, null)
                .show();
    }
}
