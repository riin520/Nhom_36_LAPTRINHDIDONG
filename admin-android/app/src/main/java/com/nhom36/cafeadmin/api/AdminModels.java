package com.nhom36.cafeadmin.api;

import com.google.gson.annotations.SerializedName;
import java.util.List;

/**
 * Model cho cac man hinh quan tri: don hang, ca lam, ma giam gia, nhan vien, chi nhanh, tong quan.
 * Ten truong JSON theo docs/api-admin.md. Tien la so nguyen VND (long).
 */
public final class AdminModels {

    private AdminModels() {}

    // ------------------------------------------------------------------ Chi nhanh
    public static class ChiNhanh {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("dia_chi") public String diaChi;
        @SerializedName("quan") public String quan;
        @SerializedName("sdt") public String sdt;
        @SerializedName("gio_mo") public String gioMo;
        @SerializedName("gio_dong") public String gioDong;
        @SerializedName("dang_hoat_dong") public boolean dangHoatDong;
    }

    public static class CapNhatChiNhanhRequest {
        @SerializedName("ten") public final String ten;
        @SerializedName("dia_chi") public final String diaChi;
        @SerializedName("quan") public final String quan;
        @SerializedName("sdt") public final String sdt;
        @SerializedName("gio_mo") public final String gioMo;
        @SerializedName("gio_dong") public final String gioDong;
        @SerializedName("dang_hoat_dong") public final Boolean dangHoatDong;

        public CapNhatChiNhanhRequest(String ten, String diaChi, String quan, String sdt,
                                      String gioMo, String gioDong, Boolean dangHoatDong) {
            this.ten = ten;
            this.diaChi = diaChi;
            this.quan = quan;
            this.sdt = sdt;
            this.gioMo = gioMo;
            this.gioDong = gioDong;
            this.dangHoatDong = dangHoatDong;
        }
    }

    public static class DoiMatKhauRequest {
        @SerializedName("mat_khau_cu") private final String matKhauCu;
        @SerializedName("mat_khau_moi") private final String matKhauMoi;

        public DoiMatKhauRequest(String matKhauCu, String matKhauMoi) {
            this.matKhauCu = matKhauCu;
            this.matKhauMoi = matKhauMoi;
        }
    }

    public static class DoiMatKhauResponse {
        @SerializedName("da_doi") public boolean daDoi;
    }

    public static class DatLaiMatKhauRequest {
        @SerializedName("mat_khau") public String matKhau;
    }

    public static class DatLaiMatKhauResponse {
        @SerializedName("id") public long id;
        @SerializedName("da_dat_lai") public boolean daDatLai;
        @SerializedName("mat_khau_tam") public String matKhauTam;
    }

    // ------------------------------------------------------------------ Ban
    public static class BanRequest {
        @SerializedName("ten_ban") public String tenBan;
        @SerializedName("dang_dung") public Boolean dangDung;

        public BanRequest(String tenBan, Boolean dangDung) {
            this.tenBan = tenBan;
            this.dangDung = dangDung;
        }
    }

    // ------------------------------------------------------------------ Don hang
    public static class DonHangList {
        @SerializedName("don_hang") public List<DonHang> donHang;
        @SerializedName("tong") public int tong;
        @SerializedName("limit") public int limit;
        @SerializedName("offset") public int offset;

        public boolean matchesBranch(int branchId) {
            if (donHang == null) return false;
            for (DonHang order : donHang) {
                if (order == null || order.chiNhanhId != branchId) return false;
            }
            return true;
        }
    }

    public static class DonHang {
        @SerializedName("id") public long id;
        @SerializedName("ma_don") public String maDon;
        @SerializedName("chi_nhanh_id") public int chiNhanhId;
        @SerializedName("chi_nhanh_ten") public String chiNhanhTen;
        @SerializedName("ban_id") public int banId;
        @SerializedName("ten_ban") public String tenBan;
        @SerializedName("trang_thai") public String trangThai;
        @SerializedName("tong_tien_hang") public long tongTienHang;
        @SerializedName("tien_giam") public long tienGiam;
        @SerializedName("thanh_tien") public long thanhTien;
        @SerializedName("phuong_thuc_tt") public String phuongThucTt;
        @SerializedName("ghi_chu") public String ghiChu;
        @SerializedName("ly_do_huy") public String lyDoHuy;
        @SerializedName("tao_luc") public String taoLuc;
        @SerializedName("hoan_tat_luc") public String hoanTatLuc;
        @SerializedName("huy_luc") public String huyLuc;
        /** Chi tiết trả từ GET đơn theo ID. */
        @SerializedName("chi_tiet") public List<DongMon> chiTiet;
        /** Dòng món tóm tắt trong trang danh sách. */
        @SerializedName("mon") public List<MonRutGon> mon;
    }

