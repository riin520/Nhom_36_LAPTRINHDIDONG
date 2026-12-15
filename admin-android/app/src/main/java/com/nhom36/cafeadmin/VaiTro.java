package com.nhom36.cafeadmin;

/**
 * Cac vai tro nhan vien dung ung dung quan tri va quyen cua tung vai tro.
 * Server van la noi kiem quyen cuoi cung; lop nay chi de an/hien nut va man hinh cho dung.
 */
public final class VaiTro {

    public static final String CHU_CHUOI = "CHU_CHUOI";
    public static final String QUAN_LY = "QUAN_LY";
    public static final String PHUC_VU = "PHUC_VU";
    public static final String PHA_CHE = "PHA_CHE";

    private VaiTro() { }

    /** Vai tro duoc dang nhap vao ung dung nay (khach dung ung dung khach). */
    public static boolean laNhanVienApp(String v) {
        return CHU_CHUOI.equals(v) || QUAN_LY.equals(v) || PHUC_VU.equals(v) || PHA_CHE.equals(v);
    }

    /** Gan voi dung mot chi nhanh va chi thay du lieu chi nhanh do. */
    public static boolean thuocMotChiNhanh(String v) {
        return QUAN_LY.equals(v) || PHUC_VU.equals(v) || PHA_CHE.equals(v);
    }

    /** Phuc vu va Pha che: chi lam viec voi don hang, khong thay doanh thu/ca/thuc don/nhan vien. */
    public static boolean laNhanVienQuay(String v) {
        return PHUC_VU.equals(v) || PHA_CHE.equals(v);
    }

    /** Duoc xem doanh thu va bao cao (khop route bao cao cua server). */
    public static boolean duocXemDoanhThu(String v) {
        return CHU_CHUOI.equals(v) || QUAN_LY.equals(v);
    }

    /**
     * Khop TRANG_THAI_DICH_THEO_VAI_TRO o backend/src/services/orderState.js:
     * PHA_CHE nhan pha va pha xong; PHUC_VU giao mon hoac huy; QUAN_LY / CHU_CHUOI moi buoc.
     */
    public static boolean duocChuyenTrangThai(String v, String trangThaiMoi) {
        if (CHU_CHUOI.equals(v) || QUAN_LY.equals(v)) return true;
        if (PHA_CHE.equals(v)) return "DANG_PHA".equals(trangThaiMoi) || "HOAN_TAT".equals(trangThaiMoi);
        if (PHUC_VU.equals(v)) return "HOAN_TAT".equals(trangThaiMoi) || "HUY".equals(trangThaiMoi);
        return false;
    }

    /** Ten hien thi tieng Viet. */
    public static String ten(String v) {
        if (CHU_CHUOI.equals(v)) return "Chủ chuỗi";
        if (QUAN_LY.equals(v)) return "Quản lý";
        if (PHUC_VU.equals(v)) return "Phục vụ";
        if (PHA_CHE.equals(v)) return "Pha chế";
        return v == null || v.isEmpty() ? "Nhân viên" : v;
    }
}
