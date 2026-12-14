package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

/** Mot dong cua GET /api/bao-cao/gio-cao-diem. */
public class GioCaoDiemResponse {
    @SerializedName("gio") public int gio;
    @SerializedName("so_don") public int soDon;
}
