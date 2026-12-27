package com.nhom36.cafeadmin.api;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import java.util.List;
import java.util.Map;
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
        if (form.phamVi == null) {
            body.addProperty("chi_nhanh_id", form.chiNhanhId);
        } else {
            addScope(body, "TOAN_CHUOI".equals(form.phamVi), form.chiNhanhIds);
        }
        return encode(body);
    }

    private static void addScope(JsonObject body, boolean all, List<Integer> ids) {
        body.addProperty("pham_vi", all ? "TOAN_CHUOI" : "CHI_NHANH");
        if (!all) {
            JsonArray branches = new JsonArray();
            for (int id : ids) branches.add(id);
            body.add("chi_nhanh_ids", branches);
        }
    }

    public static JsonObject branchPrices(boolean all, List<Integer> ids, Map<Integer, Long> prices) {
        if (ids.isEmpty()) throw new IllegalArgumentException("Cần chọn chi nhánh.");
        long defaultPrice = checkedPrice(prices.get(ids.get(0)));
        JsonObject body = new JsonObject();
        addScope(body, all, ids);
        body.addProperty("gia_mac_dinh", defaultPrice);
        JsonArray exceptions = new JsonArray();
        for (int id : ids) {
            long price = checkedPrice(prices.get(id));
            if (price == defaultPrice) continue;
            JsonObject entry = new JsonObject();
            entry.addProperty("chi_nhanh_id", id);
            entry.addProperty("gia_co_ban", price);
            exceptions.add(entry);
        }
        if (exceptions.size() > 0) body.add("gia_ngoai_le", exceptions);
        return body;
    }

    private static long checkedPrice(Long price) {
        if (price == null || price < 0 || price > 10_000_000) {
            throw new IllegalArgumentException("Giá phải từ 0 đến 10.000.000 đồng.");
        }
        return price;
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
