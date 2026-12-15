package com.nhom36.cafeadmin;

import android.content.Intent;
import android.os.Bundle;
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
import com.nhom36.cafeadmin.api.HealthResponse;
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
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Khung dieu huong: NavigationView + menu theo vai tro. Man hinh mac dinh la Tong quan.
 * Thanh tieu de hien ten man hinh, tieu de phu la chi nhanh dang thao tac.
 */
public class MainActivity extends AppCompatActivity {

    private static final String KEY_NAV = "nav_hien_tai";

    private DrawerLayout drawerLayout;
    private NavigationView navView;
    private int navHienTai = R.id.nav_tong_quan;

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
        if (!TokenStore.getInstance().hasValidToken()) {
            TokenStore.getInstance().clear();
            startLogin();
            return;
        }

        setupAuth();
        setupMenu();
        setupNav();
        capNhatHeader();
        Log.d("MainActivity", "open app: role=" + TokenStore.getInstance().getVaiTro());

        // Lay danh sach chi nhanh de hien ten o tieu de phu va trong hop chon chi nhanh.
        BranchRepo.refresh((list, err) -> runOnUiThread(() -> {
            if (!isFinishing() && !isDestroyed()) capNhatTieuDe();
        }));

        if (savedInstanceState == null) {
            moManHinh(manHinhDau());
            drawerLayout.openDrawer(GravityCompat.START);
        } else {
            navHienTai = savedInstanceState.getInt(KEY_NAV, manHinhDau());
            if (laNhanVienQuay() && !manHinhQuayChoPhep(navHienTai)) navHienTai = R.id.nav_orders;
            navView.setCheckedItem(navHienTai);
            capNhatTieuDe();
        }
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
        if (!TokenStore.getInstance().hasValidToken() && !isFinishing()) {
            TokenStore.getInstance().clear();
            startLogin();
        }
    }

    private void setupAuth() {
        // Callback 401 den tu OkHttp thread, phai chuyen ve UI thread truoc khi dieu huong.
        ApiClient.setOnUnauthorized(() -> runOnUiThread(() -> {
            if (!isFinishing() && !isDestroyed()) startLogin();
        }));
    }

    private void capNhatHeader() {
        View header = navView.getHeaderView(0);
        TextView tv = header.findViewById(R.id.tv_account);
        if (tv != null) {
            String ten = TokenStore.getInstance().getHoTen();
            String vaiTro = TokenStore.getInstance().getVaiTro();
            if (ten.isEmpty()) ten = getString(R.string.ten_app);
            tv.setText(ten + "\n" + VaiTro.ten(vaiTro));
        }
    }

    private boolean laChuChuoi() {
        return "CHU_CHUOI".equals(TokenStore.getInstance().getVaiTro());
    }

    /** Phuc vu / Pha che chi thay man Don hang. */
    private boolean laNhanVienQuay() {
        return VaiTro.laNhanVienQuay(TokenStore.getInstance().getVaiTro());
    }

    /** Man hinh phuc vu / pha che duoc vao: Don hang va Bao het hang. */
    private static boolean manHinhQuayChoPhep(int id) {
        return id == R.id.nav_orders || id == R.id.nav_het_hang;
    }

    private int manHinhDau() {
        return laNhanVienQuay() ? R.id.nav_orders : R.id.nav_tong_quan;
    }

    private void setupMenu() {
        boolean isChuChuoi = laChuChuoi();
        android.view.Menu m = navView.getMenu();
        // Bao het hang chi cho phuc vu / pha che (quan ly, chu chuoi da co man Thuc don day du).
        m.findItem(R.id.nav_het_hang).setVisible(laNhanVienQuay());
        if (laNhanVienQuay()) {
            m.findItem(R.id.nav_tong_quan).setVisible(false);
            m.findItem(R.id.nav_menu).setVisible(false);
            m.findItem(R.id.nav_ban_qr).setVisible(false);
            m.findItem(R.id.nav_shift).setVisible(false);
            m.findItem(R.id.nav_report).setVisible(false);
        }
        // Khuyen mai chi chu chuoi tao/sua; nhan vien & chon chi nhanh chi chu chuoi.
        m.findItem(R.id.nav_vouchers).setVisible(isChuChuoi);
        m.findItem(R.id.nav_staff).setVisible(isChuChuoi);
        m.findItem(R.id.nav_branches).setVisible(isChuChuoi);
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
                DoiMatKhauDialog.show(MainActivity.this);
                return false;
            }
            if (id == R.id.nav_logout) {
                drawerLayout.closeDrawer(GravityCompat.START);
                xacNhanDangXuat();
                return true;
            }
            drawerLayout.closeDrawer(GravityCompat.START);
            // Cac man hinh theo chi nhanh: chu chuoi chua chon chi nhanh thi hoi truoc.
            if (laChuChuoi() && chanhId() == null && canChiNhanh(id)) {
                final int dich = id;
                chonChiNhanhDialog(() -> moManHinh(dich));
                return false;
            }
            return moManHinh(id);
        });

        ApiClient.service().health().enqueue(new Callback<HealthResponse>() {
            @Override public void onResponse(@NonNull Call<HealthResponse> c, @NonNull Response<HealthResponse> r) {
                if (r.isSuccessful() && r.body() != null) {
                    Log.d("MainActivity", "health ok: " + r.body().status + "/db=" + r.body().db);
                }
            }
            @Override public void onFailure(@NonNull Call<HealthResponse> c, @NonNull Throwable t) {
                Toast.makeText(MainActivity.this, getString(R.string.tip), Toast.LENGTH_LONG).show();
            }
        });
    }

    private static boolean canChiNhanh(int id) {
        return id == R.id.nav_menu || id == R.id.nav_orders || id == R.id.nav_het_hang || id == R.id.nav_ban_qr || id == R.id.nav_shift;
    }

    /** Chi nhanh dang thao tac: nhan vien chi nhanh (QUAN_LY, PHUC_VU, PHA_CHE) = chi nhanh cua minh, CHU_CHUOI = chi nhanh da chon (co the null). */
    private Integer chanhId() {
        if (laChuChuoi()) return TokenStore.getInstance().getSelectedChiNhanh();
        return TokenStore.getInstance().getChiNhanhId();
    }

    /** Mo man hinh theo muc menu; tra ve false neu id khong biet. */
    private boolean moManHinh(int id) {
        // Phuc vu / Pha che chi duoc vao Don hang va Bao het hang (server cung chan cac API con lai).
        if (laNhanVienQuay() && !manHinhQuayChoPhep(id)) return false;
        Integer cn = chanhId();
        Fragment f;
        if (id == R.id.nav_tong_quan) f = TongQuanFragment.newInstance(cn);
        else if (id == R.id.nav_menu) f = MenuFragment.newInstance(cn);
        else if (id == R.id.nav_orders) f = OrderFragment.newInstance(cn);
        else if (id == R.id.nav_het_hang) f = HetHangFragment.newInstance(cn);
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
        capNhatTieuDe();
        return true;
    }

    private String tenManHinh() {
        if (navHienTai == R.id.nav_tong_quan) return getString(R.string.menu_tong_quan);
        if (navHienTai == R.id.nav_menu) return getString(R.string.menu_thuc_don);
        if (navHienTai == R.id.nav_orders) return getString(R.string.menu_orders);
        if (navHienTai == R.id.nav_het_hang) return getString(R.string.menu_het_hang);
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
        // Khuyen mai / nhan vien / tong quan chuoi la du lieu toan chuoi nen khong ghi chi nhanh.
        if (navHienTai == R.id.nav_vouchers || navHienTai == R.id.nav_staff || navHienTai == R.id.nav_branches) phu = null;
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
        tx.commitAllowingStateLoss();
    }

    /** Hop chon chi nhanh (chu chuoi). Lay danh sach that tu server, neu loi dung danh sach san trong arrays.xml. */
    private void chonChiNhanhDialog(final Runnable sauKhiChon) {
        BranchRepo.ensure((list, err) -> runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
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
            ten = getResources().getStringArray(R.array.branch_names);
            ids = getResources().getIntArray(R.array.branch_ids);
        }
        Integer dangChon = TokenStore.getInstance().getSelectedChiNhanh();
        int vitri = -1;
        for (int i = 0; i < ids.length; i++) if (dangChon != null && ids[i] == dangChon) vitri = i;
        new AlertDialog.Builder(this)
                .setTitle(R.string.menu_chon_chi_nhanh)
                .setSingleChoiceItems(ten, vitri, (dlg, which) -> {
                    TokenStore.getInstance().saveSelectedChiNhanh(ids[which]);
                    Log.d("MainActivity", "chon chi nhanh=" + ids[which]);
                    dlg.dismiss();
                    capNhatTieuDe();
                    if (sauKhiChon != null) sauKhiChon.run();
                })
                .setNegativeButton(R.string.huy, null)
                .show();
    }
}
