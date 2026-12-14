package com.nhom36.cafeadmin;

import android.content.SharedPreferences;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class TokenStore {

    private static final String PREF_NAME = "n36_cafe_admin";
    private static TokenStore instance;
    private final SharedPreferences pref;
    private long generation;

    public static final class Session {
        public final long generation;
        public final String token;

        private Session(long generation, String token) {
            this.generation = generation;
            this.token = token;
        }
    }

    private TokenStore(SharedPreferences pref) { this.pref = pref; }

    public static synchronized TokenStore getInstance() {
        if (instance == null) {
            instance = new TokenStore(App.getInstance().getContext().getSharedPreferences(PREF_NAME, 0));
        }
        return instance;
    }

    public synchronized void saveToken(String token, String vaiTro, Integer chiNhanhId, String hoTen) {
        generation++;
        SharedPreferences.Editor e = pref.edit().clear();
        e.putString("token", token);
        e.putString("vai_tro", vaiTro);
        e.putInt("chi_nhanh_id", chiNhanhId == null ? -1 : chiNhanhId);
        e.putString("ho_ten", hoTen == null ? "" : hoTen);
        e.apply();
    }

    public void saveSelectedChiNhanh(Integer id) {
        pref.edit().putInt("selected_chi_nhanh_id", id == null ? -1 : id).apply();
    }

    public synchronized void clear() {
        generation++;
        pref.edit().clear().apply();
    }

    public synchronized Session session() { return new Session(generation, getToken()); }
    public synchronized boolean isCurrent(long expected) { return generation == expected; }

    public synchronized long invalidate(long expected) {
        if (generation != expected) return -1;
        clear();
        return generation;
    }

    public synchronized void updateManagerBranch(long expected, Integer id) {
        if (generation == expected && "QUAN_LY".equals(getVaiTro())) {
            pref.edit().putInt("chi_nhanh_id", id == null ? -1 : id).apply();
        }
    }

    public static boolean isAdminRole(String role) {
        return "CHU_CHUOI".equals(role) || "QUAN_LY".equals(role);
    }
    public String getToken() { return pref.getString("token", ""); }
    public String getVaiTro() { return pref.getString("vai_tro", ""); }
    public Integer getChiNhanhId() {
        int v = pref.getInt("chi_nhanh_id", -1);
        return v > 0 ? v : null;
    }
    public Integer getSelectedChiNhanh() {
        int v = pref.getInt("selected_chi_nhanh_id", -1);
        return v > 0 ? v : null;
    }
    public String getHoTen() { return pref.getString("ho_ten", ""); }

    public Long getUserId() {
        try {
            String data = getToken().split("\\.")[1];
            String decoded = new String(Base64.decode(data, Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING),
                    StandardCharsets.UTF_8);
            return com.google.gson.JsonParser.parseString(decoded).getAsJsonObject().get("sub").getAsLong();
        } catch (RuntimeException invalid) {
            return null;
        }
    }

    public static Long getExp(String token) {
        if (token == null || token.isEmpty()) return null;
        String[] parts = token.split("\\.");
        // JWT phải có đủ header.payload.signature; token bị sửa thường mất cấu trúc này.
        if (parts.length != 3) return null;
        String decoded;
        try {
            decoded = new String(Base64.decode(parts[1], Base64.URL_SAFE | Base64.NO_WRAP | Base64.NO_PADDING), StandardCharsets.UTF_8);
        } catch (Exception e) { return null; }
        Matcher m = Pattern.compile("\"exp\"\\s*:\\s*(\\d+)").matcher(decoded);
        if (!m.find()) return null;
        try { return Long.valueOf(m.group(1)); } catch (NumberFormatException e) { return null; }
    }

    public boolean isExpired() {
        return !hasValidToken();
    }

    public boolean hasValidToken() {
        Long exp = getExp(getToken());
        return exp != null && exp > 0 && System.currentTimeMillis() / 1000L < exp;
    }
}
