package com.nhom36.cafeadmin.api;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.PATCH;
import retrofit2.http.POST;
import retrofit2.http.PUT;
import retrofit2.http.Path;
import retrofit2.http.Query;
import java.util.List;

public interface ApiService {
    @GET("health")
    Call<HealthResponse> health();

    // ---- Don hang
    @GET("api/don-hang")
    Call<AdminModels.DonHangList> donHangs(
        @Query("chi_nhanh_id") Integer chiNhanhId,
        @Query("trang_thai") String trangThai,
        @Query("tu") String tu,
        @Query("den") String den,
        @Query("limit") Integer limit,
        @Query("offset") Integer offset,
        @Query("chi_tiet") Integer chiTiet);

    @GET("api/don-hang/{id}")
    Call<AdminModels.DonHang> donHang(@Path("id") long id);

    @PATCH("api/don-hang/{id}/trang-thai")
    Call<AdminModels.DonHang> donHangDoiTrangThai(
        @Path("id") long id, @Body AdminModels.TrangThaiRequest body);

    @GET("api/menu")
    Call<MenuResponse> menu(@Query("chi_nhanh_id") Integer chiNhanhId);

    // ---- Chi nhanh
    @GET("api/chi-nhanh")
    Call<List<AdminModels.ChiNhanh>> chiNhanhList();

    @PUT("api/chi-nhanh/{id}")
    Call<AdminModels.ChiNhanh> chiNhanhUpdate(
        @Path("id") int id, @Body AdminModels.ChiNhanhRequest body);

    // ---- Ban & QR
    @GET("api/chi-nhanh/{id}/ban")
    Call<List<BanResponse>> banList(@Path("id") int chiNhanhId);

    @POST("api/chi-nhanh/{id}/ban")
    Call<BanResponse> banCreate(@Path("id") int chiNhanhId, @Body AdminModels.BanRequest body);

    @PATCH("api/ban/{id}")
    Call<BanResponse> banUpdate(@Path("id") int id, @Body AdminModels.BanRequest body);

    @POST("api/ban/{id}/doi-qr")
    Call<BanResponse> banDoiQr(@Path("id") int id);

    @DELETE("api/ban/{id}")
    Call<Void> banDelete(@Path("id") int id);

    // ---- Ca lam
    @GET("api/ca-lam/hien-tai")
    Call<AdminModels.CaLam> caHienTai(@Query("chi_nhanh_id") Integer chiNhanhId);

    @POST("api/ca-lam/mo")
    Call<AdminModels.CaLam> caMo(@Body AdminModels.MoCaRequest body);

    @PATCH("api/ca-lam/{id}/chot")
    Call<AdminModels.CaLam> caChot(@Path("id") long id, @Body AdminModels.ChotCaRequest body);

    @GET("api/ca-lam")
    Call<List<AdminModels.CaLam>> caLichSu(
        @Query("chi_nhanh_id") Integer chiNhanhId,
        @Query("tu") String tu,
        @Query("den") String den,
        @Query("trang_thai") String trangThai,
        @Query("limit") Integer limit,
        @Query("offset") Integer offset);

    // ---- Ma giam gia
    @GET("api/ma-giam-gia")
    Call<List<AdminModels.MaGiamGia>> maGiamGiaList(@Query("chi_nhanh_id") Integer chiNhanhId);

    @POST("api/ma-giam-gia")
    Call<AdminModels.MaGiamGia> maGiamGiaCreate(@Body AdminModels.MaGiamGiaRequest body);

    @PUT("api/ma-giam-gia/{id}")
    Call<AdminModels.MaGiamGia> maGiamGiaUpdate(
        @Path("id") long id, @Body AdminModels.MaGiamGiaRequest body);

    @PATCH("api/ma-giam-gia/{id}/bat-tat")
    Call<AdminModels.MaGiamGia> maGiamGiaBatTat(
        @Path("id") long id, @Body AdminModels.BatTatRequest body);

    @DELETE("api/ma-giam-gia/{id}")
    Call<Void> maGiamGiaDelete(@Path("id") long id);

    // ---- Nhan vien (CHU_CHUOI)
    @GET("api/nguoi-dung")
    Call<List<AdminModels.NhanVien>> nhanVienList();

    @POST("api/nguoi-dung")
    Call<AdminModels.NhanVien> nhanVienCreate(@Body AdminModels.NhanVienTaoRequest body);

    @PATCH("api/nguoi-dung/{id}")
    Call<AdminModels.NhanVien> nhanVienUpdate(
        @Path("id") long id, @Body AdminModels.NhanVienSuaRequest body);

    @PATCH("api/nguoi-dung/{id}/khoa")
    Call<AdminModels.NhanVien> nhanVienKhoa(
        @Path("id") long id, @Body AdminModels.KhoaRequest body);

