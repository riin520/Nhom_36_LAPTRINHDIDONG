package com.nhom36.cafeadmin.api;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.nhom36.cafeadmin.ui.common.ApiErrors;
import java.io.IOException;
import java.net.SocketTimeoutException;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import okhttp3.MediaType;
import okhttp3.OkHttpClient;
import okhttp3.Protocol;
import okhttp3.Request;
import okhttp3.ResponseBody;
import okio.Buffer;
import org.junit.Test;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

import static org.junit.Assert.*;

public class AdminContractTest {
    private static final MediaType JSON = MediaType.get("application/json");
    private Request request;
    private final Gson gson = new Gson();

    private ApiService server(int status, String body) {
        OkHttpClient mock = new OkHttpClient.Builder().addInterceptor(chain -> {
            request = chain.request();
            return new okhttp3.Response.Builder()
                    .request(request).protocol(Protocol.HTTP_1_1).code(status).message("Local fixture")
                    .body(ResponseBody.create(body, JSON)).build();
        }).build();
        return new Retrofit.Builder().baseUrl("https://example.invalid/").client(mock)
                .addConverterFactory(GsonConverterFactory.create(gson)).build().create(ApiService.class);
    }

    private JsonObject body() throws IOException {
        Buffer buffer = new Buffer();
        request.body().writeTo(buffer);
        return JsonParser.parseString(buffer.readUtf8()).getAsJsonObject();
    }

    @Test public void stockUsesPatchWithoutPrice() throws IOException {
        MenuModels.MonChiNhanhItem item = server(200,
                "{\"mon_id\":12,\"chi_nhanh_id\":3,\"gia_co_ban\":25000,\"het_hang\":true}")
                .monHetHang(12, 3, new MenuModels.HetHangRequest(true)).execute().body();
        assertNotNull(item);
        assertEquals(25000, item.giaCoBan);
        assertEquals("PATCH", request.method());
        assertEquals("/api/mon/12/chi-nhanh/3/het-hang", request.url().encodedPath());
        assertEquals("{\"het_hang\":true}", body().toString());
    }

    @Test public void priceOmissionKeepsStockAndOriginalDishHasNoPrice() throws IOException {
        server(200, "{}").monUpdateChiNhanh(12, 3, new MenuModels.MonChiNhanhRequest(0)).execute();
        assertEquals("PUT", request.method());
        assertEquals("{\"gia_co_ban\":0}", body().toString());
        JsonObject saved = gson.toJsonTree(new MenuModels.MonRequest(3, "Trà", null, null, true)).getAsJsonObject();
        assertFalse(saved.has("gia_co_ban"));
        assertFalse(saved.has("chi_nhanh_id"));
    }

    @Test public void orderPageIsSummaryAndDetailUsesItsOwnRoute() throws IOException {
        AdminModels.DonHangList page = server(200,
                "{\"tong\":2,\"limit\":1,\"offset\":0,\"don_hang\":[{\"id\":9007199254740991,\"mon\":[{\"ten_mon\":\"Trà\"}]}]}")
                .donHangs(3, "CHO_PHA", null, null, 1, 0).execute().body();
        assertEquals(2, page.tong);
        assertEquals(9007199254740991L, page.donHang.get(0).id);
        assertEquals("Trà", page.donHang.get(0).mon.get(0).tenMon);
        assertNull(page.donHang.get(0).chiTiet);
        assertNull(request.url().queryParameter("chi_tiet"));
        assertEquals("0", request.url().queryParameter("offset"));
        AdminModels.DonHang detail = server(200,
                "{\"id\":42,\"chi_tiet\":[{\"ten_mon\":\"Trà\",\"topping\":[{\"ten\":\"Thạch\",\"gia\":2000}]}]}")
                .donHang(42).execute().body();
        assertEquals("/api/don-hang/42", request.url().encodedPath());
        assertEquals(2000, detail.chiTiet.get(0).topping.get(0).gia);
    }

