package com.nhom36.cafeadmin.ui.common;

import com.google.gson.Gson;
import com.nhom36.cafeadmin.api.AdminModels;
import java.io.IOException;
import java.net.SocketTimeoutException;
import java.net.UnknownHostException;
import java.util.Collections;
import java.util.List;
import javax.net.ssl.SSLException;
import retrofit2.Response;

/**
 * Doi loi mang / loi server {"error":{"code","message"}} thanh cau tieng Viet cho nguoi dung.
 */
public final class ApiErrors {

    private ApiErrors() {}

    public static final class Err {
        public final int http;          // 0 = loi mang
        public final String code;       // ma loi cua server, hoac "" neu khong co
        public final String message;    // cau tieng Viet de hien thi
        public final List<String> maDon; // CON_DON_CHUA_KET_THUC

        Err(int http, String code, String message, List<String> maDon) {
            this.http = http;
            this.code = code == null ? "" : code;
            this.message = message;
            this.maDon = maDon == null ? Collections.<String>emptyList() : maDon;
        }

        public boolean laLoiMang() {
            return http == 0;
        }

        public boolean laKhongTimThay() {
            return http == 404;
        }
    }

    /** Loi tu phan hoi khong thanh cong. Doc body loi (Retrofit da dem san, doc o luong chinh duoc). */
    public static Err tuPhanHoi(Response<?> r) {
        String code = "";
        String serverMsg = "";
        List<String> maDon = null;
        try {
            if (r.errorBody() != null) {
                String raw = r.errorBody().string();
                AdminModels.LoiBody b = new Gson().fromJson(raw, AdminModels.LoiBody.class);
                if (b != null) {
                    if (b.error != null) {
                        code = b.error.code == null ? "" : b.error.code;
                        serverMsg = b.error.message == null ? "" : b.error.message;
                    }
                    maDon = b.maDon;
                }
            }
        } catch (Exception ignored) {
            // body khong phai JSON (vi du trang loi cua proxy) -> dung thong bao theo HTTP
        }
        return new Err(r.code(), code, dich(r.code(), code, serverMsg, maDon), maDon);
    }

    /** Loi khong ket noi duoc / qua han / doc du lieu sai. */
    public static Err tuNgoaiLe(Throwable t) {
        String msg;
        if (t instanceof SocketTimeoutException) {
            msg = "Máy chủ phản hồi quá lâu. Vui lòng thử lại.";
        } else if (t instanceof UnknownHostException) {
            msg = "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
        } else if (t instanceof SSLException) {
            msg = "Không xác thực được máy chủ.";
        } else if (t instanceof IOException) {
            msg = "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
        } else {
            msg = "Dữ liệu máy chủ trả về không hợp lệ.";
        }
        return new Err(0, "", msg, null);
    }

