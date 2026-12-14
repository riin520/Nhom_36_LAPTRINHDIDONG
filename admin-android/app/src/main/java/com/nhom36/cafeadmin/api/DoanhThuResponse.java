package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

/**
 * Mot dong cua GET /api/bao-cao/doanh-thu.
 * theo=ngay co truong ngay, theo=tuan co truong tuan, theo=chi_nhanh co ten chi nhanh.
 */
public class DoanhThuResponse {
    @SerializedName("ngay") public String ngay;
    @SerializedName("tuan") public String tuan;
    @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
    @SerializedName("chi_nhanh_ten") public String chiNhanhTen;
    @SerializedName("so_don") public int soDon;
    @SerializedName("doanh_thu") public long doanhThu;
    @SerializedName("gia_tri_tb") public long giaTriTb;
}
