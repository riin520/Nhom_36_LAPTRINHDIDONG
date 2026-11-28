package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;

public class MenuResponse {
    @SerializedName("chi_nhanh") public ChiNhanh chiNhanh;
    @SerializedName("nhom") public java.util.List<NhomMon> nhom = new java.util.ArrayList<>();

    public static class ChiNhanh {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
    }
    public static class NhomMon {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("mon") public java.util.List<Mon> mon = new java.util.ArrayList<>();
        public static class Mon {
            @SerializedName("id") public int id;
            @SerializedName("ten") public String ten;
            @SerializedName("gia") public Integer gia;
            @SerializedName("het_hang") public Boolean hetHang;
            @SerializedName("nhom_tuy_chon") public java.util.List<NhomTuyChon> nhomTuyChon = new java.util.ArrayList<>();
            @SerializedName("topping") public java.util.List<Topping> topping = new java.util.ArrayList<>();
        }
    }

    public static class NhomTuyChon {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
    }

    public static class Topping {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("gia") public long gia;
    }
}
