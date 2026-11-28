package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

public class DoanhThuResponse {
    @SerializedName("ngay") public String ngay;
    @SerializedName("so_don") public int soDon;
    @SerializedName("doanh_thu") public int doanhThu;
    @SerializedName("gia_tri_tb") public int giaTriTb;
}
