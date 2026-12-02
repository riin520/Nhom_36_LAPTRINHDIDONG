package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

public class DangNhapResponse {
    @SerializedName("token") public String token;
    @SerializedName("vai_tro") public String vai_tro;
    @SerializedName("chi_nhanh_id") public Integer chi_nhanh_id;
    @SerializedName("ho_ten") public String ho_ten;
}
