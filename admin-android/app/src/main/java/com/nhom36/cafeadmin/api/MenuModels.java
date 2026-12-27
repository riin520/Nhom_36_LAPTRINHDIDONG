package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;
import java.util.ArrayList;
import java.util.List;

/**
 * Models cho quan ly nhom mon, mon, nhom tuy chon, tuy chon, topping.
 */
public final class MenuModels {

    private MenuModels() {}

    public static class NhomMonItem {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("thu_tu") public int thuTu;
        @SerializedName("dang_hien") public boolean dangHien;
    }

    public static class NhomMonRequest {
        @SerializedName("ten") public String ten;
        @SerializedName("thu_tu") public int thuTu;
        @SerializedName("dang_hien") public boolean dangHien;

        public NhomMonRequest(String ten, int thuTu, boolean dangHien) {
            this.ten = ten;
            this.thuTu = thuTu;
            this.dangHien = dangHien;
        }
    }

    public static class MonItem {
        @SerializedName("id") public int id;
        @SerializedName("nhom_mon_id") public int nhomMonId;
        @SerializedName("ten") public String ten;
        @SerializedName("mo_ta") public String moTa;
        @SerializedName("anh_url") public String anhUrl;
        @SerializedName("dang_ban") public boolean dangBan;
        @SerializedName("gia_co_ban") public Long giaCoBan;
        @SerializedName("het_hang") public Boolean hetHang;
        @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
        @SerializedName("gia_chi_nhanh") public List<MonChiNhanhItem> giaChiNhanh;
    }

    public static class MonRequest {
        @SerializedName("nhom_mon_id") public int nhomMonId;
        @SerializedName("ten") public String ten;
        @SerializedName("mo_ta") public String moTa;
        @SerializedName("anh_url") public String anhUrl;
        @SerializedName("dang_ban") public boolean dangBan;

        public MonRequest(int nhomMonId, String ten, String moTa, String anhUrl, boolean dangBan) {
            this.nhomMonId = nhomMonId;
            this.ten = ten;
            this.moTa = moTa;
            this.anhUrl = anhUrl;
            this.dangBan = dangBan;
        }
    }

    public static class MonChiNhanhRequest {
        @SerializedName("gia_co_ban") public long giaCoBan;
        public MonChiNhanhRequest(long giaCoBan) { this.giaCoBan = giaCoBan; }
    }

    public static class MonChiNhanhItem {
        @SerializedName("mon_id") public int monId;
        @SerializedName("chi_nhanh_id") public int chiNhanhId;
        @SerializedName("gia_co_ban") public long giaCoBan;
        @SerializedName("het_hang") public boolean hetHang;
    }

    public static class GiaChiNhanhResponse {
        @SerializedName("mon_id") public int monId;
        @SerializedName("gia_chi_nhanh") public List<MonChiNhanhItem> giaChiNhanh;
    }

    public static class HetHangRequest {
        @SerializedName("het_hang") public final boolean hetHang;

        public HetHangRequest(boolean hetHang) { this.hetHang = hetHang; }
    }

    public static class GanTuyChonRequest {
        @SerializedName("nhom_tuy_chon_id") public List<Integer> nhomTuyChonIds;

        public GanTuyChonRequest(List<Integer> ids) {
            this.nhomTuyChonIds = ids == null ? new ArrayList<>() : ids;
        }
    }

    public static class GanToppingRequest {
        @SerializedName("topping_id") public List<Integer> toppingIds;

        public GanToppingRequest(List<Integer> ids) {
            this.toppingIds = ids == null ? new ArrayList<>() : ids;
        }
    }

    public static class NhomTuyChonItem {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("bat_buoc") public boolean batBuoc;
        @SerializedName("chon_nhieu") public boolean chonNhieu;
        @SerializedName("thu_tu") public int thuTu;
    }

    public static class NhomTuyChonRequest {
        @SerializedName("ten") public String ten;
        @SerializedName("bat_buoc") public boolean batBuoc;
        @SerializedName("chon_nhieu") public boolean chonNhieu;
        @SerializedName("thu_tu") public int thuTu;

        public NhomTuyChonRequest(String ten, boolean batBuoc, boolean chonNhieu, int thuTu) {
            this.ten = ten;
            this.batBuoc = batBuoc;
            this.chonNhieu = chonNhieu;
            this.thuTu = thuTu;
        }
    }

    public static class TuyChonItem {
        @SerializedName("id") public int id;
        @SerializedName("nhom_tuy_chon_id") public int nhomTuyChonId;
        @SerializedName("ten") public String ten;
        @SerializedName("phu_thu") public long phuThu;
        @SerializedName("mac_dinh") public boolean macDinh;
        @SerializedName("dang_dung") public boolean dangDung;
    }

    public static class TuyChonRequest {
        @SerializedName("nhom_tuy_chon_id") public int nhomTuyChonId;
        @SerializedName("ten") public String ten;
        @SerializedName("phu_thu") public long phuThu;
        @SerializedName("mac_dinh") public boolean macDinh;
        @SerializedName("dang_dung") public boolean dangDung;

        public TuyChonRequest(int nhomTuyChonId, String ten, long phuThu, boolean macDinh, boolean dangDung) {
            this.nhomTuyChonId = nhomTuyChonId;
            this.ten = ten;
            this.phuThu = phuThu;
            this.macDinh = macDinh;
            this.dangDung = dangDung;
        }
    }

    public static class ToppingItem {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("gia") public long gia;
        @SerializedName("dang_dung") public boolean dangDung;
    }

    public static class ToppingRequest {
        @SerializedName("ten") public String ten;
        @SerializedName("gia") public long gia;
        @SerializedName("dang_dung") public boolean dangDung;

        public ToppingRequest(String ten, long gia, boolean dangDung) {
            this.ten = ten;
            this.gia = gia;
            this.dangDung = dangDung;
        }
    }

    public static class DeleteResponse {
        @SerializedName("deleted") public boolean deleted;
        @SerializedName("id") public int id;
    }

    public static class GanResponse {
        @SerializedName("inserted") public int inserted;
        @SerializedName("deleted") public int deleted;
    }
}
