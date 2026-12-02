package com.nhom36.cafeadmin.ui;

import android.os.Bundle;
import android.view.View;
import android.widget.TextView;
import androidx.annotation.NonNull;
import androidx.fragment.app.Fragment;

/**
 * 3 trang thai (đang tải / thành công / lỗi mạng có nút Thử lại).
 */
public class UiState {

    public enum TrangThai { DANG_TAI, THANH_CONG, LOI }

    public TrangThai trangThai = TrangThai.DANG_TAI;
    public String moTa = "";
    public String loiText = "";
    public boolean coButtonThuLai = false;

    public static UiState dangTai() { UiState s = new UiState(); s.trangThai = TrangThai.DANG_TAI; return s; }
    public static UiState thanhCong(String moTa) { UiState s = new UiState(); s.trangThai = TrangThai.THANH_CONG; s.moTa = moTa; return s; }
    public static UiState loi(String loiText, boolean coButtonThuLai) { UiState s = new UiState(); s.trangThai = TrangThai.LOI; s.loiText = loiText; s.coButtonThuLai = coButtonThuLai; return s; }

    public static UiState load() { return dangTai(); }
    public static UiState error() { return loi("Lỗi mạng", true); }
}
