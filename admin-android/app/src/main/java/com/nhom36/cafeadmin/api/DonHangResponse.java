package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

public class DonHangResponse {
    @SerializedName("id") public int id;
    @SerializedName("ma_don") public String ma_don;
    @SerializedName("trang_thai") public String trang_thai;
    @SerializedName("thanh_tien") public int thanh_tien;
    @SerializedName("tao_luc") public String tao_luc;
}
