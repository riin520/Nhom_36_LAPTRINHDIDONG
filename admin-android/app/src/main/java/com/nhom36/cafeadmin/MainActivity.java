package com.nhom36.cafeadmin;

import android.content.DialogInterface;
import android.content.Intent;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.MenuItem;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ProgressBar;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.drawerlayout.widget.DrawerLayout;
import androidx.fragment.app.Fragment;
import androidx.fragment.app.FragmentManager;
import androidx.fragment.app.FragmentTransaction;
import com.nhom36.cafeadmin.api.ApiClient;
import com.nhom36.cafeadmin.api.ApiService;
import com.nhom36.cafeadmin.api.DangNhapRequest;
import com.nhom36.cafeadmin.api.DangNhapResponse;
import com.nhom36.cafeadmin.api.HealthResponse;
import com.nhom36.cafeadmin.ui.BanQrFragment;
import com.nhom36.cafeadmin.ui.MenuFragment;
import com.nhom36.cafeadmin.ui.OrderFragment;
import com.nhom36.cafeadmin.ui.ReportFragment;
import com.nhom36.cafeadmin.ui.ShiftFragment;
import com.nhom36.cafeadmin.ui.baocao.BaoCaoFragment;
import com.nhom36.cafeadmin.ui.khuyenmai.KhuyenMaiFragment;
import com.nhom36.cafeadmin.ui.nhanvien.NhanVienFragment;
import com.google.android.material.navigation.NavigationView;
import retrofit2.Call;
import retrofit2.Callback;
import retrofit2.Response;

/**
 * Khung di?u hanh: NavigationView + menu co dinh cho role.
 */
public class MainActivity extends AppCompatActivity {

    private DrawerLayout drawerLayout;
    private NavigationView navView;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        App.getInstance().setContext(this);

        drawerLayout = findViewById(R.id.drawer_layout);
        navView = findViewById(R.id.nav_view);

        androidx.appcompat.widget.Toolbar toolbar = findViewById(R.id.toolbar);
        setSupportActionBar(toolbar);

        // Nút ☰ trên thanh tiêu đề để mở lại menu sau khi đã đóng.
        androidx.appcompat.app.ActionBarDrawerToggle nutMenu =
                new androidx.appcompat.app.ActionBarDrawerToggle(
                        this, drawerLayout, toolbar, R.string.mo_menu, R.string.dong_menu);
        drawerLayout.addDrawerListener(nutMenu);
        nutMenu.syncState();

        // Kiểm tra phiên trước khi dựng menu: token sửa/hết hạn phải quay về đăng nhập.
        if (!TokenStore.getInstance().hasValidToken()) {
            TokenStore.getInstance().clear();
            startLogin();
            return;
        }

