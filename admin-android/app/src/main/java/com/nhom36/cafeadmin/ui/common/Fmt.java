package com.nhom36.cafeadmin.ui.common;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.ParsePosition;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Dinh dang tien / ngay gio hien thi. Moi thoi diem server tra la ISO UTC (2026-12-11T10:19:00.000Z),
 * hien thi theo gio Viet Nam (UTC+7) bat ke may dang dat mui gio nao.
 */
public final class Fmt {

    public static final TimeZone GIO_VN = TimeZone.getTimeZone("Asia/Ho_Chi_Minh");

    private Fmt() {}

    private static DecimalFormat soFormat() {
        DecimalFormatSymbols sym = new DecimalFormatSymbols(Locale.US);
        sym.setGroupingSeparator('.');
        return new DecimalFormat("#,##0", sym);
    }

    /** 1250000 -> "1.250.000đ" */
    public static String tien(long v) {
        return soFormat().format(v) + "đ";
    }

    /** Co dau: +20.000đ / -20.000đ / 0đ */
    public static String tienCoDau(long v) {
        if (v > 0) return "+" + tien(v);
        return tien(v);
    }

    /** 1250000 -> "1.250.000" (khong co chu d, dung khi dien vao o nhap tien). */
    public static String so(long v) {
        return soFormat().format(v);
    }

    /** "1.250.000" / "1250000" / " 1 250 000 " -> 1250000; rong -> null; sai -> null. */
    public static Long docTien(CharSequence s) {
        if (s == null) return null;
        String input = s.toString().trim();
        if (!input.matches("[0-9]+|[0-9]{1,3}(?:\\.[0-9]{3})+|[0-9]{1,3}(?: [0-9]{3})+")) return null;
        String digits = input.replace(".", "").replace(" ", "");
        try {
            long value = Long.parseLong(digits);
            return value <= 9_007_199_254_740_991L ? value : null;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static final String[] KIEU_ISO = {
        "yyyy-MM-dd'T'HH:mm:ss.SSSXXX", "yyyy-MM-dd'T'HH:mm:ssXXX"
    };

    /** Doc chuoi thoi gian ISO UTC cua server; null neu rong/sai. */
    public static Date docIso(String iso) {
        if (iso == null || iso.isEmpty()) return null;
        for (String kieu : KIEU_ISO) {
            SimpleDateFormat f = new SimpleDateFormat(kieu, Locale.US);
            f.setTimeZone(TimeZone.getTimeZone("UTC"));
            f.setLenient(false);
            ParsePosition pos = new ParsePosition(0);
            Date result = f.parse(iso, pos);
            if (result != null && pos.getIndex() == iso.length()) return result;
        }
        return null;
    }

    public static String ngayVN(String iso) {
        Date d = docIso(iso);
        return d == null ? null : dinhDang(d, "yyyy-MM-dd");
    }

    public static String mocNgayVN(String ymd, boolean cuoiNgay) {
        return ymd + (cuoiNgay ? "T23:59:59.999+07:00" : "T00:00:00.000+07:00");
    }

    public static String tienHoacTrong(Long value) {
        return value == null ? "—" : tien(value);
    }

    private static String dinhDang(Date d, String kieu) {
        SimpleDateFormat f = new SimpleDateFormat(kieu, Locale.US);
        f.setTimeZone(GIO_VN);
        return f.format(d);
    }

    /** "14:35" */
    public static String gio(String iso) {
        Date d = docIso(iso);
        return d == null ? "--:--" : dinhDang(d, "HH:mm");
    }

    /** "11/12 14:35" */
    public static String ngayGio(String iso) {
        Date d = docIso(iso);
        return d == null ? "" : dinhDang(d, "dd/MM HH:mm");
    }

    /** "11/12/2026 14:35" */
    public static String ngayGioDayDu(String iso) {
        Date d = docIso(iso);
        return d == null ? "" : dinhDang(d, "dd/MM/yyyy HH:mm");
    }

    /** "11/12/2026" */
    public static String ngay(String iso) {
        Date d = docIso(iso);
        return d == null ? "" : dinhDang(d, "dd/MM/yyyy");
    }

    /** "2026-12-20" -> "20/12/2026" (chuoi ngay thuan, khong doi mui gio). */
    public static String ngayThuan(String yyyyMmDd) {
        if (yyyyMmDd == null || yyyyMmDd.length() != 10) return yyyyMmDd == null ? "" : yyyyMmDd;
        return yyyyMmDd.substring(8, 10) + "/" + yyyyMmDd.substring(5, 7) + "/" + yyyyMmDd.substring(0, 4);
    }

    /** Hom nay theo gio VN, dang yyyy-MM-dd. */
    public static String homNay() {
        return lui(0);
    }

    /** Lui n ngay so voi hom nay (gio VN), dang yyyy-MM-dd. */
    public static String lui(int soNgay) {
        Calendar c = Calendar.getInstance(GIO_VN, Locale.US);
        c.add(Calendar.DAY_OF_MONTH, -soNgay);
        return dinhDang(c.getTime(), "yyyy-MM-dd");
    }

    /** "vua xong", "5 phut truoc", "2 gio truoc", "3 ngay truoc". */
    public static String truocDay(String iso, long bayGioMs) {
        Date d = docIso(iso);
        if (d == null) return "";
        long phut = (bayGioMs - d.getTime()) / 60000L;
        if (phut < 1) return "vừa xong";
        if (phut < 60) return phut + " phút trước";
        long gio = phut / 60;
        if (gio < 24) return gio + " giờ trước";
        return (gio / 24) + " ngày trước";
    }

    /** Thoi luong giua hai moc ISO, vi du "8 giờ 30 phút". */
    public static String thoiLuong(String tuIso, String denIso) {
        Date a = docIso(tuIso);
        Date b = docIso(denIso);
        if (a == null || b == null || b.getTime() < a.getTime()) return "";
        long phut = (b.getTime() - a.getTime()) / 60000L;
        long gio = phut / 60;
        long du = phut % 60;
        if (gio == 0) return du + " phút";
        return du == 0 ? gio + " giờ" : gio + " giờ " + du + " phút";
    }

    /** Thoi luong tu mot moc ISO den bay gio. */
    public static String thoiLuongDenNay(String tuIso) {
        Date a = docIso(tuIso);
        if (a == null) return "";
        long phut = Math.max(0, (System.currentTimeMillis() - a.getTime()) / 60000L);
        long gio = phut / 60;
        long du = phut % 60;
        if (gio == 0) return du + " phút";
        return du == 0 ? gio + " giờ" : gio + " giờ " + du + " phút";
    }
}