    @Test public void ordersFromANewManagerBranchCannotPopulateTheOldScope() throws IOException {
        AdminModels.DonHangList page = server(200,
                "{\"tong\":1,\"don_hang\":[{\"id\":73,\"chi_nhanh_id\":2}]}")
                .donHangs(1, "CHO_PHA", null, null, 200, 0).execute().body();
        assertEquals("1", request.url().queryParameter("chi_nhanh_id"));
        assertFalse(page.matchesBranch(1));
        assertTrue(page.matchesBranch(2));

        AdminModels.DonHangList mixed = gson.fromJson(
                "{\"don_hang\":[{\"chi_nhanh_id\":1},{\"chi_nhanh_id\":2}]}",
                AdminModels.DonHangList.class);
        assertFalse(mixed.matchesBranch(1));
        assertFalse(mixed.matchesBranch(2));
    }

    @Test public void employeePatchOnlySendsBranchForAnExplicitTransfer() throws IOException {
        server(200, "{}").nhanVienUpdate(3,
                JsonBodies.employeeUpdate("Test", "0901112233", null, null)).execute();
        assertFalse(body().has("chi_nhanh_id"));
        assertTrue(body().get("email").isJsonNull());

        server(200, "{}").nhanVienUpdate(3,
                JsonBodies.employeeUpdate("Test", "0901112233", null, 2)).execute();
        assertEquals(2, body().get("chi_nhanh_id").getAsInt());
    }

    @Test public void shiftOpenAndCloseAndHistoryMatchBackend() throws IOException {
        AdminModels.CaLam open = server(201, "{\"id\":9,\"tien_mat_ky_vong\":0,\"tien_ck_thuc_te\":null}")
                .caMo(new AdminModels.MoCaRequest(3, 0, "Mở ca")).execute().body();
        assertEquals("{\"chi_nhanh_id\":3,\"tien_dau_ca\":0,\"ghi_chu\":\"Mở ca\"}", body().toString());
        assertEquals(Long.valueOf(0), open.tienMatKyVong);
        assertNull(open.tienCkThucTe);
        assertNull(open.soDonHoanTat);
        server(200, "{}").caChot(9, new AdminModels.ChotCaRequest(40L, 0L, null)).execute();
        assertEquals("{\"tien_mat_thuc_te\":40,\"tien_ck_thuc_te\":0}", body().toString());
        server(200, "[]").caLichSu(3, "2026-12-01", null, "DA_DONG").execute();
        assertEquals("/api/ca-lam", request.url().encodedPath());
        assertNull(request.url().queryParameter("limit"));
        assertNull(request.url().queryParameter("offset"));
    }

    @Test public void voucherCaseAndTwoExplicitNullsArePreserved() throws IOException {
        AdminModels.MaGiamGiaRequest input = new AdminModels.MaGiamGiaRequest();
        input.ma = "GiamX";
        input.loaiGiam = "SO_TIEN";
        input.giaTri = 1;
        input.tuLuc = "2026-12-14T00:00:00.000+07:00";
        input.denLuc = "2026-12-14T23:59:59.999+07:00";
        input.soLuotToiDa = 2;
        AdminModels.MaGiamGia created = server(201,
                "{\"ma\":\"GiamX\",\"tu_luc\":\"2026-12-13T17:00:00.000Z\"}")
                .maGiamGiaCreate(input).execute().body();
        assertEquals("GiamX", body().get("ma").getAsString());
        assertEquals("2026-12-13T17:00:00.000Z", created.tuLuc);
        server(200, "{}").maGiamGiaUpdate(3, JsonBodies.voucherUpdate(input)).execute();
        JsonObject changed = body();
        assertEquals("PUT", request.method());
        assertEquals("/api/ma-giam-gia/3", request.url().encodedPath());
        assertEquals(new HashSet<>(Arrays.asList("loai_giam", "gia_tri", "don_toi_thieu", "giam_toi_da",
                "tu_luc", "den_luc", "so_luot_toi_da", "chi_nhanh_id")), changed.keySet());
        assertTrue(changed.get("giam_toi_da").isJsonNull());
        assertTrue(changed.get("chi_nhanh_id").isJsonNull());
        assertEquals(input.tuLuc, changed.get("tu_luc").getAsString());
    }

