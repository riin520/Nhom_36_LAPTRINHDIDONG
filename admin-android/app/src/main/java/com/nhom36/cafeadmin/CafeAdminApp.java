package com.nhom36.cafeadmin;

import android.app.Application;

/**
 * Gan context ung dung ngay khi tien trinh khoi dong.
 * Neu Android khoi phuc app sau khi bi he thong dong, cac Fragment duoc tao lai TRUOC khi
 * MainActivity.onCreate chay; luc do TokenStore can context san sang, neu khong se bi NullPointerException.
 */
public class CafeAdminApp extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        App.getInstance().setContext(getApplicationContext());
    }
}
