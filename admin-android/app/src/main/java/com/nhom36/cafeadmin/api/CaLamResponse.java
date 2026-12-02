package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;
import java.util.List;

public class CaLamResponse {
    @SerializedName("id") public int id;
    @SerializedName("chi_nhanh_id") public int chiNhanhId;
    @SerializedName("trang_thai") public String trangThai;
    @SerializedName("doanh_thu_ca") public Integer doanhThuCa;
    @SerializedName("tien_mat_ky_vong") public Integer tienMatKyVong;
    @SerializedName("tien_ck_thuc_te") public Integer tienCkThucTe;
    @SerializedName("tien_chenh_lech") public Integer tienChenhLech;
    @SerializedName("ma_don_chua_ket_thuc") public List<String> maDonChuaKetThuc;
}