    @Test public void managerVoucherListUsesServerScopeAndReadsAllStatuses() throws IOException {
        String response = "[{\"id\":1,\"pham_vi\":\"CHI_NHANH\",\"chi_nhanh_id\":2,"
                + "\"chi_nhanh_ids\":[2,9],\"dang_bat\":false},"
                + "{\"id\":2,\"pham_vi\":\"TOAN_CHUOI\",\"chi_nhanh_ids\":[],\"dang_bat\":true}]";
        List<AdminModels.MaGiamGia> rows = server(200, response).maGiamGiaList().execute().body();
        assertEquals("GET", request.method());
        assertEquals("/api/ma-giam-gia", request.url().encodedPath());
        assertNull(request.url().query());
        assertEquals(Arrays.asList(2, 9), rows.get(0).chiNhanhApDung());
        assertFalse(rows.get(0).dangBat);
        assertTrue(rows.get(1).toanChuoi());
        assertTrue(rows.get(1).chiNhanhApDung().isEmpty());

        AdminModels.MaGiamGia legacy = gson.fromJson("{\"chi_nhanh_id\":9}", AdminModels.MaGiamGia.class);
        assertEquals(Collections.singletonList(9), legacy.chiNhanhApDung());
        assertFalse(legacy.toanChuoi());
    }

    @Test public void publicMenuProvidesNameForAnExistingVoucherScopeId() throws IOException {
        MenuResponse menu = server(200, "{\"chi_nhanh\":{\"id\":9,\"ten\":\"Chi nhánh A\"},\"nhom\":[]}")
                .menu(9).execute().body();
        assertEquals("/api/menu", request.url().encodedPath());
        assertEquals("9", request.url().queryParameter("chi_nhanh_id"));
        assertEquals(9, menu.chiNhanh.id);
        assertEquals("Chi nhánh A", menu.chiNhanh.ten);
    }

    @Test public void voucherCreateAndUpdateUseExclusiveNewScopeFields() throws IOException {
        AdminModels.MaGiamGiaRequest input = new AdminModels.MaGiamGiaRequest();
        input.ma = "GiamMoi";
        input.dangBat = true;
        input.phamVi = "TOAN_CHUOI";
        server(201, "{}").maGiamGiaCreate(input).execute();
        assertEquals("GiamMoi", body().get("ma").getAsString());
        assertEquals("TOAN_CHUOI", body().get("pham_vi").getAsString());
        assertFalse(body().has("chi_nhanh_ids"));
        assertFalse(body().has("chi_nhanh_id"));

        input.phamVi = "CHI_NHANH";
        input.chiNhanhIds = Arrays.asList(2, 9);
        server(201, "{}").maGiamGiaCreate(input).execute();
        assertEquals("[2,9]", body().get("chi_nhanh_ids").toString());
        server(200, "{}").maGiamGiaUpdate(6, JsonBodies.voucherUpdate(input)).execute();
        JsonObject saved = body();
        assertEquals("PUT", request.method());
        assertEquals("CHI_NHANH", saved.get("pham_vi").getAsString());
        assertEquals("[2,9]", saved.get("chi_nhanh_ids").toString());
        for (String readOnly : Arrays.asList("ma", "da_dung", "dang_bat", "chi_nhanh_id")) {
            assertFalse(saved.has(readOnly));
        }
        assertTrue(saved.get("giam_toi_da").isJsonNull());

        server(200, "{}").maGiamGiaBatTat(6, new AdminModels.BatTatRequest(false)).execute();
        assertEquals("PATCH", request.method());
        assertEquals("/api/ma-giam-gia/6/bat-tat", request.url().encodedPath());
        assertEquals("{\"dang_bat\":false}", body().toString());
    }

    @Test public void voucherConflictAndForbiddenRemainDistinct() throws IOException {
        String[] codes = {"MA_DANG_AP_DUNG", "SO_LUOT_NHO_HON_DA_DUNG", "FORBIDDEN",
                "CHI_NHANH_KHONG_TON_TAI", "MA_DA_TON_TAI"};
        int[] statuses = {409, 409, 403, 404, 409};
        for (int i = 0; i < codes.length; i++) {
            ApiErrors.Err error = ApiErrors.tuPhanHoi(server(statuses[i],
                    "{\"error\":{\"code\":\"" + codes[i] + "\"}}").maGiamGiaList().execute());
            assertEquals(statuses[i], error.http);
            assertEquals(codes[i], error.code);
            assertFalse(error.message.isEmpty());
        }
    }