    public static class DongMon {
        @SerializedName("id") public long id;
        @SerializedName("mon_id") public int monId;
        @SerializedName("ten_mon") public String tenMon;
        @SerializedName("don_gia") public long donGia;
        @SerializedName("phu_thu") public long phuThu;
        @SerializedName("so_luong") public int soLuong;
        @SerializedName("thanh_tien") public long thanhTien;
        @SerializedName("ghi_chu") public String ghiChu;
        @SerializedName("tuy_chon") public List<TenGia> tuyChon;
        @SerializedName("topping") public List<TenGia> topping;
    }

    public static class MonRutGon {
        @SerializedName("mon_id") public int monId;
        @SerializedName("ten_mon") public String tenMon;
        @SerializedName("so_luong") public int soLuong;
        @SerializedName("thanh_tien") public long thanhTien;
    }

    /** Tuy chon (phu_thu) hoac topping (gia). */
    public static class TenGia {
        @SerializedName("id") public int id;
        @SerializedName("ten") public String ten;
        @SerializedName("phu_thu") public long phuThu;
        @SerializedName("gia") public long gia;
        @SerializedName("so_luong") public Integer soLuong;

        public String tenKemSoLuong() {
            return ten + " ×" + (soLuong == null ? 1 : soLuong);
        }
    }

    public static class TrangThaiRequest {
        @SerializedName("trang_thai") public String trangThai;
        @SerializedName("ly_do_huy") public String lyDoHuy;

        public TrangThaiRequest(String trangThai, String lyDoHuy) {
            this.trangThai = trangThai;
            this.lyDoHuy = lyDoHuy;
        }
    }

    // ------------------------------------------------------------------ Ca lam
    public static class CaLam {
        @SerializedName("id") public long id;
        @SerializedName("chi_nhanh_id") public long chiNhanhId;
        @SerializedName("nguoi_dung_id") public long nguoiDungId;
        @SerializedName("trang_thai") public String trangThai;
        @SerializedName("mo_luc") public String moLuc;
        @SerializedName("dong_luc") public String dongLuc;
        @SerializedName("ghi_chu") public String ghiChu;
        @SerializedName("tien_dau_ca") public long tienDauCa;
        @SerializedName("doanh_thu_ca") public Long doanhThuCa;
        @SerializedName("so_don_hoan_tat") public Long soDonHoanTat;
        @SerializedName("so_don_huy") public Long soDonHuy;
        @SerializedName("tong_tien_giam") public Long tongTienGiam;
        @SerializedName("tien_mat_ky_vong") public Long tienMatKyVong;
        @SerializedName("tien_ck_ky_vong") public Long tienCkKyVong;
        /** null khi ca dang mo. */
        @SerializedName("tien_mat_thuc_te") public Long tienMatThucTe;
        @SerializedName("tien_ck_thuc_te") public Long tienCkThucTe;
        @SerializedName("tien_chenh_lech") public Long tienChenhLech;

        public boolean dangMo() {
            return "DANG_MO".equals(trangThai);
        }
    }

    public static class MoCaRequest {
        @SerializedName("chi_nhanh_id") public final int chiNhanhId;
        @SerializedName("tien_dau_ca") public long tienDauCa;
        @SerializedName("ghi_chu") public String ghiChu;

        public MoCaRequest(int chiNhanhId, long tienDauCa, String ghiChu) {
            this.chiNhanhId = chiNhanhId;
            this.tienDauCa = tienDauCa;
            this.ghiChu = ghiChu;
        }
    }

    public static class ChotCaRequest {
        @SerializedName("tien_mat_thuc_te") public Long tienMatThucTe;
        @SerializedName("tien_ck_thuc_te") public Long tienCkThucTe;
        @SerializedName("ghi_chu") public String ghiChu;

        public ChotCaRequest(Long tienMatThucTe, Long tienCkThucTe, String ghiChu) {
            this.tienMatThucTe = tienMatThucTe;
            this.tienCkThucTe = tienCkThucTe;
            this.ghiChu = ghiChu;
        }
    }

    // ------------------------------------------------------------------ Ma giam gia
    public static class MaGiamGia {
        @SerializedName("id") public long id;
        @SerializedName("ma") public String ma;
        @SerializedName("loai_giam") public String loaiGiam;
        @SerializedName("gia_tri") public long giaTri;
        @SerializedName("don_toi_thieu") public long donToiThieu;
        @SerializedName("giam_toi_da") public Long giamToiDa;
        @SerializedName("tu_luc") public String tuLuc;
        @SerializedName("den_luc") public String denLuc;
        @SerializedName("so_luot_toi_da") public int soLuotToiDa;
        @SerializedName("da_dung") public int daDung;
        @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
        @SerializedName("chi_nhanh_ten") public String chiNhanhTen;
        @SerializedName("pham_vi") public String phamVi;
        @SerializedName("chi_nhanh_ids") public List<Integer> chiNhanhIds;
        @SerializedName("dang_bat") public boolean dangBat;

