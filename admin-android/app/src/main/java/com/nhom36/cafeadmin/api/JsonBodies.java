package com.nhom36.cafeadmin.api;

import com.google.gson.JsonObject;
import okhttp3.MediaType;
import okhttp3.RequestBody;

/** Explicit nullable fields for endpoints that distinguish omission from JSON null. */
public final class JsonBodies {
    private static final MediaType JSON = MediaType.get("application/json; charset=utf-8");

    private JsonBodies() {}

    public static RequestBody voucherUpdate(AdminModels.MaGiamGiaRequest form) {
        JsonObject body = new JsonObject();
        body.addProperty("loai_giam", form.loaiGiam);
        body.addProperty("gia_tri", form.giaTri);
        body.addProperty("don_toi_thieu", form.donToiThieu);
        body.addProperty("giam_toi_da", form.giamToiDa);
        body.addProperty("tu_luc", form.tuLuc);
        body.addProperty("den_luc", form.denLuc);
        body.addProperty("so_luot_toi_da", form.soLuotToiDa);
        body.addProperty("chi_nhanh_id", form.chiNhanhId);
        return encode(body);
    }

    public static RequestBody employeeUpdate(String name, String phone, String email, Integer destination) {
        JsonObject body = new JsonObject();
        body.addProperty("ho_ten", name);
        body.addProperty("sdt", phone);
        body.addProperty("email", email);
        if (destination != null) body.addProperty("chi_nhanh_id", destination);
        return encode(body);
    }

    public static RequestBody encode(JsonObject body) {
        return RequestBody.create(body.toString(), JSON);
    }
}