    @Test public void catalogCreateUsesOneRequestWithPricesAndPreservesZero() throws IOException {
        JsonObject payload = gson.toJsonTree(new MenuModels.MonRequest(1, "Trà", null, null, true))
                .getAsJsonObject();
        payload.add("cau_hinh_gia", JsonBodies.branchPrices(true, Arrays.asList(2, 9),
                Map.of(2, 0L, 9, 10_000_000L)));
        String response = "{\"id\":12,\"gia_chi_nhanh\":[{\"mon_id\":12,\"chi_nhanh_id\":2,"
                + "\"gia_co_ban\":0,\"het_hang\":false}]}";
        MenuModels.MonItem created = server(201, response).monCreate(JsonBodies.encode(payload)).execute().body();
        assertEquals("POST", request.method());
        assertEquals("/api/mon", request.url().encodedPath());
        JsonObject config = body().getAsJsonObject("cau_hinh_gia");
        assertFalse(config.has("chi_nhanh_ids"));
        assertEquals(0, config.get("gia_mac_dinh").getAsInt());
        assertEquals("[{\"chi_nhanh_id\":9,\"gia_co_ban\":10000000}]", config.get("gia_ngoai_le").toString());
        assertEquals(0, created.giaChiNhanh.get(0).giaCoBan);
    }

    @Test public void bulkPriceRequestIncludesOnlyChosenBranchesAndReadsStockFlag() throws IOException {
        JsonObject payload = JsonBodies.branchPrices(false, Arrays.asList(2, 9),
                Map.of(2, 35000L, 9, 39000L, 11, 50000L));
        MenuModels.GiaChiNhanhResponse updated = server(200, "{\"mon_id\":12,\"gia_chi_nhanh\":["
                + "{\"mon_id\":12,\"chi_nhanh_id\":9,\"gia_co_ban\":39000,\"het_hang\":true}]}")
                .monUpdateGiaHangLoat(12, JsonBodies.encode(payload)).execute().body();
        assertEquals("PUT", request.method());
        assertEquals("/api/mon/12/gia-chi-nhanh", request.url().encodedPath());
        assertEquals("{\"pham_vi\":\"CHI_NHANH\",\"chi_nhanh_ids\":[2,9],\"gia_mac_dinh\":35000,"
                + "\"gia_ngoai_le\":[{\"chi_nhanh_id\":9,\"gia_co_ban\":39000}]}", body().toString());
        assertEquals(12, updated.monId);
        assertTrue(updated.giaChiNhanh.get(0).hetHang);
    }

    @Test public void bulkPriceRejectsMissingAndOutOfRangeValues() {
        List<Integer> selection = Arrays.asList(2, 9);
        assertThrows(IllegalArgumentException.class,
                () -> JsonBodies.branchPrices(true, selection, Map.of(2, 35000L)));
        assertThrows(IllegalArgumentException.class,
                () -> JsonBodies.branchPrices(false, selection, Map.of(2, -1L, 9, 0L)));
        assertThrows(IllegalArgumentException.class,
                () -> JsonBodies.branchPrices(false, selection, Map.of(2, 0L, 9, 10_000_001L)));
        assertThrows(IllegalArgumentException.class,
                () -> JsonBodies.branchPrices(false, Collections.emptyList(), Collections.emptyMap()));
    }

    @Test public void detailUsesToppingUnitsPerDrinkAndLegacyDefaultsToOne() throws IOException {
        String response = "{\"id\":42,\"thanh_tien\":90000,\"chi_tiet\":[{\"ten_mon\":\"Trà\","
                + "\"so_luong\":2,\"thanh_tien\":90000,\"topping\":["
                + "{\"ten\":\"Kem phô mai\",\"gia\":5000,\"so_luong\":3},"
                + "{\"ten\":\"Thạch\",\"gia\":2000}]}]}";
        AdminModels.DonHang order = server(200, response).donHang(42).execute().body();
        AdminModels.DongMon line = order.chiTiet.get(0);
        assertEquals(2, line.soLuong);
        assertEquals("Kem phô mai ×3", line.topping.get(0).tenKemSoLuong());
        assertEquals("Thạch ×1", line.topping.get(1).tenKemSoLuong());
        assertEquals(5000, line.topping.get(0).gia);
        assertEquals(90000, order.thanhTien);
    }