    static String dich(int http, String code, String serverMsg, List<String> maDon) {
        switch (code) {
            case "UNAUTHORIZED": return "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
            case "TAI_KHOAN_BI_KHOA": return "Tài khoản đã bị khóa.";
            case "FORBIDDEN": return "Bạn không có quyền thực hiện thao tác này.";
            case "NOT_FOUND": return "Không tìm thấy dữ liệu (có thể đã bị xóa).";
            case "VALIDATION":
                return serverMsg.isEmpty() ? "Dữ liệu chưa hợp lệ." : "Dữ liệu chưa hợp lệ: " + serverMsg;
            // ca lam
            case "DA_CO_CA_MO": return "Đang có ca chưa chốt (của chi nhánh hoặc của bạn).";
            case "CHI_NHANH_DA_THAY_DOI": return "Chi nhánh đã thay đổi. Hãy tải lại và xác nhận chi nhánh.";
            case "CA_DA_DONG": return "Ca này đã được chốt rồi.";
            case "CHUA_MO_CA": return "Chi nhánh chưa mở ca.";
            case "CON_DON_CHUA_KET_THUC":
                return "Còn đơn chưa xong"
                    + (maDon == null || maDon.isEmpty() ? "" : " (" + join(maDon) + ")")
                    + ". Hãy hoàn tất hoặc hủy các đơn này trước khi chốt ca.";
            // chi nhanh
            case "CHI_NHANH_NGUNG_HOAT_DONG": return "Chi nhánh đang tạm ngừng hoạt động.";
            case "CHI_NHANH_DANG_CO_CA_MO": return "Chi nhánh đang có ca mở, hãy chốt ca trước.";
            case "CHI_NHANH_DA_TON_TAI": return "Tên chi nhánh đã tồn tại.";
            case "CHI_NHANH_TAM_NGHI": return "Chi nhánh đang tạm nghỉ.";
            // ban
            case "BAN_DA_TON_TAI": return "Tên bàn đã tồn tại trong chi nhánh này.";
            case "BAN_DA_CO_DON": return "Bàn đã có đơn hàng nên không xóa được. Hãy tắt bàn thay vì xóa.";
            // khuyen mai
            case "MA_DANG_AP_DUNG": return "Hãy tắt mã trước khi sửa cấu hình đang áp dụng.";
            case "SO_LUOT_NHO_HON_DA_DUNG": return "Số lượt tối đa không được nhỏ hơn số lượt đã dùng.";
            case "CHI_NHANH_KHONG_TON_TAI": return "Chi nhánh không còn tồn tại. Hãy tải lại danh sách.";
            case "MA_DA_TON_TAI": return "Mã giảm giá này đã tồn tại.";
            case "MA_DA_SU_DUNG": return "Mã đã được sử dụng. Không xóa hoặc đổi mã/loại/giá trị được, hãy tắt mã.";
            // nhan vien
            case "SDT_DA_TON_TAI": return "Số điện thoại đã được sử dụng.";
            case "EMAIL_DA_TON_TAI": return "Email đã được sử dụng.";
            case "MAT_KHAU_CU_SAI": return "Mật khẩu hiện tại không đúng.";
            case "MAT_KHAU_DA_THAY_DOI": return "Mật khẩu hoặc trạng thái tài khoản vừa thay đổi. Hãy kiểm tra lại.";
            case "NHAN_VIEN_DANG_CO_CA_MO": return "Nhân viên đang có ca mở, hãy chốt ca trước.";
            case "KHONG_THE_TU_KHOA": return "Không thể tự khóa tài khoản của chính mình.";
            case "KHONG_THE_TU_DOI_QUYEN": return "Không thể tự đổi vai trò của chính mình.";
            case "CHU_CHUOI_CUOI_CUNG": return "Phải còn ít nhất một chủ chuỗi đang hoạt động.";
            // don hang
            case "TRANSITION_KHONG_HOP_LE": return "Đơn không thể chuyển sang trạng thái này (có thể đã được xử lý ở máy khác).";
            case "DON_DA_KET_THUC": return "Đơn đã kết thúc, không thể thay đổi.";
            case "DON_CHUA_HOAN_TAT": return "Đơn chưa hoàn tất.";
            // loi chung cua DB
            case "DU_LIEU_DA_TON_TAI": return "Dữ liệu đã tồn tại.";
            case "DU_LIEU_DANG_DUOC_SU_DUNG": return "Dữ liệu đang được sử dụng ở nơi khác nên không thể xóa.";
            case "INTERNAL": return "Máy chủ đang gặp lỗi. Vui lòng thử lại sau.";
            default:
                break;
        }
        if (http >= 500) return "Máy chủ đang gặp lỗi (HTTP " + http + "). Vui lòng thử lại.";
        if (http == 401) return "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
        if (http == 403) return "Bạn không có quyền thực hiện thao tác này.";
        if (http == 404) return "Không tìm thấy dữ liệu.";
        return serverMsg.isEmpty() ? "Thao tác không thành công (HTTP " + http + ")." : serverMsg;
    }

    private static String join(List<String> list) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(", ");
            sb.append(list.get(i));
        }
        return sb.toString();
    }
}
