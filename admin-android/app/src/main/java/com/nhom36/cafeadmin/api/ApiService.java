package com.nhom36.cafeadmin.api;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.DELETE;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.PUT;
import retrofit2.http.Path;
import retrofit2.http.Query;
import java.util.List;

public interface ApiService {
    @GET("health")
    Call<HealthResponse> health();

    @GET("api/don-hang")
    Call<java.util.List<DonHangResponse>> donHangs(
        @Query("chi_nhanh_id") Integer chiNhanhId,
        @Query("trang_thai") String trangThai,
        @Query("limit") Integer limit);

    @GET("api/menu")
    Call<MenuResponse> menu(@Query("chi_nhanh_id") Integer chiNhanhId);

    @GET("api/chi-nhanh/{id}/ban")
    Call<List<BanResponse>> banList(@Path("id") int chiNhanhId);

    @GET("api/ca-lam")
    Call<List<CaLamResponse>> shiftList(
        @Query("chi_nhanh_id") Integer chiNhanhId,
        @Query("trang_thai") String trangThai);

    @POST("api/ca-lam/mo")
    Call<CaLamResponse> shiftMo(@Query("chi_nhanh_id") int chiNhanhId, @Body long tienDauCa);

    @PUT("api/ca-lam/chot")
    Call<CaLamResponse> shiftChot(@Query("chi_nhanh_id") int chiNhanhId, @Body long tienMatThucTe, @Body long tienChuyenKhoanThucTe);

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