    @Test public void staffBodyLeavesRoleToBackendAndClearsEmail() throws IOException {
        AdminModels.NhanVienTaoRequest input = new AdminModels.NhanVienTaoRequest();
        input.hoTen = "Quản lý thử nghiệm";
        input.chiNhanhId = 3;
        AdminModels.NhanVien row = server(201, "{\"vai_tro\":\"QUAN_LY\",\"so_ca_da_lam\":2}")
                .nhanVienCreate(input).execute().body();
        assertFalse(body().has("vai_tro"));
        assertEquals(Integer.valueOf(2), row.soCaDaLam);
        JsonObject patch = new JsonObject();
        patch.addProperty("email", (String) null);
        server(200, "{}").nhanVienUpdate(3, JsonBodies.encode(patch)).execute();
        assertEquals("PATCH", request.method());
        assertEquals("{\"email\":null}", body().toString());
    }

    @Test public void reportFiltersAndCalendarKeysStayOnContract() throws IOException {
        DoanhThuResponse row = server(200, "[{\"tuan\":\"2026-12-14\",\"doanh_thu\":32000}]")
                .doanhThu("2026-12-14", "2026-12-20", 3, "tuan").execute().body().get(0);
        assertEquals("2026-12-14", row.tuan);
        assertEquals(32000, row.doanhThu);
        assertEquals("3", request.url().queryParameter("chi_nhanh_id"));
        assertEquals("tuan", request.url().queryParameter("theo"));
        assertEquals("/api/bao-cao/doanh-thu", request.url().encodedPath());
    }

    @Test public void statusAndNetworkErrorsStayDistinct() throws IOException {
        String[] codes = {"VALIDATION", "UNAUTHORIZED", "FORBIDDEN", "NOT_FOUND", "CON_DON_CHUA_KET_THUC"};
        int[] statuses = {400,401,403,404,409};
        for (int i = 0; i < codes.length; i++) {
            ApiErrors.Err err = ApiErrors.tuPhanHoi(server(statuses[i],
                    "{\"error\":{\"code\":\"" + codes[i] + "\"},\"ma_don\":[\"TEST-01\"]}").caHienTai(3).execute());
            assertEquals(statuses[i], err.http);
            assertEquals(codes[i], err.code);
            assertFalse(err.message.isEmpty());
            if (statuses[i] == 409) assertTrue(err.message.contains("TEST-01"));
        }
        assertTrue(ApiErrors.tuNgoaiLe(new SocketTimeoutException()).laLoiMang());
    }

    @Test public void onlyLocked403InvalidatesSessionAndPeekPreservesBody() throws IOException {
        for (String code : new String[]{"FORBIDDEN", "TAI_KHOAN_BI_KHOA"}) {
            String json = "{\"error\":{\"code\":\"" + code + "\"}}";
            try (okhttp3.Response response = new okhttp3.Response.Builder()
                    .request(new Request.Builder().url("https://example.invalid/").build())
                    .protocol(Protocol.HTTP_1_1).code(403).message("Mock").body(ResponseBody.create(json, JSON)).build()) {
                assertEquals("TAI_KHOAN_BI_KHOA".equals(code), ApiClient.isLocked(response));
                assertEquals(json, response.body().string());
            }
        }
    }

    @Test public void staffLockAndResetHaveIndependentRoutesAndBodies() throws IOException {
        server(200, "{\"id\":3,\"bi_khoa\":true}")
                .nhanVienKhoa(3, new AdminModels.KhoaRequest(true)).execute();
        assertEquals("PATCH", request.method());
        assertEquals("/api/nguoi-dung/3/khoa", request.url().encodedPath());
        assertEquals("{\"bi_khoa\":true}", body().toString());

        AdminModels.DatLaiMatKhauResponse reset = server(200,
                "{\"id\":3,\"da_dat_lai\":true,\"mat_khau_tam\":\"fixture-only\"}")
                .nhanVienDatLaiMatKhau(3, new AdminModels.DatLaiMatKhauRequest()).execute().body();
        assertNotNull(reset);
        assertTrue(reset.daDatLai);
        assertEquals(3L, reset.id);
        assertEquals("fixture-only", reset.matKhauTam);
        assertEquals("POST", request.method());
        assertEquals("/api/nguoi-dung/3/dat-lai-mat-khau", request.url().encodedPath());
        assertEquals("{}", body().toString());
    }

