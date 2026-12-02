package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

public class BanResponse {
    @SerializedName("id") public int id;
    @SerializedName("chi_nhanh_id") public int chiNhanhId;
    @SerializedName("ten_ban") public String tenBan;
    @SerializedName("ma_qr") public String maQr;
    @SerializedName("dang_dung") public Boolean dangDung;
}