        setupToolbar();
        setupAuth();
        setupMenu();
        setupNav();
        capNhatHeader();
        if (savedInstanceState == null) showFragment(new MenuFragment());
        drawerLayout.openDrawer(androidx.core.view.GravityCompat.START);
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Token có thể hết hạn trong lúc app ở background.
        if (!TokenStore.getInstance().hasValidToken() && !isFinishing()) {
            TokenStore.getInstance().clear();
            startLogin();
        }
    }

    private void setupAuth() {
        // Callback 401 đến từ OkHttp thread, phải chuyển về UI thread trước khi điều hướng.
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
            tv.setText(ten + "\n" + vaiTro);
        }
    }

    private void setupToolbar() {
        String role = TokenStore.getInstance().getVaiTro();
        setTitle(R.string.app_name);
        Log.d("MainActivity", "open app: role=" + role);
    }

    private void setupMenu() {
        String role = TokenStore.getInstance().getVaiTro();
        boolean isChuChuoi = "CHU_CHUOI".equals(role);
        android.view.Menu m = navView.getMenu();

        m.findItem(R.id.nav_menu).setVisible(true);
        m.findItem(R.id.nav_orders).setVisible(true);
        m.findItem(R.id.nav_ban_qr).setVisible(true);
        m.findItem(R.id.nav_shift).setVisible(true);
        m.findItem(R.id.nav_report).setVisible(true);

        // CHU_CHUOI thay them; QUAN_LY chi thay them theo spec (chua kich hoat tro get).
        m.findItem(R.id.nav_vouchers).setVisible(isChuChuoi);
        m.findItem(R.id.nav_staff).setVisible(isChuChuoi);
        m.findItem(R.id.nav_select_branch).setVisible(isChuChuoi);
        m.findItem(R.id.nav_logout).setVisible(true);
    }

    private void setupNav() {
        navView.setNavigationItemSelectedListener((MenuItem item) -> {
            Integer cnId = chanhId();
            int id = item.getItemId();
            Fragment f = null;
            if (id == R.id.nav_menu) f = MenuFragment.newInstance(cnId);
            else if (id == R.id.nav_orders) f = OrderFragment.newInstance(cnId);
            else if (id == R.id.nav_ban_qr) f = BanQrFragment.newInstance(cnId);
            else if (id == R.id.nav_shift) f = ShiftFragment.newInstance(cnId);
            else if (id == R.id.nav_report) f = BaoCaoFragment.newInstance();
            else if (id == R.id.nav_vouchers) f = KhuyenMaiFragment.newInstance();
            else if (id == R.id.nav_staff) f = NhanVienFragment.newInstance();
            else if (id == R.id.nav_select_branch) {
                chonChiNhanhDialog();
                return true;
            } else if (id == R.id.nav_logout) {
                drawerLayout.closeDrawer(androidx.core.view.GravityCompat.START);
                xacNhanDangXuat();
                return true;
            } else {
                return false;
            }
            if (f != null) showFragment(f);
            drawerLayout.closeDrawer(androidx.core.view.GravityCompat.START);
            return true;
        });

        ApiClient.service().health().enqueue(new Callback<HealthResponse>() {
            @Override public void onResponse(@NonNull Call<HealthResponse> c, @NonNull Response<HealthResponse> r) {
                if (r.isSuccessful() && r.body() != null) Log.d("MainActivity", "health ok: " + r.body().status + "/db=" + r.body().db);
            }
            @Override public void onFailure(@NonNull Call<HealthResponse> c, @NonNull Throwable t) {
                Toast.makeText(MainActivity.this, getString(R.string.tip), Toast.LENGTH_LONG).show();
            }
        });
    }

    private Integer chanhId() {
        if ("CHU_CHUOI".equals(TokenStore.getInstance().getVaiTro())) {
            Integer c = TokenStore.getInstance().getSelectedChiNhanh();
            if (c != null) return c;
        }
        return TokenStore.getInstance().getChiNhanhId();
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
                    Toast.makeText(this, R.string.dang_xuat, Toast.LENGTH_SHORT).show();
                    startLogin();
                })
                .show();
    }

    private void showFragment(Fragment f) {
        FragmentManager fm = getSupportFragmentManager();
        for (Fragment frag : fm.getFragments()) fm.beginTransaction().remove(frag).commitNow();
        fm.beginTransaction().add(R.id.fragment_container, f).commitAllowingStateLoss();
    }

    private void chonChiNhanhDialog() {
        View dv = getLayoutInflater().inflate(R.layout.dialog_branch, null);
        Spinner sp = dv.findViewById(R.id.sp_branch);
        android.content.res.Resources res = getResources();
        sp.setAdapter(new android.widget.ArrayAdapter<>(this,
                android.R.layout.simple_spinner_item,
                res.getStringArray(R.array.branch_names)));
        sp.setOnItemSelectedListener(new android.widget.AdapterView.OnItemSelectedListener() {
            @Override public void onItemSelected(android.widget.AdapterView<?> p, View v, int pos, long id) {
                int[] branchIds = res.getIntArray(R.array.branch_ids);
                int branch = branchIds[Math.min(pos, branchIds.length - 1)];
                TokenStore.getInstance().saveSelectedChiNhanh(branch);
                Log.d("MainActivity", "chon chi nhanh=" + branch);
            }
            @Override public void onNothingSelected(android.widget.AdapterView<?> p) { }
        });
        new AlertDialog.Builder(this)
                .setTitle(R.string.menu_chon_chi_nhanh)
                .setView(dv)
                .setPositiveButton(R.string.chon, (dlg, id2) -> showFragment(MenuFragment.newInstance(chanhId())))
                .show();
    }
}
