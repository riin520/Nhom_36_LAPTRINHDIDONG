package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.fragment.app.Fragment;
import com.nhom36.cafeadmin.Log;
import com.nhom36.cafeadmin.R;

/**
 * Base 3 trang thai (DANG_TAI / THANH_CONG / LOI có nút Thử lại).
 */
public abstract class BaseFragment extends Fragment {

    public enum TrangThai { DANG_TAI, THANH_CONG, LOI }

    protected TrangThai trangThai = TrangThai.DANG_TAI;
    protected String moTa = "";
    protected String loiText = "";
    protected boolean coButtonThuLai = false;
    private Runnable thuLai;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View root = inflater.inflate(R.layout.fragment_placeholder, container, false);
        onTrangThaiDoi(root);
        return root;
    }

    protected final void setTrangThai(TrangThai trangThai, String moTa, String loiText, boolean coButtonThuLai, Runnable thuLai) {
        this.trangThai = trangThai;
        this.moTa = moTa == null ? "" : moTa;
        this.loiText = loiText == null ? "" : loiText;
        this.coButtonThuLai = coButtonThuLai;
        this.thuLai = thuLai;
        if (isAdded()) onTrangThaiDoi(getView());
    }

    protected final void setTrangThai(TrangThai trangThai, String moTa, Runnable thuLai) {
        setTrangThai(trangThai, moTa, "", false, thuLai);
    }

    protected final void chayThuLai() {
        Log.d("BaseFragment", "thu-lai");
        if (thuLai != null) thuLai.run();
    }

    /**
     * Cap nhat 3 trang thai (DANG_TAI / THANH_CONG / LOI + nut Thu lai) cho layout fragment_placeholder.
     */
    protected final void capNhatPlaceholderTrangThai(View root, int titleRes) {
        if (root == null) return;
        android.widget.TextView title = root.findViewById(R.id.title);
        android.widget.TextView detail = root.findViewById(R.id.detail);
        android.view.View pb = root.findViewById(R.id.pb_loading);
        android.widget.Button btnRetry = root.findViewById(R.id.btn_retry);
        if (title != null) title.setText(titleRes);
        if (detail != null) {
            if (trangThai == TrangThai.THANH_CONG) detail.setText(moTa);
            else if (trangThai == TrangThai.LOI) detail.setText(loiText);
            else detail.setText("Đang tải...");
        }
        if (pb != null) pb.setVisibility(trangThai == TrangThai.DANG_TAI ? View.VISIBLE : View.GONE);
        if (btnRetry != null) {
            btnRetry.setVisibility(trangThai == TrangThai.LOI ? View.VISIBLE : View.GONE);
            btnRetry.setOnClickListener(v -> chayThuLai());
        }
    }

    protected abstract void onTrangThaiDoi(View root);

    protected abstract void goiDuLieu();
}
