package com.nhom36.cafeadmin;

/**
 * Moi tat External mui log theo tien tien fix: moi dong bat dau bang N36_.
 */
public final class Log {

    private static final String PREFIX = "N36_";

    private Log() {}

    public static void d(String tag, String msg) {
        android.util.Log.d(PREFIX + tag, msg);
    }

    public static void i(String tag, String msg) {
        android.util.Log.i(PREFIX + tag, msg);
    }

    public static void e(String tag, String msg) {
        android.util.Log.e(PREFIX + tag, msg);
    }

    public static void w(String tag, String msg) {
        android.util.Log.w(PREFIX + tag, msg);
    }
}