    @Test public void changePasswordUsesExplicitFieldsAndReadsConflict() throws IOException {
        AdminModels.DoiMatKhauRequest change = new AdminModels.DoiMatKhauRequest("fixture-cu", "fixture-moi");
        AdminModels.DoiMatKhauResponse changed = server(200, "{\"da_doi\":true}").doiMatKhau(change).execute().body();
        assertNotNull(changed);
        assertTrue(changed.daDoi);
        assertEquals("POST", request.method());
        assertEquals("/api/auth/doi-mat-khau", request.url().encodedPath());
        assertEquals("fixture-cu", body().get("mat_khau_cu").getAsString());
        assertEquals("fixture-moi", body().get("mat_khau_moi").getAsString());
        assertEquals(2, body().size());

        ApiErrors.Err conflict = ApiErrors.tuPhanHoi(server(409,
                "{\"error\":{\"code\":\"MAT_KHAU_DA_THAY_DOI\",\"message\":\"fixture\"}}")
                .doiMatKhau(change).execute());
        assertEquals(409, conflict.http);
        assertEquals("MAT_KHAU_DA_THAY_DOI", conflict.code);
    }

    @Test public void dashboardDecodesLongValuesAndUsesOptionalBranchScope() throws IOException {
        AdminModels.TongQuan row = server(200,
                "{\"chi_nhanh_id\":2,\"hom_nay\":{\"so_don\":3000000000,\"doanh_thu\":5000000000},"
                        + "\"hom_qua\":{\"so_don\":1,\"doanh_thu\":12000},\"dang_xu_ly\":{\"cho_pha\":4}}")
                .tongQuan(2).execute().body();
        assertNotNull(row);
        assertEquals(Integer.valueOf(2), row.chiNhanhId);
        assertEquals(3000000000L, row.homNay.soDon);
        assertEquals(5000000000L, row.homNay.doanhThu);
        assertEquals(12000L, row.homQua.doanhThu);
        assertEquals(4L, row.dangXuLy.choPha);
        assertEquals("GET", request.method());
        assertEquals("/api/bao-cao/tong-quan", request.url().encodedPath());
        assertEquals("2", request.url().queryParameter("chi_nhanh_id"));

        server(200, "{\"chi_nhanh_id\":null}").tongQuan(null).execute();
        assertNull(request.url().queryParameter("chi_nhanh_id"));
    }

    @Test public void branchUpdatePreservesSecondPrecisionAndOmitsUnchangedActivity() throws IOException {
        AdminModels.CapNhatChiNhanhRequest update = new AdminModels.CapNhatChiNhanhRequest(
                "Fixture", "Địa chỉ", "Quận", null, "07:10:15", "22:05:25", null);
        AdminModels.ChiNhanh row = server(200,
                "{\"id\":2,\"gio_mo\":\"07:10:15\",\"gio_dong\":\"22:05:25\",\"sdt\":null,\"dang_hoat_dong\":true}")
                .chiNhanhUpdate(2, update).execute().body();
        assertNotNull(row);
        assertEquals("07:10:15", row.gioMo);
        assertEquals("22:05:25", row.gioDong);
        assertTrue(row.dangHoatDong);
        assertNull(row.sdt);
        assertEquals("PUT", request.method());
        assertEquals("/api/chi-nhanh/2", request.url().encodedPath());
        assertFalse(body().has("dang_hoat_dong"));
        assertEquals("07:10:15", body().get("gio_mo").getAsString());

        AdminModels.CapNhatChiNhanhRequest pause = new AdminModels.CapNhatChiNhanhRequest(
                "Fixture", "Địa chỉ", "Quận", null, "07:10:15", "22:05:25", false);
        ApiErrors.Err conflict = ApiErrors.tuPhanHoi(server(409,
                "{\"error\":{\"code\":\"CHI_NHANH_DANG_CO_CA_MO\",\"message\":\"fixture\"}}")
                .chiNhanhUpdate(2, pause).execute());
        assertFalse(body().get("dang_hoat_dong").getAsBoolean());
        assertEquals("CHI_NHANH_DANG_CO_CA_MO", conflict.code);
    }
}