    @POST("api/nguoi-dung/{id}/dat-lai-mat-khau")
    Call<AdminModels.DatLaiMatKhauResponse> nhanVienDatLaiMatKhau(
        @Path("id") long id, @Body AdminModels.DatLaiMatKhauRequest body);

    // ---- Bao cao
    @GET("api/bao-cao/tong-quan")
    Call<AdminModels.TongQuan> tongQuan(@Query("chi_nhanh_id") Integer chiNhanhId);

    @GET("api/bao-cao/doanh-thu")
    Call<List<DoanhThuResponse>> doanhThu(
        @Query("tu") String tu,
        @Query("den") String den,
        @Query("chi_nhanh_id") Integer chiNhanhId,
        @Query("theo") String theo);

    @GET("api/bao-cao/top-mon")
    Call<List<TopMonResponse>> topMon(
        @Query("tu") String tu,
        @Query("den") String den,
        @Query("chi_nhanh_id") Integer chiNhanhId);

    @GET("api/bao-cao/gio-cao-diem")
    Call<List<GioCaoDiemResponse>> gioCaoDiem(
        @Query("tu") String tu,
        @Query("den") String den,
        @Query("chi_nhanh_id") Integer chiNhanhId);

    @POST("api/auth/dang-nhap")
    Call<DangNhapResponse> login(@Body DangNhapRequest body);

    @POST("api/auth/doi-mat-khau")
    Call<Object> doiMatKhau(@Body AdminModels.DoiMatKhauRequest body);

    @PATCH("api/mon/{id}/chi-nhanh/{cnid}/het-hang")
    Call<Object> monHetHang(
        @Path("id") int id, @Path("cnid") int chiNhanhId, @Body AdminModels.HetHangRequest body);

    @GET("api/nhom-mon")
    Call<List<MenuModels.NhomMonItem>> nhomMonList();

    @POST("api/nhom-mon")
    Call<MenuModels.NhomMonItem> nhomMonCreate(@Body MenuModels.NhomMonRequest body);

    @PUT("api/nhom-mon/{id}")
    Call<MenuModels.NhomMonItem> nhomMonUpdate(@Path("id") int id, @Body MenuModels.NhomMonRequest body);

    @DELETE("api/nhom-mon/{id}")
    Call<MenuModels.DeleteResponse> nhomMonDelete(@Path("id") int id);

    @GET("api/mon")
    Call<List<MenuModels.MonItem>> monList(@Query("chi_nhanh_id") Integer chiNhanhId);

    @POST("api/mon")
    Call<MenuModels.MonItem> monCreate(@Body MenuModels.MonRequest body);

    @PUT("api/mon/{id}")
    Call<MenuModels.MonItem> monUpdate(@Path("id") int id, @Body MenuModels.MonRequest body);

    @DELETE("api/mon/{id}")
    Call<MenuModels.DeleteResponse> monDelete(@Path("id") int id);

    @PUT("api/mon/{id}/chi-nhanh/{cnid}")
    Call<Object> monUpdateChiNhanh(
        @Path("id") int id,
        @Path("cnid") int chiNhanhId,
        @Body MenuModels.MonChiNhanhRequest body);

    @PUT("api/mon/{id}/tuy-chon")
    Call<MenuModels.GanResponse> monGanTuyChon(@Path("id") int id, @Body MenuModels.GanTuyChonRequest body);

    @PUT("api/mon/{id}/topping")
    Call<MenuModels.GanResponse> monGanTopping(@Path("id") int id, @Body MenuModels.GanToppingRequest body);

    @GET("api/nhom-tuy-chon")
    Call<List<MenuModels.NhomTuyChonItem>> nhomTuyChonList();

    @POST("api/nhom-tuy-chon")
    Call<MenuModels.NhomTuyChonItem> nhomTuyChonCreate(@Body MenuModels.NhomTuyChonRequest body);

    @PUT("api/nhom-tuy-chon/{id}")
    Call<MenuModels.NhomTuyChonItem> nhomTuyChonUpdate(@Path("id") int id, @Body MenuModels.NhomTuyChonRequest body);

    @GET("api/tuy-chon")
    Call<List<MenuModels.TuyChonItem>> tuyChonList();

    @POST("api/tuy-chon")
    Call<MenuModels.TuyChonItem> tuyChonCreate(@Body MenuModels.TuyChonRequest body);

    @PUT("api/tuy-chon/{id}")
    Call<MenuModels.TuyChonItem> tuyChonUpdate(@Path("id") int id, @Body MenuModels.TuyChonRequest body);

    @GET("api/topping")
    Call<List<MenuModels.ToppingItem>> toppingList();

    @POST("api/topping")
    Call<MenuModels.ToppingItem> toppingCreate(@Body MenuModels.ToppingRequest body);

    @PUT("api/topping/{id}")
    Call<MenuModels.ToppingItem> toppingUpdate(@Path("id") int id, @Body MenuModels.ToppingRequest body);
}