        public boolean toanChuoi() {
            return phamVi == null ? chiNhanhId == null : "TOAN_CHUOI".equals(phamVi);
        }

        public List<Integer> chiNhanhApDung() {
            if (toanChuoi()) return java.util.Collections.emptyList();
            if ("CHI_NHANH".equals(phamVi) && chiNhanhIds != null) return chiNhanhIds;
            return phamVi == null && chiNhanhId != null
                    ? java.util.Collections.singletonList(chiNhanhId) : java.util.Collections.emptyList();
        }
    }

    public static class MaGiamGiaRequest {
        @SerializedName("ma") public String ma;
        @SerializedName("loai_giam") public String loaiGiam;
        @SerializedName("gia_tri") public long giaTri;
        @SerializedName("don_toi_thieu") public long donToiThieu;
        @SerializedName("giam_toi_da") public Long giamToiDa;
        @SerializedName("tu_luc") public String tuLuc;
        @SerializedName("den_luc") public String denLuc;
        @SerializedName("so_luot_toi_da") public int soLuotToiDa;
        @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
        @SerializedName("pham_vi") public String phamVi;
        @SerializedName("chi_nhanh_ids") public List<Integer> chiNhanhIds;
        @SerializedName("dang_bat") public boolean dangBat;
    }

    public static class BatTatRequest {
        @SerializedName("dang_bat") public boolean dangBat;

        public BatTatRequest(boolean dangBat) {
            this.dangBat = dangBat;
        }
    }

    // ------------------------------------------------------------------ Nhan vien
    public static class NhanVien {
        @SerializedName("id") public long id;
        @SerializedName("ho_ten") public String hoTen;
        @SerializedName("sdt") public String sdt;
        @SerializedName("email") public String email;
        @SerializedName("vai_tro") public String vaiTro;
        @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
        @SerializedName("chi_nhanh_ten") public String chiNhanhTen;
        @SerializedName("bi_khoa") public boolean biKhoa;
        @SerializedName("tao_luc") public String taoLuc;
        @SerializedName("so_ca_da_lam") public Integer soCaDaLam;
    }

    public static class NhanVienTaoRequest {
        @SerializedName("ho_ten") public String hoTen;
        @SerializedName("sdt") public String sdt;
        @SerializedName("mat_khau") public String matKhau;
        @SerializedName("email") public String email;
        @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
    }

    public static class KhoaRequest {
        @SerializedName("bi_khoa") public boolean biKhoa;

        public KhoaRequest(boolean biKhoa) {
            this.biKhoa = biKhoa;
        }
    }

    // ------------------------------------------------------------------ Tong quan
    public static class TongQuan {
        @SerializedName("chi_nhanh_id") public Integer chiNhanhId;
        @SerializedName("hom_nay") public HomNay homNay;
        @SerializedName("hom_qua") public Tong homQua;
        @SerializedName("thang_nay") public Tong thangNay;
        @SerializedName("dang_xu_ly") public XuLy dangXuLy;
        @SerializedName("so_ca_dang_mo") public long soCaDangMo;
        @SerializedName("so_mon_het_hang") public long soMonHetHang;
        @SerializedName("so_ma_dang_ap_dung") public long soMaDangApDung;
        @SerializedName("so_ban_dang_dung") public long soBanDangDung;
        @SerializedName("so_ban") public long soBan;
    }

    public static class HomNay {
        @SerializedName("so_don") public long soDon;
        @SerializedName("doanh_thu") public long doanhThu;
        @SerializedName("gia_tri_tb") public long giaTriTb;
        @SerializedName("tien_mat") public long tienMat;
        @SerializedName("chuyen_khoan") public long chuyenKhoan;
        @SerializedName("so_don_huy") public long soDonHuy;
    }

    public static class Tong {
        @SerializedName("so_don") public long soDon;
        @SerializedName("doanh_thu") public long doanhThu;
    }

    public static class XuLy {
        @SerializedName("cho_pha") public long choPha;
        @SerializedName("dang_pha") public long dangPha;
    }

    // ------------------------------------------------------------------ Loi
    public static class LoiBody {
        @SerializedName("error") public LoiChiTiet error;
        @SerializedName("ma_don") public List<String> maDon;
    }

    public static class LoiChiTiet {
        @SerializedName("code") public String code;
        @SerializedName("message") public String message;
    }
}
