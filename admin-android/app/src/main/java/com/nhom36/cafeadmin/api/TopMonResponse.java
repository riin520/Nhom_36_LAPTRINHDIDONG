package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

/** Mot dong cua GET /api/bao-cao/top-mon. */
public class TopMonResponse {
    @SerializedName("mon_id") public int monId;
    @SerializedName("ten_mon") public String tenMon;
    @SerializedName("so_luong_ban") public int soLuongBan;
    @SerializedName("doanh_thu") public long doanhThu;
}
